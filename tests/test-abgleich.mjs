/*
 * Der Abgleich zwischen Geräten (v287): das Handy und der Browser bei der
 * Arbeit teilen sich einen Stand.
 *
 *     „Ich will meine Workout App auch im Browser bei der Arbeit haben."
 *     „Ja bau den automatischen Abgleich"
 *
 * Zwei (und einmal drei) Geräte im Browser, jedes mit eigenem Speicher, und
 * der gespielte Server aus tests/sicherung-labor.mjs – kein Aufruf erreicht
 * den echten. Wie zwei Stände zusammengeführt werden, prüft
 * tests/test-abgleich-kern.mjs in Node; hier geht es um den Weg: verbinden,
 * holen, schreiben, neu laden – und was dabei nicht passieren darf.
 *
 *   1. Verbinden: der Link vom ersten Gerät, die Frage mit Prüfzahl auf dem
 *      zweiten, danach derselbe Verlauf, derselbe Schlüssel – und das zweite
 *      Gerät schreibt nichts zurück.
 *   2. Hin und her: Was das eine abhakt, steht beim Zurückkommen und beim
 *      Start auf dem anderen. Wer nur holt, schreibt nicht.
 *   3. Von selbst geändert: Das Gerät zieht am neuen Tag auf veraltetem Stand
 *      nach, bevor der Stand von dort da ist – er gilt trotzdem ganz.
 *   4. ★ Beide geändert, eines ohne Netz: Büro am PC, der Rest am Handy im
 *      Keller – zusammengeführt, auf beiden und auf dem Server.
 *   5. Mitten im Training kommt nichts dazwischen; danach schon.
 *   6. Eine ältere App schreibt nicht über eine neuere.
 *   7. Ohne die kleine Frage auf dem Server (SQL von vor v287), ganz ohne
 *      Netz, und abgeschaltet.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './umgebung.mjs';
import { labor, meta, text, zuMehr, zumDashboard, zeigen, verstecken } from './sicherung-labor.mjs';

let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const browser = await chromium.launch();
const TOBI = JSON.parse(readFileSync(path.join(ROOT, 'tests', 'zusatz-tobi-do.json'), 'utf8'));
const tobi = (mehr = {}) => ({ ...JSON.parse(JSON.stringify(TOBI)), ...mehr });

async function fall(name, ablauf) {
  console.log(`\n--- ${name}`);
  const lab = labor(browser);
  const geraete = [];
  const geraet = async (n, o) => { const g = await lab.geraet(n, o); geraete.push(g); return g; };
  try {
    await ablauf(lab, geraet);
    check(!lab.fehler.length, `${name}: keine Fehler auf den Seiten${lab.fehler.length ? ` – ${lab.fehler[0]}` : ''}`);
  } catch (e) {
    check(false, `${name}: ${String(e.message).split('\n')[0]}`);
  }
  for (const g of geraete) await g.ctx.close().catch(() => {});
}

/** Der Stand eines Geräts, auf das gebracht, was zählt. */
const stand = (page) => page.evaluate(async () => {
  const s = (await import('./js/store.js')).getState();
  return { log: s.log, weights: s.weights, name: s.name, shift: s.shift, session: s.session, injuries: s.injuries, greeted: s.greeted };
});
/**
 * Was trainiert ist – je Einheit die abgehakten Sätze, dazu Gewichte und Name.
 * Daran werden zwei Geräte verglichen: Was die App von selbst festhält (die
 * Satzzahlen einer Einheit beim ersten Anzeigen, der Stempel „fertig" beim
 * nächsten Start), rechnet jedes Gerät selbst – es wird nicht geschrieben.
 */
const kernAus = (s) => {
  const zaehl = (o) => Object.fromEntries(Object.entries(o || {})
    .map(([id, arr]) => [id, (Array.isArray(arr) ? arr : []).filter((x) => x && x.done).length]).filter(([, k]) => k).sort());
  const log = Object.fromEntries(Object.entries(s.log || {})
    .map(([n, e]) => [n, { db: zaehl(e.db), bw: zaehl(e.bw), teil: !!e.teil }])
    .filter(([, e]) => Object.keys(e.db).length || Object.keys(e.bw).length).sort());
  return JSON.stringify({ log, weights: Object.fromEntries(Object.entries(s.weights || {}).sort()), name: s.name });
};
const logText = async (page) => kernAus(await stand(page));
/** Eine Änderung von Hand: ein Tastendruck davor, wie ihn jeder Tipp mitbringt (abgleichFenster()). */
const vonHand = async (page, fn, arg) => {
  await page.keyboard.press('Shift');
  return page.evaluate(fn, arg);
};
/** Eine Planeinheit ganz abschließen – über den Speicher, wie in tests/test-sicherung-auto.mjs. */
const abschliessen = (page, n) => vonHand(page, async (nr) => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const w = PLAN.find((x) => x.n === nr);
  store.completeWorkout(w.n, 'db', w.ex.map((x) => ({ id: x.id, sets: x.sets, w: '20' })));
}, n);
/** Bis die Sicherung nach einer Änderung draußen ist: vorbereiten, fünf Sekunden, und die Drossel. */
const sichern = async (lab, page) => {
  await lab.warte(page, 1100);
  await lab.warte(page, 2 * 60000 + 5000);
  await lab.warte(page, 11000);
};
/** Das Gerät fragt nach (der Takt jede Minute) – und lädt neu, wenn es etwas holt. */
const takt = async (lab, page) => {
  await lab.warte(page, 61000);
  await page.waitForLoadState('networkidle');
  await lab.warte(page, 400);
};
const geschriebenVon = (lab, id) => lab.geschrieben().filter((x) => x.body.p_id === id && x.antwort === 'ok').length;
/** A hat einen Verlauf und ist gesichert; B wird über den Link verbunden. */
const paar = async (lab, geraet, zustandA = tobi()) => {
  const { page: a } = await geraet('A', { zustand: zustandA });
  await vonHand(a, async () => (await import('./js/store.js')).setWeight('goblet-squat', 22));
  await sichern(lab, a);
  const mA = await meta(a);
  const { page: b } = await geraet('B', { pm: 'keiner', anker: `#verbinden=${mA.key}` });
  await b.locator('[data-act="verbinden-ja"]').click();
  await lab.warte(b, 300);
  await b.waitForLoadState('networkidle');
  await lab.warte(b, 600);
  return { a, b, mA };
};

/* ================================================================== *
 * 1. Verbinden
 * ================================================================== */
await fall('Verbinden', async (lab, geraet) => {
  const { page: a } = await geraet('A', { zustand: tobi() });
  await abschliessen(a, 9);
  await sichern(lab, a);
  const mA = await meta(a);
  check(!!mA.ok && Array.isArray(mA.rein) && mA.rein.length === 1 && await a.evaluate(() => !!localStorage.getItem('workout.abgleich.basis')),
    'A hat gesichert – und sich dabei den Stand gemerkt, bei dem es mit dem Server einig ist');
  await zuMehr(a);
  const satz = await text(a, '#abgleichStand');
  const zahlA = ((await a.locator('#pruefzahl').textContent()) || '').trim();
  check(/Mehrere Geräte/.test(satz) && /teilen sich einen Stand/.test(satz) && /^\d{4}$/.test(zahlA),
    `Mehr → Daten sagt, dass Geräte mit demselben Schlüssel einen Stand teilen, und zeigt die Prüfzahl (${zahlA})`);
  await a.locator('[data-act="geraet-verbinden"]').click();
  await lab.warte(a, 300);
  const geteilt = await a.evaluate(() => window.__geteilt);
  check(!!geteilt && geteilt.url.endsWith(`#verbinden=${mA.key}`) && geteilt.text.includes(zahlA) && /nur für mich/i.test(geteilt.text),
    '„Zweites Gerät verbinden" gibt den Link zum Teilen her – mit der Prüfzahl und dem Satz, dass er nur für einen selbst ist');

  const vor = lab.anfragen.length;
  const geschriebenVor = lab.geschrieben().length;
  const { page: b } = await geraet('B', { pm: 'keiner', anker: `#verbinden=${mA.key}` });
  const frage = await text(b, '#verbindenAngebot');
  check(await b.evaluate(() => location.hash) === '' && /Dieses Gerät mit deinem anderen verbinden\?/.test(frage)
    && ((await b.locator('#verbindenZahl').textContent()) || '').trim() === zahlA && /untergeschoben/.test(frage),
  'auf dem zweiten Gerät: der Anker ist aus der Adresse, die Frage sagt, was geschieht, warnt vor einem untergeschobenen Link – und zeigt dieselbe Prüfzahl');
  check(await b.locator('[data-act="sicherung-angebot-holen"]').count() === 0 && (await meta(b)).key === undefined,
    'vor dem Tipp ist nichts geholt und kein Schlüssel übernommen');
  await b.locator('[data-act="verbinden-ja"]').click();
  await lab.warte(b, 300);
  await b.waitForLoadState('networkidle');
  await lab.warte(b, 600);
  const mB = await meta(b);
  check(await logText(b) === await logText(a) && (await stand(b)).greeted === true && (await stand(b)).weights['goblet-squat'] === (await stand(a)).weights['goblet-squat'],
    '★ nach „Verbinden" steht auf dem zweiten Gerät derselbe Verlauf, und die Einrichtung ist erledigt');
  check(mB.key === mA.key && mB.id === mA.id && mB.stand === (await meta(a)).stand && Array.isArray(mB.rein) && mB.rein.length >= 1,
    'es hat denselben Schlüssel wie das erste – mit Absicht, anders als nach einem Wiederherstellungs-Link');
  await sichern(lab, b);
  await takt(lab, a);
  check(lab.geschrieben().length === geschriebenVor && lab.zeilen.size === 1,
    'und schreibt nichts zurück: Die beiden sind einig – keine zweite Zeile, kein Hin und Her');
  check(lab.anfragen.slice(vor).every((x) => !x.roh.includes(mA.key) && !x.url.includes(mA.key)),
    'der Schlüssel aus dem Link ging dabei nicht an den Server');
  await zuMehr(b);
  check(((await b.locator('#pruefzahl').textContent()) || '').trim() === zahlA, 'unter Mehr → Daten zeigt das zweite Gerät jetzt dieselbe Prüfzahl');

  // Ein Link mit falschem Schlüssel: nichts zu holen, nichts übernommen.
  const fremd = 'A'.repeat(43);
  const { page: c } = await geraet('C', { pm: 'keiner', anker: `#verbinden=${fremd}` });
  const zahlC = ((await c.locator('#verbindenZahl').textContent()) || '').trim();
  await c.locator('[data-act="verbinden-ja"]').click();
  await lab.warte(c, 400);
  check(zahlC !== zahlA && /liegt noch nichts/.test(await text(c, '#sicherungMeldung')) && (await meta(c)).key === undefined,
    `ein Link mit anderem Schlüssel zeigt eine andere Prüfzahl (${zahlC}); liegt darunter nichts, wird nichts übernommen`);
});

/* ================================================================== *
 * 2. Hin und her
 * ================================================================== */
await fall('Hin und her', async (lab, geraet) => {
  const { a, b, mA } = await paar(lab, geraet);
  // Am PC (B) trainiert: Einheit 9.
  await abschliessen(b, 9);
  await sichern(lab, b);
  const nachB = geschriebenVon(lab, mA.id);
  check(kernAus(await lab.inhalt(mA.key)) === await logText(b), 'B trainiert und sichert – in dieselbe Zeile');
  // Das Handy (A) lag im Hintergrund und kommt zurück.
  await verstecken(a);
  await lab.warte(a, 5000);
  await zeigen(a);
  await lab.warte(a, 400);
  await a.waitForLoadState('networkidle');
  await lab.warte(a, 600);
  const mA2 = await meta(a);
  check(await logText(a) === await logText(b) && !!mA2.geholt && !mA2.konflikt && mA2.stand === (await meta(b)).stand,
    '★ zurück in der App holt A den Stand von B: Die Einheit vom anderen Gerät steht da');
  check(/Stand von deinem anderen Gerät geholt/.test(await text(a, 'body')),
    'und sagt es in einem Satz („Stand von deinem anderen Gerät geholt")');
  await sichern(lab, a);
  check(geschriebenVon(lab, mA.id) === nachB, 'wer nur geholt hat, schreibt nicht – kein Hin und Her zwischen den Geräten');
  await zuMehr(a);
  check(/Zuletzt von dort geholt/.test(await text(a, '#abgleichStand')), 'Mehr → Daten: „Zuletzt von dort geholt: …"');

  // Jetzt andersherum: A trainiert, B ist offen und fragt jede Minute nach.
  await abschliessen(a, 10);
  await sichern(lab, a);
  await takt(lab, b);
  check(await logText(b) === await logText(a) && Object.keys((await stand(b)).log).includes('10'),
    'andersherum: A trainiert, das offene B fragt nach einer Minute nach und hat die Einheit');
  // Und beim Start: B war zu, A trainiert weiter.
  await abschliessen(a, 11);
  await sichern(lab, a);
  await b.reload({ waitUntil: 'networkidle' });
  await lab.warte(b, 500);
  await b.waitForLoadState('networkidle');
  await lab.warte(b, 600);
  check(await logText(b) === await logText(a), 'und beim nächsten Öffnen holt B, was inzwischen dazukam');
  const stille = lab.verkehr().length;
  await verstecken(b);
  await lab.warte(b, 5 * 60000);
  check(lab.verkehr().length === stille, 'im Hintergrund fragt ein Gerät nicht nach');
});

/* ================================================================== *
 * 3. Von selbst geändert, bevor der Stand von dort da ist
 * ================================================================== */
await fall('Von selbst geändert', async (lab, geraet) => {
  const { a, b, mA } = await paar(lab, geraet);
  // B trainiert heute. A ist zu – und wird erst morgen geöffnet, zuerst ohne Netz.
  await abschliessen(b, 9);
  await sichern(lab, b);
  lab.offline.add('A');
  const vorher = await a.evaluate(async () => JSON.stringify((await import('./js/store.js')).getState().shift));
  await lab.warte(a, 26 * 3600 * 1000);
  await a.reload({ waitUntil: 'load' });
  await lab.warte(a, 800);
  const stale = await stand(a);
  check(JSON.stringify(stale.shift) !== vorher && !(stale.log[9] && stale.log[9].done),
    `am nächsten Tag, noch ohne Netz: A zieht den Tag auf seinem alten Stand nach – der Plan rückt (Verschiebung ${vorher} → ${stale.shift})`);
  check(!(await meta(a)).konflikt, 'ohne Netz ist das kein Konflikt und kein Fehler, der etwas anhält');
  lab.offline.delete('A');
  await a.evaluate(() => window.dispatchEvent(new Event('online')));
  await lab.warte(a, 500);
  await a.waitForLoadState('networkidle');
  await lab.warte(a, 800);
  const mA2 = await meta(a);
  const nach = await stand(a);
  check(!!mA2.geholt && !mA2.gemischt && !mA2.konflikt && nach.log[9] && nach.log[9].done === 'db' && kernAus(nach) === await logText(b),
    '★ wieder mit Netz: A nimmt den Stand von B ganz – sein Nachziehen auf dem alten Stand wird nicht hineingemischt');
  const bHeute = await (async () => {
    // Was B am selben Tag aus demselben Stand macht: der Maßstab.
    await lab.warte(b, 26 * 3600 * 1000);
    await b.reload({ waitUntil: 'networkidle' });
    await lab.warte(b, 800);
    return stand(b);
  })();
  check(nach.shift === bHeute.shift && kernAus(nach) === kernAus(bHeute),
    `und zieht den Tag danach neu nach: dieselbe Verschiebung wie auf B (${nach.shift}), derselbe Verlauf`);
  check(geschriebenVon(lab, mA.id) >= 1, 'die Zeile auf dem Server ist dabei nie mit dem veralteten Stand überschrieben worden');
  check(Object.keys((await lab.inhalt(mA.key)).log).includes('9'), '… die Einheit von B liegt weiter dort');
});

/* ================================================================== *
 * 4. ★ Beide geändert, eines ohne Netz
 * ================================================================== */
await fall('Beide geändert', async (lab, geraet) => {
  const { a, b, mA } = await paar(lab, geraet, tobi({ teilen: true, mode: 'db' }));
  // Wo die Einheit 9 sich teilt.
  const t = await b.evaluate(async () => {
    const plan = await import('./js/plan.js');
    const x = plan.teilung(9);
    return { buero: x.buero.map((it) => ({ id: it.id, sets: it.sets })), heim: x.heim.map((it) => ({ id: it.id, sets: it.sets })) };
  });
  check(t.buero.length >= 1 && t.heim.length >= 1, `die Einheit teilt sich: im Büro ${t.buero.map((x) => x.id).join(', ')} – zu Hause ${t.heim.map((x) => x.id).join(', ')}`);
  // Am PC (B): das Büro-Workout, ohne Hanteln.
  await vonHand(b, async (buero) => {
    const store = await import('./js/store.js');
    store.bueroStart(9);
    buero.forEach((it) => { for (let i = 0; i < it.sets; i++) store.updateSet(9, 'bw', it.id, it.sets, i, { done: true }); });
    store.heimWeiter(9);
  }, t.buero);
  await sichern(lab, b);
  // Am Handy (A), abends im Keller ohne Netz: Es weiß vom Büro nichts und macht den Rest mit Hanteln.
  lab.offline.add('A');
  await lab.warte(a, 9 * 3600 * 1000);
  await vonHand(a, async (heim) => {
    const store = await import('./js/store.js');
    heim.forEach((it) => { for (let i = 0; i < it.sets; i++) store.updateSet(9, 'db', it.id, it.sets, i, { done: true, w: '24' }); });
    store.setWeight(heim[0].id, 24);
  }, t.heim);
  await sichern(lab, a);
  const offline = await meta(a);
  check(!offline.konflikt && /Verbindung/.test(offline.fehler || '') && !Object.keys((await stand(a)).log[9].bw || {}).length,
    'A ohne Netz: Es trainiert mit Hanteln, kann nicht sichern – und weiß vom Büro noch nichts');
  const bVorher = JSON.stringify((await stand(b)).log[9].bw);
  lab.offline.delete('A');
  await a.evaluate(() => window.dispatchEvent(new Event('online')));
  await lab.warte(a, 600);
  await a.waitForLoadState('networkidle');
  await lab.warte(a, 800);
  const sA = await stand(a);
  const mA2 = await meta(a);
  const alleDa = (e) => t.buero.every((it) => (e.bw[it.id] || []).filter((x) => x.done).length === it.sets)
    && t.heim.every((it) => (e.db[it.id] || []).filter((x) => x.done).length === it.sets);
  check(!!mA2.gemischt && !mA2.konflikt && alleDa(sA.log[9]) && JSON.stringify(sA.log[9].bw) === bVorher && sA.log[9].teil === true && sA.weights[t.heim[0].id] === 24,
    '★ wieder mit Netz: A führt zusammen – in der Einheit stehen die Sätze aus dem Büro (vom PC) und die mit Hanteln (vom Handy), dazu das neue Gewicht');
  check(/zusammengeführt/.test(await text(a, 'body')), 'und sagt es („Mit dem Stand von deinem anderen Gerät zusammengeführt")');
  await sichern(lab, a);
  const server = await lab.inhalt(mA.key);
  check(alleDa(server.log[9]) && server.weights[t.heim[0].id] === 24 && !(await meta(a)).konflikt,
    'danach liegt das Zusammengeführte auf dem Server – nichts überschrieben, nichts verloren');
  await takt(lab, b);
  const sB = await stand(b);
  check(alleDa(sB.log[9]) && kernAus(sB) === await logText(a) && !(await meta(b)).konflikt && !(await meta(b)).gemischt,
    'und B holt es: beide Geräte zeigen denselben Verlauf');
  const ruhe = geschriebenVon(lab, mA.id);
  await sichern(lab, b);
  await takt(lab, a);
  await sichern(lab, a);
  check(geschriebenVon(lab, mA.id) === ruhe, 'danach ist Ruhe: Keines schreibt mehr, solange niemand etwas ändert');
});

/* ================================================================== *
 * 5. Mitten im Training
 * ================================================================== */
await fall('Mitten im Training', async (lab, geraet) => {
  const { a, b } = await paar(lab, geraet);
  // A trainiert gerade (die Sitzung läuft, zwei Sätze stehen).
  const uebung = await vonHand(a, async () => {
    const store = await import('./js/store.js');
    const { PLAN } = await import('./js/data.js');
    const w = PLAN.find((x) => x.n === 9);
    store.startSession(9);
    store.updateSet(9, 'db', w.ex[0].id, w.ex[0].sets, 0, { done: true, w: '60' });
    store.updateSet(9, 'db', w.ex[0].id, w.ex[0].sets, 1, { done: true, w: '60' });
    return w.ex[0].id;
  });
  // Inzwischen ändert B etwas anderes (ein Gewicht) und sichert.
  await vonHand(b, async () => (await import('./js/store.js')).setWeight('sz-curls', 17.5));
  await sichern(lab, b);
  const ladungen = [];
  a.on('load', () => ladungen.push(Date.now()));
  await takt(lab, a);
  await sichern(lab, a);
  const mitten = await stand(a);
  check(ladungen.length === 0 && !!mitten.session && mitten.log[9].db[uebung].filter((x) => x.done).length === 2 && !!(await meta(a)).steht && !(await meta(a)).konflikt,
    'mitten im Training lädt A nicht neu: Die Sitzung läuft weiter, der Stand von B wartet');
  await zuMehr(a);
  check(/wartet ein neuerer Stand/.test(await text(a, '#abgleichStand')), 'Mehr → Daten sagt, dass er wartet, bis das Training fertig ist');
  await vonHand(a, async () => (await import('./js/store.js')).endSession());
  await takt(lab, a);
  const nach = await stand(a);
  check(ladungen.length >= 1 && nach.weights['sz-curls'] === 17.5 && nach.log[9].db[uebung].filter((x) => x.done).length === 2 && !(await meta(a)).steht,
    'nach dem Training kommt er: das Gewicht von B steht da – und die zwei Sätze von eben auch');
  await sichern(lab, a);
  await takt(lab, b);
  check((await stand(b)).log[9] && (await stand(b)).log[9].db[uebung].filter((x) => x.done).length === 2, 'und B bekommt die zwei Sätze');
});

/* ================================================================== *
 * 6. Eine ältere App schreibt nicht über eine neuere
 * ================================================================== */
await fall('Ältere App', async (lab, geraet) => {
  const { page: a } = await geraet('A', { zustand: tobi() });
  await abschliessen(a, 9);
  await sichern(lab, a);
  const mA = await meta(a);
  // Ein anderes Gerät mit neuerer App schreibt – mit einem Feld, das diese hier nicht kennt.
  lab.uhr += 60000;
  const neuer = { ...(await lab.inhalt(mA.key)), abgleichStufe: 99, feldVonMorgen: { wert: 1 }, name: 'Tobi von morgen' };
  const zeile = await lab.ablegen(mA.key, neuer);
  await takt(lab, a);
  const m2 = await meta(a);
  check(m2.zuAlt === true && (await stand(a)).name !== 'Tobi von morgen' && !m2.konflikt,
    'der Stand von dort kommt aus einer neueren Fassung der App: A übernimmt ihn nicht');
  await vonHand(a, async () => (await import('./js/store.js')).setWeight('goblet-squat', 30));
  await sichern(lab, a);
  const liegt = await lab.inhalt(mA.key);
  check(lab.zeilen.get(mA.id).stand === zeile.stand && liegt.feldVonMorgen && liegt.feldVonMorgen.wert === 1,
    '★ und schreibt nicht darüber: Das Feld, das es nicht kennt, liegt weiter auf dem Server');
  await zumDashboard(a);
  check(/neuere Fassung der App/.test(await text(a)), 'das Dashboard sagt es in einer Zeile');
  await zuMehr(a);
  check(/neuere Fassung der App/.test(await text(a, '#abgleichStand')) && /App aktualisieren/.test(await text(a, '#abgleichStand')),
    'und Mehr → Daten sagt, was zu tun ist („App aktualisieren")');
  check((await stand(a)).weights['goblet-squat'] === 30, 'auf dem Gerät selbst geht nichts verloren – es trainiert weiter');
});

/* ================================================================== *
 * 7. Ohne die kleine Frage, ohne Netz, abgeschaltet
 * ================================================================== */
await fall('Ohne sicherung_stand', async (lab, geraet) => {
  lab.ohneStand = true;
  const { a, b } = await paar(lab, geraet);
  await abschliessen(b, 9);
  await sichern(lab, b);
  await takt(lab, a);
  check(await logText(a) === await logText(b) && lab.verkehr().some((x) => x.name === 'sicherung_stand' && x.antwort !== 'ok'),
    'kennt der Server die kleine Frage noch nicht (SQL von vor v287), holt das Gerät die ganze Zeile – der Abgleich geht trotzdem');
  const fragen = lab.verkehr().filter((x) => x.name === 'sicherung_stand').length;
  await takt(lab, a);
  await takt(lab, a);
  check(lab.verkehr().filter((x) => x.name === 'sicherung_stand').length === fragen, 'und fragt nicht jede Minute wieder nach ihr');
});

await fall('Ohne Netz und abgeschaltet', async (lab, geraet) => {
  const { a, b, mA } = await paar(lab, geraet);
  lab.offline.add('A');
  await a.reload({ waitUntil: 'load' });
  await lab.warte(a, 800);
  await abschliessen(a, 9);
  await takt(lab, a);
  await sichern(lab, a);
  check(Object.keys((await stand(a)).log).includes('9') && !(await meta(a)).konflikt && await a.locator('.tab[data-tab="dashboard"]').count() === 1,
    'ganz ohne Netz: Die App startet, trainiert und hält nichts an – der Abgleich wartet einfach');
  lab.offline.delete('A');
  await a.evaluate(() => window.dispatchEvent(new Event('online')));
  await sichern(lab, a);
  check(Object.keys((await lab.inhalt(mA.key)).log).includes('9'), 'mit Netz geht das Training von selbst hinaus');
  // Abgeschaltet heißt aus: keine Frage, kein Holen.
  await zuMehr(b);
  await b.locator('[data-act="toggle-sicherung"]').click();
  await lab.warte(b, 300);
  const vor = lab.verkehr().length;
  await takt(lab, b);
  await verstecken(b);
  await zeigen(b);
  await lab.warte(b, 500);
  check(lab.verkehr().length === vor && !Object.keys((await stand(b)).log).includes('9'),
    'auf dem Gerät abgeschaltet: keine einzige Anfrage – es holt nichts und schreibt nichts');
});

await browser.close();
console.log(fails ? `\n${fails} gescheitert` : '\nalles grün');
process.exit(fails ? 1 : 0);

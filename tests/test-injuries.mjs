import { chromium } from 'playwright';
import { URL, SHOT } from './umgebung.mjs';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 414, height: 896 } });
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('workout.state.v1', '{"greeted":true}'); });
await page.reload({ waitUntil: 'networkidle' });

// --- Tab und Liste ---
// Verletzungen liegen seit dem Umbau der Leiste unter Mehr.
const zuVerletzt = async () => {
  await page.locator('.tab[data-tab="settings"]').click();
  await page.waitForTimeout(150);
  await page.locator('[data-act="go-tab"][data-tab="injuries"]').click();
  await page.waitForTimeout(150);
};
await page.locator('.tab[data-tab="settings"]').click();
await page.waitForTimeout(200);
check(await page.locator('[data-act="go-tab"][data-tab="injuries"]').count() === 1,
  'Verletzungen stehen unter Mehr');
await zuVerletzt();
await page.waitForTimeout(300);
const cards = await page.locator('.inj-card').count();
check(cards >= 25, `viele Beschwerden zur Auswahl (${cards})`);
check(await page.locator('#injFigure svg').count() === 1, '3D-Körper in der Kopfzeile');
check(await page.locator('.inj-area').count() >= 8, 'nach Körperregion gruppiert');

// --- Katalog ist in sich stimmig ---
const daten = await page.evaluate(async () => {
  const { INJURIES, CARE } = await import('./js/injuries.js');
  const { EXERCISES } = await import('./js/data.js');
  const { SPOTS } = await import('./js/figure.js');
  const ids = new Set(EXERCISES.map((e) => e.id));
  const bad = [];
  INJURIES.forEach((i) => {
    if (!SPOTS[i.spot]) bad.push(`${i.id}: Stelle ${i.spot} gibt es nicht`);
    // Jede Beschwerde gibt etwas mit: Zusatzübungen oder – seit v270 –
    // Hinweise in den Übungen selbst (formCue). Nichts von beidem ist ein Loch.
    if (!(i.care || []).length && !Object.keys(i.formCue || {}).length) bad.push(`${i.id}: weder Zusatzübungen noch Hinweise`);
    i.avoid.forEach((x) => { if (!ids.has(x)) bad.push(`${i.id}: ${x} ist keine Übung`); });
    [...(i.avoidBw || []), ...(i.avoidDb || [])].forEach((x) => {
      if (!ids.has(x)) bad.push(`${i.id}: ${x} (nur in einem Modus gesperrt) ist keine Übung`);
    });
    Object.entries(i.swap).forEach(([a, b]) => {
      if (!ids.has(b)) bad.push(`${i.id}: Ersatz ${b} ist keine Übung`);
      // Gesperrt heißt: allgemein oder in einem Modus (avoidBw/avoidDb) – ein
      // Ersatz für eine nur im Bodyweight-Modus gesperrte Übung ist keiner auf Vorrat.
      const irgendwo = [...i.avoid, ...(i.avoidBw || []), ...(i.avoidDb || [])];
      if (!irgendwo.includes(a)) bad.push(`${i.id}: Ersatz für ${a}, das gar nicht gesperrt ist`);
      if (i.avoid.includes(b)) bad.push(`${i.id}: Ersatz ${b} ist selbst gesperrt`);
    });
  });
  const benutzt = new Set(INJURIES.flatMap((i) => i.care || []));
  INJURIES.forEach((i) => (i.care || []).forEach((k) => {
    if (!CARE[k]) bad.push(`${i.id}: Zusatzübung ${k} gibt es nicht`);
  }));
  Object.keys(CARE).forEach((k) => {
    if (!benutzt.has(k)) bad.push(`Zusatzübung ${k} wird von keiner Beschwerde genutzt`);
    const c = CARE[k];
    if (!c.name || !c.dose || !c.cue || !c.kind) bad.push(`Zusatzübung ${k}: Feld fehlt`);
  });
  return { bad, n: INJURIES.length, care: Object.keys(CARE).length,
           doppelt: INJURIES.length - new Set(INJURIES.map((i) => i.id)).size };
});
check(daten.bad.length === 0, `Katalog stimmig${daten.bad.length ? ': ' + daten.bad.join(' | ') : ''}`);
check(daten.doppelt === 0, 'keine doppelten IDs');
console.log(`     ${daten.n} Beschwerden, ${daten.care} Zusatzübungen`);

// --- Zusatzübungen erscheinen zur Auswahl ---
await page.evaluate(() => localStorage.setItem('workout.state.v1',
  JSON.stringify({ injuries: ['achillessehne'], tab: 'injuries' })));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const namenCare = await page.locator('.care-name').allTextContents();
console.log('     bei Achillessehne:', namenCare.join(' | '));
check(namenCare.includes('Wadenheben, langsam ablassen'), 'passende Zusatzübung wird vorgeschlagen');
check(await page.locator('.care-dose').count() === namenCare.length, 'jede mit Dosierung');

// --- Bei Riss/Bruch/Vorfall der Hinweis auf die ärztliche Freigabe ---
await page.evaluate(() => localStorage.setItem('workout.state.v1',
  JSON.stringify({ injuries: ['kreuzband'], tab: 'injuries' })));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const frei = await page.locator('.card', { hasText: 'Was jetzt gut tut' }).textContent();
check(frei.includes('ärztlicher Freigabe'), 'Kreuzbandriss: Hinweis auf die Freigabe');

// zurück auf den Ausgangszustand für die folgenden Prüfungen
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('workout.state.v1', '{"greeted":true}'); });
await page.reload({ waitUntil: 'networkidle' });
await zuVerletzt();
await page.waitForTimeout(300);

// --- Anhaken wirkt auf den Plan ---
const vorher = await page.evaluate(async () => (await import('./js/data.js')).PLAN[0].ex.map((x) => x.id));
await page.locator('.inj-card', { hasText: 'Handgelenksüberlastung' }).locator('.toggle').click();
await page.waitForTimeout(300);
check(await page.locator('.inj-table tbody tr').count() > 0, 'Auswirkungen je Muskelgruppe werden gezeigt');
const gespeichert = await page.evaluate(() => JSON.parse(localStorage.getItem('workout.state.v1')).injuries);
check(gespeichert.includes('handgelenk-reizung'), 'Auswahl ist gespeichert');

// --- Übersteht das Neuladen (gilt für kommende Trainings) ---
// Die App bleibt beim Neuladen im Tab; fürs Training zurück aufs Dashboard und
// von dort in die Übungsliste. Auf der Startansicht steht der Hinweis bewusst
// nicht mehr: *„Hier beim Dashboard soll man nicht scrollen können sondern
// alles soll direkt aufm Bildschirm angezeigt werden."* Er steht dort, wo die
// Übungen stehen, die er betrifft.
await page.reload({ waitUntil: 'networkidle' });
await page.locator('.tab[data-tab="dashboard"]').click();
await page.waitForTimeout(200);
check(await page.locator('.injury-note').count() === 0,
  'die Startansicht bleibt frei – eine Bildschirmseite, ohne Scrollen');
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(300);
check(await page.locator('.injury-note').count() === 1, 'Hinweis steht bei den Übungen');
const note = (await page.locator('.injury-note').textContent()).replace(/\s+/g, ' ');
console.log('     Hinweis:', note.trim().slice(0, 120));
check(note.includes('Handgelenk'), 'Hinweis nennt die Beschwerde');

// --- Gesperrte Übung taucht nirgends mehr auf ---
// Die Liste steht schon offen – der Hinweis oben wurde dort geprüft.
const namen = await page.locator('.ex-name').allTextContents();
console.log('     heute:', namen.join(' | '));
const gesperrt = await page.evaluate(async () => {
  const { PLAN, EXERCISES } = await import('./js/data.js');
  const { blocked } = await import('./js/injuries.js');
  const b = blocked(['handgelenk-reizung']);
  const byId = new Map(EXERCISES.map((e) => [e.id, e]));
  return PLAN[0].ex.filter((x) => b.has(x.id)).map((x) => byId.get(x.id).db.name);
});
console.log('     gesperrt am Tag 1:', gesperrt.join(' | ') || '–');
check(gesperrt.every((n) => !namen.includes(n)), 'gesperrte Übungen fehlen in der Liste');

// --- Wechselwirkung: Ersatz durch zweite Beschwerde blockiert ---
await page.evaluate(() => {
  localStorage.setItem('workout.state.v1', JSON.stringify({
    injuries: ['schulter-impingement', 'ac-gelenk'],
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await zuVerletzt();
await page.waitForTimeout(300);
const warn = await page.locator('.inj-warn').count();
console.log('     Wechselwirkungen:', (await page.locator('.inj-warn').allTextContents()).join(' // ').replace(/\s+/g, ' ').slice(0, 200));
check(warn > 0, `Wechselwirkung wird erkannt (${warn})`);
await page.screenshot({ path: `${SHOT}/97-injuries.png`, fullPage: false });

// --- Erholung geht vor Ersatz -----------------------------------------------
// Der Plan ist so gebaut, dass keine Muskelgruppe innerhalb von 48 Stunden
// zweimal direkt drankommt. Ein Tausch darf das nicht aushebeln: greift der
// Ersatz genau die Gruppe, die am Nachbartag schon dran ist, fällt die Übung
// ersatzlos weg. Geprüft wird an der Liste, die die App wirklich anzeigt.
const erholung = await page.evaluate(async () => {
  const { PLAN, EXERCISES, REST } = await import('./js/data.js');
  const inj = await import('./js/injuries.js');
  const byId = new Map(EXERCISES.map((e) => [e.id, e]));
  const dir = (id) => Object.entries(byId.get(id).db.shares)
    .filter(([, v]) => v >= REST.direct).map(([m]) => m);
  const dset = (items) => new Set(items.flatMap((it) => dir(it.id)));
  const tag = (iso) => new Date(iso + 'T00:00:00').getTime() / 86400000;

  const lauf = (act, mitRegel) => {
    const list = [];
    let ersatzlos = 0;
    let getauscht = 0;
    PLAN.forEach((w, i) => {
      let taboo = new Set();
      if (mitRegel) {
        const eng = (a, b) => a && b && Math.abs(tag(b.date) - tag(a.date)) < REST.days;
        const meide = new Set();
        if (eng(PLAN[i - 1], w)) dset(list[i - 1]).forEach((m) => meide.add(m));
        if (eng(w, PLAN[i + 1])) dset(PLAN[i + 1].ex).forEach((m) => meide.add(m));
        taboo = new Set(EXERCISES.filter((e) => dir(e.id).some((m) => meide.has(m))).map((e) => e.id));
      }
      const r = inj.applyInjuries(w.ex, act, taboo);
      list.push(r.items);
      ersatzlos += r.dropped.filter((d) => d.reason === 'rest').length;
      getauscht += r.swapped.length;
    });
    let verstoss = 0;
    for (let i = 0; i < PLAN.length - 1; i++) {
      if (tag(PLAN[i + 1].date) - tag(PLAN[i].date) >= REST.days) continue;
      const a = dset(list[i]);
      if ([...dset(list[i + 1])].some((m) => a.has(m))) verstoss++;
    }
    return { verstoss, ersatzlos, getauscht };
  };

  // Die Vorführbeschwerde wird gesucht, nicht gesetzt: Welcher Ersatz die
  // 48 Stunden bräche, hängt am Plan, und der wird neu gerechnet. Vorher stand
  // hier fest 'schulter-impingement' – nach einer Neurechnung brach der Ersatz
  // dort nichts mehr, und die Prüfung zeigte nur noch, dass nichts passiert.
  const demo = inj.INJURIES.map((i) => i.id).find((id) => lauf([id], false).verstoss > 0)
    || 'schulter-impingement';
  const out = { demo, schulter: { ohne: lauf([demo], false), mit: lauf([demo], true) }, alle: [] };
  for (const one of inj.INJURIES) out.alle.push([one.id, lauf([one.id], true).verstoss]);
  // Auch in Kombination darf nichts durchrutschen
  out.paare = [];
  const ids = inj.INJURIES.map((i) => i.id);
  for (let i = 0; i < ids.length; i += 3) {
    const paar = [ids[i], ids[(i + 7) % ids.length]];
    out.paare.push([paar.join('+'), lauf(paar, true).verstoss]);
  }
  return out;
});
console.log(`     ${erholung.demo} ohne Regel:`, JSON.stringify(erholung.schulter.ohne));
console.log(`     ${erholung.demo} mit Regel: `, JSON.stringify(erholung.schulter.mit));
check(erholung.schulter.ohne.verstoss > 0,
  `ohne die Regel bricht der Ersatz die 48 Stunden (${erholung.schulter.ohne.verstoss}×) – sonst prüft das hier nichts`);
check(erholung.schulter.mit.verstoss === 0, 'mit der Regel kein einziger Verstoß');
check(erholung.schulter.mit.getauscht > 0,
  `getauscht wird trotzdem, wo es geht (${erholung.schulter.mit.getauscht}×)`);
const kaputt = erholung.alle.filter(([, v]) => v > 0);
check(kaputt.length === 0, `keine einzelne Beschwerde bricht die Regel${
  kaputt.length ? ' – ' + JSON.stringify(kaputt) : ''}`);
const kaputt2 = erholung.paare.filter(([, v]) => v > 0);
check(kaputt2.length === 0, `auch in Kombination nicht (${erholung.paare.length} Paare geprüft)${
  kaputt2.length ? ' – ' + JSON.stringify(kaputt2) : ''}`);

// Und die App sagt auch, warum eine Übung ersatzlos wegfällt
await page.evaluate((id) => {
  const s = JSON.parse(localStorage.getItem('workout.state.v1'));
  s.injuries = [id];
  localStorage.setItem('workout.state.v1', JSON.stringify(s));
}, erholung.demo);
await page.reload({ waitUntil: 'networkidle' });
await zuVerletzt();
await page.waitForTimeout(300);
const txt = (await page.locator('.inj-summary').textContent()).replace(/\s+/g, ' ');
console.log('     Hinweis:', txt.match(/Davon [^.]*\./)?.[0] || '(keiner)');
check(/ohne Ersatz, weil/.test(txt), 'der Tab nennt den Grund für den ersatzlosen Wegfall');

// --- Alle Haken entfernen ---
await page.locator('[data-act="clear-injuries"]').click();
await page.waitForTimeout(300);
const leer = await page.evaluate(() => JSON.parse(localStorage.getItem('workout.state.v1')).injuries);
check(leer.length === 0, 'alle Haken entfernbar');
const wieder = await page.evaluate(async () => (await import('./js/data.js')).PLAN[0].ex.map((x) => x.id));
check(JSON.stringify(wieder) === JSON.stringify(vorher), 'Plan ist danach wieder der alte');

// --- Ein Haken meldet sich beim Store ---
// Auf die Meldung hören der Kalender (die Vorschau rechnet neu) und die
// Sicherung. Bis zum Gegenlesen von v246 schrieben toggleInjury() und
// clearInjuries() still: Nach einer Beschwerde in der Pause ging die Vorschau
// von davor an Google, und die Sicherung erfuhr von der Beschwerde nichts.
const meldungen = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const je = [];
  let n = 0;
  const weg = store.subscribe(() => { n += 1; });
  store.toggleInjury('tennisarm', true);
  je.push(n);
  store.toggleInjury('tennisarm', false);
  je.push(n - je[0]);
  store.toggleInjury('tennisarm', true);
  const vorLeeren = n;
  store.clearInjuries();
  je.push(n - vorLeeren);
  weg();
  return { je, uebrig: store.getState().injuries.length };
});
check(meldungen.je.every((x) => x === 1) && meldungen.uebrig === 0,
  `anhaken, abwählen, alle entfernen: je eine Meldung an den Store (${meldungen.je.join(', ')})`);

// --- Geschwister-Übungen: keine halben Sperren ---------------------------
// Der Anlass: Split Squat, Schulterdrücken, Kreuzheben und hängendes Knieheben
// kamen später dazu und standen in keiner einzigen Sperre. Wer einen
// Kreuzbandriss angehakt hatte, bekam die Kniebeuge aus dem Plan – und den
// Split Squat weiter angezeigt. Diese Prüfung findet so etwas beim nächsten
// Mal von allein.
const geschwister = {
  Kniebeuge: ['goblet-squat', 'fersenerhoehter-goblet-squat', 'split-squat'],
  Hueftstreck: ['hip-thrust', 'rumaenisches-kreuzheben'],
  // Das Seitheben mit Flaschen gehört dazu: Es ist dieselbe Bewegung mit einer
  // Wasserflasche statt Band oder Hantel. Wessen Schulter beim Heben klemmt,
  // dem klemmt sie auch mit 1,5 Kilo.
  Ueberkopf: ['sitzendes-seitheben', 'band-seitheben', 'flaschen-seitheben',
    'sitzendes-flaschen-seitheben', 'sitzendes-schulterdruecken'],
  // Waagerechtes Ziehen: Wessen Ellenbogen oder Schulter beim Rudern streikt,
  // dem hilft es nicht, dass der Widerstand aus einem Rucksack statt aus einem
  // Band kommt.
  Rudern: ['einarmiges-kh-rudern', 'rucksack-rudern'],
  // Dasselbe für die Curls: SZ-Stange, Rucksack oder Kurzhanteln ändert am
  // Ellenbogen nichts – gezogen wird über den Griff, und der ist überall einer.
  Curl: ['sz-curls', 'rucksack-curls', 'hammer-curls'],
  Haengen: ['chin-ups', 'pull-ups', 'haengendes-knieheben'],
  HintereSchulter: ['reverse-fly', 'band-pull-apart'],
  Druecken: ['gewichtete-liegestuetze', 'fuesse-erhoehte-liegestuetze', 'floor-press'],
};
// Begründete Ausnahmen – jede steht so auch im Katalog:
//   Floor Press stoppt am Boden und lässt das Handgelenk gerade,
//   der fersenerhöhte Squat beugt das Knie mehr und das Sprunggelenk weniger,
//   der Pull-Apart steht aufrecht und belastet weder Hals- noch Lendenwirbel.
//   Bei den beiden Rückenbeschwerden trennt die Hüftstreck-Familie sich genau
//   dort, worauf es ankommt: Das Kreuzheben ist eine belastete Beugung der
//   Wirbelsäule, der Hip Thrust hält sie gerade – er ist die "gestützte
//   Hüftstreckung", die der Eintrag selbst als gut verträglich beschreibt, und
//   steht in beiden Fällen als Ersatz für die gesperrten Übungen da.
const erlaubt = new Set([
  'schulter-impingement|Druecken', 'ellenbogen-bursitis|Druecken',
  'handgelenk-reizung|Druecken', 'hws-bandscheibe|HintereSchulter',
  'lws-bandscheibe|HintereSchulter', 'laeuferknie|Kniebeuge', 'sprunggelenk|Kniebeuge',
  'lws-bandscheibe|Hueftstreck', 'hexenschuss|Hueftstreck',
  // Derselbe Schnitt beim überlasteten Strecker: Das Kreuzheben hält den Rumpf
  // als Hebel gegen die Last, der Hip Thrust legt den Rücken auf den Boden. Er
  // ist dort der benannte Ersatz für beide Kreuzheben, nicht ein vergessener
  // Eintrag.
  'rueckenstrecker|Hueftstreck',
  // Und bei der Handgelenksüberlastung trennt die Curl-Familie sich genau an
  // dem, worum es geht. Gemeldet war: „SZ curls tun echt in den unterarmen iwie
  // weh. Ich spür den Knochen iwie ganz stark oder so." Die Ursache ist der fest
  // aufgedrehte Unterarm – an der Stange koppelt eine Hand die andere, am
  // Rucksackgriff liegen beide Handflächen nach oben. Beide fallen deshalb weg.
  // Der Hammercurl fällt nicht weg, er ist der Ausweg: Handflächen zueinander,
  // jeder Unterarm in seiner Mittelstellung. Ihn hier mitzusperren hieße, die
  // Lösung mit dem Problem zu verbieten.
  'handgelenk-reizung|Curl',
]);
const halbe = await page.evaluate(async (arg) => {
  const { INJURIES } = await import('./js/injuries.js');
  const out = [];
  INJURIES.forEach((inj) => {
    Object.entries(arg.geschwister).forEach(([name, gruppe]) => {
      const da = gruppe.filter((x) => inj.avoid.includes(x));
      const fehlt = gruppe.filter((x) => !inj.avoid.includes(x));
      if (da.length && fehlt.length && !arg.erlaubt.includes(`${inj.id}|${name}`)) {
        out.push(`${inj.id}: ${name} – ${fehlt.join(', ')} fehlt`);
      }
    });
  });
  return out;
}, { geschwister, erlaubt: [...erlaubt] });
check(halbe.length === 0, `keine halb gesperrte Übungsfamilie${halbe.length ? ':\n     ' + halbe.join('\n     ') : ''}`);

// Jede Übung des Plans muss überhaupt jemandem bekannt sein: eine Übung, die in
// keiner Sperre und in keinem Tausch vorkommt, ist beim Ergänzen vergessen worden.
const unbekannt = await page.evaluate(async () => {
  const { INJURIES } = await import('./js/injuries.js');
  const { EXERCISES } = await import('./js/data.js');
  const genannt = new Set();
  INJURIES.forEach((i) => {
    i.avoid.forEach((x) => genannt.add(x));
    Object.entries(i.swap || {}).forEach(([a, b]) => { genannt.add(a); genannt.add(b); });
  });
  return EXERCISES.map((e) => e.id).filter((id) => !genannt.has(id));
});
check(unbekannt.length === 0, `jede Übung kommt im Katalog vor${unbekannt.length ? ' – fehlt: ' + unbekannt.join(', ') : ''}`);

// --- Ein Tausch auf eine im Modus gesperrte Übung ist kein Tausch -----------
// Handgelenkbruch mit Hanteln: Goblet Squat → Hip Thrust, und der Hip Thrust
// ist mit Hanteln selbst gesperrt (avoidDb). Die Notiz sagte beides
// nebeneinander, „Goblet Squat → Hip Thrust" und „Hip Thrust fällt aus", und
// die Übersicht zählte die Goblet-Sätze als getauscht. Geprüft wird das
// Muster allgemein: jede Beschwerde einzeln und jedes Paar, bei dem die eine
// auf etwas tauscht, das die andere nur in einem Modus sperrt – in beiden
// Modi, an jeder Einheit.
const kette = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { INJURIES, gesperrt } = await import('./js/injuries.js');
  const { PLAN } = await import('./js/data.js');
  const { injuryNotes } = await import('./js/plan.js');
  const faelle = INJURIES.map((i) => [i.id]);
  INJURIES.forEach((a) => Object.values(a.swap || {}).forEach((ziel) => INJURIES.forEach((b) => {
    if (b !== a && [...(b.avoidDb || []), ...(b.avoidBw || [])].includes(ziel)) faelle.push([a.id, b.id]);
  })));
  const fehler = [];
  let geprueft = 0;
  for (const act of faelle) {
    store.setSetting('injuries', act);
    for (const m of ['db', 'bw']) {
      const zu = gesperrt(act, m);
      PLAN.forEach((w) => {
        const r = injuryNotes(w.n, m);
        geprueft += 1;
        const weg = new Set(r.dropped.map((d) => d.id));
        r.swapped.filter((s) => zu.has(s.to) || weg.has(s.to))
          .forEach((s) => fehler.push(`${act.join('+')} ${m} W${w.n}: ${s.from}→${s.to}`));
      });
    }
  }
  // Der Fall aus dem Fund, in Worten: im Hantel-Modus fällt der Goblet Squat
  // weg, er wird nicht getauscht.
  store.setSetting('injuries', ['handgelenk-bruch']);
  const w = PLAN.find((x) => x.ex.some((e) => e.id === 'goblet-squat'));
  const r = w ? injuryNotes(w.n, 'db') : { dropped: [], swapped: [] };
  return {
    fehler: [...new Set(fehler)], geprueft, n: w && w.n,
    weg: r.dropped.map((d) => `${d.id}:${d.sets}`), tausch: r.swapped.map((s) => `${s.from}→${s.to}`),
  };
});
console.log(`     ${kette.geprueft} Notizen geprüft; Handgelenkbruch W${kette.n} mit Hanteln: weg ${kette.weg.join(' ')} · getauscht ${kette.tausch.join(' ') || '–'}`);
check(kette.fehler.length === 0,
  `kein Tausch auf eine im Modus gesperrte Übung${kette.fehler.length ? ' – ' + kette.fehler.slice(0, 6).join(' | ') + (kette.fehler.length > 6 ? ` … (${kette.fehler.length})` : '') : ''}`);
check(kette.weg.some((x) => x.startsWith('goblet-squat:')) && !kette.tausch.some((x) => x.startsWith('goblet-squat→')),
  'Handgelenkbruch mit Hanteln: der Goblet Squat fällt aus, statt „→ Hip Thrust" zu heißen');

// Und die Übersicht unter Beschwerden sagt dasselbe.
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setMode('db');
  store.setSetting('injuries', ['handgelenk-bruch']);
});
await zuVerletzt();
await page.waitForTimeout(300);
const uebersicht = (await page.locator('.inj-summary').textContent()).replace(/\s+/g, ' ');
const getauscht = (uebersicht.match(/Getauscht:(.*?)(Fällt ersatzlos weg:|$)/) || [])[1] || '';
const ersatzlos = (uebersicht.match(/Fällt ersatzlos weg:(.*?)(Davon|Alle Haken|$)/) || [])[1] || '';
check(!/Hip Thrust/.test(getauscht) && /Goblet Squat/.test(ersatzlos),
  `die Übersicht zählt den Goblet Squat als weggefallen, nicht als getauscht (getauscht:${getauscht.slice(0, 80) || ' –'})`);
await page.locator('[data-act="clear-injuries"]').click();
await page.waitForTimeout(200);

// --- Haltung und Plattfuß (v266): ins Training eingebaut, Plan unangetastet ---
// *„Ich wil aufkeinenfall nen extra modus "Stabilität" oder so. Es soll da mit
// eingebaut sein"* – und die Übungen sind *„fein mathematisch ausgewählt"*.
// Also: keine Sperre, kein Tausch, in keinem Plan und keinem Modus; die
// Zusatzübungen stehen hinter der letzten Übung jedes Trainings.
const neu = ['haltung', 'plattfuss'];
const unberuehrt = await page.evaluate(async (ids) => {
  const { INJURIES, applyInjuries, gesperrt } = await import('./js/injuries.js');
  const { PLANS } = await import('./js/data.js');
  const da = ids.filter((id) => INJURIES.some((i) => i.id === id));
  let einheiten = 0;
  let anders = 0;
  Object.values(PLANS).forEach((p) => p.plan.forEach((w) => {
    einheiten += 1;
    const r = applyInjuries(w.ex, da);
    if (JSON.stringify(r.items) !== JSON.stringify(w.ex) || r.dropped.length || r.swapped.length) anders += 1;
  }));
  return { da, einheiten, anders, db: gesperrt(da, 'db').size, bw: gesperrt(da, 'bw').size };
}, neu);
check(unberuehrt.da.length === 2, `Haltung und Plattfuß stehen zur Auswahl (${unberuehrt.da.join(', ') || 'keins'})`);
check(unberuehrt.db === 0 && unberuehrt.bw === 0, 'sie sperren in keinem Modus eine Übung');
check(unberuehrt.einheiten > 300 && unberuehrt.anders === 0,
  `alle ${unberuehrt.einheiten} Einheiten aller Pläne bleiben, wie sie sind (${unberuehrt.anders} anders)`);

await page.evaluate(async (ids) => {
  const store = await import('./js/store.js');
  store.setMode('db');
  store.setSetting('injuries', ids);
}, neu);
await zuVerletzt();
await page.waitForTimeout(300);
const sumNeu = (await page.locator('.inj-summary').textContent()).replace(/\s+/g, ' ');
check(/Am Plan ändert sich nichts/.test(sumNeu), 'die Übersicht sagt: am Plan ändert sich nichts');
await page.locator('.inj-card', { hasText: 'Haltung beim Stehen' }).locator('.inj-head').click();
await page.waitForTimeout(200);
const karteNeu = (await page.locator('.inj-card', { hasText: 'Haltung beim Stehen' }).textContent()).replace(/\s+/g, ' ');
check(/Sperrt keine Übung/.test(karteNeu) && !/die Übungen fallen weg/.test(karteNeu),
  'die Karte sagt „sperrt keine Übung“ statt „die Übungen fallen weg“');
// v270: *„wir wollens voll integrieren"*, *„ohne Verluste an irgendeiner Stelle
// in unsere bestehenden Übungen"*. Kein Block „Zum Schluss“ mehr, keine
// Zusatzübung – dafür eine Zeile in den Übungen, die es betrifft.
check(/Im Training eingebaut/.test(karteNeu) && /Rudern|Chin-ups|Face Pull/.test(karteNeu),
  'die Karte zeigt, in welchen Übungen es eingebaut ist');
// v283: *„hab dass gefühl eigentlich null körperspannung zu haben"* – „Okay dann
// bau Dead Bug ein". Der Plan rollt den Bauch nur ein; Stillhalten lässt sich in
// keinen Satz einbauen. Also eine Zusatzübung, leicht dosiert.
check(/Was gut tut/.test(karteNeu) && /Dead Bug/.test(karteNeu) && /2 × 8 je Seite/.test(karteNeu)
  && !/3 × 8/.test(karteNeu) && !/ohne eine Minute extra/.test(karteNeu),
  `bei Haltung steht Dead Bug unter „Was gut tut“, 2 × 8 je Seite, und nicht mehr „ohne eine Minute extra“ (${karteNeu.slice(-260)})`);
check(!/betrifft keine Übung im Plan/.test(karteNeu), 'und steht nicht mehr als „betrifft keine Übung im Plan“ da');
check(/Dafür steht in \d+ Übungen, worauf du/.test(sumNeu), `die Übersicht nennt die Zahl der Übungen mit Hinweis (${sumNeu.slice(0, 160)})`);
const pflegeNeu = await page.locator('.inj-card.on .inj-care .care .care-name').allTextContents();
check(pflegeNeu.length === 1 && pflegeNeu[0] === 'Dead Bug',
  `unter den angehakten Einträgen genau eine Zusatzübung: Dead Bug (${pflegeNeu.join(', ') || 'keine'})`);

await page.locator('.tab[data-tab="dashboard"]').click();
await page.waitForTimeout(200);
await page.locator('[data-act="show-list"]').first().click();
await page.waitForTimeout(300);
const block = page.locator('.care-block');
check(await block.count() === 1, 'hinter der letzten Übung ein Block „Zum Schluss“ (v283)');
const blockText = (await block.textContent()).replace(/\s+/g, ' ');
check(/Zum Schluss · Haltung beim Stehen/.test(blockText) && !/Beschwerden/.test(blockText),
  `er heißt nach dem Grund, nicht „Beschwerden“ (${blockText.slice(0, 80)})`);
const zeilenBlock = await block.locator('.care-name').allTextContents();
check(zeilenBlock.length === 1 && zeilenBlock[0] === 'Dead Bug' && /2 × 8 je Seite/.test(blockText)
  && /Luft an/.test(blockText),
  `darin nur Dead Bug, 2 × 8 je Seite, mit dem Hinweis, wann der Satz vorbei ist (${zeilenBlock.join(', ')})`);
await block.locator('[data-act="toggle-care"]').click();
await page.waitForTimeout(200);
check(/1 von 1 erledigt/.test((await page.locator('.care-block').textContent()).replace(/\s+/g, ' ')),
  'abhaken geht, ohne dass ein Satz dazukommt');
const dosis = await page.evaluate(async () => {
  const { careFor } = await import('./js/injuries.js');
  const db = (ids) => careFor(ids).filter((c) => c.key === 'deadBug').map((c) => c.dose);
  return { allein: db(['haltung']), vor: db(['haltung', 'rueckenstrecker']), nach: db(['rueckenstrecker', 'haltung']) };
});
check(dosis.allein.join() === '2 × 8 je Seite', `Haltung allein: 2 × 8 je Seite (${dosis.allein})`);
check(dosis.vor.join() === '3 × 8 je Seite' && dosis.nach.join() === '3 × 8 je Seite',
  `mit dem Rückenstrecker zusammen einmal Dead Bug in voller Dosis, egal in welcher Reihenfolge (${dosis.vor} / ${dosis.nach})`);
const erwartet = await page.evaluate(async () => {
  const { formHinweise } = await import('./js/injuries.js');
  const { injuryById } = await import('./js/injuries.js');
  const ids = [...new Set([...document.querySelectorAll('[data-ex]')].map((el) => el.dataset.ex))];
  const mit = ids.filter((id) => formHinweise(['haltung', 'plattfuss'], id).length);
  return { ids, mit, n: mit.reduce((a, id) => a + formHinweise(['haltung', 'plattfuss'], id).length, 0),
           alleDa: Object.keys({ ...injuryById('haltung').formCue, ...injuryById('plattfuss').formCue }).length };
});
const zeilen = (await page.locator('.form-hinweis').allTextContents()).map((t) => t.replace(/\s+/g, ' '));
console.log('     in den Übungen:', zeilen.map((z) => z.slice(0, 50)).join(' | '));
check(erwartet.mit.length > 0 && zeilen.length === erwartet.n,
  `jede betroffene Übung von heute trägt ihren Hinweis (${zeilen.length} von ${erwartet.n}, Übungen: ${erwartet.mit.join(', ')})`);
check(zeilen.every((z) => /^(Haltung|Plattfuß): /.test(z)), 'jede Zeile sagt, wofür sie da ist (Haltung / Plattfuß)');
const notizNeu = (await page.locator('.injury-note').textContent()).replace(/\s+/g, ' ');
check(/Heute fällt nichts weg/.test(notizNeu) && /Worauf du achtest, steht in der Übung/.test(notizNeu),
  'im Training: nichts fällt weg, die Hinweise stehen in den Übungen');
const katalog = await page.evaluate(async () => {
  const { INJURIES, CARE } = await import('./js/injuries.js');
  const { EX_BY_ID } = await import('./js/uebung.js');
  const fremd = INJURIES.flatMap((i) => Object.keys(i.formCue || {}).filter((x) => !EX_BY_ID.has(x)).map((x) => `${i.id}:${x}`));
  return { fremd, kurzerFuss: !!CARE.kurzerFuss, care: ['haltung', 'plattfuss'].map((id) => INJURIES.find((i) => i.id === id).care.length) };
});
check(!katalog.fremd.length, `jeder Hinweis hängt an einer Übung, die es gibt (${katalog.fremd.join(', ') || 'alle'})`);
check(!katalog.kurzerFuss && katalog.care[0] === 1 && katalog.care[1] === 0,
  `Haltung hat eine Zusatzübung (Dead Bug), Plattfuß keine (${katalog.care.join(', ')})`);

// v268: Die beiden Einträge sind dauerhaft angehakt – also an jedem Tag, an dem
// ein Termin (Padel) Übungen aus der Einheit nimmt. Bis v267 stand das dann
// unter den Beschwerden: „Rücksicht auf: Plattfuß … Heute deshalb: Goblet Squat
// fällt aus", unter Verletzt „Fällt ersatzlos weg" samt Kostentabelle. Der
// Termin hat seine eigene Karte; die Beschwerden haben damit nichts zu tun.
const padel = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  const { effDate, injuryNotes } = await import('./js/plan.js');
  const { directOf } = await import('./js/uebung.js');
  // Die Einheit, die die Liste gerade zeigt: Hat sie eine Beinübung, schont
  // der Termin die Beine, sonst den Oberkörper – so bleibt in beiden Fällen
  // etwas stehen und etwas fällt weg.
  const bein = new Set(['quads', 'hamstringsKnee', 'hamstringsHip', 'glutes', 'calves']);
  const da = [...document.querySelectorAll('[data-ex]')].map((el) => el.dataset.ex);
  const schont = da.some((id) => directOf(id).some((m) => bein.has(m))) ? 'beine' : 'oberkoerper';
  store.setSetting('termine', PLAN.map((w) => ({ datum: effDate(w), schont, name: 'Padel' })));
  return PLAN.reduce((a, w) => a + injuryNotes(w.n, 'db').dropped.filter((d) => d.reason === 'termin').length, 0);
});
check(padel > 0, `Voraussetzung: der Termin nimmt Übungen heraus (${padel})`);
// Neu zeichnen lassen: Der Speicher allein löst das nicht aus.
await page.locator('.tab[data-tab="settings"]').click();
await page.locator('.tab[data-tab="dashboard"]').click();
await page.waitForTimeout(300);
const karten = (await page.locator('.injury-note').allTextContents()).map((t) => t.replace(/\s+/g, ' '));
const wegenTermin = karten.find((t) => /📅/.test(t)) || '';
const wegenKoerper = karten.find((t) => /🩹/.test(t)) || '';
check(/Padel/.test(wegenTermin) && /fällt deshalb weg/.test(wegenTermin), 'der Termin nennt auf seiner Karte, was heute wegfällt');
check(/Heute fällt nichts weg/.test(wegenKoerper) && !/fällt aus/.test(wegenKoerper),
  'die Beschwerden-Karte bleibt bei „Heute fällt nichts weg“ – der Termin ist nicht ihr Grund');
await zuVerletzt();
await page.waitForTimeout(300);
const sumPadel = (await page.locator('.inj-summary').textContent()).replace(/\s+/g, ' ');
check(/Am Plan ändert sich nichts/.test(sumPadel) && !/Fällt ersatzlos weg/.test(sumPadel),
  'unter Verletzt: am Plan ändert sich nichts, auch mit dem Termin');
check(await page.locator('.inj-table').count() === 0, 'und keine Kostentabelle für das, was der Termin herausnimmt');
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('termine', []);
});
// v267, Tobis Screenshot: „Am Plan ändert sich nichts" – und darunter „Was das
// pro Woche kostet: Waden 6,0 → 5,7 (−0,3)". Die Tabelle verglich den Plan mit
// den Einheiten von heute, und eine schon trainierte Einheit aus dem Plan davor
// sieht anders aus. Nachgestellt: Einheit 1 festgeschrieben auf eine Übung mit
// einem Satz. Kostet nichts, also keine Tabelle.
const fest = await page.evaluate(async () => {
  const store = await import('./js/store.js');
  const { PLAN } = await import('./js/data.js');
  store.startSession(1);
  const erst = PLAN[0].ex[0];
  store.festschreiben({ 1: [{ id: erst.id, sets: 1, bwSets: 1 }] });
  const { exOf } = await import('./js/plan.js');
  return { anders: JSON.stringify(exOf(PLAN[0], 'db')) !== JSON.stringify(PLAN[0].ex), id: erst.id };
});
check(fest.anders, `Voraussetzung: Einheit 1 sieht anders aus als im Plan (${fest.id} mit einem Satz)`);
await zuVerletzt();
await page.waitForTimeout(300);
check(await page.locator('.inj-table').count() === 0,
  'Haltung und Plattfuß kosten nichts: keine Tabelle „Was das pro Woche kostet“, auch nicht mit einer festgeschriebenen Einheit');
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('injuries', ['rueckenstrecker']);
});
await zuVerletzt();
await page.waitForTimeout(300);
const mitSperre = await page.evaluate(async () => {
  const { weeklyImpact } = await import('./js/injuries.js');
  const { injuryNotes, exOf, PLAN_WEEKS } = await import('./js/plan.js');
  const { PLAN } = await import('./js/data.js');
  const { EX_BY_ID } = await import('./js/uebung.js');
  const notes = PLAN.map((w) => injuryNotes(w.n, 'db'));
  const imp = weeklyImpact(PLAN.map((w) => exOf(w, 'db')), notes, EX_BY_ID, 'db', PLAN_WEEKS);
  const m = Object.keys(imp).sort((a, b) => (imp[a].after - imp[a].before) - (imp[b].after - imp[b].before))[0];
  return { m, diff: imp[m].after - imp[m].before };
});
check(mitSperre.diff < -0.5, `eine echte Sperre kostet weiter (unterer Rücken: ${mitSperre.m} ${mitSperre.diff.toFixed(2)} Sätze die Woche)`);
check(await page.locator('.inj-table tbody tr').count() > 0, 'und dann steht die Tabelle da');
await page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.setSetting('injuries', []);
  store.verwirfEinheit(1);
});

const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
check(overflow === 0, `kein horizontaler Überlauf (${overflow}px)`);

console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
console.log('ERRORS:', errs.length ? errs : 'none');
await browser.close();

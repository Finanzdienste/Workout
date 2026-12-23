/*
 * Büro + Zuhause: jede Woche so gelegt, dass wenig für abends bleibt (v297).
 *
 *     „Kann man nicht den ganzen Plan generell so umstellen dass möglichst
 *      viele Übungen im Büro machen Kann und die Übungen die nicht im Büro
 *      gehen möglichst aufs Wochenende schieben?"
 *     „Du vergisst irgendwie immer, dass wir mehrere Ziele haben nach denen
 *      wir optimieren. […] Über allem steht möglichst großer Muskelaufbau."
 *     „Mach 1 aber wenn du irgendwie nen weg findest, es schlauer zu machen,
 *      mach es"
 *
 * Bis v296 stand in jeder Einheit wenigstens eine Übung, die zu Hause bleibt:
 * drei Abende je Woche. Jetzt liegen je Plan fünf fertige Verteilungen bei
 * (`lagen` in js/data.js, gerechnet vom Generator hinter allem, was den
 * Muskelaufbau trägt), und die App nimmt je Woche die, die an den echten
 * Terminen am besten liegt (js/lage.js).
 *
 * Geprüft wird:
 *
 *    1. Ohne die Wahl ändert sich nichts: In allen vier Plänen, mit und ohne
 *       Hanteln, steht jede Einheit da wie in tools/plan*.json, und ein
 *       Training schreibt keinen Vermerk.
 *    2. Mit der Wahl, im Takt, alle vier Pläne: jede Woche dieselben Übungen
 *       mit denselben Sätzen; keine Gruppe innerhalb von 48 Stunden zweimal
 *       direkt (geteilt und ganz mit Hanteln); keine pausiert länger als ihr
 *       größter Abstand im Plan; je Gruppe und Woche mindestens so viele
 *       Termine – und deutlich weniger Abende zu Hause.
 *    3. Die Wochentage wandern (Cut, um 1 bis 6 Tage verschoben): dasselbe,
 *       in jeder Lage.
 *    4. Ein Feiertag zählt nicht als Tag im Büro.
 *    5. Eine angefangene Woche behält ihre Übungen – über die Bedienung, ohne
 *       Netz: Der erste Satz schreibt den Vermerk, die Liste bleibt, und
 *       zurückgenommen ist er wieder weg.
 *    6. Fällt mittendrin ein Tag aus, tauschen die restlichen Einheiten – nie
 *       so, dass eine Gruppe zu früh wieder drankommt, und die Woche hat am
 *       Ende genau ihre Übungen.
 *    7. Tag für Tag durch den ganzen Plan mit Ausfällen: nie 48 Stunden
 *       verletzt, jede Woche vollständig, nicht mehr Abstand als der Plan
 *       unter denselben Ausfällen – und weniger Abende.
 *    8. Ein reiner Büro-Tag: Der letzte Satz im Büro schließt den Tag ab, und
 *       auf dem Handy steht für ihn kein Termin – erst ab 16 Uhr, wenn im
 *       Büro nichts gemacht wurde.
 *    9. Altbestand und zweites Gerät: Eine Woche, die vor v297 angefangen
 *       wurde, bleibt beim Plan; ein verwaister Vermerk gilt nicht; zwei
 *       Vermerke, die sich widersprechen, bringen nichts durcheinander.
 *   10. „Fortgeschritten" (vier statt drei Sätze): je Woche und Übung dieselbe
 *       Satzzahl wie ohne die Wahl.
 *   11. Mehr → Womit trainierst du: die Zeile zur Woche.
 *   12. Neue Verteilungen in einem Update (v300): Eine Woche, die unter einer
 *       früheren angefangen wurde, läuft unter ihr zu Ende – jede Übung genau
 *       einmal –, und die nächste nimmt die neue.
 *   13. „einbeiniges Wadenheben mit gebeugtem Knie ist im Büro irgendwie
 *       komisch ohne Gewicht" (v300): Es steht zu Hause, mit Grund und
 *       Hantel; das mit gestrecktem Knie bleibt im Büro.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { ROOT, URL } from './umgebung.mjs';
import { naechsterSatz } from './saetze.mjs';

const browser = await chromium.launch();
const errs = [];
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

const PLAENE = { standard: 'plan.json', bbp: 'plan-bbp.json', cut: 'plan-cut.json', oberkoerper: 'plan-oberkoerper.json' };
const roh = (fokus) => JSON.parse(readFileSync(path.join(ROOT, 'tools', PLAENE[fokus]), 'utf8')).plan;
const START = '2026-08-24';                       // der erste Plantag, ein Montag
const plusTage = (iso, d) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const wt = (iso) => WT[new Date(`${iso}T12:00:00Z`).getUTCDay()];

/** Frischer Zustand = neuer Kontext (siehe CLAUDE.md, „Tests"), die Uhr gestellt. */
async function frisch(stand, wann = `${START}T09:00:00`) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
  await page.clock.setFixedTime(new Date(wann));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate((s) => localStorage.setItem('workout.state.v1', JSON.stringify(s)), {
    greeted: true, name: 'T', level: 'geuebt', shift: 0, log: {}, focus: 'cut', mode: 'db', ...stand,
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  return { ctx, page };
}
/**
 * Der Stand, wie die App ihn gerade hält. Nicht aus localStorage: Geschrieben
 * wird 120 ms nach der letzten Änderung (persist() in js/store.js), und wer
 * Tag für Tag durch den Plan geht, liest dort den Stand von vor dem Lauf.
 */
const zustand = (page) => page.evaluate(async () => {
  const store = await import('./js/store.js');
  store.flush();
  return JSON.parse(JSON.stringify(store.getState()));
});

/**
 * Der Plan, wie er jetzt dasteht, gemessen: je Einheit Tag und Übungen, dazu
 * auf beiden Wegen (geteilt: im Büro ohne Hanteln; ganz mit Hanteln) die
 * Verstöße gegen 48 Stunden, die Tage über dem größten Abstand im Plan, der
 * größte Abstand je Gruppe und die Termine je Gruppe und Woche. `nurGemacht`
 * nimmt nur Einheiten, die einen Tag tragen.
 */
const bild = (page, nurGemacht = false) => page.evaluate(async (gemacht) => {
  const { PLAN, FOCUS, REST } = await import('./js/data.js');
  const { effDate } = await import('./js/plan.js');
  const { bueroTag, bueroTauglich } = await import('./js/buero.js');
  const { EX_BY_ID } = await import('./js/uebung.js');
  const store = await import('./js/store.js');
  const direkt = (id, f) => { const a = (EX_BY_ID.get(id)[f] || {}).shares || {}; return Object.keys(a).filter((g) => a[g] >= REST.direct); };
  const tage = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 864e5);
  const log = store.getState().log;
  const alle = PLAN.map((w, i) => ({ n: w.n, i, tag: effDate(w), da: !!(log[w.n] && log[w.n].startedOn), ex: w.ex.map((x) => [x.id, x.sets, x.bwSets]) }));
  const einheiten = gemacht ? alle.filter((u) => u.da) : alle;
  const weg = (geteilt) => {
    let eng = 0; let ueber = 0; const zuletzt = new Map(); let davor = null; const abstand = {}; const termine = [];
    einheiten.forEach((u) => {
      const imBuero = geteilt && bueroTag(u.tag);
      const dir = new Set();
      u.ex.forEach(([id]) => direkt(id, imBuero && bueroTauglich(id) ? 'bw' : 'db').forEach((g) => dir.add(g)));
      if (davor && tage(davor.tag, u.tag) < REST.days) dir.forEach((g) => { if (davor.dir.has(g)) eng += 1; });
      const k = Math.floor(u.i / 4);
      termine[k] = termine[k] || {};
      dir.forEach((g) => {
        termine[k][g] = (termine[k][g] || 0) + 1;
        const l = zuletzt.get(g);
        if (l) { const ab = tage(l, u.tag); abstand[g] = Math.max(abstand[g] || 0, ab); ueber += Math.max(0, ab - ((FOCUS.abstand || {})[g] ?? 99)); }
        zuletzt.set(g, u.tag);
      });
      davor = { tag: u.tag, dir };
    });
    return { eng, ueber, abstand, termine };
  };
  let abende = 0; let daheim = 0;
  const jeEinheit = einheiten.map((u) => {
    const heim = u.ex.filter(([id]) => !bueroTauglich(id)).length;
    const buero = bueroTag(u.tag);
    if (buero && heim) { abende += 1; daheim += heim; }
    return { n: u.n, tag: u.tag, buero, heim, ex: u.ex };
  });
  return { einheiten: jeEinheit, abende, daheim, wochen: einheiten.length / 4, hanteln: weg(false), geteilt: weg(true), abstand: FOCUS.abstand || null };
}, nurGemacht);

/**
 * Der Inhalt jeder Woche: Übung mit ihren Sätzen (mit Hanteln), sortiert – so
 * vergleicht man zwei Verteilungen. Die Satzzahl ohne Hanteln gehört nicht
 * dazu: Die verteilt der Generator je Lage neu auf die Auftritte, damit die
 * Wochenziele auch ohne Hanteln getroffen werden (bw_verteilen()).
 */
const inhalt = (einheiten) => Array.from({ length: Math.floor(einheiten.length / 4) }, (_, k) => einheiten
  .slice(k * 4, k * 4 + 4).flatMap((u) => u.ex.map((x) => `${x[0]}:${x[1]}`)).sort().join(' '));
const inhaltRoh = (plan) => inhalt(plan.map((w) => ({ ex: w.ex.map((x) => [x.id, x.sets, x.bwSets ?? x.sets]) })));
/** Die Verteilung jeder Woche als kurzer Name – 'b' ist der Plan selbst. Vor v297 gibt es das Modul nicht: dann überall 'b'. */
const lagen = (page) => page.evaluate(async () => {
  try {
    const { wochenLagen } = await import('./js/lage.js');
    return wochenLagen().map((z) => (z.platz.every((p, j) => p === j) ? z.lage : `${z.lage}[${z.platz.join('')}]`));
  } catch {
    return new Array(21).fill('b');
  }
});
/** Was die Messung an den beiden Wegen zusammen ergibt. */
const eng = (b) => b.hanteln.eng + b.geteilt.eng;
const termineMindestens = (neu, alt) => alt.every((woche, k) => Object.entries(woche).every(([g, zahl]) => ((neu[k] || {})[g] || 0) >= zahl));
const abstandHoechstens = (neu, alt) => Object.entries(neu).every(([g, d]) => d <= (alt[g] ?? d));

/**
 * Einen Tag in der App: die Uhr stellen, nachrücken wie beim Start, und –
 * wenn die nächste offene Einheit heute dran ist und nicht ausfällt – sie ganz
 * abhaken. Gibt ihre Nummer zurück, 0 für „heute nichts", -1 für „Plan durch".
 */
async function tag(page, iso, { ausfall = false, stunde = '09' } = {}) {
  await page.clock.setFixedTime(new Date(`${iso}T${stunde}:00:00`));
  return page.evaluate(async (faelltAus) => {
    const plan = await import('./js/plan.js');
    const store = await import('./js/store.js');
    const { todayISO } = await import('./js/dates.js');
    plan.catchUpPlan();
    const w = plan.firstOpen();
    if (store.isStarted(w.n)) return -1;
    if (plan.effDate(w) !== todayISO() || faelltAus) return 0;
    const vorher = JSON.stringify(w.ex);
    store.completeWorkout(w.n, 'db', plan.exOf(w, 'db'));
    return JSON.stringify(w.ex) === vorher ? w.n : -99;
  }, ausfall);
}
/** Ab `von` Tag für Tag, bis `bis` Einheiten gemacht sind; `aus`: { Einheit: Tage, die sie liegen bleibt }. */
async function durch(page, von, bis, aus = {}) {
  let d = von;
  const offen = { ...aus };
  let gemacht = 0;
  const spur = [];
  for (let i = 0; i < 400 && gemacht < bis; i += 1) {
    const faellig = await page.evaluate(async () => {
      const plan = await import('./js/plan.js');
      return plan.firstOpen().n;
    });
    const liegt = offen[faellig] > 0;
    const r = await tag(page, d, { ausfall: liegt });
    if (r === -1) break;
    if (r === -99) spur.push(`Einheit ${faellig}: die Liste hat sich mit dem Abhaken geändert`);
    if (r > 0) gemacht += 1;
    else if (liegt && await page.evaluate(async (iso) => {
      const plan = await import('./js/plan.js');
      return plan.effDate(plan.firstOpen()) === iso;
    }, d)) offen[faellig] -= 1;
    d = plusTage(d, 1);
  }
  return { bisTag: d, gemacht, spur };
}

// --- 1. Ohne die Wahl ändert sich nichts -----------------------------------
for (const fokus of Object.keys(PLAENE)) {
  for (const mode of ['db', 'bw']) {
    const { ctx, page } = await frisch({ focus: fokus, mode });
    const b = await bild(page);
    const plan = roh(fokus);
    const gleich = b.einheiten.length === plan.length && b.einheiten.every((u, i) => JSON.stringify(u.ex)
      === JSON.stringify(plan[i].ex.map((x) => [x.id, x.sets, x.bwSets ?? x.sets])));
    check(gleich, `${fokus}, ${mode === 'db' ? 'Hanteln' : 'Bodyweight'}: ohne „Büro + Zuhause" steht jede Einheit da wie im Plan`);
    if (mode === 'db') {
      await durch(page, START, 5);
      const st = await zustand(page);
      const vermerke = Object.values(st.log).filter((e) => e && e.lage !== undefined).length;
      const b2 = await bild(page);
      check(vermerke === 0 && inhalt(b2.einheiten).join('|') === inhaltRoh(plan).join('|'),
        `${fokus}: fünf Einheiten trainiert – kein Vermerk im Protokoll (${vermerke}), der Plan steht wie vorher`);
    }
    await ctx.close();
  }
}

// --- 2. Mit der Wahl, im Takt ----------------------------------------------
const imTakt = {};
for (const fokus of Object.keys(PLAENE)) {
  const ohne = await frisch({ focus: fokus });
  const alt = await bild(ohne.page);
  // Der Plan selbst unter „Büro + Zuhause", wie er bis v296 dastand: dieselben
  // Listen, nur an den Bürotagen geteilt – das ist `alt`, mit der Wahl gezählt.
  await ohne.ctx.close();
  const { ctx, page } = await frisch({ focus: fokus, teilen: true });
  const neu = await bild(page);
  const l = await lagen(page);
  imTakt[fokus] = { alt, neu };
  console.log(`     ${fokus}: Lagen ${l.join(' ')}`);
  console.log(`     ${fokus}: Abende zu Hause ${alt.abende} → ${neu.abende} (${(alt.abende / 21).toFixed(2)} → ${(neu.abende / 21).toFixed(2)} je Woche), `
    + `Heimübungen an Bürotagen ${alt.daheim} → ${neu.daheim}`);
  check(l.filter((x) => x !== 'b').length >= 15, `${fokus}: Die App wählt je Woche eine Verteilung (in ${l.filter((x) => x !== 'b').length} von 21 Wochen nicht der Plan selbst)`);
  check(inhalt(neu.einheiten).join('|') === inhaltRoh(roh(fokus)).join('|'),
    `${fokus}: Jede der 21 Wochen hat genau die Übungen und Sätze des Plans`);
  check(neu.einheiten.every((u, i) => u.tag === alt.einheiten[i].tag), `${fokus}: Die Termine sind dieselben`);
  check(eng(neu) === 0, `${fokus}: keine Gruppe innerhalb von 48 Stunden zweimal direkt – geteilt ${neu.geteilt.eng}, ganz mit Hanteln ${neu.hanteln.eng}`);
  check(neu.hanteln.ueber === 0 && abstandHoechstens(neu.hanteln.abstand, alt.hanteln.abstand),
    `${fokus}: keine Gruppe pausiert länger als im Plan (Tage darüber: ${neu.hanteln.ueber})`);
  check(neu.geteilt.ueber <= alt.geteilt.ueber, `${fokus}: auch geteilt gerechnet nicht mehr Tage über dem Abstand als der Plan (${neu.geteilt.ueber} gegen ${alt.geteilt.ueber})`);
  check(termineMindestens(neu.hanteln.termine, alt.hanteln.termine),
    `${fokus}: jede Gruppe in jeder Woche mindestens so oft direkt dran wie im Plan`);
  // Bauch-Beine-Po im Takt spart seit v300 weniger: Das Wadenheben mit
  // gebeugtem Knie (dort fast fünfmal die Woche) ist zu Hause dazugekommen,
  // und eine neue Lage „4" fand der Generator nicht (README, v300).
  check(alt.abende >= 60 && neu.abende <= alt.abende - (fokus === 'bbp' ? 3 : 15),
    `${fokus}: deutlich weniger Abende zu Hause – ${neu.abende} statt ${alt.abende} in 21 Wochen`);
  check(neu.daheim < alt.daheim, `${fokus}: weniger Heimübungen an Bürotagen (${neu.daheim} statt ${alt.daheim})`);
  await ctx.close();
}

// --- 3. Die Wochentage wandern ---------------------------------------------
for (let shift = 1; shift <= 6; shift += 1) {
  const wann = `${plusTage(START, shift)}T09:00:00`;
  const ohne = await frisch({ shift }, wann);
  const alt = await bild(ohne.page);
  await ohne.ctx.close();
  const { ctx, page } = await frisch({ shift, teilen: true }, wann);
  const neu = await bild(page);
  const l = await lagen(page);
  const erste = neu.einheiten.slice(0, 4).map((u) => wt(u.tag)).join('/');
  console.log(`     um ${shift} verschoben (${erste}): Lagen ${[...new Set(l)].join(' ')}; Abende ${alt.abende} → ${neu.abende}, Heimübungen an Bürotagen ${alt.daheim} → ${neu.daheim}`);
  check(inhalt(neu.einheiten).join('|') === inhaltRoh(roh('cut')).join('|') && eng(neu) === 0
    && neu.hanteln.ueber === 0 && termineMindestens(neu.hanteln.termine, alt.hanteln.termine),
  `Cut um ${shift} T verschoben (${erste}): jede Woche vollständig, 48 Stunden und Abstände gehalten, Termine je Gruppe wie im Plan`);
  // Um einen Tag verschoben (Di/Do/Sa/So) liegen schon im Plan selbst zwei
  // Einheiten am Wochenende – dort bleiben es zwei Abende, mit weniger darin.
  check(neu.abende <= alt.abende - (shift === 1 ? 0 : 8) && neu.abende / 21 <= 2.2 && neu.daheim <= alt.daheim - 20,
    `Cut um ${shift} T verschoben: ${(neu.abende / 21).toFixed(2)} Abende je Woche statt ${(alt.abende / 21).toFixed(2)}, ${neu.daheim} statt ${alt.daheim} Heimübungen an Bürotagen`);
  await ctx.close();
}

// --- 4. Ein Feiertag zählt nicht als Tag im Büro ---------------------------
{
  // Verschoben um 112 Tage: Woche 1 beginnt am Montag, 14.12.2026 – die zweite
  // hat den ersten Weihnachtstag (Freitag), die dritte Neujahr (Freitag).
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const neu = await bild(page);
  const weihnachten = neu.einheiten.find((u) => u.tag === '2026-12-25');
  const neujahr = neu.einheiten.find((u) => u.tag === '2027-01-01');
  check(!!weihnachten && !weihnachten.buero && !!neujahr && !neujahr.buero,
    'der 25.12. und der 1.1. (Freitage) sind Trainingstage und keine Tage im Büro');
  const woche2 = neu.einheiten.slice(4, 8);
  const woche1 = neu.einheiten.slice(0, 4);
  console.log(`     Woche 1: ${woche1.map((u) => `${wt(u.tag)} ${u.heim}`).join(', ')} · Woche 2 (Feiertag): ${woche2.map((u) => `${wt(u.tag)} ${u.heim}`).join(', ')}`);
  const anBuero = (w) => w.filter((u) => u.buero).reduce((a, u) => a + u.heim, 0);
  check(anBuero(woche2) <= anBuero(woche1) && woche2.filter((u) => u.buero && u.heim).length <= 2,
    `in der Woche mit dem Feiertag bleibt für die Bürotage nicht mehr als sonst (${anBuero(woche2)} Heimübungen gegen ${anBuero(woche1)})`);
  await ctx.close();
}

// --- 5. Der erste Satz schreibt den Vermerk – über die Bedienung, ohne Netz --
{
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const vor = await bild(page);
  const l = await lagen(page);
  const st0 = await zustand(page);
  check(Object.values(st0.log).every((e) => !e || e.lage === undefined), 'vor dem ersten Satz steht kein Vermerk im Protokoll – die Wahl ist eine Ansicht');
  // Ab hier ohne Netz: Gerechnet wird auf dem Gerät.
  await ctx.route('**/*', (r) => r.abort());
  const n = await page.evaluate(() => Number(document.querySelector('.hero-eyebrow').dataset.n));
  await page.locator('[data-act="buero-start"]').first().click();
  await page.waitForTimeout(300);
  const buero = await page.evaluate(async (k) => (await import('./js/plan.js')).teilung(k).buero.map((it) => it.id), n);
  await naechsterSatz(page, buero[0]);
  await page.waitForTimeout(200);
  const st1 = await zustand(page);
  const marke = st1.log[n] && st1.log[n].lage;
  console.log(`     Woche 1 läuft unter „${l[0]}", Vermerk an Einheit ${n}: ${JSON.stringify(marke).slice(0, 90)}…`);
  check(l[0] !== 'b' && !!marke && marke.l === l[0] && marke.p === 0
    && JSON.stringify(marke.ex) === JSON.stringify(vor.einheiten[0].ex),
  'ohne Netz: Der erste Satz hält Verteilung, Stelle und Liste der Einheit fest');
  const nach = await bild(page);
  check(JSON.stringify(nach.einheiten.map((u) => u.ex)) === JSON.stringify(vor.einheiten.map((u) => u.ex)),
    'mit dem ersten Satz ändert sich an keiner Einheit des Plans etwas');
  // Zurückgenommen: wieder weg.
  await page.locator(`[data-act="toggle-set"][data-ex="${buero[0]}"][aria-pressed="true"], [data-act="toggle-side"][data-ex="${buero[0]}"][aria-pressed="true"]`).first().click();
  await page.waitForTimeout(200);
  const pressed = await page.locator(`[data-ex="${buero[0]}"][aria-pressed="true"]`).count();
  for (let i = 0; i < pressed; i += 1) {
    await page.locator(`[data-ex="${buero[0]}"][aria-pressed="true"]`).first().click();
    await page.waitForTimeout(100);
  }
  const st2 = await zustand(page);
  check(!(st2.log[n] && st2.log[n].lage) && !(st2.log[n] && st2.log[n].startedOn),
    'den Satz zurückgenommen: Der Vermerk ist wieder weg');
  await ctx.close();
}

// --- 6. Mittendrin fällt ein Tag aus: die restlichen Einheiten tauschen ----
{
  // Im Takt, Woche 1 unter ihrer Lage angefangen (Montag), dann bleiben
  // Mittwoch und Donnerstag liegen: Einheit 2 am Freitag, 3 am Sonntag, 4 am
  // Montag. Ohne Tausch läge, was für den Samstag gedacht war, am Montag.
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const plan = await bild(page);
  await tag(page, '2026-12-14');
  const l0 = await lagen(page);
  await tag(page, '2026-12-15');
  await tag(page, '2026-12-16', { ausfall: true });
  await tag(page, '2026-12-17', { ausfall: true });
  await tag(page, '2026-12-18', { ausfall: true });   // noch nicht trainiert: Was steht jetzt da?
  const verschoben = await bild(page);
  const l1 = await lagen(page);
  const w1 = verschoben.einheiten.slice(0, 4);
  console.log(`     Woche 1 im Takt (${l0[0]}): ${plan.einheiten.slice(0, 4).map((u) => `${wt(u.tag)} ${u.heim}`).join(', ')}`);
  console.log(`     nach zwei verpassten Tagen (${l1[0]}): ${w1.map((u) => `${wt(u.tag)} ${u.heim}`).join(', ')}`);
  check(w1.map((u) => wt(u.tag)).join('/') === 'Mo/Fr/So/Mo', 'zwei Tage verpasst: Die Woche läuft Mo/Fr/So/Mo');
  check(inhalt(verschoben.einheiten)[0] === inhalt(plan.einheiten)[0] && l1[0].startsWith(l0[0]),
    'die angefangene Woche behält ihre Verteilung und genau ihre Übungen');
  check(JSON.stringify(w1[0].ex) === JSON.stringify(plan.einheiten[0].ex), 'die trainierte Einheit steht da, wie sie trainiert wurde');
  const ohneTausch = plan.einheiten.slice(1, 4).map((u, j) => ({ ...u, tag: w1[j + 1].tag }));
  const heimWerktags = (liste) => liste.filter((u) => wt(u.tag) !== 'Sa' && wt(u.tag) !== 'So').reduce((a, u) => a + u.heim, 0);
  check(heimWerktags(w1.slice(1)) <= heimWerktags(ohneTausch),
    `an den Bürotagen bleibt nicht mehr für zu Hause als ohne Tausch (${heimWerktags(w1.slice(1))} gegen ${heimWerktags(ohneTausch)} Heimübungen)`);
  check(eng(verschoben) === 0, 'und keine Gruppe kommt dabei zu früh wieder dran');
  // Die Woche zu Ende trainiert: genau ihre Übungen, jede einmal.
  await tag(page, '2026-12-18');
  await tag(page, '2026-12-20');
  await tag(page, '2026-12-21');
  const fertig = await bild(page, true);
  check(fertig.einheiten.length === 4 && inhalt(fertig.einheiten)[0] === inhalt(plan.einheiten)[0],
    'zu Ende trainiert: Die Woche hat genau die Übungen und Sätze des Plans, keine doppelt, keine fehlt');
  check(eng(fertig) === 0, 'trainiert wie angezeigt: 48 Stunden gehalten');
  await ctx.close();
}

// --- 7. Tag für Tag durch den Plan, mit Ausfällen ---------------------------
{
  // Fester Samen: etwa jede sechste Einheit bleibt einen Tag liegen, jede
  // zwanzigste zwei.
  let x = 20261220;
  const zufall = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const aus = {};
  for (let n = 1; n <= 84; n += 1) { const z = zufall(); if (z < 0.05) aus[n] = 2; else if (z < 0.2) aus[n] = 1; }
  const ergebnis = {};
  for (const teilen of [false, true]) {
    const { ctx, page } = await frisch({ teilen });
    const lauf = await durch(page, START, 84, aus);
    const b = await bild(page, true);
    const st = await zustand(page);
    ergebnis[teilen] = { b, lauf, vermerke: Object.values(st.log).filter((e) => e && e.lage).length };
    await ctx.close();
  }
  const alt = ergebnis.false;
  const neu = ergebnis.true;
  console.log(`     ${Object.keys(aus).length} Ausfälle: Abende ${alt.b.abende} → ${neu.b.abende}, Heimübungen an Bürotagen ${alt.b.daheim} → ${neu.b.daheim}; `
    + `Tage über dem Abstand (Hanteln) ${alt.b.hanteln.ueber} → ${neu.b.hanteln.ueber}; Vermerke ${neu.vermerke}`);
  check(alt.b.einheiten.length === 84 && neu.b.einheiten.length === 84, 'beide Läufe haben alle 84 Einheiten trainiert');
  check(neu.lauf.spur.length === 0, `keine Liste ändert sich im Augenblick des Abhakens${neu.lauf.spur.length ? ' – ' + neu.lauf.spur.join('; ') : ''}`);
  check(inhalt(neu.b.einheiten).join('|') === inhaltRoh(roh('cut')).join('|'), 'trainiert wurde in jeder Woche genau, was der Plan für sie vorsieht');
  check(eng(neu.b) === 0, `nie eine Gruppe innerhalb von 48 Stunden zweimal direkt (${neu.b.geteilt.eng}/${neu.b.hanteln.eng})`);
  check(neu.b.hanteln.ueber <= alt.b.hanteln.ueber && neu.b.geteilt.ueber <= alt.b.geteilt.ueber,
    `nicht mehr Tage über dem Abstand als der Plan unter denselben Ausfällen (${neu.b.hanteln.ueber} gegen ${alt.b.hanteln.ueber})`);
  check(termineMindestens(neu.b.hanteln.termine, alt.b.hanteln.termine), 'jede Gruppe in jeder Woche mindestens so oft direkt dran wie im Plan');
  check(neu.b.abende <= alt.b.abende - 8, `und weniger Abende zu Hause: ${neu.b.abende} statt ${alt.b.abende}`);
  check(alt.vermerke === 0 && neu.vermerke > 0, `Vermerke nur mit der Wahl (${alt.vermerke} ohne, ${neu.vermerke} mit)`);
}

// --- 8. Ein reiner Büro-Tag -------------------------------------------------
{
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const plan = await bild(page);
  const ziel = plan.einheiten.find((u) => u.buero && u.heim === 0);
  check(!!ziel, `es gibt Tage ganz im Büro (der erste: ${ziel ? `${wt(ziel.tag)} ${ziel.tag}, Einheit ${ziel.n}` : '–'})`);
  if (ziel) {
    // Bis dahin trainiert, dann der Morgen dieses Tages.
    let d = '2026-12-14';
    while (d < ziel.tag) { await tag(page, d); d = plusTage(d, 1); }
    await page.clock.setFixedTime(new Date(`${ziel.tag}T09:00:00`));
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const morgens = await page.evaluate(async ({ n, iso }) => {
      const plan2 = await import('./js/plan.js');
      const { kalenderTermine } = await import('./js/kalender.js');
      const t = plan2.teilung(n);
      return { buero: t.buero.map((it) => it.id), heim: t.heim.length, vorgabe: !!plan2.bueroVorgabe(n), termine: kalenderTermine({ von: iso, bis: iso }).length };
    }, { n: ziel.n, iso: ziel.tag });
    check(morgens.vorgabe && morgens.heim === 0 && morgens.buero.length >= 4,
      `morgens steht die ganze Einheit als Büro-Workout da (${morgens.buero.length} Übungen, zu Hause ${morgens.heim})`);
    check(morgens.termine === 0, 'auf dem Handy steht für diesen Tag kein Termin und keine Aufgabe – zu Hause ist nichts dran');
    await page.locator('[data-act="buero-start"]').first().click();
    await page.waitForTimeout(300);
    for (const id of morgens.buero) { while (await naechsterSatz(page, id)) { /* bis keiner offen ist */ } }
    await page.waitForTimeout(600);
    const danach = await page.evaluate(async ({ n, iso }) => {
      const plan2 = await import('./js/plan.js');
      const { kalenderTermine } = await import('./js/kalender.js');
      const p = plan2.progressOf(n, 'bw');
      return { fertig: !!plan2.completedMode(n), done: p.done, total: p.total, termine: kalenderTermine({ von: iso, bis: iso }).length };
    }, { n: ziel.n, iso: ziel.tag });
    check(danach.fertig && danach.done === danach.total,
      `der letzte Satz im Büro schließt den Tag ab (${danach.done} von ${danach.total} Sätzen, abgeschlossen: ${danach.fertig})`);
    check(danach.termine === 0, 'und danach steht auf dem Handy weiter nichts für diesen Tag');
  }
  await ctx.close();
  // Im Büro nichts gemacht: ab 16 Uhr steht die ganze Einheit für zu Hause da.
  if (ziel) {
    const zwei = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
    let d = '2026-12-14';
    while (d < ziel.tag) { await tag(zwei.page, d); d = plusTage(d, 1); }
    await zwei.page.clock.setFixedTime(new Date(`${ziel.tag}T17:00:00`));
    await zwei.page.reload({ waitUntil: 'networkidle' });
    await zwei.page.waitForTimeout(300);
    const abends = await zwei.page.evaluate(async ({ n, iso }) => {
      const { kalenderTermine } = await import('./js/kalender.js');
      const { workoutByNo } = await import('./js/plan.js');
      const t = kalenderTermine({ von: iso, bis: iso });
      return { termine: t.length, titel: t[0] ? t[0].titel : '', ganz: workoutByNo(n, 'db').ex.length };
    }, { n: ziel.n, iso: ziel.tag });
    check(abends.termine === 1 && abends.titel.includes(`${abends.ganz} Übungen`),
      `im Büro nichts gemacht: Ab 16 Uhr steht die ganze Einheit im Kalender („${abends.titel}")`);
    await zwei.ctx.close();
  }
}

// --- 9. Altbestand und zweites Gerät ----------------------------------------
{
  // Eine Woche, die vor v297 angefangen wurde: Einheit 1 trägt einen Tag und
  // keinen Vermerk. Dann gilt für die ganze Woche der Plan, wie er dasteht.
  const plan = roh('cut');
  const erste = plan[0].ex[0];
  const alt = { 1: { db: { [erste.id]: [{ w: '', done: true }, { w: '', done: true }, { w: '', done: true }] }, bw: {}, mode: 'db', startedOn: '2026-12-14', soll: { [erste.id]: 3 } } };
  const { ctx, page } = await frisch({ shift: 112, teilen: true, log: alt }, '2026-12-16T09:00:00');
  const b = await bild(page);
  const l = await lagen(page);
  check(l[0].startsWith('b') && inhalt(b.einheiten)[0] === inhaltRoh(plan)[0]
    && JSON.stringify(b.einheiten[0].ex) === JSON.stringify(plan[0].ex.map((x) => [x.id, x.sets, x.bwSets ?? x.sets])),
  `eine vor v297 angefangene Woche bleibt beim Plan (${l[0]}), die nächste wird gewählt (${l[1]})`);
  check(eng(b) === 0, 'auch dabei keine Gruppe zu früh');
  await ctx.close();

  // Ein verwaister Vermerk (die Einheit ist leer) gilt nicht.
  const verwaist = { 1: { db: {}, bw: {}, lage: { l: '1', p: 3, ex: [['chin-ups', 3, 3]] } } };
  const zwei = await frisch({ shift: 112, teilen: true, log: verwaist }, '2026-12-14T09:00:00');
  const frei = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const b2 = await bild(zwei.page);
  const b3 = await bild(frei.page);
  check(JSON.stringify(b2.einheiten.map((u) => u.ex)) === JSON.stringify(b3.einheiten.map((u) => u.ex)),
    'ein Vermerk an einer leeren Einheit ändert nichts');
  await zwei.ctx.close();
  await frei.ctx.close();

  // Zwei Geräte ohne Netz: Einheit 1 unter „4" angefangen, Einheit 2 unter
  // einer anderen Verteilung mit einer Liste, die es in „4" nicht gibt.
  const eins = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  await tag(eins.page, '2026-12-14');
  const st = await zustand(eins.page);
  await eins.ctx.close();
  check(!!(st.log[1] && st.log[1].lage), 'Einheit 1 ist unter ihrer Verteilung angefangen und trägt den Vermerk');
  const fremd = [['chin-ups', 3, 3], ['floor-press', 3, 3]];
  st.log[2] = { db: { 'chin-ups': [{ w: '', done: true }] }, bw: {}, mode: 'db', startedOn: '2026-12-16', lage: { l: '1', p: 0, ex: fremd } };
  // Der zusammengeführte Stand auf einem frischen Gerät (neuer Kontext – die
  // App schreibt beim Verlassen noch einmal weg, siehe CLAUDE.md).
  const drei = await frisch({ ...st, tab: 'dashboard' }, '2026-12-18T09:00:00');
  const b4 = await bild(drei.page);
  const seite = await drei.page.locator('body').innerText().catch(() => '');
  check(JSON.stringify(b4.einheiten[1].ex) === JSON.stringify(fremd) && b4.einheiten[2].ex.length >= 4 && b4.einheiten[3].ex.length >= 4
    && JSON.stringify(b4.einheiten[2].ex) !== JSON.stringify(b4.einheiten[3].ex) && seite.length > 100,
  'zwei Vermerke, die nicht zusammenpassen: Jede Einheit bleibt, was sie ist, die offenen bekommen verschiedene Stellen, die App läuft');
  await drei.ctx.close();
}

// --- 10. „Fortgeschritten" ---------------------------------------------------
{
  const satzSummen = async (teilen, mode) => {
    const { ctx, page } = await frisch({ shift: 112, teilen, level: 'fortgeschritten' }, '2026-12-14T09:00:00');
    const r = await page.evaluate(async (m) => {
      const { PLAN } = await import('./js/data.js');
      const { planSaetze } = await import('./js/plan.js');
      return Array.from({ length: PLAN.length / 4 }, (_, k) => {
        const je = {};
        PLAN.slice(k * 4, k * 4 + 4).forEach((w) => planSaetze(w, m).forEach((it) => { je[it.id] = (je[it.id] || 0) + it.sets; }));
        return Object.keys(je).sort().map((id) => `${id}:${je[id]}`).join(' ');
      });
    }, mode);
    await ctx.close();
    return r;
  };
  // Mit Hanteln. Ohne gilt das je Übung nicht – dort verteilt der Generator
  // die Sätze je Lage neu auf die Auftritte (bw_verteilen()), gleich bleibt
  // das Wochenziel je Muskelgruppe, und das hält tools/pruefung/plan-buero.py.
  const ohne = await satzSummen(false, 'db');
  const mit = await satzSummen(true, 'db');
  const anders = ohne.filter((x, k) => x !== mit[k]).length;
  check(anders === 0, `„Fortgeschritten": je Woche und Übung dieselbe Satzzahl wie ohne die Wahl (${anders} Wochen anders)`);
  const vier = mit.every((w) => w.split(' ').every((x) => Number(x.split(':')[1]) % 4 === 0));
  check(vier, '„Fortgeschritten": jede Übung steht mit vier Sätzen je Auftritt da');
}

// --- 11. Mehr → Womit trainierst du ------------------------------------------
{
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  await page.click('.tab[data-tab="settings"]');
  await page.waitForTimeout(300);
  const zeile = await page.locator('.buero-woche').first().innerText().catch(() => '');
  console.log(`     ${zeile}`);
  check(/Diese Woche\. Abends zu Hause: Montag 3 Übungen und Mittwoch 2 Übungen\. Freitag ist ganz Büro\. Samstag: alles zu Hause\./.test(zeile),
    'unter „Büro + Zuhause" steht, was diese Woche für abends bleibt');
  const ohne = await frisch({ shift: 112 }, '2026-12-14T09:00:00');
  await ohne.page.click('.tab[data-tab="settings"]');
  await ohne.page.waitForTimeout(300);
  check(await ohne.page.locator('#modus-teilen').count() === 1 && await ohne.page.locator('.buero-woche').count() === 0,
    'ohne die Wahl steht die Zeile nicht da');
  await ohne.ctx.close();
  await ctx.close();
}

// --- 12. Neue Verteilungen mitten in einer Woche ----------------------------
{
  const [frueher] = JSON.parse(readFileSync(path.join(ROOT, 'tools', 'plan-buero-vorher', 'cut.json'), 'utf8'));
  const auspacken = (l, name) => l[name].split(';').map((u) => u.split(',').map((z) => {
    const [n, s] = z.split(':');
    return [l.ids[parseInt(n, 36)], s ? Number(s[0]) : 3, s ? Number(s[1]) : 3];
  }));
  const neuRoh = (name) => JSON.parse(readFileSync(path.join(ROOT, 'tools', 'plan-buero', 'cut', `${name}.json`), 'utf8')).plan
    .map((w) => w.ex.map((x) => [x.id, x.sets, x.bwSets ?? x.sets]));
  const key = (ex) => ex.map((x) => x.join(':')).join(' ');
  const plan = roh('cut');
  const eintrag = (ex, tagIso, lage) => ({
    db: Object.fromEntries(ex.map(([id, s]) => [id, Array.from({ length: s }, () => ({ w: '', done: true }))])),
    bw: {}, mode: 'db', startedOn: tagIso, done: 'db', soll: Object.fromEntries(ex.map(([id, s]) => [id, s])), ...(lage ? { lage: { ...lage, ex } } : {}),
  });
  // [Lage, Woche ab 0, Verschiebung, gemachte Einheiten]: die erste Woche, in
  // der sich die Fassungen von „4" unterscheiden, und Tobis am 23.12. (Mi).
  const anders = (name, k) => { const a = auspacken(frueher.lagen, name); const b = neuRoh(name); return [0, 1, 2, 3].some((j) => key(a[k * 4 + j]) !== key(b[k * 4 + j])); };
  const k4 = Array.from({ length: 20 }, (_, k) => k).find((k) => anders('4', k));
  check(k4 !== undefined, `die Lage „4" hat Wochen, die sich geändert haben (die erste: ${k4 + 1})`);
  for (const [name, k, shift, fertig] of [['4', k4, 112 - 7 * k4, 1], ['4', k4, 112 - 7 * k4, 2], ['2', 6, 79, 1]]) {
    const alt = auspacken(frueher.lagen, name);
    const log = {};
    const am = (n) => plusTage(plan[n - 1].date, shift);
    for (let n = 1; n <= k * 4 + fertig; n += 1) {
      const j = n - 1 - k * 4;
      log[n] = j < 0 ? eintrag(plan[n - 1].ex.map((x) => [x.id, x.sets, x.bwSets ?? x.sets]), am(n)) : eintrag(alt[n - 1], am(n), { l: name, p: j });
    }
    const naechste = k * 4 + fertig + 1;
    const { ctx, page } = await frisch({ shift, teilen: true, log }, `${am(naechste)}T09:00:00`);
    const b = await bild(page);
    const l = await lagen(page);
    const rest = (u) => u.map(key).sort().join('|');
    const wo = `Woche ${k + 1} (${wt(am(k * 4 + 1))}…), ${fertig} von 4 unter der früheren „${name}"`;
    console.log(`     ${wo}: ${l.slice(k, k + 2).join(' ')}`);
    check(inhalt(b.einheiten)[k] === inhaltRoh(plan)[k], `${wo}: Die Woche hat jede Übung genau einmal, keine fehlt`);
    check(rest(alt.slice(k * 4 + fertig, k * 4 + 4)) === rest(b.einheiten.slice(k * 4 + fertig, k * 4 + 4).map((u) => u.ex)),
      '… und die übrigen Einheiten sind die der früheren Verteilung');
    check(!l[k + 1].includes('@') && inhalt(b.einheiten).join('|') === inhaltRoh(plan).join('|'), `die nächste Woche nimmt keine frühere (${l[k + 1]})`);
    // Die nächste Einheit derselben Woche anfangen: Auch ihr Vermerk passt.
    const r = await tag(page, am(naechste));
    const b2 = await bild(page);
    check(r === naechste && inhalt(b2.einheiten)[k] === inhaltRoh(plan)[k], `weiter trainiert (Einheit ${r}): Die Woche bleibt vollständig`);
    await ctx.close();
  }
}

// --- 13. Das Wadenheben mit gebeugtem Knie zu Hause --------------------------
{
  const { ctx, page } = await frisch({ shift: 112, teilen: true }, '2026-12-14T09:00:00');
  const w = await page.evaluate(async () => {
    const B = await import('./js/buero.js');
    const { PLAN } = await import('./js/data.js');
    const { teilung } = await import('./js/plan.js');
    const ID = 'wadenheben-gebeugtes-knie';
    let imBuero = 0; let heim = 0;
    PLAN.forEach((x) => { const t = teilung(x.n); if (t.buero.some((y) => y.id === ID)) imBuero += 1; if (t.heim.some((y) => y.id === ID)) heim += 1; });
    return { imBuero, heim, dort: B.bueroTauglich(ID), grund: B.BUERO_GRUND[B.bueroVorgabeGrund(ID)], gestreckt: B.bueroTauglich('einbeiniges-stehendes-wadenheben') };
  });
  check(!w.dort && w.imBuero === 0 && w.heim > 20 && w.grund === 'geht im Sitzen mit Hantel besser' && w.gestreckt,
    `Wadenheben mit gebeugtem Knie: ${w.heim}-mal zu Hause, nie im Büro („${w.grund}"); das mit gestrecktem Knie bleibt im Büro`);
  await ctx.close();
}

await browser.close();
check(errs.length === 0, `keine Fehler in der Seite${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n${fails} Prüfung(en) gescheitert` : '\nAlle Prüfungen bestanden');

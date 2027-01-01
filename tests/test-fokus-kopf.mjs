/*
 * Oben im Training: was ansteht, und Zurück/Weiter immer an derselben Stelle (v307).
 *
 *     „Ganz oben soll unter diesem Balken ganz kurz die jeweilige Übung stehen.
 *      Also kann ja Kurzform oder so sein wenns nicht hinpasst. Aber halt dass
 *      man immer erkennt was grad ansteht"
 *
 *     „Zurück und weiter Button soll immer auf der gleichen Höhe sein und nicht
 *      je Übung springen" (Tobi, 1.1.2027)
 *
 * Gemessen auf zwei Handygrößen, ohne und mit laufender Pause.
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';

const browser = await chromium.launch();
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const errs = [];

for (const [breite, hoehe] of [[360, 740], [412, 835]]) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, hasTouch: true, isMobile: true });
  await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('gesaet')) return;
    sessionStorage.setItem('gesaet', '1');
    // Mit Haltung und Plattfuß: mehr Zeilen unter den Knöpfen, je Übung andere.
    localStorage.setItem('workout.state.v1', JSON.stringify({
      greeted: true, name: 'T', mode: 'db', focus: 'cut', injuries: ['plattfuss', 'haltung'],
    }));
  });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.locator('[data-act="start-session"]').first().click();
  await page.waitForTimeout(500);

  // --- 1. Die kurzen Namen -------------------------------------------------
  const namen = await page.evaluate(async () => {
    const { PLANS, EXERCISES } = await import('./js/data.js');
    const by = new Map(EXERCISES.map((e) => [e.id, e]));
    const ohne = EXERCISES.filter((e) => !e.db.kurz || !e.bw.kurz).map((e) => e.id);
    const strich = EXERCISES.filter((e) => /\|/.test(`${e.db.kurz}${e.bw.kurz}`)).map((e) => e.id);
    // Jede Einheit jedes Plans einmal in die echte Leiste gelegt.
    const vorlage = document.querySelector('.prog');
    const knopf = document.querySelector('.prog-ex');
    const ueber = new Set();
    const doppelt = new Set();
    let zeilen = 0;
    let gemessen = 0;
    Object.values(PLANS).forEach((v) => ['db', 'bw'].forEach((m) => v.plan.forEach((w) => {
      const reihe = vorlage.cloneNode(false);
      const da = new Map();
      w.ex.forEach((x) => {
        const k = knopf.cloneNode(true);
        k.classList.add('cur');                       // die breitere Schrift
        k.style.flexGrow = m === 'bw' ? (x.bwSets ?? x.sets) : x.sets;
        const kurz = by.get(x.id)[m].kurz;
        const name = k.querySelector('.prog-name');
        if (name) name.textContent = kurz;
        if (da.has(kurz)) doppelt.add(`${da.get(kurz)} = ${x.id}`);
        da.set(kurz, x.id);
        reihe.appendChild(k);
      });
      vorlage.after(reihe);
      reihe.querySelectorAll('.prog-name').forEach((e) => {
        gemessen++;
        const zeile = parseFloat(getComputedStyle(e).lineHeight);
        zeilen = Math.max(zeilen, Math.round(e.offsetHeight / zeile));
        if (e.scrollWidth > e.clientWidth + 1) ueber.add(e.textContent.replaceAll('\u00ad', ''));
      });
      reihe.remove();
    })));
    return { ohne, strich, ueber: [...ueber], doppelt: [...doppelt], zeilen, gemessen };
  });
  check(namen.ohne.length === 0 && namen.strich.length === 0,
    `${breite}: jede Übung hat in beiden Fassungen einen kurzen Namen (${namen.ohne.join(', ') || 'alle'})`);
  check(namen.gemessen > 2000 && namen.ueber.length === 0 && namen.zeilen <= 3,
    `${breite}: in jeder Einheit aller Pläne passt er in seine Spalte, höchstens drei Zeilen (${namen.zeilen}, ${namen.ueber.join(', ') || 'keiner zu breit'})`);
  check(namen.doppelt.length === 0,
    `${breite}: in keiner Einheit heißen zwei Übungen gleich (${namen.doppelt.join(' · ') || 'keine'})`);

  // --- 2. Zurück und Weiter stehen fest ------------------------------------
  const messe = () => page.evaluate(async () => {
    const { EX_BY_ID } = await import('./js/uebung.js');
    const store = await import('./js/store.js');
    const { einheitSicht } = await import('./js/plan.js');
    const nr = (store.getState().session || {}).n;
    const mode = store.workoutMode(nr);
    window.scrollTo(0, 0);
    const kn = [...document.querySelectorAll('[data-act="focus-step"]')];
    const lage = kn.map((b) => { const q = b.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((x) => Math.round(x * 10) / 10); });
    const trifft = kn.map((b) => {
      const q = b.getBoundingClientRect();
      const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return e === b || b.contains(e);
    });
    const leiste = [...document.querySelectorAll('.prog-ex')];
    return {
      lage, trifft,
      name: (document.querySelector('.focus-name') || {}).textContent,
      da: leiste.map((x) => (x.querySelector('.prog-name') || {}).textContent),
      soll: einheitSicht(nr).ex.map((x) => EX_BY_ID.get(x.id)[mode].kurz),
      jetzt: leiste.findIndex((x) => x.classList.contains('cur')),
      farben: new Set(leiste.map((x) => x.querySelector('.prog-name') && getComputedStyle(x.querySelector('.prog-name')).color)).size,
      label: leiste[0].getAttribute('aria-label'),
      satz: Math.round(document.querySelector('.focus-set').getBoundingClientRect().bottom),
      leisteOben: Math.round(document.querySelector('.tabbar').getBoundingClientRect().top),
    };
  });
  const anzahl = await page.locator('.prog-ex').count();
  const lagen = [];
  for (let i = 0; i < anzahl; i++) {
    lagen.push(await messe());
    if (i < anzahl - 1) { await page.locator('[data-act="focus-step"][data-d="1"]').click(); await page.waitForTimeout(150); }
  }
  check(JSON.stringify(lagen[0].da) === JSON.stringify(lagen[0].soll),
    `${breite}: unter dem Balken stehen die Übungen dieser Einheit (${(lagen[0].da || []).join(' · ').replaceAll('\u00ad', '')})`);
  check(lagen.every((l, i) => l.jetzt === i) && lagen.every((l) => l.farben === 2),
    `${breite}: die laufende ist hervorgehoben, und Weiter geht eine nach der anderen durch`);
  check(/^Übung 1, .+, 0 von \d Sätzen/.test(lagen[0].label), `${breite}: vorgelesen wird der ganze Name („${lagen[0].label}")`);
  const gleich = new Set(lagen.map((l) => JSON.stringify(l.lage)));
  check(gleich.size === 1 && lagen[0].lage.length === 2,
    `${breite}: Zurück und Weiter stehen bei allen ${anzahl} Übungen an derselben Stelle (${[...gleich].join(' | ')})`);
  check(lagen.every((l) => l.trifft.every(Boolean) && l.lage.every((q) => q[1] >= 56 && q[1] + q[3] <= l.leisteOben && q[3] >= 44)),
    `${breite}: ohne Scrollen zu treffen, mindestens 44 px hoch`);
  check(lagen.every((l) => l.satz <= l.leisteOben), `${breite}: die Satzknöpfe stehen weiter über der Leiste`);

  await page.locator('[data-act="focus-step"][data-d="-1"]').click();
  await page.waitForTimeout(150);
  check((await messe()).jetzt === anzahl - 2, `${breite}: Zurück geht eine Übung zurück`);

  // In der Pause wird die Ansicht niedriger – oben ändert sich nichts.
  await page.locator('.prog-ex').first().click();
  await page.waitForTimeout(150);
  await page.locator('.focus-set').first().click();
  await page.waitForTimeout(500);
  const pause = await page.evaluate(() => !document.getElementById('restBar').hidden);
  const inPause = await messe();
  check(pause && JSON.stringify(inPause.lage) === [...gleich][0] && inPause.trifft.every(Boolean),
    `${breite}: auch während der Pause dieselbe Stelle`);
  await ctx.close();
}

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);
await browser.close();

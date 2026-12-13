/*
 * Während der Pause sind die Satz-Knöpfe erreichbar.
 *
 * Gefunden bei der Durchsicht der App: In der Fokusansicht wächst die Figur,
 * bis die Satz-Knöpfe genau am unteren Rand stehen – und dort liegt während der
 * Pause die Leiste. Ein Tipp auf die Mitte jedes Knopfs traf bei 360, 390 und
 * 414 Pixel Breite die Leiste statt den Knopf. Wer vor Ablauf der Pause den
 * nächsten Satz abhaken wollte, musste erst „Fertig" drücken oder scrollen –
 * gegen das Versprechen „ein Griff pro Satz".
 *
 * Geprüft wird, was ein Finger trifft: elementFromPoint auf die Mitte jedes
 * Knopfs, ohne zu scrollen.
 *
 * Und seit v275 mit dem Rand, den das Handy selbst belegt (safe-area): Als App
 * auf dem Startbildschirm zeichnet die Seite unter die Statusleiste, und
 * Kopfzeile und Leiste werden um diesen Rand höher. Die Fokusansicht rechnete
 * ihn nicht mit – bei Tobi (412 × 835, oben 40 px) standen die Satzknöpfe
 * zur Hälfte unter der Leiste:
 *
 *     „Die Sätze zum abhaken sollen direkt zu sehen sein wenn man nach ganz
 *      oben scrollt"
 *
 * Nachgestellt über CDP (Emulation.setSafeAreaInsetsOverride), schon vor dem
 * ersten Satz und in der Pause; einmal frisch, einmal wie bei Tobi
 * (Supersätze, Aufwärmen, Haltung und Plattfuß, also mehr Zeilen über den
 * Knöpfen).
 */
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';

const browser = await chromium.launch();
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };
const errs = [];

for (const [w, h] of [[360, 740], [390, 844], [414, 896]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    localStorage.clear();
    const s = await import('./js/store.js');
    s.setSetting('greeted', true);
    s.setSetting('name', 'T');
    s.flush();
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-act="start-session"]').first().click();
  await page.waitForTimeout(600);
  await page.locator('.focus-set').first().click();
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({
    pause: !document.getElementById('restBar').hidden,
    scrollY: window.scrollY,
    treffer: [...document.querySelectorAll('.focus-set')].map((bt) => {
      const q = bt.getBoundingClientRect();
      const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return e === bt || bt.contains(e);
    }),
  }));
  check(r.pause, `${w}×${h}: die Pause läuft`);
  check(r.scrollY === 0 && r.treffer.length > 0 && r.treffer.every(Boolean),
    `${w}×${h}: jeder Satz-Knopf ist ohne Scrollen antippbar (${r.treffer.map((x) => (x ? '✓' : '✗')).join(' ')})`);
  await page.close();
}

// --- Mit dem Rand des Handys (v275) ------------------------------------
const TOBI = {
  greeted: true, name: 'T', focus: 'cut', mode: 'db', supersatz: true, aufwaermen: true,
  injuries: ['haltung', 'plattfuss'],
};
const lage = (p) => p.evaluate(() => {
  const leiste = document.getElementById('tabbar').getBoundingClientRect();
  const bar = document.getElementById('restBar');
  const pauseOben = bar && !bar.hidden ? bar.getBoundingClientRect().top : Infinity;
  const knoepfe = [...document.querySelectorAll('.focus-sets button')];
  return {
    scrollY: window.scrollY,
    pause: !!bar && !bar.hidden,
    unten: Math.round(Math.max(...knoepfe.map((bt) => bt.getBoundingClientRect().bottom))),
    leiste: Math.round(Math.min(leiste.top, pauseOben)),
    treffer: knoepfe.map((bt) => {
      const q = bt.getBoundingClientRect();
      const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return e === bt || bt.contains(e);
    }),
  };
});
for (const [w, h, oben, unten, zustand, wer] of [
  [412, 835, 40, 0, TOBI, 'wie bei Tobi'], [412, 835, 40, 24, TOBI, 'wie bei Tobi, unten 24'],
  [360, 740, 24, 0, { greeted: true, name: 'T' }, 'frisch'], [390, 844, 40, 0, { greeted: true, name: 'T' }, 'frisch'],
]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: oben, topMax: oben, bottom: unten, bottomMax: unten, left: 0, leftMax: 0, right: 0, rightMax: 0 },
  });
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('gesaet')) return;
    sessionStorage.setItem('gesaet', '1');
    localStorage.setItem('workout.state.v1', JSON.stringify(s));
  }, zustand);
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.locator('[data-act="start-session"]').first().click();
  await page.waitForTimeout(600);
  const vorher = await lage(page);
  const name = `${w}×${h}, oben ${oben}${unten ? `, unten ${unten}` : ''} px (${wer})`;
  check(vorher.scrollY === 0 && vorher.treffer.length > 0 && vorher.unten <= vorher.leiste && vorher.treffer.every(Boolean),
    `${name}: vor dem ersten Satz stehen alle Satz-Knöpfe über der Leiste (unten ${vorher.unten}, Leiste ${vorher.leiste})`);
  // Im Supersatz kommt nach dem ersten Satz gleich der Partner, ohne Pause –
  // weiter abhaken, bis eine läuft (höchstens dreimal).
  let pause = await lage(page);
  for (let k = 0; k < 3 && !pause.pause; k++) {
    await page.locator('.focus-set[aria-pressed="false"]').first().click();
    await page.waitForTimeout(600);
    pause = await lage(page);
  }
  check(pause.pause && pause.scrollY === 0 && pause.treffer.length > 0 && pause.treffer.every(Boolean),
    `${name}: in der Pause ist jeder Satz-Knopf ohne Scrollen antippbar (${pause.treffer.map((x) => (x ? '✓' : '✗')).join(' ')})`);
  await ctx.close();
}

// --- Jede Übung der Einheit, mit allen Hinweiszeilen (v280) -------------
// „Ich will meine Sätze direkt oben abhaken können, nicht immer nach unten
// scrollen müssen" – bei Tobi Langhantelrudern im Supersatz: Aufbauen über
// zwei Zeilen, Aufwärmen, „Statt Chin-ups", Haltung über drei Zeilen. Jede
// Zeile über den Knöpfen schob sie weiter nach unten, die Figur gab kaum
// Platz ab. Jetzt stehen die Hinweise unter den Knöpfen, und die Figur nimmt
// nur, was übrig bleibt. Gegen v279 bei 360 × 640 drei von fünf Übungen rot.
for (const [w, h, oben] of [[360, 640, 24], [412, 835, 40]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: oben, topMax: oben, bottom: 0, bottomMax: 0, left: 0, leftMax: 0, right: 0, rightMax: 0 },
  });
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('gesaet')) return;
    sessionStorage.setItem('gesaet', '1');
    localStorage.setItem('workout.state.v1', JSON.stringify(s));
  }, { ...TOBI, fehlt: ['stange'] });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.locator('[data-act="start-session"]').first().click();
  await page.waitForTimeout(600);
  const zeilen = [];
  let hinweiseDarunter = true;
  for (let k = 0; k < 10; k++) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const r = await lage(page);
    const info = await page.evaluate(() => {
      const knoepfe = document.querySelector('.focus-sets');
      const hinweise = [...document.querySelectorAll('.aufwaerm, .form-hinweis, .fassung-row, .focus-next')];
      return {
        name: document.querySelector('.focus-name')?.textContent || '?',
        darunter: hinweise.every((e) => knoepfe.compareDocumentPosition(e) & 4 /* DOCUMENT_POSITION_FOLLOWING */),
        weiter: !document.querySelector('[data-act="focus-step"][data-d="1"]').disabled,
      };
    });
    hinweiseDarunter = hinweiseDarunter && info.darunter;
    zeilen.push({ ...info, gut: r.scrollY === 0 && r.treffer.length > 0 && r.unten <= r.leiste && r.treffer.every(Boolean), unten: r.unten, leiste: r.leiste });
    if (!info.weiter) break;
    await page.locator('[data-act="focus-step"][data-d="1"]').click();
    await page.waitForTimeout(300);
  }
  const name = `${w}×${h}, oben ${oben} px, ohne Klimmzugstange`;
  check(zeilen.length >= 3 && zeilen.every((z) => z.gut),
    `${name}: bei jeder Übung stehen alle Satz-Knöpfe ohne Scrollen über der Leiste (${zeilen.map((z) => `${z.name} ${z.gut ? '✓' : `✗ ${z.unten}/${z.leiste}`}`).join(', ')})`);
  check(hinweiseDarunter, `${name}: Aufwärmen, Haltung, „Statt …" stehen unter den Satz-Knöpfen`);
  await ctx.close();
}

check(errs.length === 0, `keine Fehler${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
await browser.close();
console.log(`\n${fails ? fails + ' FEHLER' : 'alle Prüfungen bestanden'}`);

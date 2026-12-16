// Reduzierte Bewegung: Die Figur steht, aber ein Knopf lässt sie laufen (v288).
//
//     „Die Animationen bewegen sich am PC nicht" (Tobi, 16.12.2026)
//
// Sein Arbeits-PC verlangt reduzierte Bewegung. Die Figur stand deshalb – und
// zeigte nicht mehr, wie die Übung geht. Geprüft wird: von selbst steht sie
// weiter (wer reduzierte Bewegung braucht, bekommt sie), „▶ Bewegung zeigen"
// lässt sie laufen, das Gerät merkt es sich, „⏸ Anhalten" stellt sie wieder
// still. Ohne reduzierte Bewegung gibt es keinen Knopf.
import { chromium } from 'playwright';
import { URL } from './umgebung.mjs';

const browser = await chromium.launch();
let fails = 0;
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) { fails++; process.exitCode = 1; } };

async function seite(reduce) {
  const ctx = await browser.newContext({
    viewport: { width: 414, height: 896 }, serviceWorkers: 'block',
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
  await page.addInitScript(() => {
    if (!localStorage.getItem('workout.state.v1')) localStorage.setItem('workout.state.v1', '{"greeted":true}');
  });
  await page.goto(URL, { waitUntil: 'networkidle' });
  return { ctx, page, errs };
}
const fokus = async (page) => {
  await page.locator('[data-act="start-session"]').first().click();
  await page.locator('.focus-fig .fig-torso').first().waitFor();
};
// Bewegt sich die Figur? Der Rumpf allein genügt nicht (beim Bizepscurl steht
// er) – verglichen wird das ganze Bild, zweimal im Abstand.
const bild = (page, wo = '.focus-fig') => page.locator(`${wo} svg > g`).first().evaluate((g) => g.innerHTML);
const bewegtSich = async (page, wo) => {
  const a = await bild(page, wo);
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(150);
    if (await bild(page, wo) !== a) return true;
  }
  return false;
};

// 1. Reduzierte Bewegung: steht, mit Knopf.
{
  const { ctx, page, errs } = await seite(true);
  await fokus(page);
  const knopf = page.locator('.focus-fig .fig-play');
  check(await knopf.count() === 1, '1 reduzierte Bewegung: an der Figur steht ein Knopf');
  check((await knopf.textContent()).includes('Bewegung zeigen'), `1 er heißt „▶ Bewegung zeigen" („${await knopf.textContent()}")`);
  check(await knopf.getAttribute('aria-pressed') === 'false', '1 … und ist nicht gedrückt');
  check(!(await bewegtSich(page)), '1 von selbst steht die Figur still');
  const still = await bild(page);

  // 2. Ein Tipp: sie läuft – und der Tipp dreht die Figur nicht.
  await knopf.click();
  check(await bewegtSich(page), '2 nach „Bewegung zeigen" läuft die Figur');
  check((await knopf.textContent()).includes('Anhalten'), `2 der Knopf heißt jetzt „⏸ Anhalten" („${await knopf.textContent()}")`);
  check(await knopf.getAttribute('aria-pressed') === 'true', '2 … und ist gedrückt');
  check(await page.evaluate(() => localStorage.getItem('workout.figur.bewegung')) === '1',
    '2 das Gerät merkt sich die Wahl – unter einem eigenen Schlüssel');
  check(!(await page.evaluate(() => (localStorage.getItem('workout.state.v1') || '').includes('bewegung'))),
    '2 … nicht im Stand: Das Handy erbt sie nicht über den Abgleich');

  // 3. Neu geladen: läuft weiter, auch in der aufgeklappten Karte der Liste.
  await page.reload({ waitUntil: 'networkidle' });
  if (!(await page.locator('.focus-fig').count())) await fokus(page);
  await page.locator('.focus-fig .fig-torso').first().waitFor();
  check(await bewegtSich(page), '3 nach dem Neuladen läuft sie von selbst');
  check((await page.locator('.focus-fig .fig-play').textContent()).includes('Anhalten'), '3 der Knopf steht auf „⏸ Anhalten"');

  // 4. Anhalten: steht wieder, in derselben mittleren Stellung wie zuvor.
  await page.locator('.focus-fig .fig-play').click();
  check(!(await bewegtSich(page)), '4 nach „Anhalten" steht die Figur wieder');
  check(await bild(page) === still, '4 … in der mittleren Stellung wie am Anfang');
  check(await page.evaluate(() => localStorage.getItem('workout.figur.bewegung')) === null, '4 die Wahl ist wieder weg');
  check((await page.locator('.focus-fig .fig-play').textContent()).includes('Bewegung zeigen'), '4 der Knopf heißt wieder „▶ Bewegung zeigen"');

  // 5. Der Knopf liegt im Kasten und verdeckt den Dreh-Hinweis nicht.
  const lage = await page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    const k = r('.focus-fig .fig-play'); const f = r('.focus-fig'); const h = r('.focus-fig .fig-hint');
    return {
      drin: k.left >= f.left && k.right <= f.right && k.top >= f.top && k.bottom <= f.bottom,
      frei: k.right <= h.left || k.left >= h.right || k.bottom <= h.top || k.top >= h.bottom,
      hoch: k.height,
    };
  });
  check(lage.drin, '5 der Knopf liegt ganz im Kasten der Figur');
  check(lage.frei, '5 … und nicht über „↔ ziehen zum Drehen"');
  check(lage.hoch >= 24, `5 … und ist groß genug zum Treffen (${Math.round(lage.hoch)} px)`);
  check(errs.length === 0, `1–5 keine Fehler in der Konsole (${errs.join(' | ').slice(0, 200)})`);
  await ctx.close();
}

// 6. Reduzierte Bewegung, die kleinen Figuren unter „Verletzt": kein Knopf.
{
  const { ctx, page } = await seite(true);
  const n = await page.evaluate(async () => {
    const { mountFigure: m } = await import('./js/figure.js');
    const host = document.createElement('div');
    host.className = 'inj-fig no-hint';
    host.style.cssText = 'position:fixed;left:0;top:0;width:108px;height:168px';
    document.body.appendChild(host);
    m(host, 'stand', false, null, []);
    return host.querySelectorAll('.fig-play').length;
  });
  check(n === 0, '6 die kleinen Figuren unter „Verletzt" bekommen keinen Knopf');
  await ctx.close();
}

// 7. Ohne reduzierte Bewegung: kein Knopf, die Figur läuft wie immer.
{
  const { ctx, page, errs } = await seite(false);
  await fokus(page);
  check(await page.locator('.fig-play').count() === 0, '7 ohne reduzierte Bewegung gibt es keinen Knopf');
  check(await bewegtSich(page), '7 … und die Figur läuft von selbst');
  check(errs.length === 0, `7 keine Fehler in der Konsole (${errs.join(' | ').slice(0, 200)})`);
  await ctx.close();
}

await browser.close();
console.log(fails ? `${fails} gescheitert` : 'alles grün');

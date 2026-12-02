/*
 * Mahlzeit v25: Unter „Werte“ oben Reiter, darunter immer nur eine Karte.
 * Tobi, 2.12.2026: „Außerdem ist das User interface noch immer ziemlich
 * unübersichtlich. Vllt oben Reiter "Schlaf", "Schritte" usw?“
 *
 * Geprüft: sieben Reiter, je einer zeigt genau seine Karte; der zuletzt
 * offene bleibt nach Neuladen offen; der rote Punkt bei „Medizin“, wenn ein
 * Rezept fällig ist; „Alle Medikamente“ auf Heute führt dorthin; Eintragen
 * geht im Reiter wie vorher; ohne Netz.
 */
import { oeffne, pruefer, werteReiter } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-02';
const STAND = {
  v: 1, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG }, essenTeilen: false,
  tage: { [TAG]: [{ id: 'a', n: 'Apfel', p: '1 Stück', m: 1, kcal: 80, z: 'morgens' }] },
  werte: [{ id: 'g', art: 'gewicht', tag: TAG, wert: 98.4 }, { id: 's', art: 'schritte', tag: TAG, wert: 6400, quelle: 'uhr' }],
  medis: [{ id: 'm', n: 'Tablette A', arzt: '', proTag: 2, vorrat: 10, vorratTag: TAG }],
};
const KARTEN = { gewicht: 'karte-gewicht', zucker: 'karte-zucker', druck: 'karte-druck', medis: 'karte-medis', schlaf: 'karte-schlaf', schritte: 'karte-schritte', hba1c: 'karte-hba1c' };
const sichtbareKarten = (page) => page.locator('#ansicht section.karte').evaluateAll((els) => els.map((e) => e.id));

const o = await oeffne({ tag: TAG, stand: STAND });
const { page } = o;
let anfragen = 0;
await o.ctx.route('**/*', (r) => { if (/supabase|openfoodfacts/.test(r.request().url())) { anfragen++; return r.abort(); } return r.fallback(); });
await page.click('#reiter-werte');
const reiter = await page.locator('.werte-reiter [data-tun="werte-reiter"]').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').replace(' ●', '').trim()));
check(reiter.length === 7 && reiter.join('|') === '⚖️ Gewicht|🩸 Zucker|❤️ Blutdruck|💊 Medizin|😴 Schlaf|👟 Schritte|🧪 HbA1c', `sieben Reiter oben (${reiter.join(' | ')})`);
check(JSON.stringify(await sichtbareKarten(page)) === '["karte-gewicht"]', 'zuerst nur Gewicht');
for (const [r, id] of Object.entries(KARTEN)) {
  await werteReiter(page, r);
  const da = await sichtbareKarten(page);
  check(da.length === 1 && da[0] === id && await page.locator(`[data-r="${r}"]`).getAttribute('aria-selected') === 'true', `Reiter ${r}: nur seine Karte (${da.join(', ')})`);
}
// Eintragen im Reiter wie vorher
await werteReiter(page, 'schritte');
check((await page.locator('#karte-schritte').innerText()).includes('6.400'), 'Schritte: der Wert von der Uhr steht da');
await werteReiter(page, 'druck');
await page.fill('#w-druck', '132');
await page.fill('#w-druck-dia', '84');
await page.click('#karte-druck button[type="submit"]');
check((await o.gespeichert()).werte.some((w) => w.art === 'druck' && w.wert === 132) && JSON.stringify(await sichtbareKarten(page)) === '["karte-druck"]', 'Blutdruck eingetragen – der Reiter bleibt offen');
// Gemerkt
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
await page.click('#reiter-werte');
check(JSON.stringify(await sichtbareKarten(page)) === '["karte-druck"]', 'nach Neuladen: wieder der zuletzt offene Reiter');
check(!JSON.stringify(await o.gespeichert()).includes('wertereiter'), 'gemerkt auf dem Handy, nicht im Stand (zieht nicht mit der Sicherung um)');
// Punkt bei Medizin, „Alle Medikamente“ auf Heute
check(await page.locator('[data-r="medis"] .punkt').count() === 1, 'Medizin: roter Punkt – für Tablette A ist ein Rezept fällig');
await page.click('#reiter-heute');
await page.click('#medi-hinweis [data-tun="zu-medis"]');
check(JSON.stringify(await sichtbareKarten(page)) === '["karte-medis"]' && await page.locator('#reiter-werte').getAttribute('aria-current') === 'page', '„Alle Medikamente“ auf Heute öffnet Werte → Medizin');
check(o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).length === 0, `ohne Netz: keine Fehler (${anfragen} Anfragen abgebrochen) ${o.fehler.join(' | ')}`);
await o.browser.close();

// Ohne fälliges Rezept kein Punkt
const o2 = await oeffne({ tag: TAG, stand: { ...STAND, medis: [{ ...STAND.medis[0], vorrat: 100 }] } });
await o2.page.click('#reiter-werte');
check(await o2.page.locator('[data-r="medis"] .punkt').count() === 0, 'nichts fällig: kein Punkt');
await o2.browser.close();

ende();

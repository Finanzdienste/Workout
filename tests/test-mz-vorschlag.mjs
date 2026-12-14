/*
 * Mahlzeit v34: Vorschlag für Frühstück (Tobis Bowl) und Mittag (Hähnchen mit
 * Gemüse). Tobi, 12.12.2026: „Er soll mal zb zum Frühstück einfach Sone bowl
 * essen wie ich sie ess und zum Mittag einfach chicken mit Gemüse“ – „Du weißt
 * was in meiner bowl ist. Das hab ich in der Boxenstopp app besprochen“.
 *
 * Geprüft: die Bowl in der Liste (Werte wie in Boxenstopp), die Karte morgens
 * mit „Gegessen“ und „Zutaten für 7 Tage“, die Hähnchen-Rezepte bis mittags,
 * wann die Karte wegbleibt, „Keine Vorschläge mehr“ – und ohne Netz.
 */
import { chromium } from 'playwright';
import { NACH_ID } from '../mahlzeit/js/lebensmittel.js';
import * as VK from '../mahlzeit/js/vorkochen.js';
import * as W from '../mahlzeit/js/wochenblick.js';
import { starte } from './server.mjs';
import { uhrStellen } from './sd-hilfe.mjs';
import { oeffne, pruefer, SCHLUESSEL } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const HEUTE = '2026-12-14';

// --- Die Bowl --------------------------------------------------------------------------------
const bowl = NACH_ID.get('tobi_bowl');
check(bowl && bowl.kcal === 440 && bowl.ei === 32 && bowl.kh === 40 && bowl.zu === 19 && bowl.k === 'rezepte', 'Tobis Bowl: 440 kcal, 32 g Eiweiß, 40 g KH, 19 g Zucker, unter Rezepte');
check(/141 g Skyr/.test(bowl.p) && /27 g Haferflocken/.test(bowl.p) && /Erdnussbutter/.test(bowl.p) && /Apfel/.test(bowl.p) && /Whey/.test(bowl.p), 'Zutaten wie in Boxenstopp');
check(W.portionen({ f: 'tobi_bowl', n: bowl.n, m: 1 }) === 1, 'zählt als eine Portion Obst für „5 am Tag“');
check(VK.FRUEHSTUECK.einkauf.length === 5 && VK.FRUEHSTUECK.einkauf.find((z) => z.k === 'skyr').q === 987, 'Einkauf für 7 Tage: fünf Zutaten, 987 g Skyr');
check(VK.MITTAG.every((id) => VK.VK_NACH_ID.has(`vk-${id}`)), 'die Mittags-Rezepte gibt es in „Vorkochen“');
const [a, b] = VK.mittagFuer(HEUTE);
const [c] = VK.mittagFuer('2026-12-15');
check(a !== b && c === b, 'jeden Tag zwei, am nächsten Tag weitergerückt');

const willkommen = { willkommen: '2026-11-01', wochenblick: HEUTE };

// --- Morgens ----------------------------------------------------------------------------------
let app = await oeffne({ tag: HEUTE, zeit: '07:30', stand: { v: 1, tage: {}, hinweise: willkommen } });
let { page } = app;
check(await page.isVisible('#vs-frueh') && await page.isVisible('#vs-mittag'), 'morgens: Frühstück und Mittag');
check((await page.textContent('#vs-frueh')).includes('Frühstück wie Tobi') && (await page.textContent('#vs-frueh')).includes('440 kcal'), 'Frühstück wie Tobi, mit kcal');
check(await page.locator('#vs-mittag .vk-sache').count() === 2 && (await page.textContent('#vs-mittag')).includes('Hähnchen'), 'zwei Hähnchen-Rezepte');
await page.click('#vs-einkauf');
const ek = (await app.gespeichert()).einkauf.items;
check(ek.skyr?.teile?.fruehstueck?.q === 987 && ek.aepfel?.c === 'obst', 'Zutaten für 7 Tage auf der Einkaufsliste');
check((await page.textContent('#vs-einkauf')).includes('Auf der Einkaufsliste'), 'Knopf sagt: steht drauf');
await page.click('#vs-einkauf');
check(await page.isVisible('#reiter-einkauf[aria-current="page"], .ek-zeile[data-k="skyr"]'), 'antippen: zur Einkaufsliste');
check((await page.textContent('.ek-zeile[data-k="skyr"]')).includes('Frühstücks-Bowl'), 'in der Zeile steht, wofür');
await page.click('#reiter-heute');
await page.click('#vs-bowl');
const e = (await app.gespeichert()).tage[HEUTE][0];
check(e.f === 'tobi_bowl' && e.z === 'morgens' && e.kcal === 440, 'Gegessen: als Frühstück eingetragen');
check(!(await page.isVisible('#vs-frueh')) && await page.isVisible('#vs-mittag'), 'danach nur noch das Mittag');
check((await page.textContent('#fuenf-text')).includes('1 von 5'), 'und ein Punkt bei „5 am Tag“');
await page.click('#vs-mittag .vk-sache >> nth=0');
check(await page.isVisible('#ebene') && (await page.textContent('#ebene')).includes('Hähnchen'), 'Rezept antippen: öffnet es');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

// --- Wann die Karte wegbleibt ---------------------------------------------------------------
app = await oeffne({ tag: HEUTE, zeit: '15:00', stand: { v: 1, tage: {}, hinweise: willkommen } });
check(!(await app.page.isVisible('#vorschlag')), 'nachmittags: keine Karte');
await app.browser.close();
app = await oeffne({ tag: HEUTE, zeit: '12:00', stand: { v: 1, tage: {}, hinweise: willkommen } });
check(!(await app.page.isVisible('#vs-frueh')) && await app.page.isVisible('#vs-mittag'), 'mittags: nur noch Mittag');
await app.page.click('#vs-aus');
check(!(await app.page.isVisible('#vorschlag')) && (await app.gespeichert()).hinweise.vorschlagAus === true, '„Keine Vorschläge mehr“: weg, gemerkt');
await app.page.click('#meldung button');
check(await app.page.isVisible('#vorschlag'), 'Rückgängig: wieder da');
await app.browser.close();
app = await oeffne({ tag: HEUTE, zeit: '07:30', stand: { v: 1, tage: {}, hinweise: {} } });
check(!(await app.page.isVisible('#vorschlag')), 'nicht neben dem ersten Hallo');
await app.browser.close();

// --- Ohne Netz ------------------------------------------------------------------------------
const PORT = 8118;
let server = await starte(PORT, 0);
const b2 = await chromium.launch();
const ctx = await b2.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
await ctx.addInitScript(uhrStellen);
await ctx.addInitScript(({ k, s }) => {
  try {
    if (!localStorage.getItem('__testtag')) localStorage.setItem('__testtag', '2026-12-14');
    if (!localStorage.getItem('__testzeit')) localStorage.setItem('__testzeit', '07:30');
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s));
  } catch { /* about:blank */ }
}, { k: SCHLUESSEL, s: { v: 1, tage: {}, hinweise: { ...willkommen, wetteGefragt: HEUTE, fuehrungFertig: true } } });
await ctx.route(/supabase\.co|openfoodfacts\.org/, (r) => r.abort());
page = await ctx.newPage();
await page.goto(`http://127.0.0.1:${PORT}/mahlzeit/index.html`, { waitUntil: 'networkidle' });
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload({ waitUntil: 'networkidle' });
await new Promise((fertig) => { server.closeAllConnections(); server.close(() => fertig()); });
server = null;
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
await page.click('#vs-einkauf');
await page.click('#reiter-heute');
await page.click('#vs-bowl');
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
const st = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SCHLUESSEL);
check(st.tage['2026-12-14']?.[0]?.f === 'tobi_bowl' && st.einkauf.items.skyr, 'ohne Netz: Bowl eingetragen und Zutaten auf der Liste, nach dem Neuladen noch da');
await b2.close();
ende();

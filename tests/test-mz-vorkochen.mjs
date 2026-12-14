/*
 * Mahlzeit v30: die Rezepte aus Boxenstopp als Vorschläge. Tobi, 2.12.2026:
 * „Können ja auch unsere ganzen Rezepte aus der Boxenstopp app bei ihm als
 * Vorschläge machen, natürlich mit seinen Zielen usw“.
 *
 * Geprüft: alle 50 Rezepte mit Werten je Box und geschätztem Zucker, ohne
 * Boxenstopps Rechner-Schritte; nach seinen Zielen sortiert (was heute noch
 * in kcal- und Zuckerziel passt, zuerst); auf „Heute“ drei Ideen zum
 * Eintragen mit Rezept, ausblendbar; im Essen der Bereich „Vorkochen“ mit
 * Filter und in der Suche; Bilder, die nicht kommen, verschwinden; ohne
 * Netz kommen gesehene Bilder aus dem Vorrat des Workers.
 */
import { readFileSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import * as VK from '../mahlzeit/js/vorkochen.js';
import { ROOT, ABLAGE } from './umgebung.mjs';
import { starte } from './server.mjs';
import { uhrStellen } from './sd-hilfe.mjs';
import { oeffne, pruefer, SCHLUESSEL } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-02';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEklEQVR4nGP4z8CAB+GTG8HSALfKY52fTcuYAAAAAElFTkSuQmCC', 'base64');

// --- Die Daten ---------------------------------------------------------------------
const { VORKOCHEN } = VK;
check(VORKOCHEN.length === 50, `alle 50 Rezepte aus Boxenstopp (${VORKOCHEN.length})`);
const ohneWerte = VORKOCHEN.filter((r) => !(r.topf.kcal > 2000 && r.topf.ei > 0 && r.topf.kh > 0 && r.topf.zu > 0));
check(!ohneWerte.length, `jedes mit Werten für den Topf und geschätztem Zucker (${ohneWerte.map((r) => r.id).join(', ') || 'alle'})`);
const zuVielZucker = VORKOCHEN.filter((r) => r.topf.zu > r.topf.kh);
check(!zuVielZucker.length, 'nie mehr Zucker als Kohlenhydrate');
const chili = VK.VK_NACH_ID.get('vk-chili');
check(chili && chili.kcal === Math.round(chili.vk.topf.kcal / 8) && chili.p === '1 Box (Topf für 8)', `je Box ein Achtel vom Topf (Chili: ${chili?.kcal} kcal, ${chili?.zu} g Zucker)`);
check(chili.zu >= 8 && chili.zu <= 20, `Zucker im Chili plausibel – Tomaten, Paprika, Süßkartoffel, Mais (${chili.zu} g je Box)`);
const roh = JSON.stringify(VORKOCHEN.map((r) => r.schritte));
check(!/\{[a-z0-9_.-]+\}/i.test(roh), 'Mengen in den Schritten eingesetzt (keine {platzhalter})');
check(!/Rechner/.test(roh), 'ohne Boxenstopps Rechner – den hat Mahlzeit nicht');
check(VORKOCHEN.every((r) => r.zutaten.length >= 4 && r.schritte.length >= 2 && /\.webp\?v=/.test(r.bild)), 'jedes mit Zutaten, Schritten und Bild');
const daten = readFileSync(path.join(ROOT, 'mahlzeit/js/vorkochen-daten.js'), 'utf8');
check(/Erzeugt von mahlzeit\/tools\/boxenstopp-rezepte\.mjs/.test(daten), 'die Daten sagen, woher sie kommen');

// --- Nach seinen Zielen ---------------------------------------------------------------
const leer = { tage: {}, ziel: null };
check(VK.frei(leer, TAG).kcal === null && VK.frei(leer, TAG).zu === 50, 'ohne kcal-Ziel: nur Zucker zählt (Standard 50 g)');
const s1 = VK.vorschlaege(leer, TAG);
check(s1.length === 50 && s1.every((l, i) => !i || s1[i - 1].zu <= l.zu), 'sortiert nach wenig Zucker');
const satt = { tage: { [TAG]: [{ kcal: 1700, zu: 10, m: 1 }] }, ziel: 2000 };
const s2 = VK.vorschlaege(satt, TAG);
const f2 = VK.frei(satt, TAG);
check(f2.kcal === 300 && s2.every((l) => VK.passt(l, f2).kcal === false), 'nur noch 300 kcal frei: keine Box passt mehr');
const halb = { tage: { [TAG]: [{ kcal: 900, zu: 42, m: 1 }] }, ziel: 2000 };
const f3 = VK.frei(halb, TAG);
const s3 = VK.vorschlaege(halb, TAG);
const erste = s3.findIndex((l) => VK.passt(l, f3).zu === false);
check(erste > 0 && s3.slice(0, erste).every((l) => l.zu <= 8) && s3.slice(erste).every((l) => l.zu > 8), `8 g Zucker frei: erst die Boxen mit höchstens 8 g (${erste} Stück), dann der Rest`);
const nurRind = VK.vorschlaege(leer, TAG, { art: 'Rind' });
check(nurRind.length > 5 && nurRind.every((l) => l.vk.art === 'Rind'), `Filter Rind (${nurRind.length})`);
const i1 = VK.ideen(halb, TAG);
const i2 = VK.ideen(halb, '2026-12-03');
check(i1.length === 3 && new Set(i1.map((l) => l.id)).size === 3 && i1.every((l) => VK.passt(l, f3).zu !== false), 'drei Ideen, alle passend');
check(i1.map((l) => l.id).join() !== i2.map((l) => l.id).join(), 'am nächsten Tag andere');
check(VK.heuteText(chili, { kcal: 1100, zu: 8 }) === `Heute: danach noch ${1100 - chili.kcal} kcal frei, ${chili.zu - 8} g über deinem Zuckerziel.`, `Satz zu heute: ${VK.heuteText(chili, { kcal: 1100, zu: 8 })}`);
check(VK.dauer(115) === '1 Std. 55 Min.' && VK.dauer(60) === '1 Std.' && VK.dauer(45) === '45 Min.', 'Dauer lesbar');

// --- In der App -------------------------------------------------------------------------
const STAND = {
  v: 1, ziel: 2000, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG, wetteGefragt: TAG, fuehrungFertig: true }, essenTeilen: false, werte: [],
  tage: { [TAG]: [{ id: 'e1', n: 'Brötchen', p: '', m: 1, kcal: 600, kh: 80, ei: 20, zu: 10, z: 'morgens' }] },
};
const o = await oeffne({ tag: TAG, zeit: '12:10', stand: STAND });
const { page } = o;
let bilder = 0;
await o.ctx.route('**/Boxenstopp/bilder/rezepte/**', (r) => {
  bilder++;
  return /chili\.webp/.test(r.request().url()) ? r.abort() : r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
});
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
const karte = page.locator('#vk-karte');
check(await karte.count() === 1, 'auf „Heute“: „Ideen zum Vorkochen“');
check(await karte.locator('.vk-sache').count() === 3, 'mit drei Rezepten');
const zeile = await karte.locator('.vk-sache').first().innerText();
check(/kcal · \d+ g Zucker · \d+ g Eiweiß/.test(zeile), `je Zeile kcal, Zucker, Eiweiß (${zeile.replace(/\n/g, ' ')})`);
await page.waitForFunction(() => [...document.querySelectorAll('#vk-karte img.vk-bild')].every((i) => i.complete));
check(await page.evaluate(() => [...document.querySelectorAll('#vk-karte img.vk-bild')].every((i) => i.naturalWidth > 0)), 'Bilder von Boxenstopp (gleicher Ursprung)');
const name = (await karte.locator('.vk-sache .sache-name').first().innerText()).split('\n')[0];
await karte.locator('.vk-sache').first().click();
await page.waitForSelector('#vk-zutaten');
check((await page.locator('#ebene h2').innerText()) === name, `ein Tipp öffnet das Rezept (${name})`);
check(await page.locator('#vk-text').count() === 1 && await page.locator('#vk-schritte h4').count() >= 2, 'mit Beschreibung und Schritten');
const heuteSatz = await page.locator('#vk-heute').innerText();
check(/^Heute: danach noch [\d.]+ kcal frei, \d+ g Zucker frei\.$/.test(heuteSatz), `wie es heute passt: „${heuteSatz}“`);
check(!/ungesund|schlecht|Achtung|verboten/i.test(await page.locator('#ebene').innerText()), 'ohne Urteil');
await page.click('[data-tun="menge"][data-m="1.5"]');
check(/danach noch/.test(await page.locator('#vk-heute').innerText()) && (await page.locator('#vk-heute').innerText()) !== heuteSatz, 'mit 1½ Boxen rechnet der Satz mit');
await page.click('[data-tun="menge"][data-m="1"]');
await page.click('#eintragen');
await page.waitForSelector('#eingetragen');
let stand = await o.gespeichert();
const neu = stand.tage[TAG].at(-1);
const sache = VK.VK_SACHEN.find((l) => l.n === name);
check(neu.f === sache.id && neu.kcal === sache.kcal && neu.zu === sache.zu && neu.ei === sache.ei && neu.z === 'mittags', `eingetragen: 1 Box, ${neu.kcal} kcal, ${neu.zu} g Zucker, mittags`);
// Bereich im Essen
await page.click('#eingetragen [data-tun="ebene-zu"]');
await page.click('#essen-knopf');
await page.click('[data-tun="bereich"][data-bereich="vorkochen"]');
check(await page.locator('#vk-liste .vk-sache').count() === 50, 'unter ＋ Essen: Bereich „Vorkochen“ mit allen 50');
check(/Nach deinen Zielen sortiert \(2\.000 kcal, 50 g Zucker am Tag\)/.test(await page.locator('#vk-ziel').innerText()), 'sagt, wonach sortiert ist');
await page.click('[data-tun="vk-art"][data-art="Pute"]');
const pute = await page.locator('#vk-liste .vk-sache').count();
check(pute === VK.vorschlaege(STAND, TAG, { art: 'Pute' }).length && pute > 0 && pute < 50, `Filter Pute (${pute})`);
await page.click('[data-tun="bereich"][data-bereich=""]');
await page.fill('#suche', 'Chili con');
check(await page.locator('#trefferliste .sache', { hasText: 'Chili con Carne mit Süßkartoffel' }).count() === 1, 'die Suche findet die Rezepte');
await page.locator('#trefferliste .sache', { hasText: 'Chili con Carne mit Süßkartoffel' }).click();
await page.waitForSelector('#vk-zutaten');
await page.waitForFunction(() => document.querySelector('img.vk-bild.gross')?.hidden === true);
check(true, 'ein Bild, das nicht kommt, verschwindet statt kaputt zu stehen');
await page.click('[data-tun="zurueck-suche"]');
await page.click('[data-tun="ebene-zu"]');
// Ausblenden
await page.click('#vk-karte [data-hinweis="vorkochenAus"]');
stand = await o.gespeichert();
check(await page.locator('#vk-karte').count() === 0 && !!stand.hinweise.vorkochenAus, 'ausblendbar – der Bereich im Essen bleibt');
const seitenFehler = o.fehler.filter((f) => f.startsWith('PAGEERROR'));
check(!seitenFehler.length, `keine Fehler auf der Seite ${seitenFehler.join(' | ')}`);
check(bilder > 0, `Bilder angefragt (${bilder})`);
await o.browser.close();

// --- Ohne Netz: gesehene Bilder aus dem Vorrat --------------------------------------------
// Ein eigener Server, der wirklich ausgeht – Anfragen des Workers fängt
// Playwrights route() nicht ab. Daneben ein Ordner Boxenstopp mit Bildern.
const WURZEL = path.join(ABLAGE, 'vorkochen-wurzel');
rmSync(WURZEL, { recursive: true, force: true });
mkdirSync(path.join(WURZEL, 'Boxenstopp/bilder/rezepte'), { recursive: true });
symlinkSync(path.join(ROOT, 'mahlzeit'), path.join(WURZEL, 'mahlzeit'));
VORKOCHEN.forEach((r) => writeFileSync(path.join(WURZEL, 'Boxenstopp/bilder/rezepte', r.bild.split('?')[0]), PNG));
const PORT = 8115;
let server = await starte(PORT, 0, WURZEL);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
await ctx.addInitScript(uhrStellen);
await ctx.addInitScript(({ s, k, t }) => {
  try {
    if (localStorage.getItem('__vk')) return;
    localStorage.setItem('__vk', '1');
    localStorage.setItem('__testtag', t);
    localStorage.setItem('__testzeit', '12:10');
    localStorage.setItem(k, JSON.stringify(s));
  } catch { /* about:blank */ }
}, { s: STAND, k: SCHLUESSEL, t: TAG });
await ctx.route(/supabase\.co|openfoodfacts\.org/, (r) => r.abort());
const seite = await ctx.newPage();
const url = `http://127.0.0.1:${PORT}/mahlzeit/index.html`;
await seite.goto(url, { waitUntil: 'networkidle' });
await seite.evaluate(() => navigator.serviceWorker.ready);
await seite.reload({ waitUntil: 'networkidle' });
check(await seite.evaluate(() => !!navigator.serviceWorker.controller), 'der Mahlzeit-Worker steuert die Seite');
const geladen = () => seite.waitForFunction(() => {
  const b = [...document.querySelectorAll('#vk-karte img.vk-bild')];
  return b.length === 3 && b.every((i) => i.complete);
}).then(() => seite.evaluate(() => [...document.querySelectorAll('#vk-karte img.vk-bild')].filter((i) => i.naturalWidth > 0 && !i.hidden).length));
check(await geladen() === 3, 'mit Netz: drei Bilder');
const imVorrat = await seite.evaluate(async () => (await (await caches.open('mahlzeit-bilder')).keys()).length);
check(imVorrat >= 3, `im eigenen Vorrat „mahlzeit-bilder“ (${imVorrat})`);
await new Promise((fertig) => { server.closeAllConnections(); server.close(() => fertig()); });
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
check(await geladen() === 3, 'ohne Netz: dieselben drei Bilder aus dem Vorrat');
await seite.click('#vk-alle');
check(await seite.locator('#vk-liste .vk-sache').count() === 50, 'ohne Netz: alle 50 Rezepte da');
server = null;
await browser.close();
rmSync(WURZEL, { recursive: true, force: true });

const sw = readFileSync(path.join(ROOT, 'mahlzeit/sw.js'), 'utf8');
check(/k !== BILDER/.test(sw), 'eine neue Fassung räumt den Bilder-Vorrat nicht weg');
ende();

/*
 * Mahlzeit v31: die Einkaufsliste wie in Boxenstopp. Tobi, 5.12.2026:
 * „Lass noch ne einkaufslisten Funktion ergänzen so wie in der app von Amy
 * und mir“.
 *
 * Geprüft: Abteilung aus dem Namen (Boxenstopps Stichwörter), „2 kg
 * Kartoffeln“ mit Menge, doppelt eintippen, Bereiche in Einkaufsreihenfolge;
 * die Zutaten eines Vorkochen-Rezepts mit einem Tipp drauf (ohne Vorrat wie
 * Öl), gleiche Zutaten zweier Rezepte addiert, Rezept wieder runter; abhaken,
 * verschieben (gemerkt), löschen mit Rückgängig, Erledigtes weg, teilen;
 * alles bleibt nach dem Neuladen – und alles geht ohne Netz.
 */
import { chromium } from 'playwright';
import * as EK from '../mahlzeit/js/einkauf.js';
import { ordnen } from '../mahlzeit/js/rechnen.js';
import { VORKOCHEN } from '../mahlzeit/js/vorkochen-daten.js';
import { starte } from './server.mjs';
import { uhrStellen } from './sd-hilfe.mjs';
import { oeffne, pruefer, SCHLUESSEL } from './mz-hilfe.mjs';

const { check, ende } = pruefer();

// --- Rechnen ohne Browser -------------------------------------------------------------
const raten = (t) => EK.abteilungRaten(t);
check(raten('Bananen') === 'obst' && raten('Klopapier') === 'haushalt' && raten('Zahnpasta') === 'haushalt', 'Abteilung geraten: Bananen → Obst, Klopapier/Zahnpasta → Haushalt');
check(raten('Kokosmilch') === 'konserven' && raten('Eier') === 'kuehl' && raten('Hähnchenbrust') === 'fleisch' && raten('Rapsöl') === 'vorrat', 'Kokosmilch nicht bei der Milch, Eier gekühlt, Öl im Vorrat');
check(raten('Geschenkpapier') === 'sonstiges', 'Unbekanntes: Sonstiges');
const g1 = EK.eingabeLesen('2 kg Kartoffeln');
const g2 = EK.eingabeLesen('6 Bananen');
const g3 = EK.eingabeLesen('Milch');
check(g1.n === 'Kartoffeln' && g1.menge === '2 kg' && g2.n === 'Bananen' && g2.menge === '6 Stk' && g3.n === 'Milch' && !g3.menge, '„2 kg Kartoffeln“, „6 Bananen“, „Milch“ gelesen');

const e = EK.leer();
check(EK.dazu(e, '2 kg kartoffeln').was === 'neu' && e.items['n:kartoffeln'].n === 'Kartoffeln', 'neuer Eintrag, groß geschrieben');
check(EK.dazu(e, 'Kartoffeln').was === 'schon' && e.items['n:kartoffeln'].menge === '2 kg', 'noch mal eingetippt: „steht schon drauf“, Menge bleibt');
check(EK.dazu(e, '   ').was === 'leer', 'leer: nichts');

const chili = VORKOCHEN.find((r) => r.id === 'chili');
const butter = VORKOCHEN.find((r) => r.id === 'butter-chicken');
check(VORKOCHEN.every((r) => r.einkauf.length >= 3 && r.einkauf.every((z) => z.q > 0 && z.u && EK.ABTEILUNGEN.some((a) => a.id === z.c))), 'jedes Rezept bringt Zutaten mit Menge, Einheit und Abteilung mit');
check(!VORKOCHEN.some((r) => r.einkauf.some((z) => /^(oel|olivenoel|butter|salz)$/.test(z.k))) && chili.vorrat.length > 0, 'Vorrat (Öl, Butter, Brühe) kommt nicht auf die Liste, steht aber dabei');
EK.rezeptDrauf(e, chili);
EK.rezeptDrauf(e, butter);
const zw = e.items.zwiebeln;
check(EK.mengeText('zwiebeln', zw) === '600 g (≈ 6 Stück)', `Zwiebeln aus zwei Rezepten addiert: ${EK.mengeText('zwiebeln', zw)}`);
const namen = (rid) => VORKOCHEN.find((r) => r.id === rid).kurz;
check(EK.herkunftText(zw, namen) === 'Chili con Carne 300 g · Butter Chicken 300 g', `mit Herkunft: ${EK.herkunftText(zw, namen)}`);
check(EK.mengeText('kidney', e.items.kidney) === '2 Dosen', 'Dosen bleiben Dosen');
check(EK.rezepteDrauf(e).join() === 'chili,butter-chicken', 'beide Rezepte stehen drauf');

const reihe = EK.nachBereichen(e).map((g) => g.bereich.id);
check(reihe.join() === 'frisch,tierisch,trocken', `Bereiche in Einkaufsreihenfolge: ${reihe.join(' → ')}`);
const tierisch = EK.nachBereichen(e).find((g) => g.bereich.id === 'tierisch').eintraege.map(([k]) => EK.abteilungVon(e, k, e.items[k]));
check(tierisch.indexOf('kuehl') > tierisch.lastIndexOf('fleisch'), 'erst Fleisch, dann Milchprodukte');

EK.haken(e, 'zwiebeln', true);
EK.rezeptRunter(e, 'butter-chicken');
check(e.items.zwiebeln?.fertig && e.items.zwiebeln.teile['butter-chicken'], 'Abgehaktes bleibt, wenn ein Rezept runterkommt');
check(!e.items.huettenkaese && e.items.kidney && e.items['n:kartoffeln'], 'Zutaten nur von Butter Chicken sind weg, Chili und eigene bleiben');
EK.rezeptDrauf(e, butter);
check(!e.items.zwiebeln.fertig && Object.keys(e.items.zwiebeln.teile).join() === 'butter-chicken', 'schon gekaufte Zeile fängt mit dem neuen Rezept neu an');

EK.dazu(e, 'Chicken Nuggets');
check(EK.abteilungVon(e, 'n:chicken-nuggets', e.items['n:chicken-nuggets']) === 'fleisch', 'Nuggets: Fleisch geraten');
EK.verschieben(e, 'n:chicken-nuggets', 'tk');
delete e.items['n:chicken-nuggets'];
EK.dazu(e, 'chicken nuggets');
check(EK.abteilungVon(e, 'n:chicken-nuggets', e.items['n:chicken-nuggets']) === 'tk', 'verschoben nach Tiefkühl – gemerkt fürs nächste Mal');

const text = EK.alsText(e);
check(text.startsWith('Einkaufsliste') && /\nFrisches:\n(- .*\n)*- 2 kg Kartoffeln\n/.test(text) && text.includes('- 300 g Zwiebeln (≈ 3 Stück)') && /\nTrockenes:\n/.test(text), 'als Text Bereich für Bereich');
const geordnet = ordnen({ einkauf: JSON.parse(JSON.stringify(e)) }).einkauf;
check(JSON.stringify(geordnet.items) === JSON.stringify(e.items) && geordnet.abt['n:chicken-nuggets'] === 'tk', 'der gespeicherte Stand kommt unverändert zurück');
const kaputt = EK.einkaufOrdnen({ items: { 'a b': { n: 'x' }, ok: { n: '<b>Brot</b>', c: 'quatsch', teile: { r: { q: -1, u: 'g' } } }, leer: { n: '' } }, abt: { x: 'nix' } });
check(Object.keys(kaputt.items).join() === 'ok' && kaputt.items.ok.c === 'sonstiges' && !Object.keys(kaputt.items.ok.teile).length && !Object.keys(kaputt.abt).length, 'Kaputtes wird aussortiert');
check(ordnen(null).einkauf && !Object.keys(ordnen(null).einkauf.items).length, 'neuer Stand: leere Liste');

// --- In der App ---------------------------------------------------------------------------
const { browser, page, fehler, gespeichert } = await oeffne({ tag: '2026-12-05', kontext: { permissions: ['clipboard-read', 'clipboard-write'] } });
await page.click('#reiter-einkauf');
check(await page.isVisible('#ek-leer'), 'Einkauf: leere Liste mit Hinweis');
const breit = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
check(breit, 'sechs Reiter passen aufs Handy (390 px, kein Querscrollen)');
const dazu = async (t) => { await page.fill('#ek-neu', t); await page.press('#ek-neu', 'Enter'); };
await dazu('2 kg Kartoffeln');
await dazu('Klopapier');
check(await page.textContent('[data-bereich="frisch"]').then((t) => t.includes('2 kg') && t.includes('Kartoffeln')), 'Kartoffeln mit Menge unter Frisches');
check(await page.isVisible('[data-bereich="extras"] >> text=Klopapier'), 'Klopapier unter Extras');
check(await page.evaluate(() => document.activeElement?.id) === 'ek-neu', 'das Feld bleibt zum Weitertippen');
await dazu('kartoffeln');
check(await page.textContent('#meldung').then((t) => t.includes('steht schon drauf')), 'doppelt: „steht schon drauf“');

// Ein Rezept aussuchen und seine Zutaten drauf
await page.click('#ek-rezept-suchen');
check(await page.textContent('#ebene h2') === 'Rezept zum Vorkochen', 'Rezept aussuchen – nicht „Was hast du gegessen?“');
await page.click('#vk-liste [data-id="vk-chili"]');
check(await page.isVisible('#vk-vorrat'), 'beim Rezept steht, was aus dem Vorrat kommt');
await page.click('#vk-drauf');
check(await page.textContent('#meldung').then((t) => t.includes('Chili con Carne')), 'Meldung: Zutaten stehen drauf');
check(await page.isVisible('#vk-ansehen') && await page.isVisible('#vk-runter'), 'danach: ansehen oder wieder runter');
await page.click('#vk-ansehen');
check(!(await page.isVisible('#ebene')) && await page.isVisible('#ek-rezepte >> text=Chili con Carne'), 'zur Liste – Chili unter „Für diese Rezepte“');
const zwiebelZeile = page.locator('.ek-zeile[data-k="zwiebeln"]');
check(await zwiebelZeile.textContent().then((t) => t.includes('300 g') && t.includes('Chili con Carne')), 'Zwiebeln mit Menge und Herkunft');
check(await page.locator('.ek-zeile[data-k="oel"]').count() === 0, 'kein Öl auf der Liste');

// Abhaken, verschieben, löschen mit Rückgängig
await page.click('.ek-zeile[data-k="zwiebeln"] .ek-haken');
check(await page.isVisible('#ek-wagen') && await page.locator('#ek-wagen .ek-zeile[data-k="zwiebeln"]').count() === 1, 'abgehakt: unter „Im Wagen“');
await page.click('.ek-zeile[data-k="n:klopapier"] .ek-text');
await page.click('#ek-abt [data-c="sonstiges"]');
check(await page.getAttribute('#ek-abt [data-c="sonstiges"]', 'aria-pressed') === 'true', 'Bereich gewählt');
await page.fill('#ek-menge', '1 Packung');
await page.click('#ebene button[type="submit"]');
check(await page.isVisible('[data-bereich="sonstiges"] >> text=Klopapier') && await page.textContent('.ek-zeile[data-k="n:klopapier"]').then((t) => t.includes('1 Packung')), 'verschoben und Menge gespeichert');
await page.click('.ek-zeile[data-k="n:kartoffeln"] .ek-text');
await page.click('#ek-weg');
check(await page.locator('.ek-zeile[data-k="n:kartoffeln"]').count() === 0, 'gelöscht');
await page.click('#meldung button');
check(await page.locator('.ek-zeile[data-k="n:kartoffeln"]').count() === 1, 'Rückgängig holt sie zurück');

// Teilen (ohne navigator.share: in die Zwischenablage)
await page.evaluate(() => { delete Object.getPrototypeOf(navigator).share; });
await page.click('#ek-teilen');
await page.waitForFunction(() => document.querySelector('#meldung')?.textContent.includes('Kopiert'));
const kopiert = await page.evaluate(() => navigator.clipboard.readText());
check(kopiert.startsWith('Einkaufsliste') && kopiert.includes('Frisches:') && kopiert.includes('Kartoffeln') && !kopiert.includes('Zwiebeln'), 'teilen: das Offene als Text, ohne Abgehaktes');

// Bleibt nach dem Neuladen
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
await page.click('#reiter-einkauf');
const st = await gespeichert();
check(st.einkauf.items.zwiebeln?.fertig === true && st.einkauf.abt['n:klopapier'] === 'sonstiges' && await page.isVisible('#ek-rezepte'), 'nach dem Neuladen alles noch da');
await page.click('#ek-wagen summary');
await page.click('#ek-erledigt-weg');
check(await page.locator('#ek-wagen').count() === 0 && (await gespeichert()).einkauf.items.zwiebeln === undefined, 'Erledigtes weg');
await page.click('#ek-rezepte button');
check(await page.locator('#ek-rezepte').count() === 0 && await page.locator('.ek-zeile[data-k="kidney"]').count() === 0 && await page.locator('.ek-zeile[data-k="n:kartoffeln"]').count() === 1, 'Rezept runter: seine Zutaten weg, eigene bleiben');
await page.click('#ek-leeren');
check(await page.isVisible('#ek-leer'), 'Liste leeren');
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
await browser.close();

// --- Ohne Netz ------------------------------------------------------------------------------
// Eigener Server, der wirklich ausgeht – Anfragen des Workers fängt route() nicht ab.
const PORT = 8116;
let server = await starte(PORT, 0);
const b2 = await chromium.launch();
const ctx = await b2.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
await ctx.addInitScript(uhrStellen);
await ctx.addInitScript(() => { try { if (!localStorage.getItem('__testtag')) localStorage.setItem('__testtag', '2026-12-05'); } catch { /* about:blank */ } });
await ctx.route(/supabase\.co|openfoodfacts\.org/, (r) => r.abort());
const seite = await ctx.newPage();
await seite.goto(`http://127.0.0.1:${PORT}/mahlzeit/index.html`, { waitUntil: 'networkidle' });
await seite.evaluate(() => navigator.serviceWorker.ready);
await seite.reload({ waitUntil: 'networkidle' });
await new Promise((fertig) => { server.closeAllConnections(); server.close(() => fertig()); });
server = null;
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
await seite.click('#reiter-einkauf');
await seite.fill('#ek-neu', 'Bananen');
await seite.press('#ek-neu', 'Enter');
await seite.click('#ek-rezept-suchen');
await seite.click('#vk-liste [data-id="vk-chili"]');
await seite.click('#vk-drauf');
await seite.click('#vk-ansehen');
check(await seite.isVisible('[data-bereich="frisch"] >> text=Bananen') && await seite.isVisible('.ek-zeile[data-k="zwiebeln"]'), 'ohne Netz: eintippen und Rezept drauf');
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
const offline = await seite.evaluate((k) => JSON.parse(localStorage.getItem(k)).einkauf.items, SCHLUESSEL);
check(offline['n:bananen'] && offline.zwiebeln, 'ohne Netz gespeichert, auch nach dem Neuladen');
await b2.close();
ende();

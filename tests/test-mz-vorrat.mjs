/*
 * Mahlzeit v37: der Vorrat – was Uwe zu Hause hat, mit Haltbarkeit, Strichcode
 * und Rezepten daraus. Uwe über Tobi, 14.12.2026: „Uwe will noch ne Funktion
 * dass man eingeben kann was man zuhause hat und darauf dann
 * Rezeptvorschläge gemacht werden. Am besten mit Barcode scan und
 * ablaufdatum“.
 *
 * Geprüft: Namen werden Zutaten der Rezepte (auch Namen von Open Food Facts),
 * Gewürze und Brot nicht; Haltbarkeit als Text und Reihenfolge; Rezepte nach
 * dem, was da ist und bald abläuft; nur das Fehlende auf die Einkaufsliste;
 * Gekauftes aus dem Wagen in den Vorrat; die Seite „🏠 Zu Hause“ mit
 * Eintippen, Datum, Antippen, Ändern, „Weg“ mit Rückgängig; Strichcode mit
 * Name von Open Food Facts; die Karte „Bald aufbrauchen“ auf Heute – und ohne
 * Netz: eintippen, scannen (der Name kommt nach, sobald Netz da ist).
 */
import { chromium } from 'playwright';
import * as VR from '../mahlzeit/js/vorrat.js';
import * as EK from '../mahlzeit/js/einkauf.js';
import { ordnen } from '../mahlzeit/js/rechnen.js';
import { starte } from './server.mjs';
import { uhrStellen } from './sd-hilfe.mjs';
import { oeffne, pruefer, SCHLUESSEL } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const HEUTE = '2026-12-14';
const OFFURL = /openfoodfacts\.org\/api\/v2\/product\//;
const EAN = '4000540000108';
const MAIS = { status: 1, product: { product_name: 'Gemüsemais', brands: 'Bonduelle', nutriments: { 'energy-kcal_100g': 80, carbohydrates_100g: 12 } } };

// --- Rechnen ohne Browser -------------------------------------------------------------
const raten = (t) => VR.schluesselRaten(VR.eingabeLesen(t).n);
check(raten('Hähnchenbrustfilet') === 'haehnchenbrust' && raten('Hähnchen') === 'haehnchenbrust', 'Hähnchenbrustfilet und Hähnchen → Hähnchenbrust');
check(raten('2 Dosen Kidneybohnen') === 'kidney' && raten('Ja! Kidney Bohnen rot') === 'kidney', 'Kidneybohnen – auch wie bei Open Food Facts geschrieben');
check(raten('Vollkornreis') === 'reis' && raten('Basmati Reis') === 'reis' && raten('Preiselbeeren') === null, 'Reis in Vollkornreis und Basmati, nicht in Preiselbeeren');
check(raten('Passierte Tomaten') === 'passata' && raten('Tomatenmark') === 'tomatenmark' && raten('Cherrytomaten') === 'kirschtomaten', 'Tomaten: passiert, Mark, Cherry auseinander');
check(raten('Paprikapulver') === null && raten('Gemüsebrühe') === null && raten('Eis Vanille') === null, 'Gewürz, Brühe und Eis sind keine Zutat');
check(raten('Brot') === null && raten('Butter') === null, 'Brot und Butter: nur in der Liste, ohne Rezept');
check(raten('Eier') === 'eier' && raten('Körniger Frischkäse') === 'huettenkaese' && raten('Frischkäse') === 'frischkaese', 'Eier, körniger Frischkäse ≠ Frischkäse');
check(VR.ZUTATEN.length > 80 && VR.ZUTATEN.every((z) => z.n && !/,|%/.test(z.n.replace('Rinderhack, mager', ''))), `${VR.ZUTATEN.length} Zutaten aus den Rezepten, mit kurzen Namen`);
const m = VR.eingabeLesen('2 Dosen Mais');
check(m.n === 'Mais' && m.menge === '2 Dosen', '„2 Dosen Mais“ gelesen');

const h = (t) => VR.haltbar(t, HEUTE);
check(h('2026-12-12').text === 'seit 2 Tagen abgelaufen' && h('2026-12-12').stufe === 'weg', 'abgelaufen');
check(h(HEUTE).text === 'läuft heute ab' && h('2026-12-15').text === 'läuft morgen ab' && h('2026-12-16').stufe === 'bald', 'heute, morgen, in 2 Tagen');
check(h('2026-12-20').text === 'noch 6 Tage' && h('2027-01-05').text === 'bis 5.1.' && h('') === null, 'eine Woche, später mit Datum, ohne Datum nichts');

const v = [];
let n = 0;
const id = () => `vr-${n++}`;
check(VR.dazu(v, { n: 'hähnchenbrust', ab: '2026-12-15' }, id()).was === 'neu' && v[0].n === 'Hähnchenbrust' && v[0].k === 'haehnchenbrust', 'neu, groß geschrieben, Zutat erkannt');
check(VR.dazu(v, { n: 'Hähnchenbrust', ab: '2026-12-15', menge: '500 g' }, id()).was === 'schon' && v.length === 1 && v[0].menge === '500 g', 'noch mal mit gleichem Datum: nicht doppelt, Menge übernommen');
check(VR.dazu(v, { n: 'Hähnchenbrust', ab: '2026-12-20' }, id()).was === 'neu' && v.length === 2, 'anderes Datum: zweite Packung');
for (const [name, ab] of [['Reis'], ['Brokkoli', '2026-12-16'], ['Zwiebeln'], ['Skyr', '2026-12-12'], ['Butter']]) VR.dazu(v, { n: name, ab }, id());
check(VR.sortiert(v).map((e) => e.n).join() === 'Skyr,Hähnchenbrust,Brokkoli,Hähnchenbrust,Butter,Reis,Zwiebeln', 'sortiert: was zuerst abläuft, oben; ohne Datum nach Name');
check(VR.bald(v, HEUTE).map((e) => e.n).join() === 'Skyr,Hähnchenbrust,Brokkoli', 'bald aufbrauchen: 2 Tage, Abgelaufenes eingeschlossen');

const vorschlaege = VR.rezepte(v, HEUTE);
check(vorschlaege.length >= 3 && vorschlaege.every((x) => x.da.length >= 2), `${vorschlaege.length} Rezepte mit mindestens zwei Zutaten`);
const erstes = vorschlaege[0];
check(erstes.da.map(VR.gruppe).includes('haehnchenbrust') && erstes.da.includes('brokkoli') && erstes.bald.includes('Brokkoli'), `vorn: was Hähnchen und Brokkoli verbraucht (${erstes.r.n})`);
check(!vorschlaege.some((x) => x.bald.includes('Skyr')), 'Abgelaufenes zählt als da, aber nicht als „aufbrauchen“');
check(VR.rezepte([{ id: 'x', n: 'Zwiebeln', k: 'zwiebeln' }, { id: 'y', n: 'Knoblauch', k: 'knoblauch' }], HEUTE).length === 0, 'nur Zwiebeln und Knoblauch: kein Vorschlag');
const keule = VR.rezepte([{ id: 'x', n: 'Hähnchenbrust', k: 'haehnchenbrust' }, { id: 'y', n: 'Reis', k: 'reis' }], HEUTE, 50);
check(keule.some((x) => x.r.einkauf.some((z) => z.k === 'haehnchenkeule') && x.da.includes('haehnchenkeule')), 'Hähnchenbrust zählt auch für Rezepte mit Hähnchenkeule');

const e = EK.leer();
const zahl = VR.fehlendesDrauf(e, v, erstes.r, HEUTE);
check(zahl === erstes.fehlt.length && !e.items.haehnchenbrust && !e.items.brokkoli && Object.keys(e.items).length === zahl, `nur das Fehlende auf die Einkaufsliste (${zahl})`);
check(EK.rezepteDrauf(e).join() === erstes.r.id, '… mit dem Rezept als Herkunft');
EK.haken(e, Object.keys(e.items)[0], true);
const wagen = Object.keys(e.items)[0];
check(VR.ausDemWagen(v, e, id) === 1 && !e.items[wagen] && v.some((x) => x.k === wagen || VR.gruppe(x.k) === VR.gruppe(wagen)), 'Gekauftes aus dem Wagen in den Vorrat, von der Liste weg');
check(VR.alsText([{ id: 'a', n: 'Skyr', ab: '2026-12-15', menge: '2 Becher' }], HEUTE) === '• 2 Becher Skyr (läuft morgen ab)', 'teilen als Text');

const geordnet = ordnen({ vorrat: [{ id: 'a', n: 'Skyr', k: 'skyr', ab: '2026-12-15', at: 1, ean: '123', nachsehen: true }, { id: 'b', n: '' }, { n: 'ohne id' }, { id: 'c', n: 'Brot', k: 'quatsch', ab: 'morgen' }] }).vorrat;
check(geordnet.length === 2 && geordnet[0].ab === '2026-12-15' && geordnet[0].nachsehen && !geordnet[0].ean && !geordnet[1].k && !geordnet[1].ab, 'Sicherung/Stand: Vorrat geprüft übernommen, Kaputtes fällt weg');
check(Array.isArray(ordnen({}).vorrat) && ordnen({}).vorrat.length === 0, 'alter Stand ohne Vorrat: leer');

// --- In der App ---------------------------------------------------------------------------
const STAND = {
  v: 1, tage: {}, hinweise: { willkommen: HEUTE, wochenblick: HEUTE, erinnerung: HEUTE, uhrSpaeter: HEUTE, installiert: HEUTE, sportNeu: HEUTE },
  vorrat: [
    { id: 'a', n: 'Hähnchenbrust', k: 'haehnchenbrust', ab: '2026-12-15', at: 1 },
    { id: 'b', n: 'Brokkoli', k: 'brokkoli', ab: '2026-12-16', at: 1 },
    { id: 'c', n: 'Reis', k: 'reis', at: 1 },
  ],
};
let o = await oeffne({ tag: HEUTE, zeit: '17:00', stand: STAND });
let p = o.page;
check(await p.isVisible('#vorrat-karte'), 'Heute: Karte „Bald aufbrauchen“');
const karte = await p.locator('#vorrat-karte').innerText();
check(karte.includes('Hähnchenbrust – läuft morgen ab') && karte.includes('Brokkoli – noch 2 Tage') && !karte.includes('Reis'), 'mit dem, was bald abläuft – ohne Reis');
check(await p.isVisible('#vorrat-idee'), '… und einer Idee, die es verbraucht');
await p.click('#vr-zeigen');
check(await p.isVisible('#vr-form') && await p.getAttribute('#sicht-vorrat', 'aria-pressed') === 'true', '„Zum Vorrat“ öffnet Einkauf → 🏠 Zu Hause');
check((await p.locator('#sicht-vorrat').innerText()).includes('(3)'), 'Umschalter zählt: Zu Hause (3)');
check((await p.locator('.vr-zeile').first().innerText()).includes('Hähnchenbrust'), 'oben steht, was zuerst abläuft');
check(await p.locator('#vr-rezepte .vr-rezept').count() >= 2, 'darunter: Rezepte daraus');

// eintippen mit Datum
await p.fill('#vr-neu', '2 Dosen Kidneybohnen');
await p.fill('#vr-ab', '2027-06-01');
await p.press('#vr-neu', 'Enter');
let s = await o.gespeichert();
const kidney = s.vorrat.find((x) => x.k === 'kidney');
check(kidney && kidney.n === 'Kidneybohnen' && kidney.menge === '2 Dosen' && kidney.ab === '2027-06-01', 'eingetippt: Kidneybohnen, 2 Dosen, haltbar bis 1.6.2027');
check((await p.locator('#meldung').innerText()).includes('Kidneybohnen ist im Vorrat'), 'Meldung mit Rückgängig');
await p.click('#meldung [data-tun="rueckgaengig"]');
s = await o.gespeichert();
check(!s.vorrat.some((x) => x.k === 'kidney'), 'Rückgängig: wieder weg');

// antippen (Chips)
await p.locator('#vr-schnell summary').first().click();
await p.click('#vr-schnell [data-k="paprika"]');
s = await o.gespeichert();
check(s.vorrat.some((x) => x.k === 'paprika' && x.n === 'Paprika'), 'Zutat antippen: Paprika im Vorrat');
check(await p.getAttribute('#vr-schnell [data-k="paprika"]', 'aria-pressed') === 'true', '… und der Chip ist gedrückt');
await p.click('#vr-schnell [data-k="paprika"]');
s = await o.gespeichert();
check(!s.vorrat.some((x) => x.k === 'paprika'), 'noch mal: wieder raus');

// ändern
await p.click('.vr-zeile[data-id="c"] [data-tun="vr-zeile"]');
check(await p.inputValue('#vr-name') === 'Reis', 'Antippen öffnet: Name, Datum, Menge');
await p.fill('#vr-datum', '2026-12-13');
await p.fill('#vr-menge', '1 kg');
await p.click('form[data-form="vr-aendern"] button[type="submit"]');
s = await o.gespeichert();
const reis = s.vorrat.find((x) => x.id === 'c');
check(reis.ab === '2026-12-13' && reis.menge === '1 kg', 'gespeichert: Datum und Menge');
check((await p.locator('.vr-zeile[data-id="c"]').innerText()).includes('seit gestern abgelaufen'), 'abgelaufen steht in der Liste');
await p.click('.vr-zeile[data-id="c"] [data-tun="vr-zeile"]');
check((await p.locator('#vr-halt').innerText()).includes('Mindestens haltbar bis'), 'bei Abgelaufenem: Hinweis Mindesthaltbarkeit vs. „zu verbrauchen bis“');
await p.click('#vr-loeschen');
s = await o.gespeichert();
check(!s.vorrat.some((x) => x.id === 'c'), 'Verbraucht – aus dem Vorrat');

// Weg mit Rückgängig
await p.click('.vr-zeile[data-id="b"] [data-tun="vr-weg"]');
check(!(await o.gespeichert()).vorrat.some((x) => x.id === 'b'), '„✓ Weg“');
await p.click('#meldung [data-tun="rueckgaengig"]');
check((await o.gespeichert()).vorrat.some((x) => x.id === 'b'), '… Rückgängig holt es zurück');

// Fehlendes auf die Liste
const rid = await p.getAttribute('#vr-rezepte .vr-rezept >> nth=0', 'data-id');
await p.locator('#vr-rezepte .vr-rezept').first().locator('[data-tun="vr-fehlt"]').click();
s = await o.gespeichert();
check(Object.keys(s.einkauf.items).length > 0 && !s.einkauf.items.haehnchenbrust && !s.einkauf.items.brokkoli, `Fehlendes für ${rid} auf der Einkaufsliste – ohne Hähnchen und Brokkoli`);
check((await p.locator('#meldung').innerText()).includes('auf der Einkaufsliste'), '… mit Meldung');

// Rezept ansehen
await p.locator('#vr-rezepte .vr-rezept').first().locator('[data-tun="vk-idee"]').click();
check(await p.isVisible('#vk-drauf, #vk-ansehen'), 'Rezept antippen: Rezept mit Zutaten');
await p.click('#vk-ansehen');
check(await p.getAttribute('#sicht-liste', 'aria-pressed') === 'true', '„Steht auf der Einkaufsliste – ansehen“ zeigt die Liste');

// aus dem Wagen in den Vorrat
const erstesK = await p.locator('.ek-zeile').first().getAttribute('data-k');
await p.locator('.ek-zeile').first().locator('[data-tun="ek-haken"]').click();
await p.click('#ek-wagen summary');
await p.click('#ek-in-vorrat');
s = await o.gespeichert();
check(!s.einkauf.items[erstesK] && s.vorrat.some((x) => x.k === erstesK), `„🏠 Gekauftes in den Vorrat“: ${erstesK} von der Liste in den Vorrat`);

// Strichcode mit Name
await p.click('#sicht-vorrat');
await p.route(OFFURL, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MAIS), headers: { 'access-control-allow-origin': '*' } }));
await p.click('#vr-scan');
check((await p.locator('#ebene h2').innerText()).includes('Vorrat'), 'Strichcode für den Vorrat');
await p.fill('#ean', EAN);
await p.click('form[data-form="ean"] button');
await p.waitForSelector('#vr-hinweis');
check((await p.locator('#vr-hinweis').innerText()).includes('Bis wann ist es haltbar'), 'gefunden: im Vorrat, fragt nach dem Datum');
s = await o.gespeichert();
const mais = s.vorrat.find((x) => x.ean === EAN);
check(mais && mais.n.startsWith('Gemüsemais') && mais.k === 'mais', `Name von Open Food Facts, Zutat erkannt (${mais?.n})`);
check(!s.eigene.length, 'nichts unter den eigenen Sachen zum Essen');
await p.fill('#vr-datum', '2027-03-01');
await p.click('form[data-form="vr-aendern"] button[type="submit"]');
check((await o.gespeichert()).vorrat.find((x) => x.ean === EAN).ab === '2027-03-01', 'Datum dazu gespeichert');
const fehler = o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
await o.browser.close();

// --- Ohne Netz ------------------------------------------------------------------------------
// Eigener Server, der wirklich ausgeht – Anfragen des Workers fängt route() nicht ab.
const PORT = 8119;
let server = await starte(PORT, 0);
const b2 = await chromium.launch();
const ctx = await b2.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
await ctx.addInitScript(uhrStellen);
await ctx.addInitScript(({ k, s: st, t }) => {
  try {
    if (localStorage.getItem('__testtag')) return;
    localStorage.setItem('__testtag', t);
    localStorage.setItem(k, JSON.stringify(st));
  } catch { /* about:blank */ }
}, { k: SCHLUESSEL, s: { v: 1, tage: {}, hinweise: { ...STAND.hinweise, wetteGefragt: HEUTE, fuehrungFertig: true } }, t: HEUTE });
let offNetz = false;
const offGefragt = [];
await ctx.route(/supabase\.co/, (r) => r.abort());
await ctx.route(/\/Boxenstopp\//, (r) => r.abort());
await ctx.route(OFFURL, (r) => {
  offGefragt.push(r.request().url());
  if (!offNetz) return r.abort();
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MAIS), headers: { 'access-control-allow-origin': '*' } });
});
const seite = await ctx.newPage();
await seite.goto(`http://127.0.0.1:${PORT}/mahlzeit/index.html`, { waitUntil: 'networkidle' });
await seite.evaluate(() => navigator.serviceWorker.ready);
await seite.reload({ waitUntil: 'networkidle' });
await new Promise((fertig) => { server.closeAllConnections(); server.close(() => fertig()); });
server = null;
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
await seite.click('#reiter-einkauf');
await seite.click('#sicht-vorrat');
await seite.fill('#vr-neu', 'Hähnchenbrust');
await seite.press('#vr-neu', 'Enter');
await seite.fill('#vr-neu', 'Reis');
await seite.press('#vr-neu', 'Enter');
check(await seite.locator('.vr-zeile').count() === 2 && await seite.locator('#vr-rezepte .vr-rezept').count() > 0, 'ohne Netz: eintippen, und die Rezepte kommen trotzdem');
await seite.click('#vr-scan');
await seite.fill('#ean', EAN);
await seite.click('form[data-form="ean"] button');
await seite.waitForSelector('#vr-hinweis');
check((await seite.locator('#vr-hinweis').innerText()).includes('kein Netz'), 'Strichcode ohne Netz: „Der Name kommt von selbst“');
let st = await seite.evaluate((k) => JSON.parse(localStorage.getItem(k)).vorrat, SCHLUESSEL);
check(st.some((x) => x.ean === EAN && x.nachsehen && x.n === `Strichcode ${EAN}`), '… gespeichert mit der Nummer, zum Nachsehen vorgemerkt');
await seite.click('[data-tun="ebene-zu"]');
check((await seite.locator('.vr-zeile', { hasText: EAN }).innerText()).includes('sobald Netz da ist'), 'in der Liste: „der Name kommt, sobald Netz da ist“');
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
st = await seite.evaluate((k) => JSON.parse(localStorage.getItem(k)).vorrat, SCHLUESSEL);
check(st.length === 3, 'ohne Netz gespeichert, auch nach dem Neuladen');
// Netz wieder da: der Name kommt nach, ohne dass Uwe etwas tut
offNetz = true;
const vorher = offGefragt.length;
await seite.evaluate(() => window.dispatchEvent(new Event('online')));
await seite.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).vorrat.some((x) => x.nachsehen), SCHLUESSEL, { timeout: 10000 }).catch(() => {});
st = await seite.evaluate((k) => JSON.parse(localStorage.getItem(k)).vorrat, SCHLUESSEL);
const nach = st.find((x) => x.ean === EAN);
check(nach && !nach.nachsehen && nach.n.startsWith('Gemüsemais') && nach.k === 'mais', `Netz wieder da: Name nachgetragen (${nach?.n})`);
check(offGefragt.length - vorher >= 1 && offGefragt.length - vorher <= 2, 'einmal nachgesehen, nicht doppelt');
await b2.close();
ende();

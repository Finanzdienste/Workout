/*
 * Mahlzeit v33: „5 am Tag" mit Sternen und der Wochenblick mit Tipps.
 * Tobi, 10.12.2026: „Dann mach ihm doch mal ein analyse Pop up mit Tipps oder
 * so. Oder können wir irgendwas in der app ergänzen um ihn zu motivieren? Ein
 * belohnungssystem oder so?"
 *
 * Erfundene Woche (keine echten Einträge): Brötchen mit Butter und Käse,
 * Franzbrötchen, Letscho, ein Apfel. Geprüft: was als Obst, Gemüse, Süßes
 * zählt, Sterne und Serie, der Blick mit Tipps, das Fenster einmal die Woche,
 * „Nicht mehr von selbst zeigen", die Karte auf „Heute" mit Eintragen per
 * Tipp, Rückgängig – und alles ohne Netz.
 */
import { chromium } from 'playwright';
import * as W from '../mahlzeit/js/wochenblick.js';
import { plusTage } from '../mahlzeit/js/rechnen.js';
import { starte } from './server.mjs';
import { uhrStellen } from './sd-hilfe.mjs';
import { oeffne, pruefer, SCHLUESSEL } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const HEUTE = '2026-12-14';

// --- Was zählt -----------------------------------------------------------------------------
const e = (n, f = '', m = 1, kcal = 100) => ({ id: Math.random().toString(36).slice(2), f, n, m, kcal, kh: 10, ei: 5 });
check(W.art(e('Apfel', 'apfel')) === 'obst' && W.art(e('Paprika', 'paprika')) === 'gemuese', 'aus der Liste: Apfel ist Obst, Paprika Gemüse');
check(['Letscho', 'bayrisch Kraut', 'Möhren Kohlrabi gemüse', 'Sauerkraut frisch', 'Saure Gurken 100gr', 'Kürbissuppe', 'Beilagensalat mit Dressing'].every((n) => W.art(e(n)) === 'gemuese'), 'selbst eingetippt: Letscho, Kraut, Kürbissuppe … sind Gemüse');
check(['Eiersalat', 'Kartoffelsalat', 'Apfelsaft'].every((n) => W.art(e(n)) === null), 'Eiersalat, Kartoffelsalat, Apfelsaft zählen nicht');
check(['Schokofranzbrötchen', 'Lebkuchen', 'apfelküchle mit Zimt und Zucker', 'Vanille Vla', 'Vanilleeis', 'Quarktasche'].every((n) => W.art(e(n)) === 'suess'), 'Süßes: Franzbrötchen, Lebkuchen, Apfelküchle, Vla, Eis');
check(W.art(e('Reis')) === null && W.art(e('Eiweißriegel')) === null, '„Reis“ und „Eiweiß“ sind kein Eis');
check(W.art(e('Butter', 'butter')) === 'butter', 'Butter');
check(W.portionen(e('Apfel', 'apfel', 2)) === 2 && W.portionen(e('Gurke', 'gurke', 0.5)) === 1 && W.portionen(e('Paprika', 'paprika', 6)) === 3 && W.portionen(e('Brötchen', 'broetchen')) === 0, 'Portionen: nach Menge, mindestens 1, höchstens 3, Brot 0');

// --- Sterne ---------------------------------------------------------------------------------
const fuenf = () => [e('Apfel', 'apfel', 2), e('Paprika', 'paprika', 2), e('Letscho')];
const st = W.sterne({ tage: { [plusTage(HEUTE, -1)]: fuenf(), [plusTage(HEUTE, -2)]: fuenf(), [plusTage(HEUTE, -4)]: fuenf(), [HEUTE]: [e('Apfel', 'apfel')] } }, HEUTE);
check(st.heute === 1 && st.woche === 3 && st.serie === 2, `Sterne: 3 in 7 Tagen, Serie 2 bis gestern, heute 1 Portion (${JSON.stringify(st)})`);
check(W.sterne({ tage: { [HEUTE]: fuenf(), [plusTage(HEUTE, -1)]: fuenf() } }, HEUTE).serie === 2, 'heute geschafft: zählt mit');

// --- Der Blick ------------------------------------------------------------------------------
function woche({ heute = HEUTE, tage = 7, obst = false, hinweise = { willkommen: '2026-11-01' } } = {}) {
  const s = { v: 1, tage: {}, werte: [], hinweise };
  for (let i = 1; i <= tage; i++) {
    const t = plusTage(heute, -i);
    s.tage[t] = [
      { id: `b${i}`, f: 'vollkornbroetchen', n: 'Vollkornbrötchen', m: 2, kcal: 140, kh: 23, ei: 6, z: 'morgens' },
      { id: `u${i}`, f: 'butter', n: 'Butter', m: 1, kcal: 75, z: 'morgens' },
      { id: `k${i}`, f: 'camembert', n: 'Camembert / Brie', m: 1, kcal: 90, ei: 6, z: 'morgens' },
      { id: `s${i}`, f: 'franzbroetchen', n: 'Franzbrötchen', m: 1, kcal: 340, kh: 44, ei: 6, z: 'nachmittags' },
      { id: `l${i}`, f: 'eigen-letscho', n: 'Letscho', m: 1, kcal: 120, z: 'abends' },
      ...(obst ? [{ id: `a${i}`, f: 'apfel', n: 'Apfel', m: 2, kcal: 80, z: 'mittags' }, { id: `p${i}`, f: 'paprika', n: 'Paprika', m: 2, kcal: 35, z: 'abends' }] : []),
    ];
  }
  return s;
}
const b = W.blick(woche(), HEUTE);
check(b && b.tage === 7 && b.schnittPortionen === 1 && b.suessTage === 7 && b.butter === 7, `Blick: 1 Portion am Tag, Süßes und Butter jeden Tag (${JSON.stringify(b && { ...b, gut: 0, tipps: 0 })})`);
check(b.tipps.map((t) => t.id).join() === 'gemuese,suess,butter', `drei Tipps: Gemüse, Süßes, Butter (${b.tipps.map((t) => t.id)})`);
check(b.gut.some((g) => g.includes('Jeden Tag eingetragen')) && b.gut.some((g) => g.includes('Vollkorn')), 'was gut lief: jeden Tag eingetragen, Vollkorn');
const gut = W.blick(woche({ obst: true }), HEUTE);
check(gut.tageFuenf === 7 && !gut.tipps.some((t) => t.id === 'gemuese') && gut.gut[0].includes('7 Tagen'), 'mit Obst und Paprika: 7 Sterne, kein Gemüse-Tipp');
check(W.blick(woche({ tage: 3 }), HEUTE) === null, 'weniger als 4 Tage: kein Blick');

// --- In der App: das Fenster einmal die Woche ----------------------------------------------
let app = await oeffne({ tag: HEUTE, stand: woche() });
check(await app.page.isVisible('#wochenblick'), 'beim Öffnen: „Deine Woche“');
const text = await app.page.textContent('#wochenblick');
check(text.includes('7.12. bis 13.12.') && text.includes('1 Portionen') && text.includes('Süßes an 7 von 7') && text.includes('Zu jedem Brot etwas Rohes') && text.includes('Feste Tage für Süßes') && text.includes('Butter nur, wo sie schmeckt'), 'mit Zeitraum, Zahlen und drei Tipps');
const anfragen = [];
app.page.on('request', (r) => { if (!r.url().startsWith('data:')) anfragen.push(r.url()); });
await app.page.click('#wochenblick-ok');
check(!(await app.page.isVisible('#ebene')) && (await app.gespeichert()).hinweise.wochenblick === HEUTE, '„Los geht’s“: zu, gemerkt');
check(!anfragen.some((u) => /supabase/.test(u)), 'dafür geht nichts ins Netz');
await app.page.reload();
await app.page.waitForSelector('html[data-bereit="1"]');
check(!(await app.page.isVisible('#wochenblick')), 'nach dem Neuladen nicht noch einmal');
// jederzeit über den Knopf auf „Heute“ – dann ohne „Nicht mehr von selbst zeigen“
await app.page.click('#wochenblick-knopf');
check(await app.page.isVisible('#wochenblick .wb-tipps') && !(await app.page.isVisible('#wochenblick-aus')), 'Knopf „Wochenblick mit Tipps“: jederzeit');
await app.page.click('#wochenblick-ok');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

const spaeter = plusTage(HEUTE, 7);
app = await oeffne({ tag: spaeter, stand: woche({ heute: spaeter, hinweise: { willkommen: '2026-11-01', wochenblick: HEUTE } }) });
check(await app.page.isVisible('#wochenblick'), 'eine Woche später: wieder');
await app.page.click('#wochenblick-aus');
await app.page.reload();
await app.page.waitForSelector('html[data-bereit="1"]');
check(!(await app.page.isVisible('#wochenblick')) && (await app.gespeichert()).hinweise.wochenblickAus === true, '„Nicht mehr von selbst zeigen“: aus');
await app.browser.close();

app = await oeffne({ tag: plusTage(HEUTE, 5), stand: woche({ heute: plusTage(HEUTE, 5), hinweise: { willkommen: '2026-11-01', wochenblick: HEUTE } }) });
check(!(await app.page.isVisible('#wochenblick')), 'vor Ablauf der Woche: still');
await app.browser.close();
app = await oeffne({ tag: HEUTE, stand: woche({ hinweise: {} }) });
check(!(await app.page.isVisible('#wochenblick')), 'nicht neben dem ersten Hallo');
await app.browser.close();

// --- In der App: „5 am Tag“ auf Heute --------------------------------------------------------
const mitSternen = woche({ obst: true, hinweise: { willkommen: '2026-11-01', wochenblick: HEUTE } });
app = await oeffne({ tag: HEUTE, zeit: '10:00', stand: mitSternen });
const { page } = app;
const sterneZahl = async () => [...(await page.textContent('#fuenf-sterne'))].filter((c) => c === '⭐').length;
check((await page.textContent('#fuenf-text')).includes('0 von 5') && (await sterneZahl()) === 6 && (await page.textContent('#fuenf-sterne')).includes('7 Tage in Folge'), 'Karte: 0 von 5, 6 Sterne in den letzten 7 Tagen (heute noch keiner), 7 Tage in Folge');
await page.click('#fuenf [data-f="apfel"]');
check((await page.textContent('#fuenf-text')).includes('1 von 5') && (await page.locator('.fuenf-punkte span.an').count()) === 1, 'Apfel per Tipp: 1 von 5, ein Punkt');
const eintrag = (await app.gespeichert()).tage[HEUTE][0];
check(eintrag.f === 'apfel' && eintrag.kcal === 80 && eintrag.z === 'morgens', 'als Apfel eingetragen, mit kcal, zur Tageszeit');
await page.click('#meldung button');
check((await page.textContent('#fuenf-text')).includes('0 von 5') && !(await app.gespeichert()).tage[HEUTE]?.length, 'Rückgängig nimmt ihn wieder heraus');
for (const f of ['apfel', 'paprika', 'gurke', 'moehre']) await page.click(`#fuenf [data-f="${f}"]`);
check(!(await page.textContent('#meldung')).includes('⭐'), 'bei 4 noch kein Stern');
await page.click('#fuenf [data-f="tomate"]');
check((await page.textContent('#meldung')).includes('⭐ 5 am Tag geschafft!') && (await page.textContent('#meldung')).includes('8 Tage in Folge'), 'bei 5: „⭐ 5 am Tag geschafft! 8 Tage in Folge.“');
check((await page.textContent('#fuenf-text')).includes('Geschafft') && await page.isVisible('#fuenf.voll') && (await sterneZahl()) === 7, 'Karte: Geschafft, jetzt 7 Sterne');
await page.click('[data-tun="tag"][data-schritt="-1"]');
check(await page.isVisible('#fuenf') && !(await page.isVisible('#fuenf .fuenf-schnell')), 'an einem anderen Tag: Karte ohne Schnell-Knöpfe');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

// --- Ohne Netz ------------------------------------------------------------------------------
const PORT = 8117;
let server = await starte(PORT, 0);
const b2 = await chromium.launch();
const ctx = await b2.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
await ctx.addInitScript(uhrStellen);
await ctx.addInitScript(() => { try { if (!localStorage.getItem('__testtag')) localStorage.setItem('__testtag', '2026-12-14'); } catch { /* about:blank */ } });
await ctx.route(/supabase\.co|openfoodfacts\.org/, (r) => r.abort());
const seite = await ctx.newPage();
await seite.goto(`http://127.0.0.1:${PORT}/mahlzeit/index.html`, { waitUntil: 'networkidle' });
await seite.evaluate(() => navigator.serviceWorker.ready);
await seite.reload({ waitUntil: 'networkidle' });
await new Promise((fertig) => { server.closeAllConnections(); server.close(() => fertig()); });
server = null;
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
for (const f of ['apfel', 'mandarine', 'banane', 'paprika', 'gurke']) await seite.click(`#fuenf [data-f="${f}"]`);
check((await seite.textContent('#fuenf-text')).includes('Geschafft'), 'ohne Netz: 5 per Tipp, Stern');
await seite.reload();
await seite.waitForSelector('html[data-bereit="1"]');
check((await seite.evaluate((k) => Object.values(JSON.parse(localStorage.getItem(k)).tage).flat().length, SCHLUESSEL)) === 5 && (await seite.textContent('#fuenf-text')).includes('Geschafft'), 'ohne Netz gespeichert, auch nach dem Neuladen');
await seite.click('#wochenblick-knopf');
check((await seite.textContent('#wochenblick')).includes('mindestens 4 Tage'), 'Wochenblick ohne genug Tage: sagt, was fehlt');
await b2.close();
ende();

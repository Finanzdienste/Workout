/*
 * Mahlzeit v38: Rezepte mit der KI aus allem, was zu Hause ist. Tobi,
 * 14.12.2026: „Ja bau die KI-Rezepte für beliebige Vorräte ein“.
 *
 * Geprüft: die Funktion (Art „kochen“: was an die KI geht, eigene Anweisung
 * und eigenes Schema, Antwort in Grenzen, leerer Vorrat), was die App
 * schickt (nur Namen, Mengen, „läuft bald ab“ – nichts Abgelaufenes, keine
 * Nummern), die Rezepte in der App mit „Gegessen“ und „Fehlendes auf die
 * Liste“ – und ohne Netz: „Wartet auf Netz“, „Nicht senden“, von selbst
 * gesendet beim Ereignis online und beim nächsten Start, nie doppelt.
 */
import * as H from '../mahlzeit/supabase/functions/mahlzeit-ki/handler.ts';
import * as VR from '../mahlzeit/js/vorrat.js';
import { ordnen } from '../mahlzeit/js/rechnen.js';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const CODE = 'ABCDE-FGHJK';
const HASH = await H.pruefsumme(CODE);
const HERKUNFT = 'https://finanzdienste.github.io';
const HEUTE = '2026-12-14';

const KOCHEN = {
  hinweis: '',
  rezepte: [
    { name: 'Hähnchen-Brokkoli-Pfanne', portionen: 2, minuten: 25, zutaten: [{ name: 'Hähnchenbrust', menge: '300 g', aus_vorrat: true }, { name: 'Vollkornreis', menge: '120 g', aus_vorrat: false }], fehlt: ['Vollkornreis', 'Frühlingszwiebeln'], schritte: ['Reis kochen.', 'Anbraten.'], kcal: 520, kh: 48, ei: 42, zucker: 4, fett: 14, ballast: 8, gemuese: 2 },
    { name: 'Rührei auf Vollkornbrot', portionen: 1, minuten: 10, zutaten: [{ name: 'Eier', menge: '3', aus_vorrat: true }], fehlt: [], schritte: ['Braten.'], kcal: 430, kh: 30, ei: 26, zucker: 5, fett: 20, ballast: 6, gemuese: 1 },
    { name: 'Kaputt', portionen: 2, minuten: 5, zutaten: [], fehlt: [], schritte: [], kcal: 0, kh: 0, ei: 0, zucker: 0, fett: 0, ballast: 0, gemuese: 0 },
    { name: 'Viertes', portionen: 2, minuten: 5, zutaten: [{ name: 'x', menge: '', aus_vorrat: true }], fehlt: [], schritte: [], kcal: 300, kh: 0, ei: 0, zucker: 0, fett: 0, ballast: 0, gemuese: 0 },
  ],
};

// --- Die Funktion -----------------------------------------------------------------
const log = { gemini: [], gemerkt: [] };
const handler = H.erstelleHandler({
  erlaubteUrspruenge: [HERKUNFT],
  zugang: async (h) => h === HASH,
  gezaehlt: async () => ({ zugang: 0, alle: 0 }),
  merken: async (e) => { log.gemerkt.push(e); },
  gemini: async (rumpf) => { log.gemini.push(rumpf); return { text: JSON.stringify({ ...KOCHEN, rezepte: KOCHEN.rezepte.map((r) => ({ ...r, kcal: r.name === 'Rührei auf Vollkornbrot' ? 99999 : r.kcal })) }), stop: 'end_turn', modell: 'x', usage: {} }; },
});
const anfrage = (koerper) => new Request('https://x.supabase.co/functions/v1/mahlzeit-ki', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-zugang': CODE, origin: HERKUNFT }, body: JSON.stringify(koerper),
});
const e = H.eingabePruefen({ art: 'kochen', vorrat: [{ n: 'Hähnchenbrust', menge: '500 g', bald: true }, { n: 'Vollkornbrot' }, { n: '' }], wunsch: 'Abendessen' });
check(e.art === 'kochen' && e.hinweis === 'kochen' && e.text.includes('- 500 g Hähnchenbrust (läuft bald ab)') && e.text.includes('- Vollkornbrot') && e.text.includes('Sein Wunsch: Abendessen'), 'Funktion: Vorrat und Wunsch werden ein Text für die KI');
check(typeof H.eingabePruefen({ art: 'kochen', vorrat: [] }) === 'string', 'leerer Vorrat: abgelehnt, nichts gefragt');
const gr = H.geminiRumpf(e);
check(gr.system_instruction === H.SYSTEM_KOCHEN && JSON.stringify(gr.response_format.schema).includes('aus_vorrat') && gr.input.at(-1).text === e.text, 'Gemini bekommt die Anweisung und das Schema fürs Kochen');
check(H.SYSTEM_KOCHEN.includes('Tellerprinzip') && H.SYSTEM_KOCHEN.includes('läuft bald ab'), '… mit Tellerprinzip und „läuft bald ab zuerst“');
check(H.anfrageRumpf(e).system === H.SYSTEM_KOCHEN, 'Claude (Ersatz) ebenso');
let res = await handler(anfrage({ art: 'kochen', vorrat: [{ n: 'Eier' }], wunsch: '' }));
const d = await res.json();
check(res.status === 200 && d.kochen?.rezepte.length === 2, 'Antwort: kaputte Rezepte fallen weg, höchstens drei');
check(d.kochen.rezepte[1].kcal === 2500, 'unmögliche kcal werden begrenzt');
check(log.gemerkt.at(-1).art === 'kochen' && log.gemerkt.at(-1).ok, 'in mahlzeit_ki gemerkt als „kochen“');

// --- Was die App schickt ------------------------------------------------------------
const vorrat = [
  { id: 'a', n: 'Hähnchenbrust', k: 'haehnchenbrust', ab: '2026-12-15', menge: '500 g', ean: '4000540000108', at: 1 },
  { id: 'b', n: 'Skyr', k: 'skyr', ab: '2026-12-10', at: 1 },
  { id: 'c', n: 'Vollkornbrot', at: 1 },
  { id: 'd', n: 'Strichcode 4000540000108', ean: '4000540000108', nachsehen: true, at: 1 },
  { id: 'e', n: 'Eier', k: 'eier', ab: '2027-01-10', at: 1 },
];
const ki = VR.fuerKi(vorrat, HEUTE);
check(JSON.stringify(ki) === JSON.stringify([{ n: 'Hähnchenbrust', menge: '500 g', bald: true }, { n: 'Eier' }, { n: 'Vollkornbrot' }]), 'an die KI: Namen, Menge, „bald“ – ohne Abgelaufenes, ohne unbekannte Strichcodes, ohne Datum und Nummer');
check(ordnen({ kochenKi: { am: HEUTE, rezepte: [{ name: '<b>x</b>', zutaten: [{ name: 'a' }], kcal: 3 }] } }).kochenKi.rezepte[0].name === '<b>x</b>' && !ordnen({ kochenKi: { am: 'gestern', rezepte: [] } }).kochenKi, 'Stand: Rezepte geprüft übernommen (Anzeige über esc)');

// --- In der App -------------------------------------------------------------------------
const STAND = { v: 1, tage: {}, hinweise: { willkommen: HEUTE, wochenblick: HEUTE, sportNeu: HEUTE, aufgabenAus: HEUTE }, vorrat };
const MIT_CODE = { 'mahlzeit.ki.v1': JSON.stringify({ code: CODE }) };
let o = await oeffne({ tag: HEUTE, zeit: '17:00', ki: true, weitere: MIT_CODE, stand: STAND });
let p = o.page;
let netz = false;
const gesendet = [];
await p.route(/functions\/v1\/mahlzeit-ki/, (r) => {
  if (r.request().method() !== 'POST') return r.fallback();
  if (!netz) return r.abort();
  gesendet.push(JSON.parse(r.request().postData()));
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ kochen: KOCHEN }), headers: { 'access-control-allow-origin': '*' } });
});
await p.click('#reiter-einkauf');
await p.click('#sicht-vorrat');
check(await p.isVisible('#vr-ki'), 'im Vorrat: „✨ Mit der KI: Rezepte aus allem, was da ist“');
await p.fill('#vr-wunsch', 'Abendessen, schnell');
await p.click('#vr-ki-los');
await p.waitForSelector('#vr-ki-wartet');
check((await p.locator('#vr-ki-wartet').innerText()).includes('Wartet auf Netz'), 'ohne Netz: „Wartet auf Netz“ – kommt von selbst');
check(await p.isDisabled('#vr-ki-los'), '… und nicht noch mal abschicken');
let s = await o.gespeichert();
check(s.kochenWartet?.wunsch === 'Abendessen, schnell', 'vorgemerkt mit dem Wunsch');
await p.click('#vr-ki-nicht');
s = await o.gespeichert();
check(!s.kochenWartet && !(await p.isVisible('#vr-ki-wartet')), '„Nicht senden“: Vormerkung weg');
await p.fill('#vr-wunsch', 'Abendessen, schnell');
await p.click('#vr-ki-los');
await p.waitForSelector('#vr-ki-wartet');
// Netz wieder da
netz = true;
await p.evaluate(() => window.dispatchEvent(new Event('online')));
await p.waitForSelector('#vr-ki-liste');
check(gesendet.length === 1, 'Netz wieder da: genau einmal gesendet');
check(gesendet[0].art === 'kochen' && gesendet[0].wunsch === 'Abendessen, schnell' && JSON.stringify(gesendet[0].vorrat) === JSON.stringify(ki), 'gesendet: der Vorrat, wie er dann ist, und der Wunsch');
await p.evaluate(() => window.dispatchEvent(new Event('online')));
await p.waitForTimeout(300);
check(gesendet.length === 1, 'noch einmal online: nichts doppelt');
s = await o.gespeichert();
check(!s.kochenWartet && s.kochenKi?.rezepte.length === 3, 'Rezepte gespeichert (höchstens drei), Vormerkung weg');
const text = await p.locator('#vr-ki-liste').innerText();
check(text.includes('Hähnchen-Brokkoli-Pfanne') && text.includes('520 kcal') && text.includes('Fehlt: Vollkornreis, Frühlingszwiebeln'), 'Rezept mit Nährwerten je Portion und was fehlt');
await p.locator('.vr-ki-rezept[data-i="0"] [data-tun="vr-ki-fehlt"]').click();
s = await o.gespeichert();
check(Object.values(s.einkauf.items).some((x) => x.n === 'Vollkornreis') && Object.values(s.einkauf.items).some((x) => x.n === 'Frühlingszwiebeln'), '„Fehlendes auf die Liste“: Vollkornreis und Frühlingszwiebeln auf der Einkaufsliste');
await p.locator('.vr-ki-rezept[data-i="0"] [data-tun="vr-ki-essen"]').click();
await p.waitForSelector('#eintragen');
check((await p.locator('#ebene h2').innerText()).includes('Hähnchen-Brokkoli-Pfanne') && (await p.locator('#sache-kcal').innerText()) === '520', '„Gegessen“: als eigenes Gericht, 520 kcal je Portion');
await p.click('#eintragen');
s = await o.gespeichert();
check(s.tage[HEUTE]?.some((x) => x.n === 'Hähnchen-Brokkoli-Pfanne' && x.kcal === 520 && x.ei === 42 && x.fe === 14), 'eingetragen mit Eiweiß und Fett');
check(s.eigene.filter((x) => x.quelle === 'ki-vorrat').length === 1, 'als eigenes Gericht gemerkt – einmal');
// Nach dem Neuladen ohne Netz: die Rezepte sind noch da
netz = false;
await p.reload();
await p.waitForSelector('html[data-bereit="1"]');
await p.click('#reiter-einkauf');
await p.click('#sicht-vorrat');
check(await p.isVisible('#vr-ki-liste'), 'nach dem Neuladen (ohne Netz): die Rezepte sind noch da');
const fehler = o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
await o.browser.close();

// Vorgemerkt und die App zu: beim nächsten Start geht es von selbst
o = await oeffne({ tag: HEUTE, zeit: '17:00', ki: true, weitere: MIT_CODE, stand: { ...STAND, kochenWartet: { wunsch: 'schnell', at: 1 } } });
p = o.page;
const beimStart = [];
await p.route(/functions\/v1\/mahlzeit-ki/, (r) => {
  if (r.request().method() !== 'POST') return r.fallback();
  beimStart.push(1);
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ kochen: KOCHEN }), headers: { 'access-control-allow-origin': '*' } });
});
await p.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('mahlzeit.stand.v1')); return s.kochenKi && !s.kochenWartet; }, null, { timeout: 10000 }).catch(() => {});
s = await o.gespeichert();
check(beimStart.length === 1 && s.kochenKi && !s.kochenWartet, 'beim nächsten Start: von selbst gesendet, einmal');
await o.browser.close();

// Fehler der KI: Bescheid sagen, nicht still wiederholen
o = await oeffne({ tag: HEUTE, zeit: '17:00', ki: true, weitere: MIT_CODE, stand: STAND });
p = o.page;
await p.route(/functions\/v1\/mahlzeit-ki/, (r) => (r.request().method() !== 'POST' ? r.fallback()
  : r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ fehler: 'Die KI ist gerade überlastet.' }), headers: { 'access-control-allow-origin': '*' } })));
await p.click('#reiter-einkauf');
await p.click('#sicht-vorrat');
await p.click('#vr-ki-los');
await p.waitForSelector('#vr-ki-fehler');
s = await o.gespeichert();
check((await p.locator('#vr-ki-fehler').innerText()).includes('überlastet') && !s.kochenWartet, 'KI überlastet: der Grund steht da, nichts bleibt vorgemerkt');
await o.browser.close();

// Ohne Code: freischalten statt Knopf
o = await oeffne({ tag: HEUTE, zeit: '17:00', ki: true, stand: STAND });
await o.page.click('#reiter-einkauf');
await o.page.click('#sicht-vorrat');
check(await o.page.isVisible('#vr-ki .ki-freischalten') && !(await o.page.isVisible('#vr-ki-los')), 'ohne Freischalt-Code: „Bitte Tobi …“ statt Knopf');
await o.browser.close();
ende();

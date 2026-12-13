/*
 * Mahlzeit v35: die Wette mit Tobi. Tobi, 12./13.12.2026: „Kann man nicht
 * iwie machen Uwe überweist mir 200€ und für jeden Tag an dem er gewisse
 * Ziele erreicht hat überweis Ich ihm 10€ zurück oder so?“ – „Kannst ihm den
 * Vorschlag ja als Pop up einspielen und er klickt ja oder nein“.
 *
 * Erfundene Tage (keine echten). Geprüft: wann ein Tag zählt (5 Portionen
 * und 10.000 Schritte), die Rechnung (10 € je Tag, höchstens 200 €, 28 Tage
 * ab morgen), was an Tobi geht, das Fenster (Ja, Nein, ✕ = später), die
 * Karte auf „Heute“ und die Meldung an Tobi – auch nachgeschickt nach
 * einer Zeit ohne Netz.
 */
import * as WE from '../mahlzeit/js/wette.js';
import { ordnen, plusTage } from '../mahlzeit/js/rechnen.js';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const HEUTE = '2026-12-13';

const obst = (n) => Array.from({ length: n }, (_, i) => ({ id: `o${i}`, f: 'apfel', n: 'Apfel', m: 1, kcal: 80, z: 'mittags' }));
function tag(stand, t, portionen, schritte) {
  stand.tage[t] = obst(portionen);
  if (schritte !== null) stand.werte.push({ id: `s${t}`, art: 'schritte', tag: t, wert: schritte });
}

// --- Rechnung --------------------------------------------------------------------------------
check(JSON.stringify(WE.antworten(true, HEUTE)) === JSON.stringify({ antwort: 'ja', am: HEUTE, start: '2026-12-14' }), 'Ja: beginnt morgen');
check(WE.antworten(false, HEUTE).antwort === 'nein' && !WE.antworten(false, HEUTE).start, 'Nein: kein Start');
const s = { tage: {}, werte: [], wette: WE.antworten(true, HEUTE) };
check(WE.wetteStand(s, HEUTE).vorher && WE.wetteStand(s, HEUTE).zurueck === 0, 'am Tag des Ja: noch nicht losgegangen');
tag(s, '2026-12-14', 5, 10000);   // beides
tag(s, '2026-12-15', 4, 15000);   // eine Portion zu wenig
tag(s, '2026-12-16', 6, 9999);    // ein Schritt zu wenig
tag(s, '2026-12-17', 5, null);    // keine Schritte da
tag(s, '2026-12-18', 7, 12000);   // beides
tag(s, '2026-12-19', 5, 11000);   // heute – zählt noch nicht
const st = WE.wetteStand(s, '2026-12-19');
check(st.okTage.join() === '2026-12-14,2026-12-18' && st.zurueck === 20 && st.beiTobi === 180, `geschafft: 2 Tage = 20 € (${st.okTage})`);
check(st.tagNr === 6 && st.heute.ok === true, 'Tag 6 von 28, heute schon geschafft, aber noch nicht gezählt');
check(st.ende === '2027-01-10', 'endet nach 28 Tagen');
const alle = { tage: {}, werte: [], wette: WE.antworten(true, HEUTE) };
for (let i = 1; i <= 28; i++) tag(alle, plusTage(HEUTE, i), 5, 10000);
const fertig = WE.wetteStand(alle, '2027-01-20');
check(fertig.vorbei && fertig.okTage.length === 28 && fertig.zurueck === 200, 'alle 28 Tage: höchstens die 200 € zurück');
tag(alle, '2027-01-11', 5, 10000);
check(WE.wetteStand(alle, '2027-01-20').okTage.length === 28, 'nach dem Ende zählt nichts mehr');
const t = WE.fuerTobi(s, '2026-12-19');
check(t.antwort === 'ja' && t.zurueck === 20 && t.ok_tage.length === 2 && !JSON.stringify(t).includes('Apfel'), 'an Tobi: Antwort, Tage, Betrag – keine Einträge');
check(WE.fuerTobi({ tage: {}, werte: [] }, HEUTE) === null, 'ohne Antwort geht nichts an Tobi');
check(ordnen({ wette: { antwort: 'ja', am: HEUTE, start: '2026-12-14' } }).wette?.start === '2026-12-14' && !ordnen({ wette: { antwort: 'vielleicht', am: HEUTE } }).wette, 'der Stand behält die Wette, nur gültig');

// --- Das Fenster ----------------------------------------------------------------------------
const basis = () => ({ v: 1, tage: {}, werte: [], hinweise: { willkommen: '2026-11-01', wochenblick: HEUTE } });
let app = await oeffne({ tag: HEUTE, zeit: '18:00', stand: basis(), wette: true });
let { page } = app;
check(await page.isVisible('#wette'), 'beim Öffnen: das Angebot');
const text = await page.textContent('#wette');
check(text.includes('200 €') && text.includes('10 €') && text.includes('5 Portionen') && text.includes('10.000 Schritte') && text.includes('4 Wochen') && text.includes('20 guten Tagen'), 'mit Einsatz, 10 € je Tag, beiden Zielen, 4 Wochen');
const gesendet = [];
await page.route(/rpc\/mahlzeit_wette_melden/, async (r) => { gesendet.push(JSON.parse(r.request().postData())); await r.fulfill({ status: 200, contentType: 'application/json', body: '1', headers: { 'access-control-allow-origin': '*' } }); });
await page.click('#wette-ja');
await page.waitForTimeout(500);
check(!(await page.isVisible('#ebene')) && (await app.gespeichert()).wette?.start === '2026-12-14', 'Ja: zu, beginnt morgen');
check(gesendet.at(-1)?.p_wette?.antwort === 'ja', 'Tobi bekommt das Ja');
check((await page.textContent('#wette-text')).includes('Geht morgen los') && (await page.textContent('#meldung')).includes('Abgemacht'), 'Heute: „Geht morgen los“');
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
check(!(await page.isVisible('#wette')), 'nach dem Ja nicht noch einmal gefragt');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

app = await oeffne({ tag: HEUTE, stand: basis(), wette: true });
await app.page.click('#wette-nein');
check((await app.gespeichert()).wette?.antwort === 'nein' && !(await app.page.isVisible('#wette-karte')), 'Nein: gemerkt, keine Karte');
await app.browser.close();

app = await oeffne({ tag: HEUTE, stand: basis(), wette: true });
await app.page.click('[data-tun="wette-spaeter"]');
await app.page.reload();
await app.page.waitForSelector('html[data-bereit="1"]');
check(!(await app.page.isVisible('#wette')) && !(await app.gespeichert()).wette, '✕: später – heute nicht mehr');
await app.browser.close();
const morgen = basis();
morgen.hinweise.wetteGefragt = HEUTE;
app = await oeffne({ tag: '2026-12-14', stand: morgen, wette: true });
check(await app.page.isVisible('#wette'), 'am nächsten Tag wieder gefragt');
await app.browser.close();
app = await oeffne({ tag: HEUTE, stand: { v: 1, tage: {}, hinweise: {} }, wette: true });
check(!(await app.page.isVisible('#wette')), 'nicht neben dem ersten Hallo');
await app.browser.close();

// --- Die Karte, während sie läuft -----------------------------------------------------------
const laeuft = { ...basis(), wette: WE.antworten(true, HEUTE) };
tag(laeuft, '2026-12-14', 5, 12000);
tag(laeuft, '2026-12-15', 2, 12000);
tag(laeuft, '2026-12-16', 3, 4300);
app = await oeffne({ tag: '2026-12-16', zeit: '12:00', stand: laeuft, wette: true });
page = app.page;
check((await page.textContent('#wette-text')).includes('Tag 3 von 28') && (await page.textContent('#wette-text')).includes('10 € zurück') && (await page.textContent('#wette-text')).includes('190 € bei Tobi'), 'Tag 3 von 28, 10 € zurück, 190 € bei Tobi');
check((await page.textContent('#wette-heute')).includes('🍎 3 von 5') && (await page.textContent('#wette-heute')).includes('4.300 von 10.000'), 'heute: 3 von 5, 4.300 Schritte');
await page.click('#fuenf [data-f="apfel"]');
await page.click('#fuenf [data-f="paprika"]');
check((await page.textContent('#wette-heute')).includes('🍎 5 von 5 ✓') && !(await page.textContent('#wette-heute')).includes('geschafft'), 'Obst per Tipp: 5 von 5, Schritte fehlen noch');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

const vorbei = { ...basis(), wette: WE.antworten(true, '2026-11-01') };
tag(vorbei, '2026-11-02', 5, 12000);
app = await oeffne({ tag: '2026-12-01', stand: vorbei, wette: true });
check((await app.page.textContent('#wette-text')).includes('Fertig') && (await app.page.textContent('#wette-text')).includes('1 von 28') && (await app.page.textContent('#wette-text')).includes('10 € zurück'), 'danach: „Fertig: 1 von 28 Tagen – 10 € zurück“');
await app.browser.close();
app = await oeffne({ tag: '2026-12-20', stand: vorbei, wette: true });
check(!(await app.page.isVisible('#wette-karte')), 'eine Woche nach dem Ende: Karte weg');
await app.browser.close();

// --- Ohne Netz: das Ja kommt später an ------------------------------------------------------
app = await oeffne({ tag: HEUTE, stand: basis(), wette: true });
page = app.page;
let netz = false;
const angekommen = [];
await page.route(/rpc\/mahlzeit_wette_melden/, async (r) => {
  if (!netz) return r.abort('internetdisconnected');
  angekommen.push(JSON.parse(r.request().postData()));
  return r.fulfill({ status: 200, contentType: 'application/json', body: '1', headers: { 'access-control-allow-origin': '*' } });
});
await page.click('#wette-ja');
await page.waitForTimeout(500);
check(!angekommen.length && (await app.gespeichert()).wette?.antwort === 'ja', 'ohne Netz: Ja gemerkt, noch nicht angekommen');
netz = true;
await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.waitForTimeout(1500);
check(angekommen.length === 1 && angekommen[0].p_wette.antwort === 'ja', 'wieder Netz: das Ja kommt genau einmal an');
await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.waitForTimeout(1000);
check(angekommen.length === 1, 'nicht doppelt');
await app.browser.close();
ende();

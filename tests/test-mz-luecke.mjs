/*
 * Mahlzeit v32: ein Hinweis, wenn das Eingetragene nicht zur Waage passt.
 * Tobi, 7.12.2026: „Mach im n entsprechenden Hinweis also Pop up in die App
 * dass iwas mit seinen Gerichten nicht sein kann“.
 *
 * Erfundene Werte (keine echten): 110 kg, Gewicht bleibt stehen, 1.800 kcal
 * eingetragen, 10.000 Schritte – damit müssten es mindestens rund 1,4 kg
 * weniger sein. Geprüft: wann die Rechnung anschlägt und wann nicht, das
 * Fenster beim Öffnen, „Verstanden“ (14 Tage Ruhe), „Nicht mehr zeigen“ und
 * dass dafür nichts ins Netz geht.
 */
import { luecke, plusTage } from '../mahlzeit/js/rechnen.js';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const HEUTE = '2026-12-20';

/** Ein Stand: `tage` Tage bis gestern, Gewicht je Tag aus `gewicht(i)`, `n` Einträge mit zusammen `kcal`. */
function stand({ tage = 16, kcal = 1800, n = 3, gewicht = () => 110, schritte = 10000, heute = HEUTE, hinweise = { willkommen: '2026-11-01' } } = {}) {
  const s = { v: 1, tage: {}, werte: [], hinweise };
  for (let i = 0; i < tage; i++) {
    const t = plusTage(heute, i - tage);
    s.tage[t] = Array.from({ length: n }, (_, j) => ({ id: `e${i}-${j}`, n: 'Essen', kcal: kcal / n, m: 1, z: 'mittags' }));
    s.werte.push({ id: `g${i}`, art: 'gewicht', tag: t, wert: gewicht(i) });
    if (schritte) s.werte.push({ id: `s${i}`, art: 'schritte', tag: t, wert: schritte });
  }
  return s;
}

// --- Die Rechnung -------------------------------------------------------------------------
const l = luecke(stand(), HEUTE);
check(l && l.tage === 15 && l.kcal === 1800 && l.erwartet >= 1.3 && l.erwartet <= 1.5 && l.veraendert === 0, `Gewicht steht, 1.800 kcal bei 110 kg: Hinweis (mindestens ${l?.erwartet} kg erwartet, ${l?.veraendert} kg)`);
check(luecke(stand({ gewicht: (i) => 110 - i * 0.1 }), HEUTE) === null, '1,5 kg abgenommen: alles passt, kein Hinweis');
check(luecke(stand({ gewicht: (i) => 110 - i * 0.02 }), HEUTE) !== null, 'nur 0,3 kg von 1,4 (unter einem Drittel): Hinweis');
check(luecke(stand({ gewicht: (i) => 110 - i * 0.04 }), HEUTE) === null, '0,6 kg von 1,4 (mehr als ein Drittel): noch im Rahmen, kein Hinweis');
check(luecke(stand({ tage: 12 }), HEUTE) === null, 'weniger als 14 Tage: noch zu früh');
check(luecke(stand({ n: 2 }), HEUTE) === null, 'nur zwei Einträge am Tag: zu lückenhaft, um etwas zu sagen');
check(luecke(stand({ kcal: 2500 }), HEUTE) === null, 'eingetragen nahe am Bedarf: keine Abnahme zu erwarten, kein Hinweis');
check(luecke(stand({ schritte: 0 }), HEUTE) === null, 'ohne Schritte rechnet sie vorsichtiger (unter 1 kg erwartet): kein Hinweis');
const mitHeute = stand();
mitHeute.werte.push({ id: 'h', art: 'gewicht', tag: HEUTE, wert: 104 });
check(luecke(mitHeute, HEUTE) !== null, 'heute zählt nicht mit (der Tag läuft noch)');

// --- In der App ----------------------------------------------------------------------------
let app = await oeffne({ tag: HEUTE, stand: stand() });
check(await app.page.isVisible('#luecke'), 'beim Öffnen: das Fenster „Da fehlt wohl etwas“');
const text = await app.page.textContent('#luecke');
check(text.includes('1.800 kcal') && text.includes('mindestens 1,4 kg') && text.includes('gleich geblieben') && text.includes('Getränke') && text.includes('Öl'), 'mit seinen Zahlen und den üblichen Lücken');
const anfragen = [];
app.page.on('request', (r) => { if (!r.url().startsWith('data:')) anfragen.push(r.url()); });
await app.page.click('#luecke-ok');
check(!(await app.page.isVisible('#ebene')) && (await app.gespeichert()).hinweise.luecke === HEUTE, '„Verstanden“: zu, gemerkt');
check(!anfragen.some((u) => /luecke|supabase/.test(u)), `dafür geht nichts ins Netz (${anfragen.length} Abrufe)`);
await app.page.reload();
await app.page.waitForSelector('html[data-bereit="1"]');
check(!(await app.page.isVisible('#luecke')), 'nach dem Neuladen nicht noch einmal');
check(!app.fehler.length, `keine Fehler${app.fehler.length ? `: ${app.fehler.join(' | ')}` : ''}`);
await app.browser.close();

// 14 Tage später, wenn es immer noch nicht passt: wieder
const spaeter = plusTage(HEUTE, 14);
app = await oeffne({ tag: spaeter, stand: stand({ heute: spaeter, hinweise: { willkommen: '2026-11-01', luecke: HEUTE } }) });
check(await app.page.isVisible('#luecke'), '14 Tage später, immer noch nicht passend: wieder');
await app.page.click('#luecke-aus');
await app.page.reload();
await app.page.waitForSelector('html[data-bereit="1"]');
check(!(await app.page.isVisible('#luecke')) && (await app.gespeichert()).hinweise.lueckeAus === true, '„Nicht mehr zeigen“: für immer aus');
await app.browser.close();

app = await oeffne({ tag: plusTage(HEUTE, 10), stand: stand({ heute: plusTage(HEUTE, 10), hinweise: { willkommen: '2026-11-01', luecke: HEUTE } }) });
check(!(await app.page.isVisible('#luecke')), 'vor Ablauf von 14 Tagen: still');
await app.browser.close();

app = await oeffne({ tag: HEUTE, stand: stand({ hinweise: {} }) });
check(!(await app.page.isVisible('#luecke')), 'nicht gleich neben dem ersten Hallo');
await app.browser.close();
ende();

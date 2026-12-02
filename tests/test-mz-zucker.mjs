/*
 * Mahlzeit v29: Zucker als Nährstoff, mit Tagesziel. Tobi, 2.12.2026: „Lass
 * noch Zucker in der app als Nährstoff bei den Rezepten und so ergänzen mit
 * tagesziel und so“.
 *
 * Geprüft: jedes Lebensmittel hat Zucker, Summe und Protokoll zählen ihn,
 * Strichcode (Open Food Facts „sugars_100g“) und KI (gesamt_zucker,
 * zucker_100g, nie mehr als die Kohlenhydrate), selbst eintragen, auf
 * „Heute“ das Tagesziel (50 g, umstellbar, abschaltbar), ohne Netz.
 */
import * as R from '../mahlzeit/js/rechnen.js';
import * as S from '../mahlzeit/js/strichcode.js';
import * as H from '../mahlzeit/supabase/functions/mahlzeit-ki/handler.ts';
import { LEBENSMITTEL, NACH_ID } from '../mahlzeit/js/lebensmittel.js';
import { oeffne, pruefer, eintragen } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-02';

// --- Gerechnet --------------------------------------------------------------------
const ohne = LEBENSMITTEL.filter((l) => !Number.isFinite(l.zu));
check(ohne.length === 0, `jedes Lebensmittel hat Zucker je Portion (${ohne.map((l) => l.id).join(', ') || 'alle'})`);
const mehrAlsKh = LEBENSMITTEL.filter((l) => l.zu > l.kh);
check(mehrAlsKh.length === 0, `nie mehr Zucker als Kohlenhydrate (${mehrAlsKh.map((l) => l.id).join(', ') || 'keins'})`);
check(NACH_ID.get('cola_flasche').zu === 53 && NACH_ID.get('apfel').zu === 15 && NACH_ID.get('broetchen').zu === 1 && NACH_ID.get('cola_zero').zu === 0, 'Richtwerte: Cola 0,5 l 53 g, Apfel 15 g, Brötchen 1 g, Cola Zero 0 g');
const summe = R.summe([{ kcal: 210, kh: 53, zu: 53, m: 1 }, { kcal: 80, kh: 17, zu: 15, m: 2 }, { kcal: 100, kh: 10 }]);
check(summe.zu === 83 && summe.kh === 97, `Summe: Zucker mit Menge, alte Einträge ohne Zucker zählen 0 (${summe.zu} g)`);
check(R.zuckerZiel({}) === 50 && R.zuckerZiel({ zuckerZiel: 25 }) === 25 && R.zuckerZiel({ zuckerZiel: 0 }) === 0, 'Tagesziel: ohne Angabe 50 g, umstellbar, 0 = kein Ziel');
check(R.ordnen({ zuckerZiel: 25 }).zuckerZiel === 25 && R.ordnen({ zuckerZiel: 0 }).zuckerZiel === 0 && R.ordnen({ zuckerZiel: 9999 }).zuckerZiel === undefined, 'das Ziel kommt durch die Sicherung, Unsinn nicht');
const prot = R.protokollText({ tage: { [TAG]: [{ id: 'a', n: 'Cola', p: '0,5 l', m: 1, kcal: 210, kh: 53, zu: 53, z: 'mittags' }] }, werte: [], hafer: { tage: [] } }, TAG, TAG);
check(prot.includes('Summe: 210 kcal · 53 g Kohlenhydrate · 0 g Eiweiß · 53 g Zucker'), 'im Ernährungsprotokoll steht der Zucker');
// Strichcode
const off = S.produktAusOff({ status: 1, product: { product_name: 'Joghurt Erdbeer', nutriments: { 'energy-kcal_100g': 95, carbohydrates_100g: 13.4, proteins_100g: 3.2, sugars_100g: 12.6 }, serving_quantity: 150 } }, '4000000000001');
const sache = S.sacheAusProdukt(off, 'eigen-x');
check(off.zu100 === 12.6 && sache.zu === 19 && sache.zu100 === 12.6, `Strichcode: „sugars_100g“ 12,6 g → 19 g je Becher (${sache.zu})`);
check(R.fuerGramm(sache, 200).zu === 25.2, 'in Gramm: 200 g → 25,2 g Zucker');
// KI
const ki = H.ergebnisOrdnen({ art: 'rezept', name: 'Pfannkuchen', portionen: 2, gesamt_gramm: 400, gesamt_kcal: 800, gesamt_kh: 100, kcal_100g: 200, kh_100g: 25, gesamt_ei: 30, ei_100g: 7.5, gesamt_zucker: 30, zucker_100g: 7.5, zutaten: [], hinweis: '' });
check(ki.gesamt_zucker === 30 && ki.zucker_100g === 7.5, 'KI: Zucker kommt mit');
const kiZuViel = H.ergebnisOrdnen({ art: 'packung', name: 'X', gesamt_kh: 10, kh_100g: 10, gesamt_zucker: 50, zucker_100g: 40, kcal_100g: 100 });
check(kiZuViel.zucker_100g === 10 && kiZuViel.gesamt_zucker === 10, 'KI: nie mehr Zucker als Kohlenhydrate');
check(H.SCHEMA.required.includes('gesamt_zucker') && H.SCHEMA.required.includes('zucker_100g') && /Zucker \(zucker_100g, gesamt_zucker\)/.test(H.SYSTEM), 'KI: im Schema und in der Anweisung');
const kiSache = R.sacheAusKi(ki, 2, 'eigen-k');
check(kiSache.zu === 15 && kiSache.zu100 === 7.5, `KI-Rezept auf zwei Portionen: 15 g Zucker je Portion (${kiSache.zu})`);

// --- In der App ---------------------------------------------------------------------
const STAND = { v: 1, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG }, essenTeilen: false, tage: {}, werte: [] };
const o = await oeffne({ tag: TAG, stand: STAND });
const { page } = o;
let anfragen = 0;
await o.ctx.route('**/*', (r) => { if (/supabase|openfoodfacts/.test(r.request().url())) { anfragen++; return r.abort(); } return r.fallback(); });
check(await page.locator('#zucker-ziel').count() === 1 && (await page.locator('#zucker-ziel').innerText()).includes('Zucker 0 g von 50 g · noch 50 g'), `Heute, leer: „Zucker 0 g von 50 g · noch 50 g“`);
await eintragen(page, 'Cola', 'Cola');
await page.click('#eingetragen [data-tun="ebene-zu"]');
let stand = await o.gespeichert();
const cola = stand.tage[TAG][0];
check(Number.isFinite(cola.zu) && cola.zu > 0, `eingetragen mit Zucker (${cola.n}: ${cola.zu} g)`);
const naehr = await page.locator('#summe-naehr').innerText();
check(naehr.includes(`${cola.zu} g Zucker`), `unter den Kalorien: „… · ${cola.zu} g Zucker“ (${naehr})`);
check((await page.locator('#zucker-ziel').innerText()).includes(`Zucker ${cola.zu} g von 50 g`), 'der Balken zählt mit');
// Sache zeigt Zucker
await page.click('#essen-knopf');
await page.fill('#suche', 'Apfel');
await page.locator('#trefferliste .sache', { hasText: 'Apfel' }).first().click();
check((await page.locator('#sache-kh').innerText()).includes('15 g Zucker'), 'beim Lebensmittel: „… · 15 g Zucker“');
await page.click('[data-tun="menge"][data-m="2"]');
check((await page.locator('#sache-kh').innerText()).includes('30 g Zucker'), 'doppelte Menge: 30 g Zucker');
await page.click('#eintragen');
await page.click('#eingetragen [data-tun="ebene-zu"]');
const ueber = await page.locator('#zucker-ziel').innerText();
check(ueber.includes('drüber') && await page.locator('#zucker-ziel .balken.drueber').count() === 1, `über dem Ziel: „… drüber“ (${ueber})`);
check(!/zu viel|schlecht|ungesund|Achtung/i.test(ueber), 'ohne Urteil – nur die Zahl');
// Selbst eintragen mit Zucker
await page.click('#essen-knopf');
await page.fill('#suche', 'Omas Kuchen');
await page.click('#eigen-knopf');
await page.fill('#eigen-name', 'Omas Kuchen');
await page.fill('#eigen-kcal', '320');
await page.fill('#eigen-kh', '40');
await page.fill('#eigen-zu', 'viel');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#eigen-fehler').innerText()).includes('Zucker bitte als Zahl'), 'Zucker kein Zahl: nachgefragt');
await page.fill('#eigen-zu', '22');
await page.click('#ebene button[type="submit"]');
stand = await o.gespeichert();
check(stand.tage[TAG].some((e) => e.n === 'Omas Kuchen' && e.zu === 22) && stand.eigene.some((e) => e.n === 'Omas Kuchen' && e.zu === 22), 'selbst eingetragen: 22 g Zucker, auch bei den eigenen Sachen');
await page.click('#eingetragen [data-tun="ebene-zu"]');
// Ziel umstellen
await page.click('#reiter-mehr');
check((await page.locator('#zucker-hinweis').innerText()).includes('höchstens 50 g zugesetzten Zucker'), 'unter „Mehr“: woher die 50 g kommen');
await page.click('[data-tun="zucker-ziel"][data-ziel="25"]');
check((await o.gespeichert()).zuckerZiel === 25, 'Ziel 25 g gemerkt');
await page.click('#reiter-heute');
check((await page.locator('#zucker-ziel').innerText()).includes('von 25 g'), 'Heute: „von 25 g“');
await page.click('#reiter-mehr');
await page.click('[data-tun="zucker-ziel"][data-ziel="0"]');
await page.click('#reiter-heute');
check(await page.locator('#zucker-ziel').count() === 0 && (await page.locator('#summe-naehr').innerText()).includes('g Zucker'), 'kein Ziel: kein Balken – gezählt wird trotzdem');
// Protokoll
await page.click('[data-tun="protokoll"]');
check((await page.locator('#ebene').innerText()).includes('g Zucker'), 'im Protokoll steht der Zucker je Tag');
check(o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).length === 0, `ohne Netz: keine Fehler (${anfragen} Anfragen abgebrochen) ${o.fehler.join(' | ')}`);
await o.browser.close();

ende();

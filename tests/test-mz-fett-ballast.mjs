/*
 * Mahlzeit v36: Fett und Ballaststoffe als Nährstoffe – Tobi, 14.12.2026:
 * „Ballaststoffe und fette noch ergänzen“. Je Portion für alle Lebensmittel
 * und die Vorkochen-Rezepte, mitgezählt auf Heute, beim Lebensmittel, im
 * Protokoll; selbst eintragen, Strichcode (fat_100g, fiber_100g) und KI
 * (fett_100g, gesamt_fett, ballast_100g, gesamt_ballast). Ohne Netz.
 */
import * as R from '../mahlzeit/js/rechnen.js';
import * as S from '../mahlzeit/js/strichcode.js';
import * as VK from '../mahlzeit/js/vorkochen.js';
import * as H from '../mahlzeit/supabase/functions/mahlzeit-ki/handler.ts';
import { LEBENSMITTEL, NACH_ID } from '../mahlzeit/js/lebensmittel.js';
import { oeffne, pruefer, eintragen } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-14';

// --- Gerechnet --------------------------------------------------------------------
const ohne = LEBENSMITTEL.filter((l) => !Number.isFinite(l.fe) || !Number.isFinite(l.ba));
check(ohne.length === 0, `jedes Lebensmittel hat Fett und Ballaststoffe je Portion (${ohne.map((l) => l.id).join(', ') || 'alle'})`);
const zuViel = LEBENSMITTEL.filter((l) => 4 * l.kh + 4 * (l.ei || 0) + 9 * l.fe > l.kcal * 1.25 + 10);
check(zuViel.length === 0, `das Fett passt zu den kcal (${zuViel.map((l) => l.id).join(', ') || 'überall'})`);
check(NACH_ID.get('butter').fe === 8 && NACH_ID.get('apfel').fe === 0 && NACH_ID.get('bier').fe === 0 && NACH_ID.get('vollkornbrot').ba === 4 && NACH_ID.get('broetchen').ba === 2 && NACH_ID.get('overnight_oats').ba === 18,
  'Richtwerte: Butter 8 g Fett, Apfel und Bier 0 g, Vollkornbrot 4 g Ballaststoffe, Brötchen 2 g, Overnight Oats 18 g');
check(VK.VK_SACHEN.length === 50 && VK.VK_SACHEN.every((l) => l.fe > 0 && l.ba > 0), 'Vorkochen: alle 50 Boxen mit Fett und Ballaststoffen');
check(VK.VK_NACH_ID.get('vk-chili').ba === 12 && VK.VK_NACH_ID.get('vk-chili').fe === 15, 'Chili con Carne: 15 g Fett, 12 g Ballaststoffe je Box');
const summe = R.summe([{ kcal: 75, fe: 8, ba: 0, m: 2 }, { kcal: 105, kh: 19, fe: 1, ba: 4, m: 1 }, { kcal: 100, kh: 10 }]);
check(summe.fe === 17 && summe.ba === 4, `Summe: mit Menge, alte Einträge ohne Werte zählen 0 (${summe.fe} g Fett, ${summe.ba} g Ballaststoffe)`);
const prot = R.protokollText({ tage: { [TAG]: [{ id: 'a', n: 'Vollkornbrot', p: '1 Scheibe', m: 2, kcal: 105, kh: 19, ei: 4, zu: 1, fe: 1, ba: 4, z: 'morgens' }] }, werte: [], hafer: { tage: [] } }, TAG, TAG);
check(prot.includes('· 2 g Fett · 8 g Ballaststoffe'), 'im Ernährungsprotokoll stehen Fett und Ballaststoffe');
// Strichcode
const off = S.produktAusOff({ status: 1, product: { product_name: 'Haferkekse', nutriments: { 'energy-kcal_100g': 450, carbohydrates_100g: 60, proteins_100g: 7, sugars_100g: 20, fat_100g: 19.5, fiber_100g: 6.2 }, serving_quantity: 40 } }, '4000000000002');
const sache = S.sacheAusProdukt(off, 'eigen-y');
check(off.fe100 === 19.5 && off.ba100 === 6.2 && sache.fe === 8 && sache.ba === 2, `Strichcode: „fat_100g“/„fiber_100g“ → 8 g Fett, 2 g Ballaststoffe je 40 g (${sache.fe}/${sache.ba})`);
check(R.fuerGramm(sache, 200).fe === 39 && R.fuerGramm(sache, 200).ba === 12.4, 'in Gramm: 200 g → 39 g Fett, 12,4 g Ballaststoffe');
const offOhne = S.produktAusOff({ status: 1, product: { product_name: 'X', nutriments: { 'energy-kcal_100g': 100, carbohydrates_100g: 10 } } }, '4000000000003');
check(offOhne.fe100 === 0 && offOhne.ba100 === 0, 'Strichcode ohne Angaben: 0');
// KI
const ki = H.ergebnisOrdnen({ art: 'rezept', name: 'Linseneintopf', portionen: 4, gesamt_gramm: 2000, gesamt_kcal: 1600, gesamt_kh: 200, kcal_100g: 80, kh_100g: 10, gesamt_ei: 100, ei_100g: 5, gesamt_zucker: 20, zucker_100g: 1, gesamt_fett: 40, fett_100g: 2, gesamt_ballast: 60, ballast_100g: 3, zutaten: [], hinweis: '' });
check(ki.gesamt_fett === 40 && ki.fett_100g === 2 && ki.gesamt_ballast === 60 && ki.ballast_100g === 3, 'KI: Fett und Ballaststoffe kommen mit');
check(H.SCHEMA.required.includes('gesamt_fett') && H.SCHEMA.required.includes('ballast_100g') && /Fett \(fett_100g, gesamt_fett\)/.test(H.SYSTEM) && /Ballaststoffe \(ballast_100g, gesamt_ballast\)/.test(H.SYSTEM), 'KI: im Schema und in der Anweisung');
const kiSache = R.sacheAusKi(ki, 4, 'eigen-k');
check(kiSache.fe === 10 && kiSache.ba === 15 && kiSache.fe100 === 2 && kiSache.ba100 === 3, `KI-Rezept auf vier Portionen: 10 g Fett, 15 g Ballaststoffe je Portion (${kiSache.fe}/${kiSache.ba})`);
const kiAlt = R.sacheAusKi({ art: 'packung', name: 'Alt', kcal_100g: 100, kh_100g: 10, portion_gramm: 50 }, 1, 'eigen-a');
check(kiAlt.fe === 0 && kiAlt.ba === 0, 'KI-Antwort ohne die neuen Felder (alte Funktion): 0');

// --- In der App, ohne Netz -----------------------------------------------------------
const STAND = { v: 1, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG }, essenTeilen: false, tage: {}, werte: [] };
const o = await oeffne({ tag: TAG, stand: STAND });
const { page } = o;
let anfragen = 0;
await o.ctx.route('**/*', (r) => { if (/supabase|openfoodfacts/.test(r.request().url())) { anfragen++; return r.abort(); } return r.fallback(); });
await eintragen(page, 'Butter', 'Butter');
await page.click('#eingetragen [data-tun="ebene-zu"]');
let stand = await o.gespeichert();
const butter = stand.tage[TAG][0];
check(butter.fe === 8 && butter.ba === 0, `eingetragen mit Fett und Ballaststoffen (${butter.n}: ${butter.fe} g / ${butter.ba} g)`);
let naehr = await page.locator('#summe-naehr').innerText();
check(naehr.includes('8 g Fett') && naehr.includes('0 g Ballaststoffe'), `unter den Kalorien: „… · 8 g Fett · 0 g Ballaststoffe“ (${naehr})`);
// Beim Lebensmittel
await page.click('#essen-knopf');
await page.fill('#suche', 'Vollkornbrot');
await page.locator('#trefferliste .sache', { hasText: 'Vollkornbrot' }).first().click();
check((await page.locator('#sache-kh').innerText()).includes('4 g Ballaststoffe'), 'beim Lebensmittel: „… · 4 g Ballaststoffe“');
await page.click('[data-tun="menge"][data-m="2"]');
const zwei = await page.locator('#sache-kh').innerText();
check(zwei.includes('2 g Fett') && zwei.includes('8 g Ballaststoffe'), `doppelte Menge: 2 g Fett, 8 g Ballaststoffe (${zwei})`);
await page.click('#eintragen');
await page.click('#eingetragen [data-tun="ebene-zu"]');
naehr = await page.locator('#summe-naehr').innerText();
check(naehr.includes('10 g Fett') && naehr.includes('8 g Ballaststoffe'), `Heute zählt mit: 10 g Fett, 8 g Ballaststoffe (${naehr})`);
// Selbst eintragen
await page.click('#essen-knopf');
await page.fill('#suche', 'Linsensuppe Kantine');
await page.click('#eigen-knopf');
await page.fill('#eigen-name', 'Linsensuppe Kantine');
await page.fill('#eigen-kcal', '380');
await page.fill('#eigen-fe', 'etwas');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#eigen-fehler').innerText()).includes('Fett bitte als Zahl'), 'Fett keine Zahl: nachgefragt');
await page.fill('#eigen-fe', '12');
await page.fill('#eigen-ba', '9,5');
await page.click('#ebene button[type="submit"]');
stand = await o.gespeichert();
check(stand.tage[TAG].some((e) => e.n === 'Linsensuppe Kantine' && e.fe === 12 && e.ba === 10) && stand.eigene.some((e) => e.n === 'Linsensuppe Kantine' && e.fe === 12 && e.ba === 10),
  'selbst eingetragen: 12 g Fett, 10 g Ballaststoffe – auch bei den eigenen Sachen');
await page.click('#eingetragen [data-tun="ebene-zu"]');
// Protokoll
await page.click('[data-tun="protokoll"]');
const p = await page.locator('#ebene').innerText();
check(p.includes('22 g Fett') && p.includes('18 g Ballaststoffe'), 'im Protokoll: Fett und Ballaststoffe je Tag');
check(o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).length === 0, `ohne Netz: keine Fehler (${anfragen} Anfragen abgebrochen) ${o.fehler.join(' | ')}`);
await o.browser.close();

ende();

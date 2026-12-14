/*
 * Mahlzeit v38: Aufgabe der Woche – die Hausaufgaben aus der
 * Ernährungsberatung, eine je Woche ab dem 14.12.2026. Tobi, 14.12.2026:
 * „Schau mal in meine Mails, hab grad ne Mail von Uwe weitergeleitet“.
 *
 * Geprüft: welche Woche welche Aufgabe hat (vorher, mittendrin, danach),
 * was aus den Einträgen dazu kommt (größte Portionen, Eiweiß je
 * Hauptmahlzeit, Hauptmahlzeiten der Woche, Sporttage), das Tellerprinzip
 * zum Abhaken; in der App: die Karte auf Heute, blättern, ausblenden und
 * unter „Mehr“ wieder einblenden – alles ohne Netz.
 */
import * as AU from '../mahlzeit/js/aufgaben.js';
import { ordnen } from '../mahlzeit/js/rechnen.js';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();

check(AU.AUFGABEN.length === 6 && AU.AUFGABEN.map((a) => a.id).join() === 'portion,teller,eiweiss,baukasten,bewegung,regelmaessig', 'sechs Aufgaben in der Reihenfolge der Beratung');
check(AU.woche('2026-12-14') === 0 && AU.woche('2026-12-20') === 0 && AU.woche('2026-12-21') === 1, 'Woche 1 vom 14. bis 20.12., dann Woche 2');
check(AU.woche('2026-12-01') === 0 && AU.woche('2027-01-18') === 5 && AU.woche('2027-03-01') === 5, 'vorher die erste, mittendrin die sechste, danach bleibt die letzte');
check(!AU.fertig('2027-01-24') && AU.fertig('2027-01-25'), 'nach sechs Wochen fertig');

const stand = {
  tage: {
    '2026-12-14': [
      { n: 'Skyr', p: '150 g', m: 1, kcal: 95, ei: 17, z: 'morgens' },
      { n: 'Ei', p: '1 Stück', m: 2, kcal: 80, ei: 7, z: 'morgens' },
      { n: 'Leberkäsbrötchen', p: '1 Stück', m: 1, kcal: 520, ei: 18, z: 'mittags' },
      { n: 'Franzbrötchen', p: '1 Stück', m: 1, kcal: 350, ei: 6, z: 'nachmittags' },
    ],
    '2026-12-10': [{ n: 'Pizza', p: '1 Stück', m: 1, kcal: 900, ei: 35, z: 'abends' }],
    '2026-12-01': [{ n: 'Riesenschnitzel', p: '1', m: 1, kcal: 1500, z: 'abends' }],
  },
  sport: { log: [{ tag: '2026-12-13', art: 'beweglich' }, { tag: '2026-12-13', art: 'kraft' }, { tag: '2026-12-11', art: 'rad' }, { tag: '2026-12-01', art: 'rad' }] },
};
const g = AU.groesstePortionen(stand, '2026-12-14');
check(g.map((e) => e.n).join() === 'Pizza,Leberkäsbrötchen,Franzbrötchen', 'größte Portionen der letzten 7 Tage (ohne das Schnitzel vom 1.12.)');
const ei = AU.eiweissJeMahlzeit(stand.tage['2026-12-14']);
check(ei[0].ei === 31 && ei[0].quellen.join() === 'Skyr,Ei' && ei[1].ei === 18 && !ei[2].eingetragen, 'Eiweiß: Frühstück 31 g (Skyr, Ei ×2), Mittag 18 g, Abend noch nichts');
const mw = AU.mahlzeitenWoche(stand, '2026-12-14');
const h = mw.at(-1);
check(mw.length === 7 && h.morgens && h.mittags && !h.abends && h.zwischendurch === 1, 'Hauptmahlzeiten heute: Frühstück, Mittag, einmal zwischendurch');
check(mw.find((d) => d.tag === '2026-12-12').leer, 'ein Tag ohne Einträge');
check(AU.sportTage(stand, '2026-12-14') === 2, 'Sport: 2 Tage in den letzten 7');

const teller = {};
AU.tellerUmschalten(teller, '2026-12-14', 'abends');
AU.tellerUmschalten(teller, '2026-12-14', 'mittags');
check(teller['2026-12-14'].join() === 'mittags,abends', 'Teller abhaken: Mittag und Abend');
AU.tellerUmschalten(teller, '2026-12-14', 'mittags');
AU.tellerUmschalten(teller, '2026-12-15', 'mittags');
check(AU.tellerWoche(teller, 0, '2026-12-15') === 2, 'diese Woche: 2 Teller');
AU.tellerUmschalten(teller, '2026-12-15', 'mittags');
check(!teller['2026-12-15'], 'wieder weg: der Tag verschwindet');
check(JSON.stringify(ordnen({ aufgaben: { teller: { '2026-12-14': ['mittags', 'quatsch', 'mittags'], x: ['abends'] } } }).aufgaben) === '{"teller":{"2026-12-14":["mittags"]}}', 'Stand: nur gültige Tage und Teller');
check(JSON.stringify(ordnen({}).aufgaben) === '{"teller":{}}', 'alter Stand: leer');

// --- In der App ---------------------------------------------------------------------
const TAG = '2026-12-21';
const STAND = { v: 1, hinweise: { willkommen: TAG, wochenblick: TAG, sportNeu: TAG }, tage: { [TAG]: [{ id: 'a', f: 'x', n: 'Skyr', p: '150 g', m: 1, kcal: 95, kh: 6, ei: 17, z: 'morgens' }] } };
const o = await oeffne({ tag: TAG, zeit: '12:30', stand: STAND });
const p = o.page;
// Ohne Netz: Die App braucht für die Aufgaben nichts von draußen.
let anfragen = 0;
await o.ctx.route(/supabase|openfoodfacts/, (r) => { anfragen++; return r.abort(); });
check(await p.isVisible('#aufgabe-karte'), 'Heute: „📝 Aufgabe der Woche“');
check(await p.getAttribute('#aufgabe-karte', 'data-aufgabe') === 'teller' && (await p.locator('#aufgabe-karte h3').innerText()).includes('2 von 6'), 'am 21.12.: Woche 2, Tellerprinzip');
check(await p.isVisible('#aufgabe-karte .teller-bild'), '… mit dem Teller (½ Gemüse, ¼ Eiweiß, ¼ Beilage)');
await p.click('#aufgabe-karte [data-tun="teller"][data-z="mittags"]');
let s = await o.gespeichert();
check(s.aufgaben.teller[TAG]?.join() === 'mittags' && await p.getAttribute('#aufgabe-karte [data-z="mittags"]', 'aria-pressed') === 'true', 'Mittag abgehakt, gespeichert');
check((await p.locator('#teller-woche').innerText()).includes('1 Teller'), 'diese Woche: 1 Teller');
await p.click('#aufgabe-mehr');
check((await p.locator('#ebene h2').innerText()) === 'Aufgabe 2 von 6' && (await p.locator('#aufgabe-ebene').innerText()).includes('Das ist die von dieser Woche'), '„Mehr dazu“: Aufgabe 2 von 6, die von dieser Woche');
await p.click('#aufgabe-ebene [aria-label="Nächste Aufgabe"]');
check(await p.getAttribute('#aufgabe-ebene', 'data-aufgabe') === 'eiweiss' && (await p.locator('#eiweiss-heute').innerText()).includes('Frühstück: 17 g Eiweiß (Skyr)'), 'blättern: Eiweiß, mit dem Frühstück von heute');
for (let i = 0; i < 3; i++) await p.click('#aufgabe-ebene [aria-label="Nächste Aufgabe"]');
check(await p.getAttribute('#aufgabe-ebene', 'data-aufgabe') === 'regelmaessig' && await p.isVisible('#mahlzeiten-woche') && await p.isDisabled('#aufgabe-ebene [aria-label="Nächste Aufgabe"]'), 'die sechste: Hauptmahlzeiten der Woche; weiter geht es nicht');
await p.click('[data-tun="ebene-zu"]');
await p.click('#aufgabe-karte [data-hinweis="aufgabenAus"]');
check(!(await p.isVisible('#aufgabe-karte')), 'Ausblenden');
await p.click('#reiter-mehr');
await p.click('#aufgaben-wieder');
await p.click('#reiter-heute');
check(await p.isVisible('#aufgabe-karte'), 'unter „Mehr“ wieder eingeblendet');
const fehler = o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
console.log(`  (ohne Netz: ${anfragen} Anfragen abgebrochen)`);
await o.browser.close();
ende();

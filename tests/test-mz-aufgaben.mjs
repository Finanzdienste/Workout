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
check(JSON.stringify(ordnen({ aufgaben: { teller: { '2026-12-14': ['mittags', 'quatsch', 'mittags'], x: ['abends'] } } }).aufgaben.teller) === '{"2026-12-14":["mittags"]}', 'Stand: nur gültige Tage und Teller');
check(JSON.stringify(ordnen({}).aufgaben) === '{"teller":{},"portion":{},"baukasten":{},"notizen":{}}', 'alter Stand: leer');

// --- v40: Portionen einschätzen, Eiweiß im Schnitt, Baukästen, Uhrzeiten, Notizen, Termin
const portion = {};
AU.portionSetzen(portion, '2026-12-14', 'mittags', 'zuviel');
AU.portionSetzen(portion, '2026-12-14', 'abends', 'passt');
AU.portionSetzen(portion, '2026-12-13', 'morgens', 'passt');
AU.portionSetzen(portion, '2026-12-13', 'morgens', 'passt');
AU.portionSetzen(portion, '2026-12-14', 'quatsch', 'passt');
check(JSON.stringify(portion) === '{"2026-12-14":{"mittags":"zuviel","abends":"passt"}}', 'Portion: wählen, zweimal dasselbe nimmt es zurück, Unsinn bleibt draußen');
check(JSON.stringify(AU.portionWoche(portion, '2026-12-14')) === '{"passt":1,"zuviel":1,"zuwenig":0}', 'Portion: die Woche gezählt');
check(JSON.stringify(ordnen({ aufgaben: { portion: { '2026-12-14': { mittags: 'zuviel', x: 'passt', abends: 'nix' }, kaputt: 1 } } }).aufgaben.portion) === '{"2026-12-14":{"mittags":"zuviel"}}', 'Portion: der Stand bleibt sauber');
const ew = AU.eiweissWoche({ tage: { '2026-12-14': [{ n: 'Skyr', ei: 17, kcal: 95, m: 1, z: 'morgens' }], '2026-12-13': [{ n: 'Skyr', ei: 17, kcal: 95, m: 1, z: 'morgens' }, { n: 'Ei', ei: 7, kcal: 80, m: 2, z: 'morgens' }] } }, '2026-12-14');
check(ew[0].tage === 2 && ew[0].schnitt === 24 && ew[0].quellen[0] === 'Skyr' && ew[1].tage === 0, 'Eiweiß: Frühstück im Schnitt 24 g (17 und 31), meist Skyr; Mittag nicht eingetragen');
check(JSON.stringify(AU.baukastenOrdnen({ morgens: [' Skyr  + Beeren ', 'Skyr + Beeren', '', 'x'.repeat(99)], quatsch: ['a'] })) === JSON.stringify({ morgens: ['Skyr + Beeren', 'x'.repeat(80)] }), 'Baukasten: gekürzt, doppelt und leer raus, nur die drei Mahlzeiten');
const zw = AU.zeitenWoche({ tage: {
  '2026-12-14': [{ n: 'A', kcal: 1, z: 'morgens', uhr: '07:10' }, { n: 'B', kcal: 1, z: 'morgens', uhr: '07:40' }, { n: 'C', kcal: 1, z: 'mittags', uhr: '12:00' }, { n: 'D', kcal: 1, z: 'abends', uhr: '17:30' }, { n: 'E', kcal: 1, z: 'nachmittags', uhr: '15:00' }],
  '2026-12-13': [{ n: 'F', kcal: 1, z: 'morgens', uhr: '19:00' }, { n: 'G', kcal: 1, z: 'abends', uhr: '18:00' }],
} }, '2026-12-14');
const d14 = zw.at(-1);
check(d14.morgens === 430 && d14.mittags === 720 && d14.abends === 1050 && d14.abstaende.join() === '290,330' && d14.zwischen.join() === '900', 'Uhrzeiten: 7:10, 12:00, 17:30 – Abstände 4:50 und 5:30, einmal zwischendurch um 15 Uhr');
check(zw.at(-2).morgens === null && zw.at(-2).abends === 1080, 'ein abends nachgetragenes Frühstück zählt nicht als Uhrzeit');
const sch = AU.abstandSchnitt(zw);
check(sch.schnitt === 310 && sch.anzahl === 2 && sch.imRahmen === 2 && AU.uhrText(310) === '5:10', 'Abstand im Schnitt 5:10, beide im Rahmen');
check(JSON.stringify(AU.notizenOrdnen({ portion: '  passt meistens ', quatsch: 'x', teller: '' })) === '{"portion":"passt meistens"}', 'Notizen: nur bekannte Aufgaben, ohne Leeres');
const tt = AU.terminText({ tage: stand.tage, sport: stand.sport, aufgaben: { teller: {}, portion, baukasten: {}, notizen: { portion: 'Mittags oft zu viel.' } } }, '2026-12-14');
check(tt.startsWith('Meine Hausaufgaben aus der Ernährungsberatung – Stand 14.12.') && tt.includes('1. Portionsgrößen reflektieren') && tt.includes('1× passte, 1× zu viel') && tt.includes('Meine Notiz: Mittags oft zu viel.') && !tt.includes('2. Tellerprinzip'), 'Termin-Text in Woche 1: nur die erste Aufgabe, mit Einschätzung und Notiz');
const tt6 = AU.terminText({ tage: {}, aufgaben: { teller: {}, portion: {}, baukasten: { mittags: ['Hähnchen + Reis + Brokkoli'] }, notizen: {} } }, '2027-02-01');
check(['1. Portion', '2. Teller', '3. Genug Eiweiß', '4. Baukästen', '5. Weiter so', '6. Regelmäßige'].every((x) => tt6.includes(x)) && tt6.includes('Mittag: Hähnchen + Reis + Brokkoli'), 'nach sechs Wochen: alle sechs, mit dem Baukasten');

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
// v40 in der App: Portion einschätzen (Woche 1), Uhrzeit beim Eintragen, Notiz, Baukasten, Termin
await p.click('#reiter-mehr');
await p.click('#aufgaben-termin-mehr');
check((await p.locator('#termin-text').innerText()).includes('2. Tellerprinzip') && (await p.locator('#termin-text').innerText()).includes('Teller nach dem Prinzip in den letzten 7 Tagen: 1.'), 'Mehr → „Für den nächsten Termin“: bis Aufgabe 2, mit dem Teller von vorhin');
await p.click('[data-tun="ebene-zu"]');
await o.browser.close();

{
  const T1 = '2026-12-15';
  const o1 = await oeffne({ tag: T1, zeit: '12:40', stand: { v: 1, hinweise: { willkommen: T1, wochenblick: T1, sportNeu: T1 }, tage: { [T1]: [{ id: 'alt', f: 'x', n: 'Skyr', p: '150 g', m: 1, kcal: 95, ei: 17, z: 'morgens' }] } } });
  const q = o1.page;
  let netz = 0;
  await o1.ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => { netz++; return r.abort(); });
  check(await q.getAttribute('#aufgabe-karte', 'data-aufgabe') === 'portion' && await q.isVisible('#portion-heute'), 'Woche 1: auf „Heute“ zum Einschätzen');
  await q.click('#portion-heute [data-z="morgens"] [data-w="zuviel"]');
  let st = await o1.gespeichert();
  check(st.aufgaben.portion[T1]?.morgens === 'zuviel' && (await q.locator('#portion-woche').innerText()).includes('1× zu viel'), 'Frühstück „zu viel“: gespeichert und gezählt');
  // Eintragen: der neue Eintrag hat die Uhrzeit, der alte nicht
  await q.click('#essen-knopf');
  await q.fill('#suche', 'Apfel');
  await q.locator('#trefferliste .sache').first().click();
  await q.click('#eintragen');
  st = await o1.gespeichert();
  const neu = st.tage[T1].filter((e) => e.id !== 'alt');
  check(neu.length === 1 && neu[0].uhr === '12:40' && !st.tage[T1].find((e) => e.id === 'alt').uhr, 'neuer Eintrag: Uhrzeit 12:40; der alte bleibt ohne');
  await q.goto(q.url());
  await q.waitForSelector('html[data-bereit="1"]');
  await q.click('#aufgabe-mehr');
  await q.fill('#aufgabe-notiz', 'Mittags beim Bäcker zu viel.');
  await q.locator('#aufgabe-notiz').blur();
  st = await o1.gespeichert();
  check(st.aufgaben.notizen.portion === 'Mittags beim Bäcker zu viel.', 'Notiz gesichert');
  for (let i = 0; i < 3; i++) await q.click('#aufgabe-ebene [aria-label="Nächste Aufgabe"]');
  check(await q.getAttribute('#aufgabe-ebene', 'data-aufgabe') === 'baukasten' && await q.isVisible('#baukasten'), 'Aufgabe 4: eigene Baukästen anlegen');
  await q.fill('#bk-morgens', 'Skyr + Haferflocken + Beeren');
  await q.press('#bk-morgens', 'Enter');
  await q.fill('#bk-morgens', 'Rührei + Vollkornbrot');
  await q.press('#bk-morgens', 'Enter');
  st = await o1.gespeichert();
  check(st.aufgaben.baukasten.morgens?.join(' | ') === 'Skyr + Haferflocken + Beeren | Rührei + Vollkornbrot', 'zwei Frühstücks-Baukästen gespeichert');
  await q.click('#baukasten [data-tun="bk-weg"][data-z="morgens"][data-i="0"]');
  check((await o1.gespeichert()).aufgaben.baukasten.morgens.join() === 'Rührei + Vollkornbrot', 'einer entfernt');
  await q.click('#meldung button');
  check((await o1.gespeichert()).aufgaben.baukasten.morgens.length === 2, 'rückgängig: wieder da');
  await q.click('#aufgabe-ebene [aria-label="Nächste Aufgabe"]');
  await q.click('#aufgabe-ebene [aria-label="Nächste Aufgabe"]');
  check((await q.locator('#mahlzeiten-woche').innerText()).includes('12:40'), 'Aufgabe 6: die Uhrzeit von vorhin in der Tabelle');
  await q.click('#aufgaben-termin');
  const text = await q.locator('#termin-text').innerText();
  check(text.includes('1× zu viel') && text.includes('Meine Notiz: Mittags beim Bäcker zu viel.') && !text.includes('Baukästen'), 'Termin-Text: Woche 1 mit Einschätzung und Notiz');
  console.log(`  (v40 ohne Netz: ${netz} Anfragen abgebrochen)`);
  const f1 = o1.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
  check(!f1.length, `v40: keine Fehler in der Konsole${f1.length ? `: ${f1.join(' | ')}` : ''}`);
  await o1.browser.close();
}
const fehler = o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f));
check(!fehler.length, `keine Fehler in der Konsole${fehler.length ? `: ${fehler.join(' | ')}` : ''}`);
console.log(`  (ohne Netz: ${anfragen} Anfragen abgebrochen)`);
ende();

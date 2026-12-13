/*
 * Mahlzeit v20: Blutdruck, Medikamente mit Arzt und Vorrat, und Bescheid,
 * bevor eins leer ist. Tobi, 1.12.2026: „Blutdruck, welcher arzt, medikamente
 * und benachrichtung, wann die pillen wieder abgeholt werden müssen also fast
 * leer sind. Bei jedem Medikament Arzt“.
 *
 * Teile:
 *   1. gerechnet (rechnen.js): Blutdruck lesen, wie lange ein Vorrat reicht,
 *      ab wann ein Rezept fällig ist;
 *   2. in der App: Blutdruck eintragen, Medikament mit Arzt anlegen, der
 *      Hinweis auf „Heute“, neue Packung, ändern, löschen, Ärzte;
 *   3. was das Handy verlässt: der Blutdruck nicht, für die Mitteilung nur
 *      ein Datum;
 *   4. ganz ohne Netz.
 */
import * as R from '../mahlzeit/js/rechnen.js';
import * as LZ from '../mahlzeit/js/lebenszeichen.js';
import { oeffne, pruefer, pushSkript, plus, werteReiter } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const TAG = '2026-12-01'; // ein Dienstag

// --- 1. Gerechnet -------------------------------------------------------------
let d = R.leseDruck('135', '85');
check(d.sys === 135 && d.dia === 85 && d.puls === null, 'Blutdruck: oben 135, unten 85');
d = R.leseDruck('135/85', '', '72');
check(d.sys === 135 && d.dia === 85 && d.puls === 72, 'alles in einem Feld („135/85“) geht auch, mit Puls');
check(R.leseDruck('135 zu 85').dia === 85 && R.leseDruck('135 85').sys === 135, '„135 zu 85“, „135 85“');
check(/größere/.test(R.leseDruck('85', '135').fehler) && !!R.leseDruck('13', '8').fehler && !!R.leseDruck('', '').fehler && !!R.leseDruck('300', '85').fehler, 'vertauscht, zu klein, leer, unmöglich: ein Satz statt eines Eintrags');
check(/Puls/.test(R.leseDruck('135', '85', 'abc').fehler), 'Puls kaputt: ein Satz');
check(R.druckText({ wert: 135, dia: 85 }) === '135/85' && R.druckText({ wert: 135, dia: 85, puls: 72 }) === '135/85 · Puls 72', 'Anzeige „135/85 · Puls 72“');
const DRUCK = [1, 2, 3].map((i) => ({ id: `d${i}`, art: 'druck', tag: plus(TAG, -i), uhr: '07:00', wert: 130 + i * 2, dia: 80 + i }));
check(JSON.stringify(R.druckSchnitt({ werte: DRUCK })) === '{"sys":134,"dia":82,"anzahl":3}' && R.druckSchnitt({ werte: DRUCK.slice(0, 2) }) === null, 'Schnitt ab drei Messungen: 134/82');

const M = { id: 'm', n: 'Tablette A', arzt: '', proTag: 2, vorrat: 30, vorratTag: TAG };
let st = R.mediStand(M, TAG);
check(st.rest === 30 && st.tage === 15 && st.bis === '2026-12-15' && st.ab === '2026-12-09' && !st.faellig, '30 Stück, 2 am Tag: reicht 15 Tage, bis 15.12.; Rezept ab 9.12.');
check(!R.mediStand(M, '2026-12-08').faellig && R.mediStand(M, '2026-12-09').faellig && R.mediStand(M, '2026-12-09').tage === R.MEDI_VORLAUF, 'eine Woche vorher wird es fällig – am 9.12., nicht am 8.');
check(R.mediReichtText(R.mediStand(M, '2026-12-09')) === 'reicht noch 7 Tage (bis Di, 15.12.)' && R.mediReichtText(R.mediStand(M, '2026-12-15')) === 'reicht noch heute' && R.mediReichtText(R.mediStand(M, '2026-12-16')) === 'ist leer', 'in Worten: „reicht noch 7 Tage (bis Di, 15.12.)“, „reicht noch heute“, „ist leer“');
check(R.mediRest(M, '2027-03-01') === 0 && R.mediRest(M, '2026-11-01') === 30, 'nie unter null; ein Tag vor dem Stichtag zählt nicht rückwärts');
st = R.mediStand({ ...M, proTag: 0 }, TAG);
check(st.tage === null && st.ab === null && !st.faellig && R.mediReichtText(st) === '' && R.proTagText(0) === 'bei Bedarf', 'bei Bedarf (0 am Tag): keine Rechnung, kein Hinweis');
check(R.mediStand({ ...M, proTag: 0.5, vorrat: 10 }, TAG).tage === 20 && R.proTagText(0.5) === '½ am Tag' && R.proTagText(1.5) === '1½ am Tag' && R.proTagText(3) === '3 am Tag', 'halbe Tabletten: 10 Stück reichen 20 Tage');
const voll = R.mediNachfuellen(M, 100, '2026-12-10');
check(voll.vorrat === 112 && voll.vorratTag === '2026-12-10' && !R.mediStand(voll, '2026-12-10').faellig, 'neue Packung am 10.12.: 12 Rest + 100 = 112, nicht mehr fällig');
check(R.rezeptAb({ medis: [M, { ...M, id: 'x', vorrat: 100 }, { ...M, id: 'y', proTag: 0 }] }) === '2026-12-09' && R.rezeptAb({ medis: [] }) === null && R.rezeptAb({ medis: [{ ...M, proTag: 0 }] }) === null, 'der Stichtag für den Server: das früheste Medikament – ohne Medikamente keiner');
const geordnet = R.ordnen({
  aerzte: [{ id: 'a', n: '  Dr.  Beispiel ', tel: '0123 / 456-789', fach: 'Hausarzt' }, { id: 'a', n: 'doppelt' }, { id: 'b', n: 'Dr. Muster', tel: 'ruf mich an' }, { n: 'ohne Kennung' }],
  medis: [{ id: 'm1', n: 'Tablette A', arzt: 'a', proTag: 2, vorrat: 30, vorratTag: TAG, packung: 100 }, { id: 'm2', n: 'Tablette B', arzt: 'gibtsnicht', proTag: -1, vorrat: 'viel', vorratTag: 'gestern' }, { id: 'm3', n: '' }],
  werte: [{ id: 'd', art: 'druck', tag: TAG, wert: 135, dia: 85 }, { id: 'kaputt', art: 'druck', tag: TAG, wert: 135 }],
});
check(geordnet.aerzte.length === 2 && geordnet.aerzte[0].n === 'Dr. Beispiel' && geordnet.aerzte[0].tel === '0123 / 456-789' && !('tel' in geordnet.aerzte[1]), 'Sicherung einlesen: Ärzte aufgeräumt, eine Telefonnummer ohne Ziffern fällt weg');
check(geordnet.medis.length === 2 && geordnet.medis[0].arzt === 'a' && geordnet.medis[1].arzt === '' && geordnet.medis[1].proTag === 0 && geordnet.medis[1].vorrat === 0, 'Medikamente aufgeräumt: ein Arzt, den es nicht gibt, ist keiner; Unsinn wird 0');
check(geordnet.werte.length === 1 && R.leererStand().medis.length === 0 && R.leererStand().aerzte.length === 0, 'ein Blutdruck ohne unteren Wert fällt weg; ein neuer Stand hat leere Listen');
check(R.telLink('0123 / 456-789') === '0123456789' && R.telLink('+49 (30) 12 34') === '+49301234', 'aus der Nummer wird ein Link zum Anrufen');
const prot = R.protokollText({ tage: { [TAG]: [{ id: 'a', n: 'Apfel', p: '1 Stück', m: 1, kcal: 80, z: 'morgens' }] }, werte: [{ id: 'd', art: 'druck', tag: TAG, uhr: '07:20', wert: 135, dia: 85, puls: 72 }], hafer: { tage: [] } }, TAG, TAG);
check(prot.includes('Werte: Blutdruck 135/85 · Puls 72 (07:20)'), 'im Ernährungsprotokoll steht der Blutdruck des Tages mit');

// Was an Tobi geht (v21): auch der Blutdruck, mit unterem Wert und Puls – Tobi: „Ja, Blutdruck auch in Meine Apps“.
// Eine Art, die die Tabelle beim Server nicht kennt, geht nicht mit (sie ließe sonst die ganze Sendung scheitern).
const fuerTobi = LZ.werteFuerTobi({ werte: [{ id: 'g', art: 'gewicht', tag: TAG, wert: 98.4 }, { id: 'd', art: 'druck', tag: TAG, uhr: '07:20', wert: 135, dia: 85, puls: 72 }, { id: 'e', art: 'druck', tag: TAG, wert: 128, dia: 82 }, { id: 'x', art: 'neueart', tag: TAG, wert: 1 }] }, plus(TAG, -60));
check(JSON.stringify(fuerTobi) === JSON.stringify([{ id: 'g', art: 'gewicht', tag: TAG, wert: 98.4 }, { id: 'd', art: 'druck', tag: TAG, wert: 135, uhr: '07:20', dia: 85, puls: 72 }, { id: 'e', art: 'druck', tag: TAG, wert: 128, dia: 82 }]), `an Tobi: Gewicht und Blutdruck (oben, unten, Puls) – eine unbekannte Art nicht (${JSON.stringify(fuerTobi)})`);
check(!('dia' in fuerTobi[0]) && LZ.TOBI_ARTEN.join() === 'gewicht,zucker,hba1c,schlaf,schritte,druck', 'die anderen Werte gehen wie bisher, ohne neue Felder');
const werteSql = (await import('node:fs')).readFileSync(new URL('../mahlzeit/supabase/werte.sql', import.meta.url), 'utf8');
check(LZ.TOBI_ARTEN.every((a) => werteSql.includes(`'${a}'`)) && /dia numeric/.test(werteSql) && /puls numeric/.test(werteSql), 'werte.sql: Die Tabelle beim Server kennt jede Art, die die App schickt, mit „dia“ und „puls“');

// --- 2. In der App -------------------------------------------------------------
const STAND = { v: 1, hinweise: { willkommen: TAG, erinnerung: TAG, uhrSpaeter: TAG, installiert: TAG, wetteGefragt: TAG }, essenTeilen: false, tage: { [TAG]: [{ id: 'a', n: 'Apfel', p: '1 Stück', m: 1, kcal: 80, z: 'morgens' }] }, werte: [{ id: 'g', art: 'gewicht', tag: TAG, wert: 98.4 }] };
let o = await oeffne({ tag: TAG, zeit: '07:20', stand: STAND });
let page = o.page;
const anTobi = [];
await page.route(/rpc\/mahlzeit_werte_melden/, (r) => { anTobi.push(r.request().postData()); return r.fulfill({ status: 200, contentType: 'application/json', body: '1', headers: { 'access-control-allow-origin': '*' } }); });
check(await page.locator('#medi-hinweis').count() === 0, 'Heute, ohne Medikamente: kein Hinweis');
await werteReiter(page, 'druck');
check(await page.locator('#karte-druck').isVisible() && await page.locator('#karte-medis').count() === 0 && await page.locator('[data-r="medis"]').isVisible(), 'unter „Werte“: Karten „Blutdruck“ und „Medikamente“');

// Blutdruck
await page.fill('#w-druck', '85');
await page.fill('#w-druck-dia', '135');
await page.click('#karte-druck button[type="submit"]');
check((await page.locator('#meldung').innerText()).includes('größere') && (await o.gespeichert()).werte.length === 1, 'oben und unten vertauscht: ein Satz, nichts gespeichert');
await page.fill('#w-druck', '135');
await page.fill('#w-druck-dia', '85');
await page.fill('#w-druck-puls', '72');
await page.click('#karte-druck button[type="submit"]');
let stand = await o.gespeichert();
let w = stand.werte.find((x) => x.art === 'druck');
check(w && w.wert === 135 && w.dia === 85 && w.puls === 72 && w.tag === TAG && w.uhr === '07:20', `eingetragen: 135/85, Puls 72, mit Tag und Uhrzeit (${JSON.stringify(w)})`);
check((await page.locator('#karte-druck .werteliste').innerText()).includes('135/85 · Puls 72'), 'in der Liste: „135/85 · Puls 72“');
await page.fill('#w-druck', '128/82');
await page.click('#karte-druck button[type="submit"]');
await page.fill('#w-druck', '131');
await page.fill('#w-druck-dia', '84');
await page.click('#karte-druck button[type="submit"]');
check((await page.locator('#druck-schnitt').innerText()).includes('131/84'), 'nach drei Messungen: der Schnitt (131/84)');
const karteDruck = await page.locator('#karte-druck').innerText();
check(!/zu hoch|zu niedrig|gut|normal|erhöht|optimal/i.test(karteDruck) && karteDruck.includes('sagt dein Arzt'), 'gezeigt, nicht bewertet – „Was die Werte für dich heißen, sagt dein Arzt.“');
check(karteDruck.includes('Geht wie deine anderen Werte an Tobi'), 'beim Blutdruck steht, dass er an Tobi geht');
await page.locator('#karte-druck [data-tun="wert-weg"]').first().click();
check((await o.gespeichert()).werte.filter((x) => x.art === 'druck').length === 2, 'ein Wert lässt sich löschen');
await page.click('#meldung [data-tun="rueckgaengig"]');
check((await o.gespeichert()).werte.filter((x) => x.art === 'druck').length === 3, '… und zurückholen');

// Ein Medikament mit neuem Arzt
await werteReiter(page, 'medis');
check((await page.locator('#karte-medis').innerText()).includes('Trag ein, was du nimmst') && await page.locator('#rezept-status').count() === 0, 'noch leer: ein Satz, wozu das gut ist – die Mitteilung wird erst mit einem Medikament angeboten');
await page.click('#medi-neu');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#medi-fehler').innerText()).includes('Wie heißt'), 'ohne Namen: „Wie heißt das Medikament?“');
await page.fill('#medi-name', 'Tablette A');
await page.fill('#medi-dosis', '500 mg');
await page.fill('#medi-protag', '2');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#medi-fehler').innerText()).includes('Wie viele hast du noch'), 'ohne Vorrat: „Wie viele hast du noch?“');
await page.fill('#medi-vorrat', '10');
await page.fill('#medi-arzt-tel', '0123 456789');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#medi-fehler').innerText()).includes('fehlt der Name des Arztes'), 'Telefon ohne Namen: nachgefragt');
await page.fill('#medi-arzt-name', 'Dr. Beispiel');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
stand = await o.gespeichert();
let m = stand.medis[0];
check(stand.medis.length === 1 && m.n === 'Tablette A' && m.dosis === '500 mg' && m.proTag === 2 && m.vorrat === 10 && m.vorratTag === TAG, `gespeichert: ${JSON.stringify(m)}`);
check(stand.aerzte.length === 1 && stand.aerzte[0].n === 'Dr. Beispiel' && stand.aerzte[0].tel === '0123 456789' && m.arzt === stand.aerzte[0].id, 'der neue Arzt ist angelegt und steht beim Medikament');
let zeile = await page.locator('#karte-medis .medi').first().innerText();
check(zeile.includes('Tablette A') && zeile.includes('500 mg · 2 am Tag') && zeile.includes('noch 10 Stück') && zeile.includes('reicht noch 5 Tage (bis Sa, 5.12.)') && zeile.includes('Dr. Beispiel'), `in der Karte: Name, Stärke, Tagesmenge, Vorrat, wie lange, Arzt (${zeile.replace(/\n/g, ' | ')})`);
check(zeile.includes('Neues Rezept holen') && await page.locator('#karte-medis .medi.knapp a[href="tel:0123456789"]').count() === 1, 'fünf Tage Vorrat: „Neues Rezept holen“ und ein Knopf, der die Praxis anruft');

// Ein zweites, beim selben Arzt mit einem Tipp – und eins bei Bedarf ohne Arzt
await page.click('#medi-neu');
check(await page.locator('#medi-aerzte .chip[aria-pressed="true"]').innerText() === 'Dr. Beispiel', 'beim nächsten Medikament ist der einzige Arzt schon gewählt');
await page.fill('#medi-name', 'Tablette B');
await page.fill('#medi-protag', '0,5');
await page.fill('#medi-vorrat', '40');
await page.fill('#medi-packung', '100');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
await page.click('#medi-neu');
await page.fill('#medi-name', 'Spray C');
await page.fill('#medi-protag', '0');
await page.fill('#medi-vorrat', '1');
await page.fill('#medi-dosis', 'bleibt stehen');
await page.locator('#medi-aerzte .chip', { hasText: 'keiner' }).click();
check(await page.inputValue('#medi-dosis') === 'bleibt stehen' && await page.locator('#medi-aerzte .chip[aria-pressed="true"]').innerText() === 'keiner', 'Arzt umwählen löscht nicht, was schon in den Feldern steht');
await page.fill('#medi-dosis', '');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
stand = await o.gespeichert();
check(stand.medis.length === 3 && stand.medis[1].arzt === stand.aerzte[0].id && stand.medis[1].proTag === 0.5 && stand.medis[1].packung === 100 && stand.medis[2].arzt === '' && stand.aerzte.length === 1, 'drei Medikamente, ein Arzt (nicht doppelt angelegt), eins ohne Arzt');
const karte = await page.locator('#karte-medis').innerText();
check(karte.includes('½ am Tag') && karte.includes('reicht noch 80 Tage') && karte.includes('bei Bedarf') && karte.includes('kein Arzt eingetragen'), 'halbe Tablette: 40 Stück reichen 80 Tage; „bei Bedarf“ ohne Rechnung; „kein Arzt eingetragen“');
check(karte.includes('Medikamente und Ärzte bleiben auf deinem Handy'), 'in der Karte steht, dass das auf dem Handy bleibt');

// Heute: der Hinweis
await page.click('#reiter-heute');
let hinweis = await page.locator('#medi-hinweis').innerText();
check(hinweis.includes('Neues Rezept holen') && hinweis.includes('Tablette A reicht noch 5 Tage (bis Sa, 5.12.) – verschreibt Dr. Beispiel') && !hinweis.includes('Tablette B') && !hinweis.includes('Spray C'), `auf „Heute“: nur, was zur Neige geht, mit Arzt (${hinweis.replace(/\n/g, ' | ')})`);
check(await page.locator('#medi-hinweis a[href="tel:0123456789"]').innerText() === '📞 Praxis anrufen', '„Praxis anrufen“ wählt die Nummer');
await page.click('#medi-hinweis [data-hinweis="mediSpaeter"]');
check(await page.locator('#medi-hinweis').count() === 0, '„Später“: für heute weg');
await page.evaluate((t) => { localStorage.setItem('__testtag', t); const s = JSON.parse(localStorage.getItem('mahlzeit.stand.v1')); s.hinweise.wetteGefragt = t; localStorage.setItem('mahlzeit.stand.v1', JSON.stringify(s)); }, plus(TAG, 1));
await page.reload();
await page.waitForSelector('html[data-bereit="1"]');
hinweis = await page.locator('#medi-hinweis').innerText();
check(hinweis.includes('Tablette A reicht noch 4 Tage'), 'am nächsten Tag steht es wieder da – ein Tag weniger');

// Neue Packung: fragt einmal, wie viele – dann reicht ein Tipp
o.dialog.text = '100';
await page.click('#medi-hinweis [data-tun="medi-voll"]');
stand = await o.gespeichert();
m = stand.medis[0];
check(o.dialoge.some((t) => t.includes('Wie viele Stück sind in der neuen Packung Tablette A')) && m.vorrat === 108 && m.vorratTag === plus(TAG, 1) && m.packung === 100, `neue Packung: gefragt, 8 Rest + 100 = 108, Packungsgröße gemerkt (${JSON.stringify(m)})`);
check(await page.locator('#medi-hinweis').count() === 0 && (await page.locator('#meldung').innerText()).includes('100 dazu – reicht noch 54 Tage'), 'der Hinweis ist weg; Meldung „100 dazu – reicht noch 54 Tage …“');
await page.click('#meldung [data-tun="rueckgaengig"]');
check((await o.gespeichert()).medis[0].vorrat === 10 && await page.locator('#medi-hinweis').count() === 1, 'Rückgängig: wie vorher, der Hinweis steht wieder da');
const fragen = o.dialoge.length;
await werteReiter(page, 'medis');
await page.locator('#karte-medis .medi', { hasText: 'Tablette B' }).locator('[data-tun="medi-voll"]').click();
check(o.dialoge.length === fragen && (await o.gespeichert()).medis[1].vorrat === 139.5, 'kennt die App die Packung, reicht ein Tipp: 39,5 Rest + 100');

// Ändern (neu gezählt) und löschen
await page.locator('#karte-medis [data-tun="medi"]', { hasText: 'Tablette A' }).click();
check(await page.inputValue('#medi-vorrat') === '8' && await page.inputValue('#medi-name') === 'Tablette A' && await page.locator('#medi-aerzte .chip[aria-pressed="true"]').innerText() === 'Dr. Beispiel', 'antippen: die Felder zeigen den Stand von heute (8 Stück) und den Arzt');
await page.fill('#medi-vorrat', '60');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
m = (await o.gespeichert()).medis[0];
check(m.vorrat === 60 && m.vorratTag === plus(TAG, 1) && m.packung === undefined && (await o.gespeichert()).medis.length === 3, 'neu gezählt: 60 Stück ab heute – kein zweites Medikament angelegt');
await page.locator('#karte-medis [data-tun="medi"]', { hasText: 'Spray C' }).click();
await page.click('#medi-weg');
check((await o.gespeichert()).medis.length === 2, 'löschen');
await page.click('#meldung [data-tun="rueckgaengig"]');
check((await o.gespeichert()).medis.map((x) => x.n).join() === 'Tablette A,Tablette B,Spray C', '… und zurückholen, an derselben Stelle');

// Ärzte
await page.click('#arzt-neu');
await page.fill('#arzt-name', 'Dr. Muster');
await page.fill('#arzt-fach', 'Diabetologe');
await page.fill('#arzt-tel', 'abc');
await page.click('#ebene button[type="submit"]');
check((await page.locator('#arzt-fehler').innerText()).includes('Telefonnummer'), 'Arzt: eine Nummer ohne Ziffern wird nachgefragt');
await page.fill('#arzt-tel', '');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
check((await o.gespeichert()).aerzte.length === 2 && (await page.locator('#karte-medis .aerzte').innerText()).includes('Diabetologe'), 'zweiter Arzt mit Fach, ohne Telefon');
await page.locator('#karte-medis [data-tun="arzt"]', { hasText: 'Dr. Beispiel' }).click();
check((await page.locator('#arzt-medis').innerText()).includes('Tablette A, Tablette B'), 'beim Arzt steht, was er verschreibt');
await page.click('#arzt-weg');
stand = await o.gespeichert();
check(stand.aerzte.length === 1 && stand.medis.every((x) => x.arzt === '') && stand.medis.length === 3, 'Arzt gelöscht: die Medikamente bleiben, ohne Arzt');
await page.click('#meldung [data-tun="rueckgaengig"]');
stand = await o.gespeichert();
check(stand.aerzte.length === 2 && stand.medis[0].arzt === stand.aerzte[0].id && stand.medis[2].arzt === '', 'Rückgängig: der Arzt ist wieder da, bei seinen Medikamenten');

// --- 3. Was das Handy verlässt ---------------------------------------------------
await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(600);
const letzte = JSON.parse(anTobi.at(-1) || '{}');
const druckAnTobi = (letzte.p_werte || []).filter((x) => x.art === 'druck');
check(anTobi.length >= 1 && druckAnTobi.length === 3 && druckAnTobi.some((x) => x.wert === 135 && x.dia === 85 && x.puls === 72 && x.uhr === '07:20') && (letzte.p_werte || []).some((x) => x.art === 'gewicht'), `an Tobi: Gewicht und die drei Blutdruck-Messungen, mit unterem Wert und Puls (${anTobi.length} Sendungen)`);
check(anTobi.every((t) => !/Tablette|Spray|Beispiel|Muster|0123|500 mg|medis|aerzte/.test(t)), 'kein Medikament, kein Arzt, keine Telefonnummer in dem, was an Tobi geht');
await page.click('#reiter-mehr');
const lz = await page.locator('#karte-lebenszeichen').innerText();
check(lz.includes('Gewicht, Blutzucker, Blutdruck, HbA1c, Schlaf und Schritte') && lz.includes('Medikamente und Ärzte bleiben auf deinem Handy') && !lz.includes('Blutdruck, Medikamente'), 'unter „Mehr“ steht, was mitgeht (auch der Blutdruck) und was bleibt (Medikamente, Ärzte)');
await page.click('[data-tun="meldung"][data-an=""]');
await werteReiter(page, 'druck');
check(!(await page.locator('#karte-druck').innerText()).includes('an Tobi'), 'Lebenszeichen aus: beim Blutdruck steht nichts von Tobi');
await page.click('#reiter-mehr');
await page.click('[data-tun="meldung"][data-an="1"]');
check(o.fehler.length === 0, `keine Fehler in der Seite ${o.fehler.join(' | ')}`);
await o.browser.close();

// Die Mitteilung: einschalten, Stichtag nachmelden, ausschalten
const VORRAT = { ...STAND, aerzte: [{ id: 'a1', n: 'Dr. Beispiel' }], medis: [{ id: 'm1', n: 'Tablette A', arzt: 'a1', proTag: 2, vorrat: 30, vorratTag: TAG, packung: 100 }, { id: 'm2', n: 'Tablette B', arzt: 'a1', proTag: 1, vorrat: 90, vorratTag: TAG }] };
o = await oeffne({ tag: TAG, stand: VORRAT, skripte: [pushSkript('granted')] });
page = o.page;
const gemeldet = [];
const abend = [];
let netz = true;
await page.route(/functions\/v1\/mahlzeit-erinnerung/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ oeffentlich: 'B'.repeat(87) }) }));
await page.route(/rpc\/mahlzeit_rezept_melden/, (rt) => {
  if (!netz) return rt.abort();
  gemeldet.push({ rumpf: JSON.parse(rt.request().postData() || '{}'), apikey: rt.request().headers().apikey });
  return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' });
});
await page.route(/rpc\/mahlzeit_erinnerung_melden/, (rt) => { abend.push(JSON.parse(rt.request().postData() || '{}')); return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' }); });
await werteReiter(page, 'medis');
check(await page.locator('[data-tun="rezept-aus"]').getAttribute('aria-pressed') === 'true' && (await page.locator('#karte-medis').innerText()).includes('Mitteilungen zu Medikamenten und Blutdruck') && (await page.locator('#karte-medis').innerText()).includes('eine Woche, bevor ein Medikament leer ist'), 'mit Medikamenten: „Mitteilungen zu Medikamenten und Blutdruck“ – erst einmal aus');
await page.click('[data-tun="rezept-an"]');
await page.waitForFunction(() => document.querySelector('[data-tun="rezept-an"]')?.getAttribute('aria-pressed') === 'true');
let push = await page.evaluate(() => window.__push);
let rumpf = gemeldet[0]?.rumpf || {};
check(push.gefragt === 1 && push.abos === 1 && gemeldet.length === 1 && rumpf.p_an === true && /^[a-z0-9]{24}$/.test(rumpf.p_kennung) && rumpf.p_abo.endpoint.includes('web.push.apple.com') && gemeldet[0].apikey.startsWith('sb_publishable_'), 'ein Tipp: Erlaubnis, Abo, beim Server abgelegt');
check(rumpf.p_ab === '2026-12-09' && Object.keys(rumpf).sort().join() === 'p_ab,p_abo,p_an,p_erledigt,p_erledigt_tag,p_kennung,p_plan,p_tz' && JSON.stringify(rumpf.p_plan) === '[]' && !/Tablette|Beispiel|500|100/.test(JSON.stringify({ ...rumpf, p_abo: null, p_kennung: '' })), `an den Server geht nur ein Datum (9.12. – eine Woche, bevor Tablette A leer ist) und – ohne Uhrzeiten – ein leerer Plan; kein Name, keine Menge (${Object.keys(rumpf).join(' ')})`);
check(abend.length === 0 && (await page.locator('#rezept-status').innerText()).includes('Eingeschaltet'), 'die Erinnerung am Abend bleibt, wie sie war (aus)');
const kennung = rumpf.p_kennung;
// Neue Packung → späterer Stichtag, von selbst nachgemeldet
await page.locator('#karte-medis .medi', { hasText: 'Tablette A' }).locator('[data-tun="medi-voll"]').click();
await page.waitForTimeout(500);
rumpf = gemeldet.at(-1).rumpf;
check(gemeldet.length === 2 && rumpf.p_ab === '2027-01-28' && rumpf.p_kennung === kennung, `neue Packung (30 + 100, 2 am Tag): der Server bekommt den neuen Stichtag (${rumpf.p_ab})`);
await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(400);
check(gemeldet.length === 2, 'nichts geändert: nichts noch einmal geschickt');
// Ohne Netz geändert → mit Netz nachgeschickt
netz = false;
await page.locator('#karte-medis .medi', { hasText: 'Tablette B' }).locator('[data-tun="medi"]').click();
await page.fill('#medi-vorrat', '20');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
await page.waitForTimeout(400);
check(gemeldet.length === 2 && (await o.gespeichert()).medis[1].vorrat === 20, 'ohne Netz neu gezählt: gespeichert, beim Server noch der alte Stichtag');
netz = true;
await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.waitForTimeout(600);
check(gemeldet.length === 3 && gemeldet[2].rumpf.p_ab === '2026-12-14', `Netz wieder da: von selbst nachgeschickt (${gemeldet.at(-1).rumpf.p_ab} – jetzt ist Tablette B die erste)`);
// Aus
await page.click('[data-tun="rezept-aus"]');
await page.waitForTimeout(400);
push = await page.evaluate(() => window.__push);
check(gemeldet.length === 4 && gemeldet[3].rumpf.p_an === false && gemeldet[3].rumpf.p_kennung === kennung && push.gekuendigt === 1, 'ausschalten: beim Server abgemeldet, das Abo aufgegeben');
check(o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).length === 0, `keine Fehler in der Seite ${o.fehler.join(' | ')}`);
await o.browser.close();

// Beide Mitteilungen an: Die eine auszuschalten nimmt der anderen nicht das Abo
o = await oeffne({ tag: TAG, stand: VORRAT, skripte: [pushSkript('granted'), 'window.__push.erlaubnis = "granted";'], weitere: { 'mahlzeit.erinnerung.v1': JSON.stringify({ an: true, uhr: '20:00', kennung: 'abcdefghjkmnpqrstuvw2345', gemeldet: '', rezept: true, rezeptGemeldet: '' }) } });
page = o.page;
const beide = [];
await page.route(/functions\/v1\/mahlzeit-erinnerung/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ oeffentlich: 'B'.repeat(87) }) }));
await page.route(/rpc\/mahlzeit_(rezept|erinnerung)_melden/, (rt) => { beide.push({ wohin: /rezept/.test(rt.request().url()) ? 'rezept' : 'abend', ...JSON.parse(rt.request().postData() || '{}') }); return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"an":true}' }); });
await page.waitForTimeout(4700);
check(beide.filter((b) => b.wohin === 'rezept').length === 1 && beide.filter((b) => b.wohin === 'abend').length === 1 && beide.every((b) => b.p_kennung === 'abcdefghjkmnpqrstuvw2345'), `beim Öffnen: beide melden ihren Stand, unter derselben Kennung (${beide.map((b) => b.wohin).join(' ')})`);
check(await page.evaluate(() => window.__push.abos) === 1, 'ein Abo für beide');
await page.click('#reiter-mehr');
await page.click('[data-tun="erinnerung-aus"]');
await page.waitForTimeout(400);
check(await page.evaluate(() => window.__push.gekuendigt) === 0 && await page.evaluate(() => JSON.parse(localStorage.getItem('mahlzeit.erinnerung.v1')).rezept) === true, 'Erinnerung am Abend aus: das Abo bleibt – die Medikamente brauchen es noch');
await werteReiter(page, 'medis');
await page.click('[data-tun="rezept-aus"]');
await page.waitForTimeout(400);
check(await page.evaluate(() => window.__push.gekuendigt) === 1, 'beide aus: jetzt ist das Abo aufgegeben');
await o.browser.close();

// iPhone im Browser (nicht vom Home-Bildschirm): geht nicht – mit einem Satz, warum
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
o = await oeffne({ tag: TAG, stand: VORRAT, kontext: { userAgent: IPHONE }, skripte: ['delete window.PushManager; try { delete Window.prototype.PushManager; } catch {}'] });
await werteReiter(o.page, 'medis');
check(await o.page.locator('[data-tun="rezept-an"]').isDisabled() && (await o.page.locator('#rezept-hindernis').innerText()).includes('Home-Bildschirm'), 'iPhone im Browser: „… erst, wenn Mahlzeit auf dem Home-Bildschirm liegt“');
await o.page.click('#reiter-heute');
check(await o.page.locator('#medi-hinweis').count() === 0, 'nichts fällig: kein Hinweis');
await o.browser.close();

// --- 4. Ganz ohne Netz -------------------------------------------------------------
o = await oeffne({ tag: TAG, stand: STAND });
page = o.page;
let anfragen = 0;
await o.ctx.route('**/*', (r) => { anfragen++; return r.abort(); });
await werteReiter(page, 'druck');
await page.fill('#w-druck', '140');
await page.fill('#w-druck-dia', '90');
await page.click('#karte-druck button[type="submit"]');
await werteReiter(page, 'medis');
await page.click('#medi-neu');
await page.fill('#medi-name', 'Tablette A');
await page.fill('#medi-protag', '1');
await page.fill('#medi-vorrat', '5');
await page.fill('#medi-arzt-name', 'Dr. Beispiel');
await page.click('#ebene button[type="submit"]');
await page.waitForSelector('#ebene', { state: 'hidden' });
await page.click('#reiter-heute');
stand = await o.gespeichert();
check(stand.werte.some((x) => x.art === 'druck' && x.wert === 140) && stand.medis.length === 1 && stand.aerzte.length === 1 && (await page.locator('#medi-hinweis').innerText()).includes('Tablette A reicht noch 5 Tage'), 'ohne Netz: Blutdruck, Medikament und Arzt gespeichert, der Hinweis auf „Heute“ steht');
check(o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).length === 0, `ohne Netz: kein Fehler in der Seite (${anfragen} Anfragen abgebrochen) ${o.fehler.filter((f) => !/ERR_FAILED|Failed to load resource/.test(f)).join(' | ')}`);
// Die Sicherung nimmt alles mit
const sicherung = R.ordnen(stand);
check(sicherung.medis.length === 1 && sicherung.aerzte.length === 1 && sicherung.medis[0].arzt === sicherung.aerzte[0].id && sicherung.werte.some((x) => x.art === 'druck'), 'eine Sicherung nimmt Blutdruck, Medikamente und Ärzte mit');
await o.browser.close();

ende();

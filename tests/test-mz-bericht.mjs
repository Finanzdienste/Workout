/*
 * Mahlzeit v41: das Ernährungsprotokoll als PDF. Tobi, 14.12.2026: „wir
 * können das was Uwe ihr gibt ja so geisteskrank geil aufbereiten dass sie von
 * selbst hellhörig wird“ – „ihr“ ist Uwes Ernährungsberaterin.
 *
 * Geprüft mit erfundenen Daten (tests/mz-bericht-stand.mjs):
 * - die Rechnung (js/bericht.js): Schnitt, Energieanteile, Tageszeiten,
 *   Essenszeiten, Messwerte, Häufiges, Hausaufgaben, Dateiname
 * - die Datei (js/pdf.js, js/bericht-pdf.js): gültiger Aufbau (xref), Text
 *   auf den Seiten, Umlaute, Emoji fallen weg; mit pdftotext gegengelesen,
 *   wo es das gibt
 * - in der App: Überblick, Name, „Als PDF schicken“ (Teilen mit Datei, sonst
 *   Herunterladen), Hausaufgaben an/aus – alles ohne Netz
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as B from '../mahlzeit/js/bericht.js';
import { berichtPdf, spanneKurz } from '../mahlzeit/js/bericht-pdf.js';
import { Pdf, winAnsi } from '../mahlzeit/js/pdf.js';
import { uhrText } from '../mahlzeit/js/aufgaben.js';
import { berichtStand } from './mz-bericht-stand.mjs';
import { oeffne, pruefer } from './mz-hilfe.mjs';

const { check, ende } = pruefer();
const VON = '2026-12-01';
const BIS = '2026-12-14';
const STAND = berichtStand(BIS);

/** Text aus den Inhaltsströmen: jedes (…) Tj, \ooo zurück in Zeichen (WinAnsi ≈ Latin-1 für das, was hier vorkommt). */
function pdfText(bytes) {
  const roh = Buffer.from(bytes).toString('latin1');
  const teile = [];
  roh.replace(/\(((?:\\.|[^\\)])*)\) Tj/g, (_, s) => {
    teile.push(s.replace(/\\([0-7]{3}|.)/g, (m, x) => (x.length === 3 ? String.fromCharCode(parseInt(x, 8)) : x)));
    return '';
  });
  return teile.join(' ').replace(/\x96/g, '–').replace(/\x84/g, '„').replace(/\x93/g, '“');
}

/** Aufbau prüfen: Kopf, Ende, xref zeigt auf jedes Objekt, Seitenzahl. */
function aufbau(bytes) {
  const roh = Buffer.from(bytes).toString('latin1');
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(roh)?.[1]);
  const xref = roh.slice(start);
  const kopf = /^xref\n0 (\d+)\n/.exec(xref);
  if (!kopf) return { gut: false, grund: 'kein xref' };
  const eintraege = xref.split('\n').slice(3, 2 + Number(kopf[1]));
  const falsch = eintraege.map((z, i) => [Number(z.slice(0, 10)), i + 1]).filter(([o, nr]) => !roh.startsWith(`${nr} 0 obj\n`, o));
  const seiten = (roh.match(/\/Type \/Page /g) || []).length;
  const count = Number(/\/Count (\d+)/.exec(roh)?.[1]);
  const nachKopf = [...roh.slice(16)].some((c) => c.charCodeAt(0) > 126);
  return { gut: roh.startsWith('%PDF-1.4\n') && !falsch.length && seiten === count && !nachKopf, seiten, grund: falsch.length ? `xref falsch bei ${falsch.map((f) => f[1]).join()}` : nachKopf ? 'Bytes über 126 im Inhalt' : '' };
}

let pdftotext = null;
try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); pdftotext = true; } catch { pdftotext = false; }
const ordner = mkdtempSync(join(tmpdir(), 'mz-bericht-'));
/** Mit pdftotext gegenlesen (dort, wo es installiert ist): Datei muss sich öffnen lassen. */
function gegenlesen(bytes, name) {
  if (!pdftotext) return null;
  const datei = join(ordner, name);
  writeFileSync(datei, bytes);
  try {
    return execFileSync('pdftotext', ['-enc', 'UTF-8', datei, '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return `FEHLER ${e.message}`;
  }
}

// --- Rechnen --------------------------------------------------------------------
const b = B.bericht(STAND, VON, BIS, { heute: BIS });
check(b.tageGesamt === 14 && b.tageMit === 13 && b.name === 'Max Muster', `14 Tage, 13 mit Einträgen, Name (${b.tageGesamt}/${b.tageMit}/${b.name})`);
const alle = Object.values(STAND.tage).flat();
const kcalSumme = alle.reduce((s, e) => s + Math.round(e.kcal * e.m), 0);
check(b.schnitt.kcal === Math.round(kcalSumme / 13), `Schnitt kcal je Tag mit Einträgen (${b.schnitt.kcal})`);
check(b.energie && b.energie.kh + b.energie.ei + b.energie.fe === 100 && b.energie.kh > b.energie.fe, `Energieanteile ergeben 100 % (${JSON.stringify(b.energie)})`);
check(b.kcalJeTag.length === 14 && b.kcalJeTag.find((t) => t.tag === '2026-12-12').kcal === null && b.kcalJeTag.find((t) => t.tag === '2026-12-03').hafer, 'Kalorien je Tag: alle 14 Tage, der leere ohne Zahl, der Hafertag markiert');
check(b.tageszeit.reduce((s, t) => s + t.anteil, 0) >= 99 && b.tageszeit.find((t) => t.id === 'abends').anteil > b.tageszeit.find((t) => t.id === 'nachmittags').anteil, 'über den Tag verteilt: Anteile, abends mehr als nachmittags');
check(b.zeiten.tageMitUhr === 13 && uhrText(b.zeiten.haupt[0].schnitt) === '7:38', `Frühstück im Schnitt 7:38 (${b.zeiten.haupt[0].schnitt && uhrText(b.zeiten.haupt[0].schnitt)})`);
check(b.zeiten.abstand > 4 * 60 && b.zeiten.abstand < 7 * 60, `Abstand zwischen den Hauptmahlzeiten (${b.zeiten.abstand} Min)`);
check(B.passendeUhr({ z: 'morgens', uhr: '20:00' }) === null && B.passendeUhr({ z: 'abends', uhr: '00:30' }) === 30 && B.passendeUhr({ z: 'mittags', uhr: '12:05' }) === 725 && B.passendeUhr({ z: 'mittags' }) === null,
  'Uhrzeit zählt nur, wenn sie zur Tageszeit passt (abends nachgetragenes Frühstück nicht)');
const m = b.messwerte;
check(m.gewicht.erster.wert === 104.6 && m.gewicht.letzter.wert === 103.2 && m.gewicht.diff === -1.4 && m.gewicht.anzahl === 7, `Gewicht: erster, letzter, Unterschied (${JSON.stringify({ e: m.gewicht.erster.wert, l: m.gewicht.letzter.wert, d: m.gewicht.diff })})`);
const nuechtern = m.zucker.find((z) => z.id === 'nuechtern');
check(nuechtern.anzahl === 14 && nuechtern.min === 112 && nuechtern.max === 128 && m.zucker.find((z) => z.id === 'nach').anzahl === 5, 'Blutzucker je „wann“ mit Schnitt, kleinstem und größtem Wert');
check(m.druck.anzahl === 4 && m.schlaf.anzahl === 14 && m.schritte.anzahl === 14 && m.bewegung.tage === 5 && m.bewegung.minuten === 150, 'Blutdruck, Schlaf, Schritte, Sport im Zeitraum');
check(b.portion && b.portion.passte === 3 && b.portion['zu viel'] === 2, `selbst eingeschätzte Portionen (${JSON.stringify(b.portion)})`);
check(b.haeufig[0].n === 'Kaffee mit Milch' && b.haeufig[0].mal === 11 && b.quellen[0].n === 'Spaghetti Bolognese', 'am häufigsten: Kaffee (11×); die meisten kcal: Spaghetti Bolognese');
const dez3 = b.tage.find((t) => t.tag === '2026-12-03');
check(dez3.hafer && dez3.zeiten.length === 3 && dez3.summe.kcal === 840 && dez3.ke === '13', `ein Hafertag als Tabelle (${dez3.summe.kcal} kcal, ${dez3.ke} KE)`);
const dez1 = b.tage[0];
check(dez1.zeiten[0].eintraege[0].uhr === '7:20' && dez1.messungen[0].uhr === '6:50' && dez1.bewegung.includes('5.200 Schritte') && dez1.bewegung.some((x) => x.startsWith('Schlaf')), 'ein Tag: Uhrzeiten, Messungen, Bewegung');
check(B.keText(213) === '21,5' && B.keText(171) === '17' && B.keText(0) === '0', 'KE: 10 g Kohlenhydrate, auf halbe gerundet');
check(b.hausaufgaben.length > 0 && /^1\. /.test(b.hausaufgaben[0]), `Hausaufgaben aus „Für den nächsten Termin“ (${b.hausaufgaben[0]})`);
check(B.bericht(STAND, VON, BIS, { heute: '2026-12-10' }).hausaufgaben.length === 0 && B.bericht(STAND, VON, BIS, { heute: BIS, aufgaben: false }).hausaufgaben.length === 0, 'Hausaufgaben erst ab dem 14.12. und nur, wenn gewollt');
const ohne = B.bericht(berichtStand(BIS, { ohneFett: true }), VON, BIS, { heute: BIS });
check(ohne.schnitt.fe === null && ohne.schnitt.ba === null && ohne.energie === null && ohne.tage[0].fehlt.fe && !ohne.tage[12].fehlt.fe, 'Fett nicht bei allen Einträgen erfasst: kein Schnitt, keine Energieanteile statt falscher Zahlen');
check(B.spanneText(VON, BIS) === '1. bis 14. Dezember 2026' && B.spanneText('2026-11-28', '2026-12-04') === '28. November bis 4. Dezember 2026' && B.spanneText('2026-12-20', '2027-01-02') === '20. Dezember 2026 bis 2. Januar 2027', 'Zeitraum in Worten');
check(spanneKurz(VON, BIS) === '1.–14.12.2026' && spanneKurz('2026-11-28', '2026-12-04') === '28.11.–4.12.2026', 'Zeitraum kurz (Fußzeile)');
check(B.dateiname(b) === 'Ernaehrungsprotokoll-Max-Muster-2026-12-01-bis-2026-12-14.pdf'
  && B.dateiname({ ...b, name: 'Jürgen Müller' }) === 'Ernaehrungsprotokoll-Juergen-Mueller-2026-12-01-bis-2026-12-14.pdf'
  && B.dateiname({ ...b, name: '' }) === 'Ernaehrungsprotokoll-2026-12-01-bis-2026-12-14.pdf', 'Dateiname ohne Umlaute und Leerzeichen');

// --- Die Datei --------------------------------------------------------------------
check(winAnsi('Apfel 🍎 rot') === 'Apfel rot' && winAnsi('a → b') === 'a -> b' && winAnsi('Müsli „gut“ – 5 €').split('').map((c) => c.charCodeAt(0)).every((c) => c < 256), 'WinAnsi: Emoji fallen weg, → wird ->, Umlaute und „“–€ bleiben');
const probe = new Pdf();
check(Math.abs(probe.breite('Haferflocken', 10) - 56.13) < 0.01 && Math.abs(probe.breite('Haferflocken', 10, true) - 60.57) < 0.01, `Breiten nach den Adobe-Metriken (${probe.breite('Haferflocken', 10)}, ${probe.breite('Haferflocken', 10, true)})`);
const lang = probe.umbrechen('Selbstgemachte Gemüselasagne mit Ricotta, Spinat und sehr viel Käse obendrauf', 120, 9);
check(lang.length >= 3 && lang.every((z) => probe.breite(z, 9) <= 120.01), `lange Namen werden umbrochen (${lang.length} Zeilen)`);
check(probe.kuerzen('Hähnchen mit Reis und Brokkoli', 60, 8.5).endsWith('…'), 'zu lang für die Spalte: gekürzt mit …');

const bytes = berichtPdf(b, { datum: new Date('2026-12-14T15:00:00') });
const a = aufbau(bytes);
check(a.gut, `gültiger Aufbau: Kopf, xref, ${a.seiten} Seiten ${a.grund}`);
check(a.seiten >= 4 && a.seiten <= 9, `Überblick und Tage auf ${a.seiten} Seiten`);
const text = pdfText(bytes);
['Ernährungsprotokoll', 'Max Muster', '1. bis 14. Dezember 2026', 'Im Schnitt pro Tag', 'Woher die Energie kommt', 'Kalorien je Tag', 'Über den Tag verteilt',
  'Obst und Gemüse', 'Gemessen im Zeitraum', 'Wann gegessen wurde', 'Am häufigsten eingetragen', 'Tag für Tag', 'Dienstag, 1. Dezember', 'Haferflocken mit Milch, 60 g + 200 ml',
  'Hafertag', 'Gemessen:', 'Bewegung:', 'Zu den Hausaufgaben', 'erstellt mit der App Mahlzeit', `Seite 1 von ${a.seiten}`, `Seite ${a.seiten} von ${a.seiten}`, 'die App bewertet nichts']
  .forEach((t) => check(text.includes(t), `im PDF: „${t}“`));
check(!text.includes('Samstag, 12. Dezember'), 'der Tag ohne Einträge hat keine Tabelle');
// v42: Die Ø-Linie lag über den Balken und strich die Zahl eines Tages durch
// (1.285 am 14.12.) – jetzt kommt sie zuerst, Balken und Zahlen darüber.
const roh = Buffer.from(bytes).toString('latin1');
const linieBei = roh.indexOf('[4 2.5] 0 d');
const ersteZahl = roh.indexOf(`(${b.kcalJeTag.find((t) => t.kcal).kcal.toLocaleString('de-DE')}) Tj`);
check(linieBei > 0 && ersteZahl > linieBei, `Ø-Linie hinter Balken und Zahlen (Linie bei ${linieBei}, erste Zahl bei ${ersteZahl})`);
check(!/zu hoch|zu niedrig|schlecht|ungesund/i.test(text), 'nichts bewertet: kein „zu hoch“, „schlecht“, „ungesund“');
const gelesen = gegenlesen(bytes, 'voll.pdf');
if (gelesen !== null) {
  check(!gelesen.startsWith('FEHLER') && gelesen.includes('Ernährungsprotokoll') && gelesen.includes('Haferflocken mit Milch') && gelesen.includes('Mittwoch, 2. Dezember'), 'pdftotext liest die Datei (Umlaute richtig)');
} else {
  console.log('(pdftotext fehlt – Gegenlesen übersprungen)');
}
const leerBytes = berichtPdf(B.bericht({ tage: {} }, VON, BIS, { heute: BIS }));
check(aufbau(leerBytes).seiten === 1 && pdfText(leerBytes).includes('In dieser Zeit ist nichts eingetragen'), 'nichts eingetragen: eine Seite mit einem Satz');
const monat = B.bericht(STAND, '2026-11-15', BIS, { heute: BIS });
const monatBytes = berichtPdf({ ...monat, name: 'Zoë 🍀 Test' });
check(aufbau(monatBytes).gut && monat.kcalJeTag.length === 30 && pdfText(monatBytes).includes('Zoë Test'), '30 Tage und ein Name mit Emoji: gültige Datei, Emoji fällt weg');
const ohneUhr = structuredClone(STAND);
Object.values(ohneUhr.tage).flat().forEach((e) => { delete e.uhr; });
const ohneUhrText = pdfText(berichtPdf(B.bericht(ohneUhr, VON, BIS, { heute: BIS })));
check(!ohneUhrText.includes('Wann gegessen wurde') && ohneUhrText.includes('Tag für Tag'), 'ohne Uhrzeiten (Einträge vor v40): keine Essenszeiten-Grafik');

// --- In der App ---------------------------------------------------------------------
// wieEcht: wie im Testbrowser, also ohne Lebenszeichen – so zählt jede Anfrage nach draußen.
const o = await oeffne({ tag: BIS, zeit: '18:00', wieEcht: true, stand: { ...STAND, hinweise: { willkommen: BIS, sportNeu: BIS, uhrSpaeter: BIS, wochenblick: BIS, luecke: BIS } } });
const p = o.page;
const draussen = [];
// Ob die KI eingerichtet ist, fragt die App 800 ms nach jedem Öffnen – das gehört nicht zum Protokoll und kam hier je nach Tempo noch mit hinein.
const kiFrage = (r) => r.method() === 'GET' && /\/mahlzeit-ki$/.test(r.url());
p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !kiFrage(r)) draussen.push(r.url()); });
await p.click('#protokoll-knopf');
await p.click('[data-tun="protokoll-zeitraum"][data-z="14"]');
const ueberblick = await p.locator('#protokoll-ueberblick').innerText();
check(ueberblick.includes('Im Schnitt pro Tag') && ueberblick.includes(Number(b.schnitt.kcal).toLocaleString('de-DE')) && ueberblick.includes('Gegessen im Schnitt: Frühstück 7:38'), `Überblick über dem Protokoll (${ueberblick.replace(/\s+/g, ' ').slice(0, 120)})`);
check(await p.locator('#protokoll-ueberblick .pk-balken span').count() === 14, 'kleine Balken: ein Balken je Tag');
check(await p.inputValue('#protokoll-name') === 'Max Muster', 'Name steht im Feld');
await p.fill('#protokoll-name', 'Erika Beispiel');
check(await p.evaluate(() => JSON.parse(localStorage.getItem('mahlzeit.stand.v1')).protokollName) === 'Erika Beispiel', 'Name ist gespeichert, sobald er getippt ist');
check(await p.isChecked('#protokoll-aufgaben'), 'Hausaufgaben mit ins PDF: vorgewählt');

/** Auf Teilen mit Datei stellen und die geteilte Datei als base64 abholen. */
async function pdfGeteilt() {
  await p.evaluate(() => {
    window.__pdf = null;
    navigator.canShare = (d) => !!d?.files?.length;
    navigator.share = async (d) => {
      const f = d.files[0];
      const u8 = new Uint8Array(await f.arrayBuffer());
      let bin = '';
      for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192));
      window.__pdf = { name: f.name, type: f.type, title: d.title, n: d.files.length, b64: btoa(bin) };
    };
  });
  await p.click('#protokoll-pdf');
  await p.waitForFunction(() => window.__pdf);
  const g = await p.evaluate(() => window.__pdf);
  return { ...g, bytes: Buffer.from(g.b64, 'base64') };
}
let g = await pdfGeteilt();
check(g.n === 1 && g.type === 'application/pdf' && g.title === 'Ernährungsprotokoll' && g.name === 'Ernaehrungsprotokoll-Erika-Beispiel-2026-12-01-bis-2026-12-14.pdf', `„Als PDF schicken“ teilt eine PDF-Datei (${g.name})`);
check(aufbau(g.bytes).gut, 'die geteilte Datei ist ein gültiges PDF');
let t = pdfText(g.bytes);
check(t.includes('Erika Beispiel') && t.includes('Zu den Hausaufgaben') && t.includes('Montag, 14. Dezember'), 'mit dem neuen Namen, den 14 Tagen und den Hausaufgaben');
await p.uncheck('#protokoll-aufgaben');
g = await pdfGeteilt();
t = pdfText(g.bytes);
check(!t.includes('Zu den Hausaufgaben') && t.includes('Tag für Tag'), 'Haken weg: ohne Hausaufgaben');
await p.click('[data-tun="protokoll-zeitraum"][data-z="7"]');
g = await pdfGeteilt();
t = pdfText(g.bytes);
check(t.includes('8. bis 14. Dezember 2026') && !t.includes('Dienstag, 1. Dezember'), '7 Tage: nur die letzte Woche');

// Ohne Teilen mit Datei (Computer): herunterladen.
await p.evaluate(() => { navigator.canShare = () => false; });
const [laden] = await Promise.all([p.waitForEvent('download'), p.click('#protokoll-pdf')]);
const pfad = await laden.path();
check(laden.suggestedFilename() === 'Ernaehrungsprotokoll-Erika-Beispiel-2026-12-08-bis-2026-12-14.pdf' && readFileSync(pfad).subarray(0, 8).toString() === '%PDF-1.4', `ohne Teilen: Herunterladen (${laden.suggestedFilename()})`);
check((await p.locator('#meldung, .meldung').first().innerText().catch(() => '')).includes('Downloads'), 'Meldung: liegt bei den Downloads');

// Der Name bleibt nach dem Neuladen.
await p.reload();
await p.click('#protokoll-knopf');
check(await p.inputValue('#protokoll-name') === 'Erika Beispiel', 'nach dem Neuladen: Name noch da');
await p.fill('#protokoll-name', '');
check(await p.evaluate(() => !('protokollName' in JSON.parse(localStorage.getItem('mahlzeit.stand.v1')))), 'Feld leer: kein Name mehr gespeichert');
check(draussen.length === 0, `ganz ohne Netz (${draussen.length} Anfragen nach draußen: ${draussen.slice(0, 3).join(', ')})`);
check(o.fehler.length === 0, `keine Fehler${o.fehler.length ? `: ${o.fehler.slice(0, 2).join(' | ')}` : ''}`);
await o.browser.close();
ende();

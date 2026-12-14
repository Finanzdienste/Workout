/*
 * Alles, was die App rechnet – ohne Seite, ohne Speicher, ohne Uhr.
 *
 * Jede Funktion bekommt, was sie braucht (den Stand, den heutigen Tag) und
 * gibt etwas zurück. So lässt sich alles hier in Node prüfen
 * (tests/test-mz-rechnen.mjs), und die Ansicht zeigt nur an.
 */

import { sportOrdnen } from './sport.js';
import { einkaufOrdnen, leer as einkaufLeer } from './einkauf.js';
import { vorratOrdnen, kiRezepteOrdnen, kiWartetOrdnen } from './vorrat.js';
import { aufgabenOrdnen } from './aufgaben.js';

// --- Tage ------------------------------------------------------------------

const zwei = (n) => String(n).padStart(2, '0');

/** Tag eines Date als „2026-11-17" – in Ortszeit, nicht in UTC. */
export function tagVon(d) {
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

/** „2026-11-17" + n Tage. Mittags gerechnet, damit keine Zeitumstellung stört. */
export function plusTage(tag, n) {
  const d = new Date(`${tag}T12:00:00`);
  d.setDate(d.getDate() + n);
  return tagVon(d);
}

/** Tage von a bis b (b − a). */
export function abstand(a, b) {
  return Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
}

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export const monatsname = (m) => MONATE[m];
export const wochentag = (tag) => WOCHENTAGE[new Date(`${tag}T12:00:00`).getDay()];

/** „Dienstag, 17. November" */
export function datumLang(tag) {
  const d = new Date(`${tag}T12:00:00`);
  return `${WOCHENTAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
}

/** „Di, 17.11." */
export function datumKurz(tag) {
  const d = new Date(`${tag}T12:00:00`);
  return `${WOCHENTAGE[d.getDay()].slice(0, 2)}, ${d.getDate()}.${d.getMonth() + 1}.`;
}

/** „Heute", „Gestern", „Morgen" oder das Datum. */
export function tagName(tag, heute) {
  const n = abstand(heute, tag);
  if (n === 0) return 'Heute';
  if (n === -1) return 'Gestern';
  if (n === 1) return 'Morgen';
  return datumLang(tag);
}

// --- Tageszeiten -----------------------------------------------------------

export const TAGESZEITEN = [
  { id: 'morgens', n: 'Morgens' },
  { id: 'mittags', n: 'Mittags' },
  { id: 'nachmittags', n: 'Nachmittags' },
  { id: 'abends', n: 'Abends' },
];

/** Die Tageszeit zur Stunde: bis 11 morgens, bis 15 mittags, bis 18 nachmittags. */
export function tageszeitZu(stunde) {
  if (stunde < 4) return 'abends';   // der Döner nach Mitternacht zählt zum Abend
  if (stunde < 11) return 'morgens';
  if (stunde < 15) return 'mittags';
  if (stunde < 18) return 'nachmittags';
  return 'abends';
}

// --- Zahlen ----------------------------------------------------------------

/** 1240 → „1.240" */
export function zahl(n) {
  return Math.round(n).toLocaleString('de-DE');
}

export const MENGEN = [0.5, 1, 1.5, 2, 3];

/** 0.5 → „½", 1.5 → „1½" */
export function menge(m) {
  const ganz = Math.floor(m);
  const rest = m - ganz;
  const bruch = rest === 0.5 ? '½' : rest === 0.25 ? '¼' : rest === 0.75 ? '¾' : rest ? String(rest).replace('.', ',') : '';
  if (!ganz) return bruch || '0';
  return `${ganz}${bruch}`;
}

/** kcal eines Eintrags: kcal je Portion mal Menge, gerundet. */
export const kcalVon = (e) => Math.round((e.kcal || 0) * (e.m || 1));
export const khVon = (e) => Math.round((e.kh || 0) * (e.m || 1));
export const eiVon = (e) => Math.round((e.ei || 0) * (e.m || 1));
export const zuVon = (e) => Math.round((e.zu || 0) * (e.m || 1));
// Fett und Ballaststoffe (v36) wie der Zucker – fehlt der Wert (alte Einträge), zählt 0.
export const feVon = (e) => Math.round((e.fe || 0) * (e.m || 1));
export const baVon = (e) => Math.round((e.ba || 0) * (e.m || 1));

/*
 * Zucker-Tagesziel (v29): stand.zuckerZiel in g; fehlt es, gilt 50 g (WHO und
 * DGE: höchstens 50 g zugesetzter Zucker am Tag). 0 heißt: kein Ziel.
 */
export const ZUCKER_ZIEL = 50;
export const ZUCKER_ZIELE = [25, 50, 75];
export const zuckerZiel = (stand) => (stand.zuckerZiel === 0 ? 0 : Number.isFinite(stand.zuckerZiel) ? stand.zuckerZiel : ZUCKER_ZIEL);

export function summe(eintraege = []) {
  return eintraege.reduce((s, e) => ({ kcal: s.kcal + kcalVon(e), kh: s.kh + khVon(e), ei: s.ei + eiVon(e), zu: s.zu + zuVon(e), fe: s.fe + feVon(e), ba: s.ba + baVon(e) }), { kcal: 0, kh: 0, ei: 0, zu: 0, fe: 0, ba: 0 });
}

// --- Suche -----------------------------------------------------------------

/*
 * Zwei Schreibweisen je Text: „döner" → „doener" und „doner". Wer auf dem
 * Handy kein ö findet, tippt eins von beiden; beides soll treffen.
 */
function grund(text) {
  return String(text || '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9äöü ]+/g, ' ');
}
export function schreibweisen(text) {
  const g = grund(text);
  const a = g.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  const b = g.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
  return [a, b].map((s) => s.replace(/\s+/g, ' ').trim());
}

const heuhaufen = new WeakMap();
function haufen(l) {
  let h = heuhaufen.get(l);
  if (!h) {
    const [a, b] = schreibweisen(`${l.n} ${l.s || ''}`);
    // Die Suchwörter sind schon ohne Umlaut geschrieben („doener") – auch
    // davon die Fassung mit einfachem Vokal („doner") dazu.
    const c = a.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
    h = { text: ` ${a} ${b} ${c} `, name: schreibweisen(l.n)[0] };
    heuhaufen.set(l, h);
  }
  return h;
}

/**
 * Treffer zur Eingabe, die besten zuerst.
 *
 * Jedes eingegebene Wort muss vorkommen (als Wortanfang oder irgendwo). Vorn
 * steht, wessen Name mit der Eingabe beginnt, dann, was der Nutzer oft isst,
 * dann der Rest in der Reihenfolge der Liste.
 */
export function suche(eingabe, liste, oft = new Map(), grenze = 40) {
  const [qa, qb] = schreibweisen(eingabe);
  if (!qa) return [];
  const woerterA = qa.split(' ');
  const woerterB = qb.split(' ');
  const treffer = [];
  liste.forEach((l, i) => {
    const h = haufen(l);
    const passt = (woerter) => woerter.every((w) => h.text.includes(w));
    if (!passt(woerterA) && !passt(woerterB)) return;
    let punkte = 0;
    if (h.name.startsWith(qa)) punkte += 100;
    else if (h.text.includes(` ${woerterA[0]}`)) punkte += 50;
    punkte += Math.min(40, (oft.get(l.id) || 0) * 4);
    treffer.push({ l, punkte, i });
  });
  treffer.sort((x, y) => y.punkte - x.punkte || x.i - y.i);
  return treffer.slice(0, grenze).map((t) => t.l);
}

/** Wie oft jede Sache eingetragen wurde – für „Oft bei dir". */
export function haeufigkeit(stand) {
  const oft = new Map();
  Object.values(stand.tage || {}).forEach((liste) => liste.forEach((e) => {
    if (e.f) oft.set(e.f, (oft.get(e.f) || 0) + 1);
  }));
  return oft;
}

export function haeufigste(stand, kennt, n = 8) {
  const oft = haeufigkeit(stand);
  return [...oft.entries()]
    .filter(([id]) => kennt(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => kennt(id));
}

// --- Woche -----------------------------------------------------------------

/** Die letzten sieben Tage bis heute, je Tag kcal und ob Hafertag. */
export function woche(stand, heute) {
  const tage = [];
  for (let i = 6; i >= 0; i--) {
    const tag = plusTage(heute, -i);
    const liste = stand.tage?.[tag] || [];
    tage.push({ tag, kcal: summe(liste).kcal, leer: !liste.length, hafer: istHafertag(stand, tag) });
  }
  return tage;
}

/** Durchschnitt der Tage mit Einträgen (ohne heute, der ist noch nicht vorbei). */
export function schnitt(stand, heute, tage = 7) {
  const werte = [];
  for (let i = 1; i <= tage; i++) {
    const liste = stand.tage?.[plusTage(heute, -i)] || [];
    if (liste.length) werte.push(summe(liste).kcal);
  }
  if (werte.length < 3) return null;
  return { kcal: Math.round(werte.reduce((a, b) => a + b, 0) / werte.length), tage: werte.length };
}

// --- Hafertage -------------------------------------------------------------

/*
 * Nach dem Infoblatt „Intensive Hafertage" der Deutschen Diabetes-Hilfe
 * (diabetesDE, Juni 2017): drei Mahlzeiten, jede aus 75 g Haferflocken in
 * rund 500 ml Wasser oder Gemüsebrühe, zusammen 225 g am Tag.
 */
export const HAFER_JE_MAHLZEIT = 75;
export const HAFER_MAHLZEITEN = [
  { i: 0, n: 'Frühstück', z: 'morgens', f: 'hafer_wasser' },
  { i: 1, n: 'Mittag', z: 'mittags', f: 'hafer_bruehe' },
  { i: 2, n: 'Abend', z: 'abends', f: 'hafer_bruehe' },
];

export const istHafertag = (stand, tag) => (stand.hafer?.tage || []).includes(tag);

/** Welche der drei Hafer-Mahlzeiten an diesem Tag eingetragen sind. */
export function haferGegessen(stand, tag) {
  const da = new Set((stand.tage?.[tag] || []).filter((e) => Number.isInteger(e.h)).map((e) => e.h));
  return HAFER_MAHLZEITEN.map((m) => da.has(m.i));
}

export const haferFertig = (stand, tag) => haferGegessen(stand, tag).every(Boolean);

/** Geplante Hafertage in diesem Monat („2026-11"). */
export function haferImMonat(stand, monat) {
  return (stand.hafer?.tage || []).filter((t) => t.startsWith(monat)).sort();
}

/** Der nächste geplante Hafertag ab heute (heute eingeschlossen) oder null. */
export function naechsterHafertag(stand, heute) {
  return (stand.hafer?.tage || []).filter((t) => t >= heute).sort()[0] || null;
}

/**
 * Stelle im Block: Drei Hafertage am Stück → heute ist Tag 2 von 3.
 * Einzelne Tage geben {nr: 1, von: 1}.
 */
export function haferBlock(stand, tag) {
  const tage = new Set(stand.hafer?.tage || []);
  if (!tage.has(tag)) return null;
  let anfang = tag;
  while (tage.has(plusTage(anfang, -1))) anfang = plusTage(anfang, -1);
  let ende = tag;
  while (tage.has(plusTage(ende, 1))) ende = plusTage(ende, 1);
  return { nr: abstand(anfang, tag) + 1, von: abstand(anfang, ende) + 1 };
}

/*
 * Wie der Arzt die Hafertage meint – die zwei Wege aus dem Infoblatt:
 * „verteilt" (regelmäßig 1, 2 oder 4 Hafertage im Monat) oder „am Stück"
 * (2 oder 3 Tage hintereinander, dann alle paar Monate wieder). Dazu
 * „unklar" (fragt beim nächsten Termin) und „aus". null: noch nicht gefragt.
 */
export const HAFER_ARTEN = ['verteilt', 'amStueck', 'unklar', 'aus'];

/** Zusammenhängende Läufe geplanter Hafertage: [{anfang, ende, laenge}], nach Datum. */
export function haferBloecke(tage) {
  const sortiert = [...new Set(tage)].sort();
  const bloecke = [];
  sortiert.forEach((t) => {
    const letzter = bloecke[bloecke.length - 1];
    if (letzter && plusTage(letzter.ende, 1) === t) {
      letzter.ende = t;
      letzter.laenge++;
    } else bloecke.push({ anfang: t, ende: t, laenge: 1 });
  });
  return bloecke;
}

/** n Tage ab `tag`. */
export function blockAb(tag, n) {
  return Array.from({ length: n }, (_, i) => plusTage(tag, i));
}

/** „2026-11-30" + 3 Monate → „2027-02-28" (der Tag wird am Monatsende gekappt). */
export function plusMonate(tag, n) {
  const [j, m, t] = tag.split('-').map(Number);
  const ziel = new Date(j, m - 1 + n, 1, 12);
  const laenge = new Date(ziel.getFullYear(), ziel.getMonth() + 1, 0, 12).getDate();
  ziel.setDate(Math.min(t, laenge));
  return tagVon(ziel);
}

/**
 * Am Stück: ab wann die nächste Runde dran ist – Beginn der letzten
 * begonnenen Runde plus „alle … Monate". null, wenn es noch keine gab.
 */
export function naechsteRunde(stand, heute) {
  const begonnen = haferBloecke(stand.hafer?.tage || []).filter((b) => b.anfang <= heute);
  if (!begonnen.length) return null;
  return plusMonate(begonnen[begonnen.length - 1].anfang, stand.hafer.alleMonate || 1);
}

/** Was man für diese Hafertage kauft. */
export function haferEinkauf(anzahl) {
  const gramm = anzahl * 3 * HAFER_JE_MAHLZEIT;
  return {
    gramm,
    packungen: Math.ceil(gramm / 500),
    bruehe: anzahl * 1,   // Liter Gemüsebrühe, für zwei herzhafte Mahlzeiten am Tag
  };
}

/** Die Tage eines Monats als Wochen (Montag zuerst), leere Felder als null. */
export function monatsblatt(jahr, monat) {
  const erster = new Date(jahr, monat, 1, 12);
  const versatz = (erster.getDay() + 6) % 7;
  const laenge = new Date(jahr, monat + 1, 0, 12).getDate();
  const felder = Array(versatz).fill(null);
  for (let t = 1; t <= laenge; t++) felder.push(`${jahr}-${zwei(monat + 1)}-${zwei(t)}`);
  while (felder.length % 7) felder.push(null);
  const wochen = [];
  for (let i = 0; i < felder.length; i += 7) wochen.push(felder.slice(i, i + 7));
  return wochen;
}

// --- Kalenderdatei ---------------------------------------------------------

/*
 * Erinnern kann eine App ohne Server nicht, wenn sie geschlossen ist. Der
 * Kalender des Handys kann es: Je Hafertag ein ganztägiger Termin, mit
 * Erinnerung am Abend davor (18 Uhr) – dann ist noch Zeit zum Einkaufen.
 * Feste Kennungen je Tag: Ein zweiter Import ersetzt den Termin, statt ihn
 * zu verdoppeln (bei Kalendern, die das auswerten).
 */
const NL = '\r\n';
const kodierer = new TextEncoder();

function icsText(text) {
  return String(text)
    // eslint-disable-next-line no-control-regex -- Steuerzeichen sind in TEXT verboten (RFC 5545)
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** Auf 75 Oktette falten, nur zwischen ganzen Zeichen (ü sind zwei Oktette). */
export function falten(zeile) {
  const teile = [];
  let aktuell = '';
  let laenge = 0;
  for (const zeichen of zeile) {
    const n = kodierer.encode(zeichen).length;
    const grenze = teile.length ? 74 : 75;
    if (laenge + n > grenze) {
      teile.push(aktuell);
      aktuell = '';
      laenge = 0;
    }
    aktuell += zeichen;
    laenge += n;
  }
  teile.push(aktuell);
  return teile.map((t, i) => (i ? ` ${t}` : t)).join(NL);
}

const kompakt = (tag) => tag.replace(/-/g, '');

export function haferIcs(tage, jetzt = new Date()) {
  const stempel = `${jetzt.getUTCFullYear()}${zwei(jetzt.getUTCMonth() + 1)}${zwei(jetzt.getUTCDate())}T${zwei(jetzt.getUTCHours())}${zwei(jetzt.getUTCMinutes())}00Z`;
  const zeilen = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mahlzeit//Hafertage//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  [...tage].sort().forEach((tag) => {
    zeilen.push(
      'BEGIN:VEVENT',
      `UID:hafertag-${kompakt(tag)}@mahlzeit`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${kompakt(tag)}`,
      `DTEND;VALUE=DATE:${kompakt(plusTage(tag, 1))}`,
      `SUMMARY:${icsText('Hafertag 🌾')}`,
      `DESCRIPTION:${icsText('3 Mahlzeiten aus je 75 g Haferflocken in rund 500 ml Wasser oder Gemüsebrühe. Rund 2 Liter trinken, nichts dazwischen.')}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsText('Morgen ist Hafertag – Haferflocken und Gemüsebrühe im Haus?')}`,
      'TRIGGER:-PT6H',
      'END:VALARM',
      'END:VEVENT',
    );
  });
  zeilen.push('END:VCALENDAR');
  return zeilen.map(falten).join(NL) + NL;
}

// --- Aus der KI und vom Strichcode (v3) --------------------------------------

const eine = (x) => Math.round(x * 10) / 10;

/**
 * Aus einer Auswertung der KI eine eigene Sache. Ein Rezept wird auf
 * `portionen` geteilt (Gewicht und Kalorien je Portion aus der Summe), eine
 * Packung nimmt ihre Portion (sonst 100 g). Dazu immer kcal je 100 g – damit
 * lässt sich auch in Gramm eintragen.
 */
export function sacheAusKi(e, portionen, id) {
  const basis = { id, n: e.name, kcal100: e.kcal_100g, kh100: e.kh_100g, ei100: e.ei_100g || 0, zu100: e.zucker_100g || 0, fe100: e.fett_100g || 0, ba100: e.ballast_100g || 0, quelle: 'ki', hinweis: e.hinweis || '', ...(e.quelle ? { url: e.quelle } : {}) };
  if (e.art === 'packung') {
    const g = e.portion_gramm > 0 ? Math.round(e.portion_gramm) : 100;
    return {
      ...basis,
      p: e.portion_text || (g === 100 ? '100 g' : `1 Portion (${g} g)`),
      g,
      kcal: Math.round((e.kcal_100g * g) / 100),
      kh: Math.round((e.kh_100g * g) / 100),
      ei: Math.round(((e.ei_100g || 0) * g) / 100),
      zu: Math.round(((e.zucker_100g || 0) * g) / 100),
      fe: Math.round(((e.fett_100g || 0) * g) / 100),
      ba: Math.round(((e.ballast_100g || 0) * g) / 100),
      ean: e.ean || undefined,
    };
  }
  const n = Math.max(1, Math.round(portionen || e.portionen || 1));
  const g = e.gesamt_gramm > 0 ? Math.round(e.gesamt_gramm / n) : 0;
  const kcal = e.gesamt_kcal > 0 ? Math.round(e.gesamt_kcal / n) : Math.round((e.kcal_100g * g) / 100);
  const kh = e.gesamt_kh > 0 ? Math.round(e.gesamt_kh / n) : Math.round((e.kh_100g * g) / 100);
  const ei = e.gesamt_ei > 0 ? Math.round(e.gesamt_ei / n) : Math.round(((e.ei_100g || 0) * g) / 100);
  const zu = e.gesamt_zucker > 0 ? Math.round(e.gesamt_zucker / n) : Math.round(((e.zucker_100g || 0) * g) / 100);
  const fe = e.gesamt_fett > 0 ? Math.round(e.gesamt_fett / n) : Math.round(((e.fett_100g || 0) * g) / 100);
  const ba = e.gesamt_ballast > 0 ? Math.round(e.gesamt_ballast / n) : Math.round(((e.ballast_100g || 0) * g) / 100);
  return {
    ...basis,
    p: g ? `1 Portion (${g} g)` : '1 Portion',
    g: g || undefined,
    kcal,
    kh,
    ei,
    zu,
    fe,
    ba,
    portionen: n,
    zutaten: (e.zutaten || []).slice(0, 30),
  };
}

/** kcal und Kohlenhydrate für so viele Gramm einer Sache mit Werten je 100 g. */
export function fuerGramm(sache, g) {
  return { kcal: Math.round(((sache.kcal100 || 0) * g) / 100), kh: eine(((sache.kh100 || 0) * g) / 100), ei: eine(((sache.ei100 || 0) * g) / 100), zu: eine(((sache.zu100 || 0) * g) / 100), fe: eine(((sache.fe100 || 0) * g) / 100), ba: eine(((sache.ba100 || 0) * g) / 100) };
}

/** Eine Sache mit diesem Strichcode unter den eigenen – dann braucht es kein Netz. */
export const eigeneMitEan = (stand, ean) => stand.eigene.find((e) => e.ean && e.ean === ean) || null;

// --- Gerät -----------------------------------------------------------------

/**
 * Welches Handy: davon hängt ab, wie man die App auf den Startbildschirm
 * legt. iPadOS meldet sich als Mac – erkennbar an den Fingern auf dem Glas.
 */
export function geraet(ua = '', finger = 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && finger > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'andere';
}

/**
 * Die Fassung von Safari aus „Version/26.0" – nicht aus „iPhone OS 18_6":
 * Seit iOS 26 meldet Safari dort mit Absicht eine eingefrorene Zahl. Ohne
 * Version-Angabe ist es kein Safari (Chrome „CriOS", Firefox „FxiOS"): null.
 */
export function safariFassung(ua = '') {
  if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return null;
  const m = ua.match(/Version\/(\d+)/);
  return m ? Number(m[1]) : null;
}

// --- Werte -----------------------------------------------------------------

export const ZUCKER_WANN = [
  { id: 'nuechtern', n: 'nüchtern' },
  { id: 'vor', n: 'vor dem Essen' },
  { id: 'nach', n: 'nach dem Essen' },
  { id: 'sonst', n: 'sonst' },
];

/**
 * Ein Blutzucker unter 35 ist in mg/dl kaum möglich, in mmol/l dagegen
 * üblich (6,5 mmol/l = 117 mg/dl). Dann fragt die App nach, statt eine
 * falsche Zahl zu speichern.
 */
export function vielleichtMmol(wert) {
  return wert > 0 && wert < 35 ? Math.round(wert * 18.016) : null;
}

/** Zahl aus „82,5" oder „82.5"; sonst NaN. */
export function leseZahl(text) {
  const t = String(text ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  return Number(t);
}

// --- Schlaf und Schritte von der Uhr (v9) ---------------------------------

/**
 * Schlaf als Minuten aus dem, was man von der Uhr abliest: „7:30“, „7,5“,
 * „7 30“, „7h30“, „7 Std 30 Min“, „7 h“. Sonst NaN.
 */
export function leseSchlaf(text) {
  const t = String(text ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const m = t.match(/^(\d{1,2}) ?(?::|h|std\.?|stunden?|\s) ?(\d{1,2}) ?(?:m|min\.?|minuten)?$/);
  if (m) {
    const min = Number(m[2]);
    return min < 60 ? Number(m[1]) * 60 + min : NaN;
  }
  const h = leseZahl(t.replace(/ ?(?:h|std\.?|stunden?)$/, ''));
  return Number.isFinite(h) ? Math.round(h * 60) : NaN;
}

/** „8.432“, „8 432“, „8432“ → 8432; sonst NaN. */
export function leseSchritte(text) {
  const t = String(text ?? '').trim().replace(/[.\s'’]/g, '');
  return /^\d{1,6}$/.test(t) ? Number(t) : NaN;
}

/** 450 → „7 Std 30 Min“, 420 → „7 Std“. */
export function dauerText(min) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h} Std${m ? ` ${m} Min` : ''}`;
}

/** Schnitt der letzten sieben Einträge einer Art (ab drei), sonst null. */
export function werteSchnitt(stand, art) {
  const letzte = werteVon(stand, art).slice(-7);
  if (letzte.length < 3) return null;
  return { wert: Math.round(letzte.reduce((a, w) => a + w.wert, 0) / letzte.length), anzahl: letzte.length };
}

export const WERTE_ARTEN = ['gewicht', 'zucker', 'hba1c', 'schlaf', 'schritte', 'druck'];

// --- Blutdruck (v20) ---------------------------------------------------------

/*
 * Tobi, 1.12.2026: „Blutdruck, welcher arzt, medikamente und benachrichtung,
 * wann die pillen wieder abgeholt werden müssen also fast leer sind. Bei jedem
 * Medikament Arzt“. Ein Blutdruck ist ein Wert der Art „druck“: wert ist der
 * obere (systolische), dia der untere, puls nach Wunsch. Wie alle Werte hier:
 * gezeigt, nicht bewertet.
 */
export const DRUCK_GRENZEN = { sys: [60, 260], dia: [30, 160], puls: [30, 220] };

/**
 * Was jemand vom Messgerät abtippt: oben „135“ und unten „85“ – oder alles in
 * einem Feld („135/85“, „135 85“, „135 zu 85“). Zurück kommt
 * { sys, dia, puls } (puls null, wenn leer) oder { fehler } mit einem Satz.
 */
export function leseDruck(oben, unten = '', puls = '') {
  let o = String(oben ?? '').trim();
  let u = String(unten ?? '').trim();
  const zusammen = o.match(/^(\d{2,3})\s*(?:\/|:|-|zu|auf|\s)\s*(\d{2,3})$/i);
  if (zusammen && !u) [, o, u] = zusammen;
  const sys = /^\d{2,3}$/.test(o) ? Number(o) : NaN;
  const dia = /^\d{2,3}$/.test(u) ? Number(u) : NaN;
  const innen = (n, [min, max]) => Number.isFinite(n) && n >= min && n <= max;
  if (!innen(sys, DRUCK_GRENZEN.sys) || !innen(dia, DRUCK_GRENZEN.dia)) return { fehler: 'Blutdruck bitte so, wie er auf dem Gerät steht: oben z. B. 135, unten 85.' };
  if (dia >= sys) return { fehler: 'Der obere Wert ist der größere – oben z. B. 135, unten 85.' };
  const p = String(puls ?? '').trim();
  if (!p) return { sys, dia, puls: null };
  const pz = /^\d{2,3}$/.test(p) ? Number(p) : NaN;
  if (!innen(pz, DRUCK_GRENZEN.puls)) return { fehler: 'Puls bitte als Zahl, z. B. 72 – oder leer lassen.' };
  return { sys, dia, puls: pz };
}

/** „135/85“ oder „135/85 · Puls 72“. */
export const druckText = (w) => `${zahl(w.wert)}/${zahl(w.dia)}${w.puls ? ` · Puls ${zahl(w.puls)}` : ''}`;

/** Schnitt der letzten sieben Messungen (ab drei), sonst null: { sys, dia, anzahl }. */
export function druckSchnitt(stand) {
  const letzte = werteVon(stand, 'druck').slice(-7);
  if (letzte.length < 3) return null;
  const mittel = (f) => Math.round(letzte.reduce((a, w) => a + w[f], 0) / letzte.length);
  return { sys: mittel('wert'), dia: mittel('dia'), anzahl: letzte.length };
}

// --- Medikamente und Ärzte (v20) ---------------------------------------------

/*
 * Ein Medikament: Name, Stärke (frei, „500 mg“), der Arzt, der es
 * verschreibt, wie viele am Tag, und der Vorrat – wie viele an welchem Tag da
 * waren. Daraus rechnet die App, wie lange es reicht. Sie fragt nicht jeden
 * Tag, ob genommen wurde: Sie nimmt an, dass es läuft wie verschrieben, und
 * wer nachzählt, trägt den Vorrat neu ein.
 *
 * MEDI_VORLAUF Tage, bevor es leer ist, heißt es „neues Rezept holen“ – eine
 * Woche reicht für Anruf, Rezept und Apotheke, auch über ein Wochenende.
 */
export const MEDI_VORLAUF = 7;

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const istTag = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t);
const rund2 = (n) => Math.round(n * 100) / 100;

export function aerzteOrdnen(roh) {
  if (!Array.isArray(roh)) return [];
  const ids = new Set();
  return roh.filter((a) => a && typeof a === 'object' && typeof a.id === 'string' && text(a.n, 60) && !ids.has(a.id) && ids.add(a.id))
    .map((a) => ({ id: a.id, n: text(a.n, 60), ...(text(a.fach, 40) ? { fach: text(a.fach, 40) } : {}), ...(telOrdnen(a.tel) ? { tel: telOrdnen(a.tel) } : {}) }));
}

/** Eine Telefonnummer, wie man sie tippt – nur Ziffern, +, Leerzeichen, / und -. Sonst ''. */
export function telOrdnen(v) {
  const t = text(v, 30);
  return /^\+?[\d /()-]{3,30}$/.test(t) && (t.match(/\d/g) || []).length >= 3 ? t : '';
}

/** Für einen tel:-Link: nur + und Ziffern. */
export const telLink = (tel) => String(tel || '').replace(/[^\d+]/g, '');

export function medisOrdnen(roh, aerzte = []) {
  if (!Array.isArray(roh)) return [];
  const ids = new Set();
  const zahlIn = (v, min, max) => (Number.isFinite(v) && v >= min && v <= max ? rund2(v) : null);
  return roh.filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && text(m.n, 60) && !ids.has(m.id) && ids.add(m.id))
    .map((m) => {
      const packung = zahlIn(m.packung, 1, 1000);
      return {
        id: m.id, n: text(m.n, 60),
        ...(text(m.dosis, 40) ? { dosis: text(m.dosis, 40) } : {}),
        arzt: aerzte.some((a) => a.id === m.arzt) ? m.arzt : '',
        proTag: zahlIn(m.proTag, 0, 20) ?? 0,
        vorrat: zahlIn(m.vorrat, 0, 5000) ?? 0,
        vorratTag: istTag(m.vorratTag) ? m.vorratTag : '2000-01-01',
        ...(packung ? { packung } : {}),
        ...(zeitenOrdnen(m.zeiten).length ? { zeiten: zeitenOrdnen(m.zeiten) } : {}),
      };
    });
}

// --- Einnahme zur Uhrzeit (v28) ------------------------------------------------

/*
 * Tobi, 2.12.2026, mit einem Bild aus Uwes Medikamenten-App (19:00: drei
 * Tabletten zum Abhaken, „Alle bestätigen“, dazu „Blutdruck“): „In ner
 * anderen app kriegt er hier die Benachrichtigungen so. Das soll in unsere
 * app übertragen werden.“
 *
 * Ein Medikament bekommt Uhrzeiten (zeiten, bis zu vier). Je Uhrzeit nimmt
 * man den Tagesbedarf geteilt durch die Zahl der Zeiten – 1 am Tag um 19:00
 * heißt 1 Stück um 19:00; 2 am Tag um 8 und 20 Uhr je 1. Blutdruck messen
 * hat eine eigene Uhrzeit (stand.druckUhr). Abgehakt wird in stand.genommen
 * je Tag: { 'm-…@19:00': '19:04', 'druck@19:00': … }. Der Vorrat rechnet
 * weiter „wie verschrieben“ – das Abhaken ist für Uwe, nicht für die Rechnung.
 */
export const UHR_FORM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ZEITEN_MAX = 4;

export function zeitenOrdnen(roh) {
  if (!Array.isArray(roh)) return [];
  return [...new Set(roh.filter((z) => typeof z === 'string' && UHR_FORM.test(z)))].sort().slice(0, ZEITEN_MAX);
}

/** Abgehakt je Tag, höchstens die letzten 60 Tage, nur gültige Einträge. */
export function genommenOrdnen(roh, heute = null) {
  if (!roh || typeof roh !== 'object') return {};
  const aus = {};
  const grenze = heute ? plusTage(heute, -60) : '0000-00-00';
  Object.entries(roh).forEach(([tag, eintraege]) => {
    if (!istTag(tag) || tag < grenze || !eintraege || typeof eintraege !== 'object') return;
    const gut = Object.fromEntries(Object.entries(eintraege).filter(([k, v]) => /^[^@]{1,40}@([01]\d|2[0-3]):[0-5]\d$/.test(k) && UHR_FORM.test(String(v))));
    if (Object.keys(gut).length) aus[tag] = gut;
  });
  return aus;
}

/** Wie viele je Uhrzeit: der Tagesbedarf geteilt durch die Zahl der Zeiten. */
export const stueckJeMal = (m) => (m.proTag > 0 && m.zeiten?.length ? rund2(m.proTag / m.zeiten.length) : 0);

/** „1 Tablette“, „2 Tabletten“, „½ Tablette“, „1,5 Tabletten“. */
export function tablettenText(n, wort = 'Tablette') {
  const bruch = { 0.5: '½', 0.25: '¼', 0.75: '¾' }[rund2(n)];
  return `${bruch || String(rund2(n)).replace('.', ',')} ${n > 1 ? `${wort}n` : wort}`;
}

/**
 * Was an einem Tag zu tun ist, nach Uhrzeit:
 *   [{ uhr, eintraege: [{ key, art: 'medi'|'druck', m?, stueck?, erledigt, um }], fertig }]
 * Blutdruck gilt auch als erledigt, wenn an dem Tag ein Wert eingetragen ist.
 */
export function einnahmePlan(stand, tag) {
  const abgehakt = stand.genommen?.[tag] || {};
  const jeUhr = new Map();
  const dazu = (uhr, e) => { if (!jeUhr.has(uhr)) jeUhr.set(uhr, []); jeUhr.get(uhr).push(e); };
  (stand.medis || []).forEach((m) => {
    const st = stueckJeMal(m);
    if (!st) return;
    m.zeiten.forEach((uhr) => {
      const key = `${m.id}@${uhr}`;
      dazu(uhr, { key, art: 'medi', m, stueck: st, erledigt: !!abgehakt[key], um: abgehakt[key] || null });
    });
  });
  if (stand.druckUhr && UHR_FORM.test(stand.druckUhr)) {
    const key = `druck@${stand.druckUhr}`;
    const gemessen = (stand.werte || []).some((w) => w.art === 'druck' && w.tag === tag);
    dazu(stand.druckUhr, { key, art: 'druck', erledigt: !!abgehakt[key] || gemessen, um: abgehakt[key] || null });
  }
  return [...jeUhr].sort(([a], [b]) => a.localeCompare(b))
    .map(([uhr, eintraege]) => ({ uhr, eintraege, fertig: eintraege.every((e) => e.erledigt) }));
}

/** Für die Mitteilung: je Uhrzeit nur, wie viele Medikamente und ob Blutdruck – keine Namen. */
export function planFuerServer(stand, tag) {
  return einnahmePlan(stand, tag).map((p) => ({
    uhr: p.uhr, n: p.eintraege.filter((e) => e.art === 'medi').length, druck: p.eintraege.some((e) => e.art === 'druck'),
  }));
}

/** Die Uhrzeiten, an denen heute alles abgehakt ist. */
export const erledigteZeiten = (stand, tag) => einnahmePlan(stand, tag).filter((p) => p.fertig).map((p) => p.uhr);

/** Wie viele an diesem Tag noch da sind (nie unter 0). */
export function mediRest(m, tag) {
  const tage = Math.max(0, abstand(m.vorratTag, tag));
  return Math.max(0, rund2(m.vorrat - m.proTag * tage));
}

/**
 * Wie es um ein Medikament steht:
 *   rest     Stück heute
 *   tage     so viele Tage reicht es noch, heute mitgezählt (null: „bei Bedarf“, proTag 0)
 *   bis      der letzte Tag, für den es reicht (null, wenn schon leer oder bei Bedarf)
 *   ab       ab diesem Tag heißt es „neues Rezept holen“ (null bei Bedarf)
 *   faellig  ob es jetzt so weit ist
 */
export function mediStand(m, tag) {
  const rest = mediRest(m, tag);
  if (!(m.proTag > 0)) return { rest, tage: null, bis: null, ab: null, faellig: false };
  const tage = Math.floor(rest / m.proTag + 1e-9);
  const leer = plusTage(m.vorratTag, Math.floor(m.vorrat / m.proTag + 1e-9));
  return { rest, tage, bis: tage > 0 ? plusTage(tag, tage - 1) : null, ab: plusTage(leer, -MEDI_VORLAUF), faellig: tage <= MEDI_VORLAUF };
}

/** „reicht noch 12 Tage (bis Sa, 13.12.)“, „reicht noch heute“, „ist leer“ – oder '' bei Bedarf. */
export function mediReichtText(st) {
  if (st.tage === null) return '';
  if (st.tage <= 0) return 'ist leer';
  if (st.tage === 1) return 'reicht noch heute';
  return `reicht noch ${st.tage} Tage (bis ${datumKurz(st.bis)})`;
}

/** „2 am Tag“, „½ am Tag“, „1½ am Tag“, „bei Bedarf“. */
export function proTagText(n) {
  if (!(n > 0)) return 'bei Bedarf';
  const ganz = Math.floor(n);
  const rest = rund2(n - ganz);
  const bruch = { 0.5: '½', 0.25: '¼', 0.75: '¾' }[rest];
  if (bruch) return `${ganz || ''}${bruch} am Tag`;
  return `${String(rund2(n)).replace('.', ',')} am Tag`;
}

/** „24“, „24,5“ */
export const stueckText = (n) => String(rund2(n)).replace('.', ',');

/** Die Medikamente, für die jetzt ein Rezept fällig ist – das knappste zuerst. */
export function medisFaellig(stand, tag) {
  return (stand.medis || []).map((m) => ({ m, st: mediStand(m, tag), arzt: (stand.aerzte || []).find((a) => a.id === m.arzt) || null }))
    .filter((x) => x.st.faellig).sort((a, b) => a.st.tage - b.st.tage || a.m.n.localeCompare(b.m.n));
}

/** Der früheste Tag, ab dem für irgendein Medikament ein Rezept fällig ist – oder null. */
export function rezeptAb(stand) {
  const tage = (stand.medis || []).map((m) => mediStand(m, m.vorratTag).ab).filter(Boolean).sort();
  return tage[0] || null;
}

/** Eine neue Packung: Was heute noch da ist plus die neue, mit heute als Stichtag. */
export function mediNachfuellen(m, anzahl, tag) {
  return { ...m, vorrat: rund2(Math.min(5000, mediRest(m, tag) + anzahl)), vorratTag: tag };
}

/** Werte einer Art, ältester zuerst. */
export function werteVon(stand, art) {
  return (stand.werte || []).filter((w) => w.art === art).sort((a, b) => (a.tag + (a.uhr || '')).localeCompare(b.tag + (b.uhr || '')));
}

/** Gewicht: erster und letzter Wert, Unterschied. */
export function gewichtVerlauf(stand) {
  const liste = werteVon(stand, 'gewicht');
  if (liste.length < 2) return null;
  const erster = liste[0];
  const letzter = liste[liste.length - 1];
  return { erster, letzter, diff: Math.round((letzter.wert - erster.wert) * 10) / 10 };
}

// --- Stand -----------------------------------------------------------------

export function leererStand() {
  return {
    v: 1,
    tage: {},
    eigene: [],
    ziel: null,
    // Tobi: „Er soll drei mal im Monat nur Hafer essen oder so" – daher 3,
    // für beide Wege. Was gilt, beantwortet der Kollege selbst (art).
    hafer: { art: null, proMonat: 3, amStueck: 3, alleMonate: 1, tage: [] },
    werte: [],
    aerzte: [],
    medis: [],
    einkauf: einkaufLeer(),
    vorrat: [],
    aufgaben: { teller: {}, portion: {}, baukasten: {}, notizen: {} },
    genommen: {},
    hinweise: {},
    sicherung: null,
    sport: sportOrdnen(null),
    meldung: true,
  };
}

/** Einen gelesenen Stand auf die erwartete Form bringen – fehlende Teile ergänzen. */
export function ordnen(roh) {
  const s = leererStand();
  if (!roh || typeof roh !== 'object') return s;
  if (roh.tage && typeof roh.tage === 'object') {
    Object.entries(roh.tage).forEach(([tag, liste]) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(tag) && Array.isArray(liste)) {
        const gut = liste.filter((e) => e && typeof e === 'object' && typeof e.n === 'string' && Number.isFinite(e.kcal));
        if (gut.length) s.tage[tag] = gut;
      }
    });
  }
  if (Array.isArray(roh.eigene)) s.eigene = roh.eigene.filter((e) => e && typeof e.n === 'string' && Number.isFinite(e.kcal));
  if (Number.isFinite(roh.ziel) && roh.ziel > 0) s.ziel = roh.ziel;
  if (roh.hafer && typeof roh.hafer === 'object') {
    if (HAFER_ARTEN.includes(roh.hafer.art)) s.hafer.art = roh.hafer.art;
    else if (roh.hafer.proMonat === 0) s.hafer.art = 'aus';   // v1: „aus" stand als 0 in proMonat
    if (Number.isInteger(roh.hafer.proMonat) && roh.hafer.proMonat >= 1 && roh.hafer.proMonat <= 8) s.hafer.proMonat = roh.hafer.proMonat;
    if ([2, 3].includes(roh.hafer.amStueck)) s.hafer.amStueck = roh.hafer.amStueck;
    if ([1, 2, 3, 4].includes(roh.hafer.alleMonate)) s.hafer.alleMonate = roh.hafer.alleMonate;
    if (Array.isArray(roh.hafer.tage)) s.hafer.tage = [...new Set(roh.hafer.tage.filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)))].sort();
  }
  if (Array.isArray(roh.werte)) s.werte = roh.werte.filter((w) => w && WERTE_ARTEN.includes(w.art) && Number.isFinite(w.wert) && /^\d{4}-\d{2}-\d{2}$/.test(w.tag) && (w.art !== 'druck' || Number.isFinite(w.dia)));
  s.aerzte = aerzteOrdnen(roh.aerzte);
  s.medis = medisOrdnen(roh.medis, s.aerzte);
  s.genommen = genommenOrdnen(roh.genommen);
  if (typeof roh.druckUhr === 'string' && UHR_FORM.test(roh.druckUhr)) s.druckUhr = roh.druckUhr;
  if (Number.isFinite(roh.zuckerZiel) && (roh.zuckerZiel === 0 || (roh.zuckerZiel >= 5 && roh.zuckerZiel <= 300))) s.zuckerZiel = Math.round(roh.zuckerZiel);
  if (roh.hinweise && typeof roh.hinweise === 'object') s.hinweise = { ...roh.hinweise };
  if (typeof roh.sicherung === 'string') s.sicherung = roh.sicherung;
  s.sport = sportOrdnen(roh.sport);
  s.einkauf = einkaufOrdnen(roh.einkauf);
  // v37: was zu Hause ist (js/vorrat.js).
  s.vorrat = vorratOrdnen(roh.vorrat);
  // v38: Rezepte der KI aus dem Vorrat, und was ohne Netz darauf wartet.
  const ki = kiRezepteOrdnen(roh.kochenKi);
  if (ki) s.kochenKi = ki;
  const wartet = kiWartetOrdnen(roh.kochenWartet);
  if (wartet) s.kochenWartet = wartet;
  // v38: Aufgabe der Woche – welcher Teller nach dem Tellerprinzip war.
  s.aufgaben = aufgabenOrdnen(roh.aufgaben);
  if (roh.meldung === false) s.meldung = false;
  // v41: der Name oben im Ernährungsprotokoll (nur auf dem Handy).
  if (typeof roh.protokollName === 'string' && roh.protokollName.trim()) s.protokollName = roh.protokollName.trim().slice(0, 60);
  // v14: ob Tobi auch das Essen sieht – fehlt es, ist noch nicht gefragt.
  if (typeof roh.essenTeilen === 'boolean') s.essenTeilen = roh.essenTeilen;
  if (/^[a-z0-9]{16,40}$/.test(roh.uhr?.k || '')) s.uhr = { k: roh.uhr.k };
  // v35: die Wette mit Tobi (js/wette.js) – fehlt sie, ist noch nicht geantwortet.
  const datum = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t);
  const w = roh.wette;
  if (w && ['ja', 'nein'].includes(w.antwort) && datum(w.am) && (w.antwort === 'nein' || datum(w.start))) {
    s.wette = { antwort: w.antwort, am: w.am, ...(w.antwort === 'ja' ? { start: w.start } : {}) };
  }
  return s;
}

/** Eine Sicherungsdatei prüfen. Gibt den Stand zurück oder wirft mit einem lesbaren Grund. */
export function sicherungLesen(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist keine Sicherung dieser App (kein lesbarer Inhalt).');
  }
  if (!obj || obj.app !== 'mahlzeit' || !obj.stand) {
    throw new Error('Die Datei ist keine Sicherung von „Mahlzeit".');
  }
  return ordnen(obj.stand);
}

export function sicherungText(stand, heute) {
  return JSON.stringify({ app: 'mahlzeit', v: 1, am: heute, stand }, null, 1);
}

/** Wie viele Tage mit Einträgen es gibt – für den Hinweis auf die Sicherung. */
export const tageMitEintraegen = (stand) => Object.keys(stand.tage || {}).length;

// --- Ernährungsprotokoll (v16) -------------------------------------------------

/*
 * Uwe, 27.11.2026 (über Tobi): „Gibt es eine Möglichkeit das ich die
 * eingetragenen Lebensmittel pro Tag irgendwie auslesen kann? Dann bräuchte
 * ich sie nicht doppelt für meine Ernährungsprotokoll für die
 * Ernährungsberatung aufzuschreiben.“ Darum: alles Eingetragene Tag für Tag,
 * nach Tageszeit, mit Menge, kcal, Kohlenhydraten und Eiweiß, dazu die Werte
 * des Tages (Gewicht, Blutzucker) – als Text zum Teilen und als Seite zum
 * Drucken oder als PDF. Nur Tage mit Einträgen.
 */
export function protokollTage(stand, von, bis) {
  const tage = Object.keys(stand.tage || {}).filter((t) => t >= von && t <= bis && (stand.tage[t] || []).length).sort();
  return tage.map((tag) => {
    const liste = stand.tage[tag];
    const zeiten = TAGESZEITEN.map((z) => ({
      n: z.n,
      eintraege: liste.filter((e) => (e.z || 'mittags') === z.id).map((e) => ({
        text: `${e.m !== 1 ? `${menge(e.m)} × ` : ''}${e.n}${e.p ? `, ${e.p}` : ''}`,
        kcal: kcalVon(e), kh: khVon(e), ei: eiVon(e), zu: zuVon(e), fe: feVon(e), ba: baVon(e),
      })),
    })).filter((z) => z.eintraege.length);
    const werte = (stand.werte || []).filter((w) => w.tag === tag && ['gewicht', 'zucker', 'druck'].includes(w.art))
      .sort((a, b) => (a.uhr || '').localeCompare(b.uhr || ''))
      .map((w) => (w.art === 'gewicht'
        ? `Gewicht ${String(w.wert).replace('.', ',')} kg`
        : w.art === 'druck' ? `Blutdruck ${druckText(w)}${w.uhr ? ` (${w.uhr})` : ''}`
        : `Blutzucker ${zahl(w.wert)} mg/dl${[ZUCKER_WANN.find((z) => z.id === w.wann)?.n, w.uhr].filter(Boolean).length ? ` (${[ZUCKER_WANN.find((z) => z.id === w.wann)?.n, w.uhr].filter(Boolean).join(', ')})` : ''}`));
    return { tag, zeiten, summe: summe(liste), hafer: istHafertag(stand, tag), werte };
  });
}

/** Das Protokoll als Text – für WhatsApp, Mail oder zum Einfügen. */
export function protokollText(stand, von, bis) {
  const tage = protokollTage(stand, von, bis);
  const kopf = `Ernährungsprotokoll ${datumKurz(von)} bis ${datumKurz(bis)}`;
  if (!tage.length) return `${kopf}\n\nIn dieser Zeit ist nichts eingetragen.`;
  const teile = tage.map((t) => [
    `${datumLang(t.tag)}${t.hafer ? ' (Hafertag)' : ''}`,
    ...t.zeiten.flatMap((z) => [`${z.n}:`, ...z.eintraege.map((e) => `- ${e.text}: ${zahl(e.kcal)} kcal`)]),
    `Summe: ${zahl(t.summe.kcal)} kcal · ${zahl(t.summe.kh)} g Kohlenhydrate · ${zahl(t.summe.ei)} g Eiweiß · ${zahl(t.summe.zu)} g Zucker · ${zahl(t.summe.fe)} g Fett · ${zahl(t.summe.ba)} g Ballaststoffe`,
    ...(t.werte.length ? [`Werte: ${t.werte.join(' · ')}`] : []),
  ].join('\n'));
  return [kopf, ...teile, 'Die kcal sind Richtwerte aus der App „Mahlzeit“.'].join('\n\n');
}

// --- Wie gestern (v17) ---------------------------------------------------------

/*
 * Tobi, 27.11.2026 („Alle drei“ – auf den Vorschlag: Uwe trägt jeden Tag ein,
 * aber weniger, 13 → 4 Einträge am Tag): eine Tageszeit vom letzten Tag mit
 * einem Tipp wiederholen. Gesucht wird bis zu sieben Tage zurück der letzte
 * Tag mit Einträgen; angeboten werden die Tageszeiten, die dort etwas haben
 * und am Tag selbst noch nichts.
 */
export function wieVorher(stand, tag) {
  for (let n = 1; n <= 7; n++) {
    const quelle = plusTage(tag, -n);
    const liste = stand.tage?.[quelle] || [];
    if (!liste.length) continue;
    const heute = stand.tage?.[tag] || [];
    const zeiten = TAGESZEITEN.map((z) => {
      const eintraege = liste.filter((e) => (e.z || 'mittags') === z.id);
      return { z: z.id, n: z.n, eintraege, kcal: summe(eintraege).kcal };
    }).filter((x) => x.eintraege.length && !heute.some((e) => (e.z || 'mittags') === x.z));
    return zeiten.length ? { quelle, zeiten } : null;
  }
  return null;
}

/** Die Einträge einer Tageszeit als neue Einträge für einen Tag (neue Kennungen, ohne Hafer-Platz). */
export function wiederholen(eintraege, neueId) {
  return eintraege.map((e) => {
    const { h, ...rest } = e;
    void h;
    return { ...rest, id: neueId() };
  });
}

// --- Passt das Eingetragene zur Waage? (v32) ------------------------------------

/*
 * Tobi, 7.12.2026: „Mach im n entsprechenden Hinweis also Pop up in die App
 * dass iwas mit seinen Gerichten nicht sein kann“ – das Gewicht stand über
 * zwei Wochen still, obwohl die Einträge zum Abnehmen gereicht hätten.
 *
 * Gerechnet wird vorsichtig, damit der Hinweis nur kommt, wenn es wirklich
 * nicht aufgeht: der Bedarf als Untergrenze – 20 kcal je kg Körpergewicht
 * (der Ruheumsatz allein liegt bei Männern meist darüber) plus 0,3 kcal je
 * kg und 1.000 Schritte (Gehen kostet etwa 0,5 kcal je kg und km, rund 1.300
 * Schritte). Daraus, was er eingetragen hat, die Abnahme, die mindestens zu
 * erwarten wäre (7.700 kcal je kg). Kommt auf der Waage (Ausgleichsgerade)
 * weniger als ein Drittel davon an, obwohl mindestens 1 kg zu erwarten war,
 * fehlt sehr wahrscheinlich etwas in den Einträgen.
 *
 * Voraussetzungen: mindestens 4 Gewichte über mindestens 14 Tage aus den
 * letzten 21 (ohne heute, der Tag läuft noch), und an mindestens 10 Tagen –
 * und 70 % der Tage dazwischen – drei oder mehr Einträge.
 */
export const LUECKE = { fenster: 21, minSpanne: 14, minTage: 10, anteil: 0.7, kcalJeKg: 20, schrittJeKg: 0.0003, mindestens: 1, rest: 1 / 3 };

export function luecke(stand, heute) {
  const bis = plusTage(heute, -1);
  const ab = plusTage(heute, -LUECKE.fenster);
  const gewichte = (stand.werte || []).filter((w) => w.art === 'gewicht' && w.tag >= ab && w.tag <= bis).sort((a, b) => a.tag.localeCompare(b.tag));
  if (gewichte.length < 4) return null;
  const von = gewichte[0].tag;
  const ende = gewichte.at(-1).tag;
  const spanne = abstand(von, ende);
  if (spanne < LUECKE.minSpanne) return null;
  const essTage = [];
  for (let t = von; t <= ende; t = plusTage(t, 1)) {
    const liste = stand.tage?.[t] || [];
    if (liste.length >= 3) essTage.push(summe(liste).kcal);
  }
  if (essTage.length < LUECKE.minTage || essTage.length < LUECKE.anteil * (spanne + 1)) return null;
  const kcal = essTage.reduce((a, b) => a + b, 0) / essTage.length;
  // Ausgleichsgerade durch die Gewichte: kg je Tag
  const xs = gewichte.map((w) => abstand(von, w.tag));
  const ys = gewichte.map((w) => w.wert);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const steigung = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const schritte = (stand.werte || []).filter((w) => w.art === 'schritte' && w.tag >= von && w.tag <= ende);
  const schrittSchnitt = schritte.length ? schritte.reduce((a, w) => a + w.wert, 0) / schritte.length : 0;
  const bedarf = my * LUECKE.kcalJeKg + my * LUECKE.schrittJeKg * schrittSchnitt;
  const erwartet = ((bedarf - kcal) * spanne) / 7700;
  const verloren = -steigung * spanne;
  if (erwartet < LUECKE.mindestens || verloren >= erwartet * LUECKE.rest) return null;
  return {
    von, bis: ende, tage: spanne, kcal: Math.round(kcal), bedarf: Math.round(bedarf),
    erwartet: Math.round(erwartet * 10) / 10, veraendert: Math.round(steigung * spanne * 10) / 10,
    gewicht: gewichte.at(-1).wert,
  };
}

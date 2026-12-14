/*
 * Mahlzeit v41: ein kleiner PDF-Schreiber ohne Bibliothek.
 *
 * Wofür: Das Ernährungsprotokoll geht als echte PDF-Datei per WhatsApp oder
 * Mail an Uwes Beraterin (js/bericht-pdf.js) – auf dem iPhone ohne den Umweg
 * über das Druckfenster, und ohne Netz. Eine Bibliothek wie jsPDF wären
 * Hunderte Kilobyte; gebraucht werden nur Text, Linien, Flächen und Kreise.
 *
 * Schrift: die eingebauten Helvetica, Helvetica-Bold und Helvetica-Oblique
 * (jedes PDF-Programm hat sie) mit WinAnsiEncoding – das kann ä, ö, ü, ß, €,
 * „…“, –, ·, ×, ½. Was es nicht kann (Emoji, fremde Schriften), fällt weg;
 * ein paar Zeichen werden ersetzt (→ wird ->). Die Breiten stammen aus den
 * Adobe-Metriken (AFM) und dienen dem Umbrechen und rechtsbündigen Setzen.
 *
 * Koordinaten: Punkt (1/72 Zoll), Ursprung oben links, y nach unten – das
 * Umrechnen auf PDF (unten links) macht dieser Schreiber. Kein Komprimieren:
 * Das ginge nur asynchron (CompressionStream), und iOS teilt eine Datei nur,
 * wenn navigator.share gleich nach dem Tippen kommt.
 */

export const A4 = { b: 595.28, h: 841.89 };

const zehn = (w) => Array(10).fill(w);
const mal = (n, w) => Array(n).fill(w);

/* Breiten in 1/1000 der Schriftgröße, Zeichen 32–126, 128–159, 160–255. */
const NORMAL = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, ...zehn(556),
  278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
  334, 260, 334, 584,
];
const NORMAL_HOCH = [
  556, 500, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 500, 611, 500,
  500, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 500, 500, 667,
  278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333,
  400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611,
  ...mal(6, 667), 1000, 722, ...mal(4, 667), ...mal(4, 278), 722, 722, ...mal(5, 778), 584, 778, ...mal(4, 722), 667, 667, 611,
  ...mal(6, 556), 889, 500, ...mal(4, 556), ...mal(4, 278), 556, 556, ...mal(5, 556), 584, 611, ...mal(4, 556), 500, 556, 500,
];
const FETT = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, ...zehn(556),
  333, 333, 584, 584, 584, 611, 975,
  722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  333, 278, 333, 584, 556, 333,
  556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
  389, 280, 389, 584,
];
const FETT_HOCH = [
  556, 500, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 500, 611, 500,
  500, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 500, 500, 667,
  278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333,
  400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611,
  ...mal(6, 722), 1000, 722, ...mal(4, 667), ...mal(4, 278), 722, 722, ...mal(5, 778), 584, 778, ...mal(4, 722), 667, 667, 611,
  ...mal(6, 556), 889, 556, ...mal(4, 556), ...mal(4, 278), 611, 611, ...mal(5, 611), 584, 611, ...mal(4, 611), 556, 611, 556,
];

function tabelle(unten, oben) {
  const t = new Array(256).fill(500);
  unten.forEach((w, i) => { t[32 + i] = w; });
  oben.forEach((w, i) => { t[128 + i] = w; });
  return t;
}
const BREITE = { normal: tabelle(NORMAL, NORMAL_HOCH), fett: tabelle(FETT, FETT_HOCH) };

const WIN = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c,
  'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b,
  'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
};
const ERSATZ = {
  '−': '-', '‐': '-', '‑': '-', '‒': '-', '→': '->', '←': '<-', '≈': 'ca. ', '≤': '<=', '≥': '>=', '⌀': 'Ø', '∅': 'Ø',
  ' ': ' ', ' ': ' ', ' ': ' ', '\t': ' ', '\n': ' ', '\r': ' ', '★': '*', '⭐': '*', '✓': 'v', '✔': 'v',
};

/** Ein Text in WinAnsi (je Zeichen ein Byte als char 0–255); Unbekanntes fällt weg. */
export function winAnsi(text) {
  let aus = '';
  for (const z of String(text ?? '').normalize('NFC')) {
    if (ERSATZ[z] !== undefined) { aus += ERSATZ[z]; continue; }
    const c = z.codePointAt(0);
    if ((c >= 32 && c < 127) || (c >= 160 && c <= 255)) aus += z;
    else if (WIN[z]) aus += String.fromCharCode(WIN[z]);
  }
  return aus.replace(/ {2,}/g, ' ');
}

/** Für eine PDF-Zeichenkette in (…): Klammern und \ maskieren, alles außer ASCII als \ooo. */
function maskiert(ansi) {
  let aus = '';
  for (let i = 0; i < ansi.length; i++) {
    const c = ansi.charCodeAt(i);
    if (c === 40 || c === 41 || c === 92) aus += `\\${ansi[i]}`;
    else if (c < 32 || c > 126) aus += `\\${c.toString(8).padStart(3, '0')}`;
    else aus += ansi[i];
  }
  return aus;
}

const n = (x) => {
  const r = Math.round(x * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};

/** „#2e7d4f“ → „0.18 0.49 0.31“ */
function farbe(hex) {
  const h = String(hex || '#000000').replace('#', '');
  const voll = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => n(parseInt(voll.slice(i, i + 2), 16) / 255)).join(' ');
}

/** UTF-16BE mit BOM als <…> – für Titel und Autor in den Dokumenteigenschaften. */
function utf16(text) {
  let hex = 'FEFF';
  for (let i = 0; i < text.length; i++) hex += text.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return `<${hex}>`;
}

const K = 0.5523;

export class Pdf {
  constructor({ titel = '', autor = '', datum = new Date() } = {}) {
    this.titel = titel;
    this.autor = autor;
    this.datum = datum;
    this.seiten = [];
    this.aktuell = -1;
  }

  get anzahl() { return this.seiten.length; }

  neueSeite() {
    this.seiten.push([]);
    this.aktuell = this.seiten.length - 1;
    return this.aktuell;
  }

  /** Auf eine frühere Seite zurück (für die Fußzeile „Seite 1 von 3“). */
  aufSeite(i) { this.aktuell = i; }

  op(s) { this.seiten[this.aktuell].push(s); }

  /** Breite eines Textes in Punkt. */
  breite(text, groesse = 10, fett = false) {
    const t = winAnsi(text);
    const tab = fett ? BREITE.fett : BREITE.normal;
    let w = 0;
    for (let i = 0; i < t.length; i++) w += tab[t.charCodeAt(i)] ?? 500;
    return (w * groesse) / 1000;
  }

  /** In Zeilen umbrechen, die höchstens `max` breit sind; ein zu langes Wort wird geteilt. */
  umbrechen(text, max, groesse = 10, fett = false) {
    const woerter = winAnsi(text).trim().split(' ').filter(Boolean);
    const zeilen = [];
    let zeile = '';
    const passt = (t) => this.breite(t, groesse, fett) <= max;
    woerter.forEach((wort) => {
      const probe = zeile ? `${zeile} ${wort}` : wort;
      if (passt(probe)) { zeile = probe; return; }
      if (zeile) zeilen.push(zeile);
      zeile = wort;
      while (!passt(zeile) && zeile.length > 1) {
        let i = zeile.length - 1;
        while (i > 1 && !passt(`${zeile.slice(0, i)}-`)) i--;
        zeilen.push(`${zeile.slice(0, i)}-`);
        zeile = zeile.slice(i);
      }
    });
    if (zeile) zeilen.push(zeile);
    return zeilen.length ? zeilen : [''];
  }

  /** Auf `max` kürzen, mit „…“. */
  kuerzen(text, max, groesse = 10, fett = false) {
    let t = winAnsi(text);
    if (this.breite(t, groesse, fett) <= max) return t;
    while (t.length > 1 && this.breite(`${t}…`, groesse, fett) > max) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }

  /** Text mit der Grundlinie bei y. */
  text(x, y, text, { groesse = 10, fett = false, kursiv = false, farbe: f = '#1f2a24', ausrichtung = 'links' } = {}) {
    const t = winAnsi(text);
    if (!t) return 0;
    const w = this.breite(t, groesse, fett);
    const links = ausrichtung === 'rechts' ? x - w : ausrichtung === 'mitte' ? x - w / 2 : x;
    const schrift = fett ? 'F2' : kursiv ? 'F3' : 'F1';
    this.op(`BT /${schrift} ${n(groesse)} Tf ${farbe(f)} rg 1 0 0 1 ${n(links)} ${n(A4.h - y)} Tm (${maskiert(t)}) Tj ET`);
    return w;
  }

  /** Rechteck mit Ecke oben links bei (x, y), auf Wunsch mit runden Ecken. */
  rechteck(x, y, b, h, { fuellung = null, rand = null, linie = 0.6, radius = 0 } = {}) {
    if (b <= 0 || h <= 0) return;
    this.malen(this.rechteckPfad(x, y, b, h, radius), fuellung, rand, linie);
  }

  /** Was `malen` zeichnet, nur innerhalb des (runden) Rechtecks – etwa die Teile eines Balkens. */
  ausschnitt(x, y, b, h, radius, malen) {
    this.op(`q ${this.rechteckPfad(x, y, b, h, radius)} W n`);
    malen();
    this.op('Q');
  }

  rechteckPfad(x, y, b, h, radius = 0) {
    const y0 = A4.h - y - h;
    const r = Math.min(radius, b / 2, h / 2);
    let pfad;
    if (r > 0) {
      const k = K * r;
      pfad = [
        `${n(x + r)} ${n(y0)} m`,
        `${n(x + b - r)} ${n(y0)} l`,
        `${n(x + b - r + k)} ${n(y0)} ${n(x + b)} ${n(y0 + r - k)} ${n(x + b)} ${n(y0 + r)} c`,
        `${n(x + b)} ${n(y0 + h - r)} l`,
        `${n(x + b)} ${n(y0 + h - r + k)} ${n(x + b - r + k)} ${n(y0 + h)} ${n(x + b - r)} ${n(y0 + h)} c`,
        `${n(x + r)} ${n(y0 + h)} l`,
        `${n(x + r - k)} ${n(y0 + h)} ${n(x)} ${n(y0 + h - r + k)} ${n(x)} ${n(y0 + h - r)} c`,
        `${n(x)} ${n(y0 + r)} l`,
        `${n(x)} ${n(y0 + r - k)} ${n(x + r - k)} ${n(y0)} ${n(x + r)} ${n(y0)} c h`,
      ].join(' ');
    } else {
      pfad = `${n(x)} ${n(y0)} ${n(b)} ${n(h)} re`;
    }
    return pfad;
  }

  malen(pfad, fuellung, rand, linie) {
    const teile = ['q'];
    if (fuellung) teile.push(`${farbe(fuellung)} rg`);
    if (rand) teile.push(`${farbe(rand)} RG ${n(linie)} w`);
    teile.push(pfad, fuellung && rand ? 'B' : fuellung ? 'f' : 'S', 'Q');
    if (fuellung || rand) this.op(teile.join(' '));
  }

  linie(x1, y1, x2, y2, { farbe: f = '#1f2a24', breite = 0.6, strich = null, rund = false } = {}) {
    this.op(`q ${farbe(f)} RG ${n(breite)} w ${rund ? '1 J ' : ''}${strich ? `[${strich.join(' ')}] 0 d ` : ''}${n(x1)} ${n(A4.h - y1)} m ${n(x2)} ${n(A4.h - y2)} l S Q`);
  }

  /** Ein Linienzug durch die Punkte [[x, y], …]. */
  zug(punkte, { farbe: f = '#1f2a24', breite = 1 } = {}) {
    if (punkte.length < 2) return;
    const pfad = punkte.map(([x, y], i) => `${n(x)} ${n(A4.h - y)} ${i ? 'l' : 'm'}`).join(' ');
    this.op(`q ${farbe(f)} RG ${n(breite)} w 1 J 1 j ${pfad} S Q`);
  }

  kreis(x, y, r, { fuellung = '#1f2a24', rand = null, linie = 0.6 } = {}) {
    const cy = A4.h - y;
    const k = K * r;
    const pfad = [
      `${n(x + r)} ${n(cy)} m`,
      `${n(x + r)} ${n(cy + k)} ${n(x + k)} ${n(cy + r)} ${n(x)} ${n(cy + r)} c`,
      `${n(x - k)} ${n(cy + r)} ${n(x - r)} ${n(cy + k)} ${n(x - r)} ${n(cy)} c`,
      `${n(x - r)} ${n(cy - k)} ${n(x - k)} ${n(cy - r)} ${n(x)} ${n(cy - r)} c`,
      `${n(x + k)} ${n(cy - r)} ${n(x + r)} ${n(cy - k)} ${n(x + r)} ${n(cy)} c h`,
    ].join(' ');
    this.malen(pfad, fuellung, rand, linie);
  }

  raute(x, y, r, { fuellung = '#1f2a24' } = {}) {
    const cy = A4.h - y;
    this.malen(`${n(x)} ${n(cy + r)} m ${n(x + r)} ${n(cy)} l ${n(x)} ${n(cy - r)} l ${n(x - r)} ${n(cy)} l h`, fuellung, null, 0);
  }

  /** Die fertige Datei. */
  bytes() {
    const objekte = [];
    const neu = (inhalt) => { objekte.push(inhalt); return objekte.length; };
    neu('<< /Type /Catalog /Pages 2 0 R >>');
    neu(null); // Seitenbaum, unten gefüllt
    neu('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    neu('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    neu('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
    const d = this.datum;
    const zwei = (x) => String(x).padStart(2, '0');
    const wann = `D:${d.getFullYear()}${zwei(d.getMonth() + 1)}${zwei(d.getDate())}${zwei(d.getHours())}${zwei(d.getMinutes())}${zwei(d.getSeconds())}`;
    neu(`<< /Title ${utf16(this.titel)} /Author ${utf16(this.autor)} /Creator ${utf16('Mahlzeit')} /Producer ${utf16('Mahlzeit')} /CreationDate (${wann}) >>`);
    const kinder = [];
    (this.seiten.length ? this.seiten : [[]]).forEach((ops) => {
      const inhalt = ops.join('\n');
      const strom = neu(`<< /Length ${inhalt.length} >>\nstream\n${inhalt}\nendstream`);
      kinder.push(neu(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.b} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${strom} 0 R >>`));
    });
    objekte[1] = `<< /Type /Pages /Kids [${kinder.map((k) => `${k} 0 R`).join(' ')}] /Count ${kinder.length} >>`;
    let aus = '%PDF-1.4\n%âãÏÓ\n';
    const stellen = objekte.map((inhalt, i) => {
      const stelle = aus.length;
      aus += `${i + 1} 0 obj\n${inhalt}\nendobj\n`;
      return stelle;
    });
    const xref = aus.length;
    aus += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n`;
    stellen.forEach((s) => { aus += `${String(s).padStart(10, '0')} 00000 n \n`; });
    aus += `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = new Uint8Array(aus.length);
    for (let i = 0; i < aus.length; i++) bytes[i] = aus.charCodeAt(i) & 0xff;
    return bytes;
  }
}

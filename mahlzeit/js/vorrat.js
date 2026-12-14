/*
 * Vorrat (v37): was Uwe zu Hause hat – mit Haltbarkeit – und welche Rezepte
 * aus Vorkochen sich daraus kochen lassen.
 *
 * Uwe über Tobi, 14.12.2026: „Uwe will noch ne Funktion dass man eingeben
 * kann was man zuhause hat und darauf dann Rezeptvorschläge gemacht werden.
 * Am besten mit Barcode scan und ablaufdatum“.
 *
 * Ein Eintrag: { id, n, k?, ean?, menge?, ab?, at, nachsehen? }
 *   k     – Schlüssel einer Zutat aus den Rezepten (vorkochen-daten.js,
 *           `einkauf[].k`), wenn der Name sich zuordnen lässt; sonst fehlt er,
 *           und der Eintrag steht nur in der Liste (Brot, Butter …).
 *   ab    – haltbar bis (JJJJ-MM-TT), freiwillig.
 *   nachsehen – ohne Netz gescannt: Der Name kommt nach, sobald Netz da ist.
 *
 * Ohne DOM, damit es in Node geprüft werden kann (tests/test-mz-vorrat.mjs).
 */
import { VORKOCHEN } from './vorkochen-daten.js';
import { rezeptDrauf } from './einkauf.js';
import { abstand, datumKurz } from './rechnen.js';

export const MAX = 300;

// --- Die Zutaten aus den Rezepten ---------------------------------------------

/** Kurze Namen, wo der Name aus Boxenstopp für die Liste zu lang ist. */
const KURZ = {
  haehnchenbrust: 'Hähnchenbrust',
  skyr: 'Skyr',
  frischkaese: 'Frischkäse',
  'mozzarella-light': 'Mozzarella',
  pesto: 'Pesto',
  reis: 'Reis',
  haehnchenkeule: 'Hähnchenkeule',
  'rinderhack-mager': 'Rinderhack, mager',
  rinderhack: 'Rinderhack',
  hoernchen: 'Hörnchennudeln',
  lasagne: 'Lasagneplatten',
  'tk-kraeuter': 'TK-Kräuter',
  tortillas: 'Tortillas',
  currypaste: 'Rote Currypaste',
  'tomaten-dose': 'Stückige Tomaten (Dose)',
  'linsen-dose': 'Linsen (Dose)',
  kidney: 'Kidneybohnen',
  'schwarze-bohnen': 'Schwarze Bohnen',
  kichererbsen: 'Kichererbsen',
  mais: 'Mais (Dose)',
  kokosmilch: 'Kokosmilch',
  'kokosmilch-light': 'Kokosmilch light',
  'ananas-dose': 'Ananas (Dose)',
  erdnuesse: 'Erdnüsse',
  mandeln: 'Mandeln',
  'getr-tomaten': 'Getrocknete Tomaten',
  oliven: 'Oliven',
  putenbrust: 'Putenbrust',
  rindergulasch: 'Rindergulasch',
  rinderhuefte: 'Rindersteak',
  kartoffeln: 'Kartoffeln',
  milch: 'Milch',
  kochsahne: 'Kochsahne',
  schlagsahne: 'Sahne',
  edamame: 'Edamame (TK)',
  'tk-bohnen': 'Grüne Bohnen (TK)',
};

const kurzName = (k, n) => KURZ[k] || String(n).replace(/\s+\d[\d,]*\s*%/, '').split(',')[0].replace(/\s*\(.*\)$/, '').trim();

/** Alle Zutaten der Rezepte: { k, n, c, rezepte } – nach Häufigkeit. */
export const ZUTATEN = (() => {
  const m = new Map();
  for (const r of VORKOCHEN) {
    for (const z of r.einkauf || []) {
      const d = m.get(z.k) || { k: z.k, n: kurzName(z.k, z.n), c: z.c, rezepte: 0 };
      d.rezepte++;
      m.set(z.k, d);
    }
  }
  return [...m.values()].sort((a, b) => b.rezepte - a.rezepte || a.n.localeCompare(b.n, 'de'));
})();

export const ZUTAT = new Map(ZUTATEN.map((z) => [z.k, z]));

/*
 * Was sich in einem Rezept gegenseitig vertreten kann: Hähnchen ist Hähnchen,
 * Nudeln sind Nudeln. Für die Vorschläge zählt die Gruppe, nicht die Sorte.
 */
const GRUPPEN = [
  ['haehnchenbrust', 'haehnchenkeule'],
  ['rinderhack', 'rinderhack-mager'],
  ['penne', 'spaghetti', 'hoernchen', 'bandnudeln'],
  ['zwiebeln', 'rote-zwiebeln'],
  ['tomaten', 'kirschtomaten'],
  ['tomaten-dose', 'passata'],
  ['kokosmilch', 'kokosmilch-light'],
];
const GRUPPE = new Map();
GRUPPEN.forEach((g) => g.forEach((k) => GRUPPE.set(k, g[0])));
export const gruppe = (k) => GRUPPE.get(k) || k;

// --- Einen Namen einer Zutat zuordnen --------------------------------------------

const norm = (s) => String(s || '').toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z]+/g, ' ').trim();

/** Weitere Wörter je Zutat (schon normalisiert, ohne Leerzeichen). */
const WOERTER = {
  haehnchenbrust: ['haehnchenbrust', 'haehnchenbrustfilet', 'haehnchenfilet', 'huehnerbrust', 'haehnchen', 'huhn', 'chicken', 'haehnchengeschnetzeltes'],
  haehnchenkeule: ['haehnchenkeule', 'oberkeule', 'haehnchenschenkel'],
  'rinderhack-mager': ['rinderhackmager'],
  rinderhack: ['rinderhack', 'hackfleisch', 'hack', 'gehacktes', 'rinderhackfleisch'],
  rindergulasch: ['gulasch', 'rindergulasch'],
  rinderhuefte: ['rindersteak', 'hueftsteak', 'steak', 'rinderhuefte'],
  putenbrust: ['pute', 'puten', 'putenbrust', 'putengeschnetzeltes', 'putenschnitzel', 'putenfilet'],
  reis: ['reis', 'basmati', 'basmatireis', 'jasminreis', 'langkornreis', 'parboiledreis'],
  kartoffeln: ['kartoffel', 'kartoffeln'],
  suesskartoffel: ['suesskartoffel', 'suesskartoffeln'],
  moehren: ['moehre', 'moehren', 'karotte', 'karotten', 'mohrrueben'],
  zwiebeln: ['zwiebel', 'zwiebeln', 'gemuesezwiebel'],
  'rote-zwiebeln': ['rotezwiebel', 'rotezwiebeln'],
  fruehlingszwiebeln: ['fruehlingszwiebel', 'fruehlingszwiebeln', 'lauchzwiebel', 'lauchzwiebeln'],
  paprika: ['paprika', 'paprikaschote', 'spitzpaprika'],
  knoblauch: ['knoblauch', 'knoblauchzehe'],
  ingwer: ['ingwer'],
  zitrone: ['zitrone', 'zitronen'],
  limette: ['limette', 'limetten'],
  tomatenmark: ['tomatenmark'],
  'tomaten-dose': ['stueckigetomaten', 'gehacktetomaten', 'dosentomaten', 'geschaeltetomaten', 'tomateninstuecken'],
  passata: ['passata', 'passiertetomaten'],
  tomaten: ['tomate', 'tomaten', 'strauchtomaten', 'rispentomaten'],
  kirschtomaten: ['kirschtomate', 'kirschtomaten', 'cherrytomaten', 'cocktailtomaten', 'datteltomaten', 'cherrytomate'],
  skyr: ['skyr'],
  huettenkaese: ['huettenkaese', 'koernigerfrischkaese'],
  frischkaese: ['frischkaese'],
  kochsahne: ['kochsahne', 'cremefine', 'kochcreme'],
  schlagsahne: ['sahne', 'schlagsahne'],
  schmand: ['schmand', 'sauerrahm', 'saurersahne'],
  magerquark: ['quark', 'magerquark'],
  joghurt: ['joghurt', 'jogurt', 'naturjoghurt'],
  milch: ['milch', 'vollmilch', 'fettarmemilch'],
  parmesan: ['parmesan', 'grana', 'granapadano', 'hartkaese'],
  cheddar: ['cheddar'],
  feta: ['feta', 'schafskaese', 'hirtenkaese'],
  'mozzarella-light': ['mozzarella'],
  eier: ['ei', 'eier'],
  spinat: ['spinat', 'babyspinat', 'blattspinat'],
  brokkoli: ['brokkoli', 'broccoli'],
  zucchini: ['zucchini', 'zucchino'],
  champignons: ['champignon', 'champignons', 'pilze'],
  aubergine: ['aubergine', 'auberginen'],
  gurke: ['gurke', 'salatgurke'],
  gewuerzgurken: ['gewuerzgurke', 'gewuerzgurken', 'essiggurke', 'essiggurken', 'cornichons'],
  staudensellerie: ['sellerie', 'staudensellerie'],
  lauch: ['lauch', 'porree'],
  spitzkohl: ['spitzkohl'],
  weisskohl: ['weisskohl', 'weisskraut'],
  zuckerschoten: ['zuckerschoten', 'zuckerschote'],
  erbsen: ['erbsen', 'tkerbsen'],
  edamame: ['edamame'],
  'tk-bohnen': ['bohnen', 'gruenebohnen', 'brechbohnen', 'buschbohnen'],
  kidney: ['kidney', 'kidneybohnen'],
  'schwarze-bohnen': ['schwarzebohnen'],
  kichererbsen: ['kichererbse', 'kichererbsen'],
  'linsen-dose': ['linsen'],
  'linsen-rot': ['rotelinsen'],
  mais: ['mais', 'gemuesemais', 'zuckermais'],
  kokosmilch: ['kokosmilch'],
  'kokosmilch-light': ['kokosmilchlight'],
  currypaste: ['currypaste'],
  'ananas-dose': ['ananas'],
  penne: ['penne'],
  spaghetti: ['spaghetti', 'spaghettini'],
  hoernchen: ['hoernchen', 'hoernchennudeln', 'makkaroni', 'maccaroni'],
  bandnudeln: ['bandnudeln', 'tagliatelle'],
  lasagne: ['lasagne', 'lasagneplatten'],
  kritharaki: ['kritharaki'],
  gnocchi: ['gnocchi'],
  mie: ['mie', 'mienudeln'],
  bulgur: ['bulgur'],
  couscous: ['couscous'],
  tortillas: ['tortilla', 'tortillas', 'wrap', 'wraps'],
  semmelbroesel: ['semmelbroesel', 'paniermehl'],
  sesam: ['sesam'],
  erdnuesse: ['erdnuss', 'erdnuesse'],
  erdnussbutter: ['erdnussbutter', 'erdnusscreme', 'peanutbutter'],
  cashews: ['cashew', 'cashews', 'cashewkerne'],
  mandeln: ['mandel', 'mandeln'],
  rosinen: ['rosine', 'rosinen'],
  pesto: ['pesto'],
  ajvar: ['ajvar'],
  oliven: ['olive', 'oliven'],
  'getr-tomaten': ['getrocknetetomaten'],
  sweetchili: ['sweetchili', 'chilisauce', 'suesssauerchili'],
  ketchup: ['ketchup'],
  'bbq-sauce': ['bbq', 'bbqsauce', 'barbecue', 'barbecuesauce'],
  'tk-kraeuter': ['kraeuter', 'tkkraeuter'],
};

/* Was eine Zutat aussieht, aber keine ist: Paprikapulver ist ein Gewürz. */
const KEINE = /pulver|gewuerz|chips|saft|aroma|bruehe|fond|schokolade|riegel|\beis\b|gummi/;

const WORTLISTE = (() => {
  const liste = [];
  for (const z of ZUTATEN) {
    const eigene = new Set([norm(z.n).replace(/ /g, ''), ...(WOERTER[z.k] || [])]);
    eigene.forEach((w) => { if (w) liste.push({ w, k: z.k }); });
  }
  return liste.sort((a, b) => b.w.length - a.w.length);
})();

/**
 * Welche Zutat ist das? „Hähnchenbrustfilet“, „2 Dosen Kidneybohnen“, „Ja!
 * Kidney Bohnen rot“ → Schlüssel; Brot, Butter, Paprikapulver → null.
 * Ein Wort zählt, wenn ein Wort des Namens mit ihm anfängt oder endet
 * (Vollkornreis, Maiskolben), lange Wörter auch mitten im ganzen Namen
 * (Hähnchen Brustfilet); kurze (Ei, Hack) nur, wenn sie genau dastehen.
 */
export function schluesselRaten(text) {
  const n = norm(text);
  if (!n || KEINE.test(n)) return null;
  const teile = n.split(' ');
  const ganz = teile.join('');
  for (const { w, k } of WORTLISTE) {
    if (w.length <= 3) {
      if (teile.includes(w)) return k;
    } else if (teile.some((t) => t === w || t.startsWith(w) || (w.length >= 4 && t.endsWith(w))) || (w.length >= 8 && ganz.includes(w))) {
      return k;
    }
  }
  return null;
}

// --- Liste ---------------------------------------------------------------------

const DATUM = /^\d{4}-\d{2}-\d{2}$/;

export function vorratOrdnen(roh) {
  if (!Array.isArray(roh)) return [];
  return roh
    .filter((e) => e && typeof e === 'object' && typeof e.id === 'string' && typeof e.n === 'string' && e.n.trim())
    .slice(0, MAX)
    .map((e) => ({
      id: e.id,
      n: e.n.trim().slice(0, 80),
      ...(ZUTAT.has(e.k) ? { k: e.k } : {}),
      ...(/^\d{8,14}$/.test(e.ean || '') ? { ean: e.ean } : {}),
      ...(typeof e.menge === 'string' && e.menge.trim() ? { menge: e.menge.trim().slice(0, 30) } : {}),
      ...(DATUM.test(e.ab || '') ? { ab: e.ab } : {}),
      at: Number.isFinite(e.at) ? e.at : 0,
      ...(e.nachsehen === true ? { nachsehen: true } : {}),
    }));
}

const MENGE_VORN = /^(\d+(?:[.,]\d+)?|½|¼)\s*(kg|g|l|ml|stk\.?|stück|x|packung(?:en)?|pck\.?|dose(?:n)?|becher|glas|gläser|bund|beutel|netz|flasche(?:n)?)?\s+(.+)$/i;

/** „2 Dosen Kidneybohnen“ → { n: 'Kidneybohnen', menge: '2 Dosen' }. */
export function eingabeLesen(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const m = MENGE_VORN.exec(t);
  if (!m) return { n: t, menge: '' };
  return { n: m[3].trim(), menge: m[2] ? `${m[1]} ${m[2]}` : `${m[1]} Stk` };
}

const erster = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Etwas in den Vorrat. Steht dasselbe (gleicher Name, gleiches Datum) schon
 * drin, kommt nichts doppelt – nur eine neue Menge wird übernommen.
 * Gibt { was: 'neu' | 'schon' | 'leer' | 'voll', e } zurück.
 */
export function dazu(vorrat, { n, k, ean, menge, ab, nachsehen }, id, jetzt = Date.now()) {
  const name = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return { was: 'leer' };
  const datum = DATUM.test(ab || '') ? ab : undefined;
  const da = vorrat.find((e) => (ean && e.ean === ean && e.ab === datum) || (norm(e.n) === norm(name) && e.ab === datum));
  if (da) {
    if (menge) da.menge = menge;
    return { was: 'schon', e: da };
  }
  if (vorrat.length >= MAX) return { was: 'voll' };
  const schl = k && ZUTAT.has(k) ? k : schluesselRaten(name);
  const e = {
    id,
    n: erster(name),
    ...(schl ? { k: schl } : {}),
    ...(ean ? { ean } : {}),
    ...(menge ? { menge } : {}),
    ...(datum ? { ab: datum } : {}),
    at: jetzt,
    ...(nachsehen ? { nachsehen: true } : {}),
  };
  vorrat.unshift(e);
  return { was: 'neu', e };
}

/** Name nachgetragen (nach dem Scannen ohne Netz oder von Hand): Zutat neu raten. */
export function umbenennen(e, n) {
  const name = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return false;
  e.n = erster(name);
  const k = schluesselRaten(name);
  if (k) e.k = k; else delete e.k;
  delete e.nachsehen;
  return true;
}

// --- Haltbarkeit -------------------------------------------------------------------

/**
 * Wie lange noch? { tage, text, stufe } – stufe: 'weg' (abgelaufen), 'heute',
 * 'bald' (1–2 Tage), 'woche' (bis 7), 'gut'. Ohne Datum: null.
 */
export function haltbar(ab, heute) {
  if (!DATUM.test(ab || '')) return null;
  const t = abstand(heute, ab);
  if (t < 0) return { tage: t, stufe: 'weg', text: t === -1 ? 'seit gestern abgelaufen' : `seit ${-t} Tagen abgelaufen` };
  if (t === 0) return { tage: 0, stufe: 'heute', text: 'läuft heute ab' };
  if (t === 1) return { tage: 1, stufe: 'bald', text: 'läuft morgen ab' };
  if (t === 2) return { tage: 2, stufe: 'bald', text: 'noch 2 Tage' };
  if (t <= 7) return { tage: t, stufe: 'woche', text: `noch ${t} Tage` };
  return { tage: t, stufe: 'gut', text: `bis ${datumKurz(ab).slice(4)}` };
}

/** Was zuerst wegmuss, zuerst; ohne Datum ans Ende, dann nach Name. */
export function sortiert(vorrat) {
  return [...vorrat].sort((a, b) => {
    if (a.ab && b.ab && a.ab !== b.ab) return a.ab < b.ab ? -1 : 1;
    if (!!a.ab !== !!b.ab) return a.ab ? -1 : 1;
    return a.n.localeCompare(b.n, 'de');
  });
}

/** Was in den nächsten `tage` Tagen abläuft (oder schon ist – bis eine Woche zurück). */
export function bald(vorrat, heute, tage = 2) {
  return sortiert(vorrat).filter((e) => {
    const h = haltbar(e.ab, heute);
    return h && h.tage <= tage && h.tage >= -7;
  });
}

// --- Was sich daraus kochen lässt --------------------------------------------------

/**
 * Die Rezepte aus Vorkochen, nach dem, was da ist. Gezählt werden die Zutaten
 * zum Einkaufen (Öl, Gewürze, Brühe stehen bei Boxenstopp unter „Vorrat“ und
 * zählen als da). Wer etwas verbraucht, das bald abläuft, kommt nach vorn.
 * Gibt [{ r, da: [k], fehlt: [{k, n, …}], bald: [Name], anteil }] zurück –
 * nur Rezepte, für die mindestens zwei Zutaten da sind, darunter etwas
 * anderes als Zwiebeln, Knoblauch und Zitrone.
 */
const NEBENBEI = new Set(['zwiebeln', 'knoblauch', 'zitrone', 'limette', 'ingwer', 'tomatenmark']);

export function rezepte(vorrat, heute, max = 6) {
  const haben = new Map();
  for (const e of vorrat) {
    if (!e.k) continue;
    const g = gruppe(e.k);
    const h = haltbar(e.ab, heute);
    const eilt = h && h.tage >= 0 && h.tage <= 3;   // Abgelaufenes zählt als da, aber nicht als „aufbrauchen“
    if (!haben.has(g) || eilt) haben.set(g, { eilt: !!eilt || haben.get(g)?.eilt, n: eilt ? e.n : (haben.get(g)?.n || e.n) });
  }
  if (!haben.size) return [];
  const liste = [];
  for (const r of VORKOCHEN) {
    const gesehen = new Set();
    const da = [];
    const fehlt = [];
    const eilig = [];
    for (const z of r.einkauf || []) {
      const g = gruppe(z.k);
      if (gesehen.has(g)) continue;
      gesehen.add(g);
      const h = haben.get(g);
      if (h) {
        da.push(z.k);
        if (h.eilt) eilig.push(h.n);
      } else fehlt.push(z);
    }
    const echt = da.filter((k) => !NEBENBEI.has(gruppe(k)));
    if (da.length < 2 || !echt.length) continue;
    const anteil = da.length / gesehen.size;
    liste.push({ r, da, fehlt, bald: eilig, anteil, wert: anteil + 0.15 * eilig.length + 0.05 * echt.length });
  }
  return liste
    .sort((a, b) => b.wert - a.wert || a.fehlt.length - b.fehlt.length || a.r.n.localeCompare(b.r.n, 'de'))
    .slice(0, max);
}

/** Nur das Fehlende eines Rezepts auf die Einkaufsliste. */
export function fehlendesDrauf(einkauf, vorrat, r, heute) {
  const v = rezepte(vorrat, heute, VORKOCHEN.length).find((x) => x.r.id === r.id);
  const fehlt = v ? v.fehlt : r.einkauf || [];
  if (!fehlt.length) return 0;
  rezeptDrauf(einkauf, { ...r, einkauf: fehlt });
  return fehlt.length;
}

/**
 * Was im Einkaufswagen liegt (abgehakt), in den Vorrat – und von der Liste.
 * Gibt die Zahl der übernommenen Einträge zurück.
 */
export function ausDemWagen(vorrat, einkauf, neueId, jetzt = Date.now()) {
  let zahl = 0;
  for (const [k, d] of Object.entries(einkauf.items)) {
    if (!d.fertig) continue;
    const z = ZUTAT.get(k);
    const erg = dazu(vorrat, { n: z ? z.n : d.n, k: z ? k : undefined, menge: d.menge || '' }, neueId(), jetzt);
    if (erg.was === 'neu' || erg.was === 'schon') zahl++;
    delete einkauf.items[k];
  }
  return zahl;
}

/** Als Text zum Teilen. */
export function alsText(vorrat, heute) {
  return sortiert(vorrat).map((e) => {
    const h = haltbar(e.ab, heute);
    return `• ${e.menge ? `${e.menge} ` : ''}${e.n}${h ? ` (${h.text})` : ''}`;
  }).join('\n');
}

// --- Für die KI (v38) ------------------------------------------------------------

/**
 * Was an die KI geht, wenn Uwe Rezepte aus allem will, was da ist: nur Name,
 * Menge und „läuft bald ab“ – nichts Abgelaufenes, keine Nummern, kein Datum.
 */
export function fuerKi(vorrat, heute, max = 80) {
  return sortiert(vorrat)
    .filter((e) => !e.nachsehen && !/^Strichcode \d+$/.test(e.n))
    .filter((e) => { const h = haltbar(e.ab, heute); return !h || h.tage >= 0; })
    .slice(0, max)
    .map((e) => {
      const h = haltbar(e.ab, heute);
      return { n: e.n, ...(e.menge ? { menge: e.menge } : {}), ...(h && h.tage <= 3 ? { bald: true } : {}) };
    });
}

const zahlIn = (x, max) => { const n = Number(x); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
const text = (x, max) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Die Rezepte der KI für den Stand (Sicherung, Neuladen): in Grenzen, nur Text und Zahlen. */
export function kiRezepteOrdnen(roh) {
  if (!roh || typeof roh !== 'object' || !Array.isArray(roh.rezepte) || !DATUM.test(roh.am || '')) return null;
  const rezepte = roh.rezepte.slice(0, 3).flatMap((r) => {
    if (!r || typeof r !== 'object' || !text(r.name, 60) || !Array.isArray(r.zutaten)) return [];
    return [{
      name: text(r.name, 60),
      portionen: Number.isInteger(r.portionen) && r.portionen >= 1 && r.portionen <= 12 ? r.portionen : 2,
      minuten: zahlIn(r.minuten, 240),
      zutaten: r.zutaten.slice(0, 20).map((z) => ({ name: text(z?.name, 60), menge: text(z?.menge, 30), aus_vorrat: z?.aus_vorrat === true })).filter((z) => z.name),
      fehlt: (Array.isArray(r.fehlt) ? r.fehlt : []).map((f) => text(f, 40)).filter(Boolean).slice(0, 5),
      schritte: (Array.isArray(r.schritte) ? r.schritte : []).map((f) => text(f, 300)).filter(Boolean).slice(0, 10),
      kcal: zahlIn(r.kcal, 2500),
      kh: zahlIn(r.kh, 400),
      ei: zahlIn(r.ei, 200),
      zucker: zahlIn(r.zucker, 200),
      fett: zahlIn(r.fett, 200),
      ballast: zahlIn(r.ballast, 100),
      gemuese: zahlIn(r.gemuese, 10),
    }];
  });
  return rezepte.length ? { am: roh.am, rezepte, hinweis: text(roh.hinweis, 300) } : null;
}

/** Vorgemerkt, solange kein Netz da ist: { wunsch, at }. */
export function kiWartetOrdnen(roh) {
  if (!roh || typeof roh !== 'object') return null;
  return { wunsch: text(roh.wunsch, 200), at: Number.isFinite(roh.at) ? roh.at : 0 };
}

#!/usr/bin/env node
/* global process, console */
/*
 * Die Rezepte aus Boxenstopp als Vorschläge für Mahlzeit (v30).
 *
 *   node mahlzeit/tools/boxenstopp-rezepte.mjs <Ordner von Finanzdienste/Boxenstopp>
 *
 * Liest daten/rezepte.json von Boxenstopp und schreibt
 * mahlzeit/js/vorkochen-daten.js – nur, was Mahlzeit braucht: Name, Werte
 * für den ganzen Topf, Zutaten, Schritte (Mengen eingesetzt mit Boxenstopps
 * eigenem platzhalter() aus js/format.js), Tipps, Haltbarkeit und den Namen
 * des Bildes. Die Bilder bleiben bei Boxenstopp (gleicher Ursprung,
 * finanzdienste.github.io/Boxenstopp/bilder/rezepte/).
 *
 * Zucker kennt Boxenstopp nicht. Er wird hier aus den Zutaten geschätzt:
 * Gramm × Zucker je 100 g (ZUCKER100, Richtwerte aus Nährwerttabellen).
 * Kommt in Boxenstopp eine Zutat mit Kohlenhydraten dazu, die hier fehlt,
 * bricht das Skript ab – lieber eine Zahl nachtragen als falsch schätzen.
 * Ballaststoffe (v36) ebenso: Gramm × BALLAST100. Das Fett kommt aus
 * Boxenstopp (topf.f).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const quelle = process.argv[2];
if (!quelle) {
  console.error('Aufruf: node mahlzeit/tools/boxenstopp-rezepte.mjs <Ordner von Boxenstopp>');
  process.exit(2);
}
const hier = dirname(fileURLToPath(import.meta.url));
const ziel = resolve(hier, '../js/vorkochen-daten.js');
const daten = JSON.parse(readFileSync(resolve(quelle, 'daten/rezepte.json'), 'utf8'));
const { platzhalter } = await import(pathToFileURL(resolve(quelle, 'js/format.js')).href);

// Zucker in g je 100 g (bei Trockenware roh: Nudeln, Reis, Linsen).
export const ZUCKER100 = {
  ajvar: 8, 'ananas-dose': 12, aubergine: 2.5, balsamico: 15, bandnudeln: 3, 'bbq-sauce': 25,
  brokkoli: 2, 'bruehe-gemuese': 5, 'bruehe-huhn': 0.3, 'bruehe-rind': 0.3, bulgur: 0.4, butter: 0.6,
  butterschmalz: 0, cashews: 6, champignons: 0.3, cheddar: 0.1, couscous: 1, currypaste: 8,
  edamame: 2, eier: 0.3, erbsen: 4.5, erdnuesse: 4, erdnussbutter: 6, essig: 0.5, feta: 0.5,
  frischkaese: 4, fruehlingszwiebeln: 2.5, 'getr-tomaten': 12, gewuerzgurken: 4, gnocchi: 1,
  gurke: 1.7, haehnchenbrust: 0, haehnchenkeule: 0, hoernchen: 3, honig: 80, huettenkaese: 2.6,
  ingwer: 1.7, joghurt: 5, kakao: 0.5, kartoffeln: 0.8, ketchup: 22, kichererbsen: 1, kidney: 1,
  kirschtomaten: 3, knoblauch: 1, kochsahne: 3.8, kokosmilch: 2.5, 'kokosmilch-light': 1.5,
  kritharaki: 3, lasagne: 3, lauch: 2, limette: 1.7, 'linsen-dose': 0.8, 'linsen-rot': 2,
  magerquark: 4, mais: 5, mandeln: 4.4, mehl: 0.7, mie: 2, milch: 4.8, moehren: 4.7,
  'mozzarella-light': 1, oel: 0, oliven: 0, olivenoel: 0, paprika: 4.2, parmesan: 0, passata: 4,
  penne: 3, pesto: 2, putenbrust: 0, reis: 0.3, rindergulasch: 0, rinderhack: 0,
  'rinderhack-mager': 0, rinderhuefte: 0, rosinen: 59, 'rote-zwiebeln': 4.5, schlagsahne: 3.3,
  schmand: 3.5, 'schwarze-bohnen': 0.5, semmelbroesel: 4, senf: 3, sesam: 0.3, sesamoel: 0,
  skyr: 4, sojasauce: 1, spaghetti: 3, spinat: 0.4, spitzkohl: 3, sriracha: 17, staerke: 0,
  staudensellerie: 1.3, suesskartoffel: 4.2, sweetchili: 45, 'tk-bohnen': 1.5, tomaten: 2.6,
  'tomaten-dose': 3.5, tomatenmark: 12, tortillas: 3, weisskohl: 3.5, zitrone: 2.5, zucchini: 1.7,
  zucker: 100, zuckerschoten: 4, zwiebeln: 4.7,
  // Pauschal: Gewürze (Paprikapulver, Zimt …) und Öl
  gewuerze: 3,
};

// Ballaststoffe in g je 100 g (v36; Trockenware roh, Dosen abgetropft).
export const BALLAST100 = {
  ajvar: 2, 'ananas-dose': 1, aubergine: 2.8, balsamico: 0, bandnudeln: 3, 'bbq-sauce': 1,
  brokkoli: 3, 'bruehe-gemuese': 0, 'bruehe-huhn': 0, 'bruehe-rind': 0, bulgur: 12, butter: 0,
  butterschmalz: 0, cashews: 3.3, champignons: 2, cheddar: 0, couscous: 5, currypaste: 3,
  edamame: 5, eier: 0, erbsen: 5, erdnuesse: 8.5, erdnussbutter: 6, essig: 0, feta: 0,
  frischkaese: 0, fruehlingszwiebeln: 2.6, 'getr-tomaten': 12, gewuerzgurken: 1, gnocchi: 1.5,
  gurke: 0.5, haehnchenbrust: 0, haehnchenkeule: 0, hoernchen: 3, honig: 0, huettenkaese: 0,
  ingwer: 2, joghurt: 0, kakao: 30, kartoffeln: 2, ketchup: 0.5, kichererbsen: 5, kidney: 6,
  kirschtomaten: 1.2, knoblauch: 2, kochsahne: 0, kokosmilch: 0, 'kokosmilch-light': 0,
  kritharaki: 3, lasagne: 3, lauch: 2.3, limette: 2.8, 'linsen-dose': 4, 'linsen-rot': 11,
  magerquark: 0, mais: 3, mandeln: 12, mehl: 4, mie: 3, milch: 0, moehren: 3,
  'mozzarella-light': 0, oel: 0, oliven: 3, olivenoel: 0, paprika: 2, parmesan: 0, passata: 1.2,
  penne: 3, pesto: 1.5, putenbrust: 0, reis: 1.4, rindergulasch: 0, rinderhack: 0,
  'rinderhack-mager': 0, rinderhuefte: 0, rosinen: 4, 'rote-zwiebeln': 1.8, schlagsahne: 0,
  schmand: 0, 'schwarze-bohnen': 7, semmelbroesel: 4, senf: 3, sesam: 12, sesamoel: 0,
  skyr: 0, sojasauce: 0.5, spaghetti: 3, spinat: 2.5, spitzkohl: 2.5, sriracha: 1, staerke: 0.5,
  staudensellerie: 1.6, suesskartoffel: 3, sweetchili: 0.5, 'tk-bohnen': 2, tomaten: 1.2,
  'tomaten-dose': 1, tomatenmark: 4, tortillas: 3, weisskohl: 2.5, zitrone: 2.8, zucchini: 1.1,
  zucker: 0, zuckerschoten: 2.5, zwiebeln: 1.8,
  gewuerze: 20,
};

const r1 = (x) => Math.round(x * 10) / 10;
const fehlt = { Zucker: new Set(), Ballaststoffe: new Set() };

/** Zucker oder Ballaststoffe im Topf: Gramm × Wert je 100 g, nur Zutaten mit Kohlenhydraten. */
function schaetzen(r, je100, art) {
  let g = 0;
  for (const it of r.items) {
    if (it.opt) continue;
    const kh = (it.pro100 || daten.naehrwerte[it.k]?.pro100 || {}).kh;
    if (!(kh > 0)) continue;
    if (!(it.k in je100)) { fehlt[art].add(it.k); continue; }
    g += (it.g || 0) * je100[it.k] / 100;
  }
  for (const p of r.pauschal || []) {
    if (!(p.pro100?.kh > 0)) continue;
    if (!(p.nk in je100)) { fehlt[art].add(p.nk); continue; }
    g += p.g * je100[p.nk] / 100;
  }
  return r1(g);
}

/*
 * Boxenstopp verteilt mit seinem Rechner (Topf wiegen, „Mit Essen“, je Box
 * die Menge auf der Waage). Den hat Mahlzeit nicht: Diese Schritte fallen
 * weg, das Verteilen heißt schlicht „gleichmäßig auf 8 Boxen“.
 */
const RECHNER = /im Rechner|aus dem Rechner/;
const VERTEILEN = 'Gleichmäßig auf 8 Boxen verteilen – wer es genau will: Topf mit Essen wiegen, das Leergewicht abziehen und durch 8 teilen';
const ohneRechner = (liste) => {
  const raus = [];
  for (const d of liste) {
    if (/Boxen nacheinander auf die Waage/.test(d)) { raus.push(VERTEILEN); continue; }
    if (RECHNER.test(d)) continue;
    raus.push(d.replace(/ – die Waage kontrolliert$/, ''));
  }
  return raus;
};

const zeile = (it) => `${it.a} ${it.n}${it.opt ? ' (nach Wunsch)' : ''}`.replace(/\s+/g, ' ').trim();
const schritt = (s, items) => {
  const d = platzhalter(s.d, items).replace(/\s+/g, ' ').trim();
  return s.liste?.length ? `${d} ${s.liste.map((x) => platzhalter(x, items)).join(', ')}` : d;
};

const rezepte = daten.rezepte.map((r) => {
  const [kcal, ei, kh, f] = r.total;
  return {
    id: r.id,
    n: r.name,
    kurz: r.short || r.name,
    text: r.desc || '',
    art: r.protein || '',
    basis: r.base || '',
    min: r.zeit?.gesamt || r.time || 0,
    kuehl: r.fridge || '',
    tk: r.freeze || '',
    topf: { kcal: Math.round(kcal), ei: r1(ei), kh: r1(kh), f: r1(f), zu: schaetzen(r, ZUCKER100, 'Zucker'), ba: schaetzen(r, BALLAST100, 'Ballaststoffe') },
    boxen: 8,
    zutaten: r.items.map(zeile),
    // v31: für die Einkaufsliste – nur, was Boxenstopp auch auf die Liste setzt
    // (einkaufsZutaten: mit Menge, nicht aus dem Vorrat, nicht nach Wunsch),
    // mit der Abteilung aus Boxenstopps Katalog.
    einkauf: r.items.filter((it) => it.k && typeof it.q === 'number' && !it.pantry && !it.opt && !it.da).map((it) => ({
      k: it.k, n: daten.katalog[it.k]?.n || it.n, q: it.q, u: it.u, c: daten.katalog[it.k]?.c || 'sonstiges', ...(it.h ? { h: it.h } : {}),
    })),
    vorrat: r.items.filter((it) => it.pantry).map((it) => it.n),
    gewuerze: (r.spices || []).map((s) => `${s.a} ${s.n}`.replace(/\s+/g, ' ').trim()),
    schritte: (r.ablauf || []).map((a) => ({ t: a.t, s: ohneRechner(a.schritte.map((s) => schritt(s, r.items))) })),
    tipps: r.tips || [],
    bild: String(r.bild || '').replace(/^bilder\/rezepte\//, ''),
  };
});

for (const [art, keys] of Object.entries(fehlt)) {
  if (!keys.size) continue;
  console.error(`${art} je 100 g fehlt für: ${[...keys].join(', ')} – in ${art === 'Zucker' ? 'ZUCKER100' : 'BALLAST100'} nachtragen.`);
  process.exitCode = 1;
}
if (process.exitCode) process.exit(1);
const ohneAbt = rezepte.flatMap((r) => r.einkauf.filter((z) => z.c === 'sonstiges').map((z) => z.k));
if (ohneAbt.length) console.error(`Hinweis – ohne Abteilung im Katalog (stehen unter „Sonstiges“): ${[...new Set(ohneAbt)].join(', ')}`);
const offen = rezepte.filter((r) => /\{[a-z0-9_.-]+\}|Rechner/i.test(JSON.stringify(r.schritte)));
if (offen.length) {
  console.error(`Platzhalter nicht eingesetzt in: ${offen.map((r) => r.id).join(', ')}`);
  process.exit(1);
}

const kopf = `/*
 * Erzeugt von mahlzeit/tools/boxenstopp-rezepte.mjs aus Boxenstopp
 * (daten/rezepte.json, Fassung ${daten.version ?? '?'}) – nicht von Hand ändern.
 * Werte für den ganzen Topf (${rezepte[0]?.boxen ?? 8} Boxen bei Boxenstopp); Zucker und Ballaststoffe geschätzt.
 */
`;
writeFileSync(ziel, `${kopf}export const VORKOCHEN = ${JSON.stringify(rezepte)};\n`);
console.log(`${rezepte.length} Rezepte → ${ziel}`);

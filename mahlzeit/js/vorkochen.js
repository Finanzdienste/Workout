/*
 * Vorkochen (v30): die 50 Rezepte aus Boxenstopp als Vorschläge.
 *
 * Tobi: „Können ja auch unsere ganzen Rezepte aus der Boxenstopp app bei ihm
 * als Vorschläge machen, natürlich mit seinen Zielen usw“.
 *
 * Die Rezepte kommen fertig aus vorkochen-daten.js (erzeugt aus Boxenstopp,
 * tools/boxenstopp-rezepte.mjs) – ein Topf für 8 Boxen, wie bei Boxenstopp.
 * Hier werden sie zu Sachen zum Eintragen (1 Box) und nach seinen Zielen
 * sortiert: Was heute noch in sein Kalorienziel und sein Zuckerziel passt,
 * kommt zuerst, dann weniger Zucker, dann mehr Eiweiß. Ohne Ziel zählen nur
 * Zucker und Eiweiß.
 *
 * Ohne DOM, damit es in Node geprüft werden kann (tests/test-mz-vorkochen.mjs).
 */
import { VORKOCHEN } from './vorkochen-daten.js';
import { summe, zuckerZiel } from './rechnen.js';

export { VORKOCHEN };

/** Die Bilder liegen bei Boxenstopp – gleicher Ursprung (finanzdienste.github.io). */
export const BILD_BASIS = '/Boxenstopp/bilder/rezepte/';

export const ARTEN = ['Hähnchen', 'Rind', 'Pute'];

const box = (x, n) => Math.round(x / n);

/** Ein Rezept als Sache zum Eintragen – Werte für 1 Box. */
function alsSache(r) {
  const n = r.boxen || 8;
  return {
    id: `vk-${r.id}`,
    n: r.n,
    p: `1 Box (Topf für ${n})`,
    kcal: box(r.topf.kcal, n),
    kh: box(r.topf.kh, n),
    ei: box(r.topf.ei, n),
    zu: box(r.topf.zu, n),
    fe: box(r.topf.f || 0, n),
    ba: box(r.topf.ba || 0, n),
    k: 'vorkochen',
    s: `vorkochen meal prep boxenstopp box ${r.kurz} ${r.art} ${r.basis}`.toLowerCase(),
    t: '',
    vk: r,
  };
}

export const VK_SACHEN = VORKOCHEN.map(alsSache);
export const VK_NACH_ID = new Map(VK_SACHEN.map((l) => [l.id, l]));

/** Was heute noch frei ist: kcal (null ohne Ziel) und Zucker (null ohne Zuckerziel). */
export function frei(stand, tag) {
  const s = summe(stand.tage?.[tag] || []);
  const zz = zuckerZiel(stand);
  return {
    kcal: stand.ziel ? stand.ziel - s.kcal : null,
    zu: zz ? zz - s.zu : null,
  };
}

/** Passt eine Box heute noch? { kcal: true|false|null, zu: true|false|null } */
export function passt(l, f) {
  return {
    kcal: f.kcal === null ? null : l.kcal <= f.kcal,
    zu: f.zu === null ? null : l.zu <= f.zu,
  };
}

const gut = (p) => p.kcal !== false && p.zu !== false;

/**
 * Nach seinen Zielen sortiert: erst, was heute passt, dann weniger Zucker,
 * dann mehr Eiweiß, dann weniger kcal. `art` filtert nach Fleisch.
 */
export function vorschlaege(stand, tag, { art = null } = {}) {
  const f = frei(stand, tag);
  return VK_SACHEN
    .filter((l) => !art || l.vk.art === art)
    .map((l) => ({ l, p: passt(l, f) }))
    .sort((a, b) => (gut(b.p) - gut(a.p)) || (a.l.zu - b.l.zu) || (b.l.ei - a.l.ei) || (a.l.kcal - b.l.kcal))
    .map((x) => x.l);
}

/**
 * Drei Ideen für die Startseite: aus den passenden die mit wenig Zucker,
 * jeden Tag andere (nach dem Datum gedreht), damit nicht immer dasselbe steht.
 */
export function ideen(stand, tag, n = 3) {
  const f = frei(stand, tag);
  const liste = vorschlaege(stand, tag);
  const passend = liste.filter((l) => gut(passt(l, f)));
  const pool = (passend.length >= n ? passend : liste).slice(0, 15);
  const d = Math.floor(Date.parse(`${tag}T12:00:00Z`) / 864e5);
  const start = ((d * n) % pool.length + pool.length) % pool.length;
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[(start + i) % pool.length]);
}

/** Ein Satz, wie eine Box zu seinen Zielen heute passt – nur Zahlen, kein Urteil. */
export function heuteText(l, f, m = 1) {
  const kcal = Math.round(l.kcal * m);
  const zu = Math.round(l.zu * m);
  const teile = [];
  if (f.kcal !== null) {
    const rest = Math.round(f.kcal - kcal);
    teile.push(rest >= 0 ? `danach noch ${rest.toLocaleString('de-DE')} kcal frei` : `${(-rest).toLocaleString('de-DE')} kcal über deinem Tagesziel`);
  }
  if (f.zu !== null) {
    const rest = Math.round(f.zu - zu);
    teile.push(rest >= 0 ? `${rest} g Zucker frei` : `${-rest} g über deinem Zuckerziel`);
  }
  return teile.length ? `Heute: ${teile.join(', ')}.` : '';
}

/** Dauer lesbar: 115 → „1 Std. 55 Min.“ */
export function dauer(min) {
  if (!(min > 0)) return '';
  const h = Math.floor(min / 60);
  const r = min % 60;
  return h ? `${h} Std.${r ? ` ${r} Min.` : ''}` : `${r} Min.`;
}

/*
 * Vorschlag für Frühstück und Mittag (v34). Tobi, 12.12.2026: „Er soll mal zb
 * zum Frühstück einfach Sone bowl essen wie ich sie ess und zum Mittag einfach
 * chicken mit Gemüse“ – „Du weißt was in meiner bowl ist. Das hab ich in der
 * Boxenstopp app besprochen“. Die Bowl ist Boxenstopps „Frühstück für 7 Tage“
 * (rezepte.json, extras.fruehstueck); Mengen für 7 Tage wie dort.
 */
export const FRUEHSTUECK = {
  id: 'fruehstueck',
  kurz: 'Frühstück',
  sache: 'tobi_bowl',
  einkauf: [
    { k: 'skyr', n: 'Skyr natur', q: 987, u: 'g', c: 'kuehl', h: '7 × 141 g' },
    { k: 'haferflocken', n: 'Haferflocken', q: 189, u: 'g', c: 'trocken', h: '7 × 27 g' },
    { k: 'erdnuss-crunch', n: 'Erdnussbutter crunchy', q: 175, u: 'g', c: 'vorrat', h: '7 × 25 g' },
    { k: 'aepfel', n: 'Äpfel', q: 875, u: 'g', c: 'obst', h: '7 × 125 g' },
    { k: 'whey-vanille', n: 'Whey Vanille', q: 63, u: 'g', c: 'vorrat', h: '7 × 9 g' },
  ],
};

/** Hähnchen mit viel Gemüse und wenig Zucker – zwei davon je Tag, reihum. */
export const MITTAG = ['zitronen-couscous', 'suesskartoffel-blech', 'haehnchen-eintopf', 'schaschlik'];

export function mittagFuer(tag) {
  const d = Math.round(Date.parse(`${tag}T12:00:00Z`) / 864e5);
  return [MITTAG[d % MITTAG.length], MITTAG[(d + 1) % MITTAG.length]];
}

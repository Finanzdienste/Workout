/*
 * Die Einkaufsliste (v31) – wie in Boxenstopp, der App von Tobi und Amy.
 *
 * Tobi, 5.12.2026: „Lass noch ne einkaufslisten Funktion ergänzen so wie in
 * der app von Amy und mir“.
 *
 * Übernommen aus Boxenstopp (js/liste.js, js/bereiche.js, js/format.js):
 *   - Bereiche in Einkaufsreihenfolge: Frisches → Tierisches (erst Fleisch,
 *     dann Milchprodukte) → Trockenes (auch Konserven und TK) → Gewürze →
 *     Extras (Haushalt) → Sonstiges.
 *   - Eigene Einträge eintippen; die Abteilung rät die App aus dem Namen
 *     (dieselben Stichwörter wie Boxenstopp). „2 kg Kartoffeln“ wird zu
 *     Kartoffeln mit der Menge 2 kg.
 *   - Die Zutaten eines Vorkochen-Rezepts mit einem Tipp auf die Liste –
 *     gleiche Zutaten aus mehreren Rezepten stehen in einer Zeile und werden
 *     addiert (Zwiebeln 300 g + 200 g = 500 g), mit Herkunft. Was Boxenstopp
 *     als Vorrat führt (Öl, Butter, Brühe), kommt nicht drauf.
 *   - Abhaken, Erledigtes weg, löschen mit Rückgängig, eine Zeile in einen
 *     anderen Bereich verschieben (gemerkt für das nächste Mal), die Liste als
 *     Text teilen.
 * Nicht übernommen: was zwei Handys brauchen (gemeinsame Liste, Push),
 * Angebote, Preise und der gelernte Weg durch den Laden.
 *
 * Alles liegt in stand.einkauf auf dem Handy – die Liste geht ohne Netz und
 * geht an niemanden. Ohne DOM, damit tests/test-mz-einkauf.mjs sie in Node
 * prüft.
 */

export const BEREICHE = [
  { id: 'frisch', name: 'Frisches', z: '🥦', hinweis: 'Obst & Gemüse', teile: ['obst'] },
  { id: 'tierisch', name: 'Tierisches', z: '🥩', hinweis: 'erst Fleisch, dann Milchprodukte', teile: ['fleisch', 'kuehl'] },
  { id: 'trocken', name: 'Trockenes', z: '🥫', hinweis: 'auch Konserven und TK', teile: ['trocken', 'konserven', 'vorrat', 'tk'] },
  { id: 'gewuerze', name: 'Gewürze', z: '🧂', hinweis: '', teile: ['gewuerz'] },
  { id: 'extras', name: 'Extras', z: '🧻', hinweis: 'Haushalt', teile: ['haushalt'] },
  { id: 'sonstiges', name: 'Sonstiges', z: '🛒', hinweis: '', teile: ['sonstiges'] },
];

/** Wohin man eine Zeile verschieben kann – die feineren Abteilungen von Boxenstopp. */
export const ABTEILUNGEN = [
  { id: 'obst', n: 'Obst & Gemüse' },
  { id: 'fleisch', n: 'Fleisch' },
  { id: 'kuehl', n: 'Kühlregal' },
  { id: 'trocken', n: 'Brot, Nudeln, Reis' },
  { id: 'konserven', n: 'Konserven' },
  { id: 'vorrat', n: 'Öl, Saucen, Vorrat' },
  { id: 'tk', n: 'Tiefkühl' },
  { id: 'gewuerz', n: 'Gewürze' },
  { id: 'haushalt', n: 'Haushalt' },
  { id: 'sonstiges', n: 'Sonstiges' },
];
const ABT_IDS = ABTEILUNGEN.map((a) => a.id);

const PLATZ = {};
BEREICHE.forEach((b, i) => b.teile.forEach((t, j) => { PLATZ[t] = [i, j]; }));

export const MAX_EINTRAEGE = 300;

export const leer = () => ({ items: {}, abt: {} });

/** „Chicken Nuggets“ → „n:chicken-nuggets“ (wie Boxenstopp). */
export const nameSchluessel = (name) => `n:${String(name || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)}`;

/*
 * Abteilung für einen selbst eingetippten Eintrag – die Stichwörter aus
 * Boxenstopp (js/format.js), in dieser Reihenfolge, weil „Kokosmilch“ sonst
 * bei der Milch landet und „Zahnpasta“ bei den Nudeln.
 */
const STICHWORT = [
  ['haushalt', ['zahn', 'shampoo', 'duschgel', 'klopapier', 'toilettenpapier', 'spülmittel', 'waschmittel', 'müllbeutel', 'küchenrolle', 'alufolie', 'backpapier', 'frischhaltefolie', 'gefrierbeutel', 'deo', 'seife', 'batterie', 'boxen', 'döschen', 'spieß', 'spiess', 'schaschlik', 'schwamm', 'servietten', 'kerze', 'grillkohle', 'anzünder', 'zahnstocher', 'tüten', 'bürste', 'reiniger', 'putzmittel', 'lappen', 'taschentücher', 'feuchttücher', 'weichspüler', 'spültabs', 'tabs']],
  ['tk', ['tk', 'tiefkühl', 'eis', 'pommes', 'pizza']],
  ['gewuerz', ['salz', 'pfeffer', 'gewürz', 'paprikapulver', 'zimt', 'kümmel', 'oregano', 'thymian', 'rosmarin', 'majoran', 'kurkuma', 'muskat', 'cayenne', 'lorbeer', 'brühe', 'garam', 'chiliflocken', 'chilipulver', 'currypulver', 'vanillezucker', 'süßstoff']],
  ['vorrat', ['öl', 'essig', 'zucker', 'honig', 'sauce', 'soße', 'senf', 'ketchup', 'mayo', 'kaffee', 'tee', 'kakao', 'backpulver', 'hefe', 'stärke', 'dressing', 'sirup']],
  ['fleisch', ['hähnchen', 'huhn', 'hühnchen', 'pute', 'rind', 'hack', 'schwein', 'steak', 'schnitzel', 'wurst', 'würstchen', 'schinken', 'speck', 'salami', 'chicken', 'fleisch', 'lamm', 'filet', 'nugg', 'frikadelle', 'bulette', 'cevapcici', 'gyros', 'döner', 'bacon', 'chorizo', 'aufschnitt']],
  ['konserven', ['dose', 'bohnen', 'mais', 'passata', 'tomatenmark', 'kokosmilch', 'kichererbsen', 'linsen', 'pesto', 'ajvar', 'erdnussbutter', 'marmelade', 'konfitüre', 'nutella']],
  ['kuehl', ['milch', 'joghurt', 'quark', 'skyr', 'käse', 'sahne', 'butter', 'ei', 'frischkäse', 'mozzarella', 'feta', 'schmand', 'tofu', 'hummus', 'margarine']],
  ['obst', ['apfel', 'äpfel', 'banane', 'melone', 'beere', 'traube', 'birne', 'orange', 'mandarine', 'zitrone', 'limette', 'salat', 'gurke', 'tomate', 'paprika', 'zwiebel', 'knoblauch', 'kartoffel', 'möhre', 'karotte', 'brokkoli', 'zucchini', 'pilz', 'champignon', 'spinat', 'kräuter', 'avocado', 'ingwer', 'lauch', 'kohl', 'kiwi', 'mango', 'ananas', 'obst', 'gemüse', 'rucola', 'petersilie', 'basilikum', 'koriander']],
  ['trocken', ['reis', 'nudel', 'pasta', 'spaghetti', 'penne', 'gnocchi', 'mehl', 'hafer', 'müsli', 'cornflakes', 'brot', 'toast', 'wrap', 'tortilla', 'nüsse', 'mandeln', 'crunch', 'chips', 'whey', 'protein', 'crouton', 'cracker', 'zwieback', 'knäcke', 'brötchen']],
];

export function abteilungRaten(text) {
  const woerter = String(text).toLowerCase().trim().split(/[^\p{L}]+/u).filter(Boolean);
  for (const [abt, liste] of STICHWORT) {
    for (const wort of liste) {
      for (const w of woerter) {
        const treffer = wort.length <= 3
          ? (w === wort || ((wort === 'öl' || wort === 'tee') && w.endsWith(wort)) || (wort === 'ei' && w === 'eier'))
          : w.includes(wort);
        if (treffer) return abt;
      }
    }
  }
  return 'sonstiges';
}

/** Abteilung einer Zeile: Verschobenes zuerst (nach Schlüssel, dann Name), dann was sie mitbrachte. */
export const abteilungVon = (einkauf, k, d) => einkauf.abt?.[k] || einkauf.abt?.[nameSchluessel(d?.n)] || d?.c || 'sonstiges';

/** Der Bereich, in dem eine Abteilung steht. */
export const bereichVon = (c) => BEREICHE[(PLATZ[c] || PLATZ.sonstiges)[0]];

// --- Mengen ------------------------------------------------------------------

const nf = (n, stellen = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: stellen });
const bruch = (n) => {
  const ganz = Math.floor(n + 1e-9);
  const rest = n - ganz;
  if (rest < 0.02) return String(ganz);
  if (Math.abs(rest - 0.5) < 0.02) return `${ganz || ''}½`;
  if (Math.abs(rest - 0.25) < 0.02) return `${ganz || ''}¼`;
  if (Math.abs(rest - 0.75) < 0.02) return `${ganz || ''}¾`;
  return nf(n);
};
const stueck = (ein, mehr) => (n) => `${bruch(n)} ${n <= 1 + 1e-9 ? ein : mehr}`;
const EINHEIT = {
  g: (n) => (n >= 1000 ? `${nf(n / 1000, 3)} kg` : `${nf(Math.round(n), 0)} g`),
  ml: (n) => (n >= 1000 ? `${nf(n / 1000, 3)} l` : `${nf(Math.round(n), 0)} ml`),
  Stk: (n) => `${bruch(n)} Stk.`,
  Dose: stueck('Dose', 'Dosen'),
  Glas: stueck('Glas', 'Gläser'),
  Bund: stueck('Bund', 'Bund'),
  Zehe: stueck('Zehe', 'Zehen'),
  Stange: stueck('Stange', 'Stangen'),
  Pck: stueck('Packung', 'Packungen'),
};

/** 1275, 'g' → „1,275 kg“; 2, 'Dose' → „2 Dosen“. */
export const menge = (q, u) => (EINHEIT[u] ? EINHEIT[u](q) : `${nf(q)} ${u}`);

/** Grobe Stückzahl zu Grammangaben, damit man im Laden nicht rechnen muss (aus Boxenstopp). */
const STUECK = {
  zwiebeln: ['g', 100, 'Stück', 'Stück'],
  'rote-zwiebeln': ['g', 100, 'Stück', 'Stück'],
  moehren: ['g', 100, 'Stück', 'Stück'],
  tomaten: ['g', 100, 'Stück', 'Stück'],
  knoblauch: ['Zehe', 10, 'Knolle', 'Knollen'],
};

/** Je Einheit zusammengezählt: { g: 500, Dose: 2 }. */
export function summen(d) {
  const s = {};
  for (const t of Object.values(d?.teile || {})) {
    if (Number.isFinite(t?.q) && t.u) s[t.u] = (s[t.u] || 0) + t.q;
  }
  return s;
}

/** Menge und grobe Stückzahl einer Zeile: ['300 g', ' (≈ 3 Stück)'], ['2 Dosen', ''], ['6 Stk', '']. */
export function mengeTeile(k, d) {
  const s = summen(d);
  const teile = Object.entries(s).map(([u, q]) => menge(q, u));
  if (d?.menge) teile.push(d.menge);
  const a = STUECK[k];
  let ca = '';
  if (a && s[a[0]]) {
    const n = a[0] === 'Zehe' ? Math.ceil(s[a[0]] / a[1]) : Math.max(1, Math.round(s[a[0]] / a[1]));
    ca = ` (≈ ${n} ${n === 1 ? a[2] : a[3]})`;
  }
  return [teile.join(' + '), ca];
}

/** Was in der Zeile als Menge steht: „500 g (≈ 5 Stück)“, „2 Dosen“, „6 Stk“. */
export const mengeText = (k, d) => mengeTeile(k, d).join('');

/** Woher die Zeile kommt: „Chili con Carne 300 g · Butter Chicken 200 g“ – bei einem Rezept nur sein Name. */
export function herkunftText(d, rezeptName) {
  const teile = Object.entries(d?.teile || {});
  if (!teile.length) return '';
  if (teile.length === 1 && !d.menge) {
    const [rid, t] = teile[0];
    return `${rezeptName(rid)}${t.h ? ` · ${t.h}` : ''}`;
  }
  return [...teile.map(([rid, t]) => `${rezeptName(rid)} ${menge(t.q, t.u)}`), ...(d.menge ? [`dazu ${d.menge}`] : [])].join(' · ');
}

// --- Eintippen -----------------------------------------------------------------

const EINHEIT_WORT = /^(\d+(?:[.,]\d+)?|½|¼|¾)\s*(kg|g|gr|l|ml|stk\.?|stück|x|pck\.?|packung(?:en)?|pkg|dose(?:n)?|becher|flasche(?:n)?|glas|gläser|bund|beutel|netz|tüte(?:n)?|kiste(?:n)?|rolle(?:n)?)?\s+(.+)$/i;

/** „2 kg Kartoffeln“ → { n: 'Kartoffeln', menge: '2 kg' }; „Bananen“ → { n: 'Bananen', menge: '' }. */
export function eingabeLesen(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const m = EINHEIT_WORT.exec(t);
  if (!m || !m[3].trim()) return { n: t, menge: '' };
  const zahl = m[1];
  const einheit = m[2] ? (/^stück$/i.test(m[2]) ? 'Stk' : m[2]) : '';
  return { n: m[3].trim(), menge: einheit ? `${zahl} ${einheit}` : `${zahl} Stk` };
}

const erster = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Einen eigenen Eintrag dazu. Gibt zurück, was passiert ist:
 * 'neu', 'schon' (steht offen drauf – die Menge wird übernommen, wenn eine
 * dabei war), 'wieder' (war abgehakt, ist wieder offen) oder 'leer'.
 */
export function dazu(einkauf, text) {
  const { n, menge: m } = eingabeLesen(text);
  if (!n) return { was: 'leer' };
  const k = nameSchluessel(n);
  if (k === 'n:') return { was: 'leer' };
  const da = einkauf.items[k];
  if (da && !da.fertig) {
    if (m) da.menge = m;
    return { was: 'schon', k };
  }
  if (da) {
    da.fertig = false;
    da.menge = m;
    da.teile = {};
    da.at = Date.now();
    return { was: 'wieder', k };
  }
  if (Object.keys(einkauf.items).length >= MAX_EINTRAEGE) return { was: 'voll' };
  einkauf.items[k] = { n: erster(n), c: abteilungRaten(n), eigen: true, menge: m, teile: {}, fertig: false, at: Date.now() };
  return { was: 'neu', k };
}

/** Die Zutaten eines Rezepts (vorkochen-daten.js, `einkauf`) auf die Liste. */
export function rezeptDrauf(einkauf, r) {
  for (const z of r.einkauf || []) {
    let d = einkauf.items[z.k];
    if (d?.fertig) {
      // Schon gekauft (abgehakt): die Zeile fängt mit diesem Rezept neu an.
      d.fertig = false;
      d.teile = {};
      d.menge = '';
      d.at = Date.now();
    }
    if (!d) {
      d = { n: z.n, c: z.c, menge: '', teile: {}, fertig: false, at: Date.now() };
      einkauf.items[z.k] = d;
    }
    d.teile[r.id] = { q: z.q, u: z.u, ...(z.h ? { h: z.h } : {}) };
  }
}

/** Ein Rezept wieder von der Liste: seine Teile raus, leere Zeilen weg. Abgehaktes bleibt. */
export function rezeptRunter(einkauf, rid) {
  for (const [k, d] of Object.entries(einkauf.items)) {
    if (!d.teile?.[rid] || d.fertig) continue;
    delete d.teile[rid];
    if (!Object.keys(d.teile).length && !d.eigen && !d.menge) delete einkauf.items[k];
  }
}

/** Welche Rezepte gerade (offen) auf der Liste stehen – Kennungen in der Reihenfolge, in der sie kamen. */
export function rezepteDrauf(einkauf) {
  const ids = new Set();
  Object.values(einkauf.items)
    .filter((d) => !d.fertig)
    .sort((a, b) => (a.at || 0) - (b.at || 0))
    .forEach((d) => Object.keys(d.teile || {}).forEach((rid) => ids.add(rid)));
  return [...ids];
}

export function haken(einkauf, k, fertig) {
  const d = einkauf.items[k];
  if (!d) return;
  d.fertig = fertig;
  d.at = Date.now();
}

export function verschieben(einkauf, k, c) {
  const d = einkauf.items[k];
  if (!d || !ABT_IDS.includes(c)) return;
  // Gemerkt nach Schlüssel und Name – gilt auch, wenn es wieder auf die Liste kommt.
  einkauf.abt[k] = c;
  einkauf.abt[nameSchluessel(d.n)] = c;
  const alle = Object.entries(einkauf.abt);
  if (alle.length > 400) einkauf.abt = Object.fromEntries(alle.slice(-400));
}

export const offen = (einkauf) => Object.entries(einkauf.items).filter(([, d]) => !d.fertig);
export const imWagen = (einkauf) => Object.entries(einkauf.items).filter(([, d]) => d.fertig).sort(([, a], [, b]) => (b.at || 0) - (a.at || 0));

/**
 * Die offenen Zeilen nach Bereichen, in Einkaufsreihenfolge:
 * [{ bereich, eintraege: [[k, d], …] }, …] – leere Bereiche fehlen.
 */
export function nachBereichen(einkauf) {
  const platz = (k, d) => PLATZ[abteilungVon(einkauf, k, d)] || PLATZ.sonstiges;
  const gruppen = BEREICHE.map((bereich) => ({ bereich, eintraege: [] }));
  for (const [k, d] of offen(einkauf)) gruppen[platz(k, d)[0]].eintraege.push([k, d]);
  for (const g of gruppen) {
    g.eintraege.sort(([ka, a], [kb, b]) => (platz(ka, a)[1] - platz(kb, b)[1]) || String(a.n).localeCompare(String(b.n), 'de'));
  }
  return gruppen.filter((g) => g.eintraege.length);
}

/** Alles Offene als Text, Bereich für Bereich – zum Teilen per WhatsApp. */
export function alsText(einkauf) {
  const gruppen = nachBereichen(einkauf);
  if (!gruppen.length) return '';
  return ['Einkaufsliste', ...gruppen.map((g) => `\n${g.bereich.name}:\n${g.eintraege.map(([k, d]) => {
    const [m, ca] = mengeTeile(k, d);
    return `- ${m ? `${m} ` : ''}${d.n}${ca}`;
  }).join('\n')}`)].join('\n');
}

// --- Laden und prüfen ------------------------------------------------------------

const SCHLUESSEL_FORM = /^[a-z0-9:_-]{1,70}$/;
const text = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** Was aus dem Speicher (oder einer Sicherung) kommt, auf das bekannte Format bringen. */
export function einkaufOrdnen(roh) {
  const e = leer();
  if (!roh || typeof roh !== 'object') return e;
  if (roh.items && typeof roh.items === 'object') {
    for (const [k, d] of Object.entries(roh.items).slice(0, MAX_EINTRAEGE)) {
      if (!SCHLUESSEL_FORM.test(k) || !d || typeof d !== 'object') continue;
      const n = text(d.n, 80);
      if (!n) continue;
      const teile = {};
      if (d.teile && typeof d.teile === 'object') {
        for (const [rid, t] of Object.entries(d.teile)) {
          if (SCHLUESSEL_FORM.test(rid) && t && Number.isFinite(t.q) && t.q > 0 && typeof t.u === 'string' && t.u.length <= 10) {
            teile[rid] = { q: t.q, u: t.u, ...(text(t.h, 60) ? { h: text(t.h, 60) } : {}) };
          }
        }
      }
      e.items[k] = {
        n,
        c: ABT_IDS.includes(d.c) ? d.c : 'sonstiges',
        ...(d.eigen === true ? { eigen: true } : {}),
        menge: text(d.menge, 30),
        teile,
        fertig: d.fertig === true,
        at: Number.isFinite(d.at) ? d.at : 0,
      };
    }
  }
  if (roh.abt && typeof roh.abt === 'object') {
    e.abt = Object.fromEntries(Object.entries(roh.abt).filter(([k, c]) => SCHLUESSEL_FORM.test(k) && ABT_IDS.includes(c)).slice(-400));
  }
  return e;
}

/*
 * Aufgabe der Woche (v38): die Hausaufgaben aus Uwes Ernährungsberatung vom
 * 14.12.2026, Schritt für Schritt – eine Aufgabe je Woche. Uwe hat die Mail
 * mit den Aufgaben an Tobi weitergeleitet; Tobi, 14.12.2026: „Schau mal in
 * meine Mails, hab grad ne Mail von Uwe weitergeleitet“.
 *
 * Zu jeder Aufgabe zeigt die App, was in seinen Einträgen dazu steht – ohne
 * zu bewerten: größte Portionen, Eiweiß je Hauptmahlzeit, welche
 * Hauptmahlzeiten eingetragen sind, wie oft Sport war. Beim Tellerprinzip
 * hakt er selbst ab, welcher Teller heute danach aussah.
 *
 * Ohne DOM, damit es in Node geprüft werden kann (tests/test-mz-aufgaben.mjs).
 */
import { abstand, plusTage, kcalVon, eiVon } from './rechnen.js';

/** Der Tag der Beratung – Woche 1 beginnt hier. */
export const START = '2026-12-14';

export const AUFGABEN = [
  {
    id: 'portion',
    titel: 'Portionsgrößen reflektieren',
    text: 'Schau bei jeder Mahlzeit kurz hin: Wie viel liegt auf dem Teller – und hätte weniger gereicht? Als Maß hast du deine Hand dabei.',
    tipps: ['Beilage (Nudeln, Reis, Kartoffeln): etwa eine Faust', 'Fleisch oder Fisch: etwa eine Handfläche', 'Gemüse: so viel wie in zwei Hände passt', 'Fett (Butter, Öl, Käse): etwa ein Daumen'],
  },
  {
    id: 'teller',
    titel: 'Tellerprinzip am eigenen Teller',
    text: 'Nimm deinen eigenen Teller: die Hälfte Gemüse, ein Viertel Eiweiß, ein Viertel Beilage. Hak ab, welcher Teller heute so aussah.',
    tipps: ['½ Gemüse oder Salat', '¼ Eiweiß: Fleisch, Fisch, Eier, Quark, Hülsenfrüchte', '¼ Beilage, am besten Vollkorn'],
  },
  {
    id: 'eiweiss',
    titel: 'Genug Eiweiß in der Mahlzeit?',
    text: 'Welche Eiweißquelle ist in deinem Frühstück, Mittag und Abendessen? Unten steht, was du eingetragen hast.',
    tipps: ['Skyr, Magerquark, Hüttenkäse', 'Eier', 'Hähnchen, Pute, mageres Rind, Fisch', 'Linsen, Kichererbsen, Bohnen', 'Käse in Maßen'],
  },
  {
    id: 'baukasten',
    titel: 'Baukästen: Frühstück, Mittag, Abendessen',
    text: 'Bau dir für jede Hauptmahlzeit ein paar Varianten aus vier Bausteinen – dann musst du nicht jeden Tag neu überlegen.',
    tipps: ['1. Eiweiß (Skyr, Eier, Hähnchen …)', '2. Beilage, am besten Vollkorn (Haferflocken, Vollkornbrot, Reis …)', '3. Gemüse oder Obst', '4. ein wenig Fett (Nüsse, Öl, Käse)'],
    beispiele: [
      ['Frühstück', 'Skyr + Haferflocken + Apfel + Erdnussbutter (Tobis Bowl)'],
      ['Mittag', 'Hähnchen + Reis + Brokkoli und Paprika (Vorkochen)'],
      ['Abend', 'Eier + Vollkornbrot + Gurke und Tomate + etwas Käse'],
    ],
  },
  {
    id: 'bewegung',
    titel: 'Weiter so mit der Bewegung',
    text: 'Den Plan Schritt für Schritt umsetzen: täglich ein paar Minuten Beweglichkeit, zwei-, dreimal die Woche Kraft – und viel gehen.',
    tipps: ['Unter „Sport“ steht, was heute dran ist', 'Kleine Schritte zählen: lieber 10 Minuten jeden Tag als einmal lang'],
  },
  {
    id: 'regelmaessig',
    titel: 'Regelmäßige Hauptmahlzeiten',
    text: 'Frühstück, Mittag und Abendessen, mit 4 bis 5 Stunden Abstand – zum Beispiel 7, 12 und 17 Uhr. Dazwischen möglichst nichts.',
    tipps: ['Feste Zeiten helfen, nicht zwischendurch zu naschen', 'Lieber eine richtige Mahlzeit als drei Kleinigkeiten'],
  },
];

/** Die wievielte Woche (0 = die erste); vor dem Start 0, nach der letzten die letzte. */
export function woche(heute) {
  const w = Math.floor(abstand(START, heute) / 7);
  return Math.max(0, Math.min(AUFGABEN.length - 1, w));
}

/** Alle sechs Wochen vorbei? */
export const fertig = (heute) => abstand(START, heute) >= AUFGABEN.length * 7;

/** Die Tage der Woche w (Montag bis Sonntag), höchstens bis heute. */
export function tageDerWoche(w, heute) {
  const anfang = plusTage(START, w * 7);
  return Array.from({ length: 7 }, (_, i) => plusTage(anfang, i)).filter((t) => t <= heute);
}

const letzteTage = (heute, n = 7) => Array.from({ length: n }, (_, i) => plusTage(heute, i - n + 1));

/** Aufgabe 1: die größten Portionen der letzten sieben Tage (nach kcal). */
export function groesstePortionen(stand, heute, n = 3) {
  return letzteTage(heute)
    .flatMap((tag) => (stand.tage[tag] || []).map((e) => ({ tag, n: e.n, p: e.p || '', m: e.m || 1, kcal: kcalVon(e) })))
    .filter((e) => e.kcal > 0)
    .sort((a, b) => b.kcal - a.kcal)
    .slice(0, n);
}

export const HAUPT = [['morgens', 'Frühstück'], ['mittags', 'Mittag'], ['abends', 'Abendessen']];

/** Aufgabe 3: Eiweiß je Hauptmahlzeit an einem Tag, mit den Quellen (was am meisten bringt). */
export function eiweissJeMahlzeit(liste = []) {
  return HAUPT.map(([z, name]) => {
    const da = liste.filter((e) => e.z === z);
    const quellen = da.filter((e) => eiVon(e) >= 5).sort((a, b) => eiVon(b) - eiVon(a)).slice(0, 3).map((e) => e.n);
    return { z, name, eingetragen: da.length > 0, ei: da.reduce((s, e) => s + eiVon(e), 0), quellen };
  });
}

/** Aufgabe 6: welche Hauptmahlzeiten an den letzten sieben Tagen eingetragen sind, und wie oft zwischendurch. */
export function mahlzeitenWoche(stand, heute) {
  return letzteTage(heute).map((tag) => {
    const liste = stand.tage[tag] || [];
    return {
      tag,
      ...Object.fromEntries(HAUPT.map(([z]) => [z, liste.some((e) => e.z === z)])),
      zwischendurch: liste.filter((e) => e.z === 'nachmittags').length,
      leer: !liste.length,
    };
  });
}

/** Aufgabe 5: Tage mit Sport in den letzten sieben Tagen. */
export function sportTage(stand, heute) {
  const tage = new Set(letzteTage(heute));
  return new Set((stand.sport?.log || []).filter((l) => tage.has(l.tag)).map((l) => l.tag)).size;
}

// --- Tellerprinzip abhaken ----------------------------------------------------------

export const TELLER_ZEITEN = ['mittags', 'abends'];

/** { 'JJJJ-MM-TT': ['mittags', 'abends'] } – höchstens 60 Tage. */
export function tellerOrdnen(roh) {
  const aus = {};
  if (!roh || typeof roh !== 'object') return aus;
  Object.entries(roh)
    .filter(([tag, z]) => /^\d{4}-\d{2}-\d{2}$/.test(tag) && Array.isArray(z))
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 60)
    .forEach(([tag, z]) => {
      const gut = [...new Set(z.filter((x) => TELLER_ZEITEN.includes(x)))];
      if (gut.length) aus[tag] = gut;
    });
  return aus;
}

export function tellerUmschalten(teller, tag, z) {
  const liste = new Set(teller[tag] || []);
  if (liste.has(z)) liste.delete(z); else liste.add(z);
  if (liste.size) teller[tag] = TELLER_ZEITEN.filter((x) => liste.has(x)); else delete teller[tag];
}

/** Wie viele Teller nach dem Prinzip in der Woche w. */
export function tellerWoche(teller, w, heute) {
  return tageDerWoche(w, heute).reduce((s, t) => s + (teller[t]?.length || 0), 0);
}

// --- v40: bei den Hausaufgaben begleiten --------------------------------------------
/*
 * Tobi, 14.12.2026: „Können wir ihn bei seinen ‚Hausaufgaben‘ vom Arzt so gut
 * wie möglich unterstützen?“ – je Aufgabe etwas zum Mitmachen, eine Notiz je
 * Aufgabe und „Für den nächsten Termin“: alles als Text zum Mitnehmen.
 */

const TAG_RE = /^\d{4}-\d{2}-\d{2}$/;
const ZEITEN = HAUPT.map(([z]) => z);
const kurz = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Aufgabe 1: nach jeder Hauptmahlzeit kurz einschätzen. */
export const PORTION_WAHL = [['passt', '👍 passte'], ['zuviel', '😮‍💨 zu viel'], ['zuwenig', '🤏 zu wenig']];
const PORTION_IDS = PORTION_WAHL.map(([id]) => id);

/** { 'JJJJ-MM-TT': { morgens: 'passt', … } } – höchstens 60 Tage. */
export function portionOrdnen(roh) {
  const aus = {};
  if (!roh || typeof roh !== 'object') return aus;
  Object.entries(roh).filter(([tag, v]) => TAG_RE.test(tag) && v && typeof v === 'object')
    .sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 60)
    .forEach(([tag, v]) => {
      const gut = Object.fromEntries(Object.entries(v).filter(([z, w]) => ZEITEN.includes(z) && PORTION_IDS.includes(w)));
      if (Object.keys(gut).length) aus[tag] = gut;
    });
  return aus;
}

/** Wählen; dieselbe Wahl noch einmal nimmt sie zurück. */
export function portionSetzen(portion, tag, z, wahl) {
  if (!ZEITEN.includes(z) || !PORTION_IDS.includes(wahl)) return;
  const tagV = { ...(portion[tag] || {}) };
  if (tagV[z] === wahl) delete tagV[z]; else tagV[z] = wahl;
  if (Object.keys(tagV).length) portion[tag] = tagV; else delete portion[tag];
}

/** Wie oft „passte“, „zu viel“, „zu wenig“ in den letzten sieben Tagen. */
export function portionWoche(portion, heute) {
  const zahl = { passt: 0, zuviel: 0, zuwenig: 0 };
  letzteTage(heute).forEach((t) => Object.values(portion[t] || {}).forEach((w) => { zahl[w] += 1; }));
  return zahl;
}

/** Aufgabe 3: Eiweiß je Hauptmahlzeit im Schnitt der letzten sieben Tage (nur Tage, an denen sie eingetragen ist). */
export function eiweissWoche(stand, heute) {
  return HAUPT.map(([z, name]) => {
    const tage = letzteTage(heute).map((t) => (stand.tage[t] || []).filter((e) => e.z === z)).filter((l) => l.length);
    const summe = tage.reduce((s, l) => s + l.reduce((a, e) => a + eiVon(e), 0), 0);
    const zaehl = new Map();
    tage.flat().filter((e) => eiVon(e) >= 5).forEach((e) => zaehl.set(e.n, (zaehl.get(e.n) || 0) + 1));
    const quellen = [...zaehl.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
    return { z, name, tage: tage.length, schnitt: tage.length ? Math.round(summe / tage.length) : 0, quellen };
  });
}

/** Aufgabe 4: eigene Baukästen je Hauptmahlzeit (je höchstens 8, je 80 Zeichen). */
export function baukastenOrdnen(roh) {
  const aus = {};
  ZEITEN.forEach((z) => {
    const liste = Array.isArray(roh?.[z]) ? roh[z] : [];
    const gut = [...new Set(liste.map((x) => kurz(x, 80)).filter(Boolean))].slice(0, 8);
    if (gut.length) aus[z] = gut;
  });
  return aus;
}

/*
 * Aufgabe 6: Seit v40 merkt sich jeder neue Eintrag von heute die Uhrzeit
 * (`uhr`, js/speicher.js). Zählt nur, wenn die Uhrzeit zur Mahlzeit passt –
 * ein Frühstück, das abends nachgetragen wird, sagt nichts über die Zeit.
 */
const FENSTER = { morgens: [4 * 60, 12 * 60], mittags: [10 * 60, 16 * 60 + 30], abends: [16 * 60, 24 * 60] };
export const minuten = (uhr) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(uhr || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
export const uhrText = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

/** Je Tag der letzten sieben: die Uhrzeit je Hauptmahlzeit (die früheste passende) und die Abstände in Minuten. */
export function zeitenWoche(stand, heute) {
  return letzteTage(heute).map((tag) => {
    const liste = stand.tage[tag] || [];
    const zeiten = Object.fromEntries(ZEITEN.map((z) => {
      const [von, bis] = FENSTER[z];
      const m = liste.filter((e) => e.z === z).map((e) => minuten(e.uhr)).filter((x) => x !== null && x >= von && x < bis);
      return [z, m.length ? Math.min(...m) : null];
    }));
    const da = ZEITEN.map((z) => zeiten[z]).filter((x) => x !== null);
    const abstaende = da.slice(1).map((x, i) => x - da[i]);
    const zwischen = liste.filter((e) => e.z === 'nachmittags').map((e) => minuten(e.uhr)).filter((x) => x !== null);
    return { tag, ...zeiten, abstaende, zwischen };
  });
}

/** Der mittlere Abstand zwischen zwei Hauptmahlzeiten (Minuten) und wie viele davon 4–5 Stunden waren. */
export function abstandSchnitt(woche) {
  const alle = woche.flatMap((d) => d.abstaende);
  if (!alle.length) return null;
  return { schnitt: Math.round(alle.reduce((a, b) => a + b, 0) / alle.length), anzahl: alle.length, imRahmen: alle.filter((x) => x >= 4 * 60 && x <= 5 * 60 + 30).length };
}

/** Notizen je Aufgabe (höchstens 1500 Zeichen, nur bekannte Aufgaben). */
export function notizenOrdnen(roh) {
  const aus = {};
  AUFGABEN.forEach((a) => {
    const t = typeof roh?.[a.id] === 'string' ? roh[a.id].slice(0, 1500).trim() : '';
    if (t) aus[a.id] = t;
  });
  return aus;
}

export function aufgabenOrdnen(roh) {
  return {
    teller: tellerOrdnen(roh?.teller),
    portion: portionOrdnen(roh?.portion),
    baukasten: baukastenOrdnen(roh?.baukasten),
    notizen: notizenOrdnen(roh?.notizen),
  };
}

const deDatum = (tag) => `${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;

/**
 * „Für den nächsten Termin“: die Aufgaben bis zur jetzigen, je mit dem, was
 * die App weiß, und Uwes Notiz – als Text zum Teilen, Kopieren oder Drucken.
 */
export function terminText(stand, heute) {
  const bis = fertig(heute) ? AUFGABEN.length - 1 : woche(heute);
  const a = stand.aufgaben || {};
  const zeilen = [`Meine Hausaufgaben aus der Ernährungsberatung – Stand ${deDatum(heute)}`, ''];
  AUFGABEN.slice(0, bis + 1).forEach((auf, i) => {
    zeilen.push(`${i + 1}. ${auf.titel}`);
    if (auf.id === 'portion') {
      const p = portionWoche(a.portion || {}, heute);
      if (p.passt + p.zuviel + p.zuwenig) zeilen.push(`   Letzte 7 Tage eingeschätzt: ${p.passt}× passte, ${p.zuviel}× zu viel, ${p.zuwenig}× zu wenig.`);
      const g = groesstePortionen(stand, heute);
      if (g.length) zeilen.push(`   Größte Portionen: ${g.map((e) => `${e.n} (${Math.round(e.kcal)} kcal)`).join(', ')}.`);
    } else if (auf.id === 'teller') {
      const n = letzteTage(heute).reduce((s, t) => s + (a.teller?.[t]?.length || 0), 0);
      zeilen.push(`   Teller nach dem Prinzip in den letzten 7 Tagen: ${n}.`);
    } else if (auf.id === 'eiweiss') {
      eiweissWoche(stand, heute).filter((m) => m.tage).forEach((m) => zeilen.push(`   ${m.name}: im Schnitt ${m.schnitt} g Eiweiß${m.quellen.length ? ` (${m.quellen.join(', ')})` : ''}.`));
    } else if (auf.id === 'baukasten') {
      HAUPT.forEach(([z, name]) => { if (a.baukasten?.[z]?.length) zeilen.push(`   ${name}: ${a.baukasten[z].join(' / ')}`); });
      if (!Object.keys(a.baukasten || {}).length) zeilen.push('   (noch keine eigenen Baukästen eingetragen)');
    } else if (auf.id === 'bewegung') {
      zeilen.push(`   Tage mit Sport in den letzten 7 Tagen: ${sportTage(stand, heute)}.`);
    } else if (auf.id === 'regelmaessig') {
      const w = zeitenWoche(stand, heute);
      const s = abstandSchnitt(w);
      if (s) zeilen.push(`   Abstand zwischen den Hauptmahlzeiten im Schnitt ${uhrText(s.schnitt)} Stunden (${s.imRahmen} von ${s.anzahl} im Rahmen von 4–5 Stunden).`);
      w.filter((d) => ZEITEN.some((z) => d[z] !== null)).forEach((d) => zeilen.push(`   ${deDatum(d.tag)}: ${HAUPT.map(([z, name]) => `${name} ${d[z] !== null ? uhrText(d[z]) : '–'}`).join(', ')}`));
    }
    if (a.notizen?.[auf.id]) zeilen.push(`   Meine Notiz: ${a.notizen[auf.id]}`);
    zeilen.push('');
  });
  return zeilen.join('\n').trim();
}

/*
 * Erfundene Daten für das Ernährungsprotokoll als PDF (Mahlzeit v41):
 * 14 Tage einer ausgedachten Person, mit Uhrzeiten, Messwerten, Sport,
 * zwei Hafertagen und Einschätzungen der Portion. Nichts davon ist echt
 * (CLAUDE.md: keine Angaben zu Uwes Körper ins Repo).
 *
 * Heißt nicht test-…, damit tests/lauf.mjs die Datei nicht selbst startet.
 */

const SPEISEN = {
  hafer: { n: 'Haferflocken mit Milch', p: '60 g + 200 ml', kcal: 390, kh: 52, ei: 17, fe: 11, zu: 10, ba: 6, f: null },
  kaffee: { n: 'Kaffee mit Milch', p: '1 Tasse', kcal: 25, kh: 2, ei: 1, fe: 1, zu: 2, ba: 0 },
  brot: { n: 'Vollkornbrot mit Käse', p: '2 Scheiben', kcal: 420, kh: 38, ei: 22, fe: 19, zu: 3, ba: 7 },
  apfel: { n: 'Apfel', p: '1 Stück (150 g)', kcal: 80, kh: 17, ei: 0, fe: 0, zu: 15, ba: 3 },
  banane: { n: 'Banane', p: '1 Stück', kcal: 105, kh: 23, ei: 1, fe: 0, zu: 14, ba: 3 },
  haehnchen: { n: 'Hähnchen mit Reis und Brokkoli', p: '1 Teller', kcal: 610, kh: 62, ei: 48, fe: 15, zu: 4, ba: 6 },
  bolo: { n: 'Spaghetti Bolognese', p: '1 Teller (400 g)', kcal: 720, kh: 85, ei: 32, fe: 24, zu: 12, ba: 7 },
  salat: { n: 'Salat mit Feta und Ei', p: '1 Schüssel', kcal: 380, kh: 10, ei: 24, fe: 26, zu: 6, ba: 5 },
  joghurt: { n: 'Naturjoghurt mit Beeren', p: '200 g', kcal: 190, kh: 18, ei: 9, fe: 8, zu: 16, ba: 2 },
  nuesse: { n: 'Nüsse', p: '1 Hand voll (30 g)', kcal: 190, kh: 4, ei: 5, fe: 17, zu: 1, ba: 2 },
  pizza: { n: 'Pizza Salami', p: '1 Pizza', kcal: 980, kh: 105, ei: 40, fe: 42, zu: 9, ba: 6 },
  broetchen: { n: 'Brötchen mit Marmelade', p: '1 Stück', kcal: 260, kh: 50, ei: 6, fe: 3, zu: 18, ba: 2 },
  pfanne: { n: 'Gemüsepfanne mit Tofu', p: '1 Teller', kcal: 450, kh: 30, ei: 26, fe: 22, zu: 9, ba: 10 },
  linsen: { n: 'Linsensuppe', p: '1 Teller', kcal: 340, kh: 42, ei: 20, fe: 8, zu: 5, ba: 12 },
  schoko: { n: 'Schokolade', p: '3 Stückchen (20 g)', kcal: 110, kh: 11, ei: 1, fe: 7, zu: 10, ba: 1 },
  haferbrei: { n: 'Haferbrei mit Wasser', p: '75 g', kcal: 280, kh: 44, ei: 10, fe: 5, zu: 1, ba: 8 },
};

/** Ein Tag: [Speise, Tageszeit, Uhrzeit, Menge]. */
const PLAN = [
  [['hafer', 'morgens', '07:20'], ['kaffee', 'morgens', '07:25'], ['haehnchen', 'mittags', '12:35'], ['apfel', 'nachmittags', '15:40'], ['brot', 'abends', '18:50']],
  [['brot', 'morgens', '06:55'], ['kaffee', 'morgens', '07:00', 2], ['bolo', 'mittags', '13:05'], ['joghurt', 'nachmittags', '16:10'], ['salat', 'abends', '19:20']],
  [['haferbrei', 'morgens', '07:30'], ['haferbrei', 'mittags', '12:30'], ['haferbrei', 'abends', '18:30']],
  [['hafer', 'morgens', '07:10'], ['kaffee', 'morgens', '07:15'], ['linsen', 'mittags', '12:20'], ['nuesse', 'nachmittags', '15:30'], ['pizza', 'abends', '20:10'], ['schoko', 'abends', '21:40']],
  [['broetchen', 'morgens', '08:40'], ['kaffee', 'morgens', '08:45'], ['salat', 'mittags', '13:15'], ['banane', 'nachmittags', '16:00'], ['pfanne', 'abends', '18:45']],
  [['hafer', 'morgens', '07:05'], ['kaffee', 'morgens', '07:05'], ['haehnchen', 'mittags', '12:40'], ['apfel', 'nachmittags', '15:20'], ['brot', 'abends', '18:30']],
  [['brot', 'morgens', '09:30'], ['kaffee', 'morgens', '09:35', 2], ['bolo', 'abends', '17:45', 1.5], ['schoko', 'abends', '21:15']],
  [['hafer', 'morgens', '07:15'], ['kaffee', 'morgens', '07:20'], ['linsen', 'mittags', '12:25'], ['joghurt', 'nachmittags', '15:50'], ['pfanne', 'abends', '18:40']],
  [['haferbrei', 'morgens', '07:25'], ['haferbrei', 'mittags', '12:35'], ['haferbrei', 'abends', '18:35']],
  [['hafer', 'morgens', '07:00'], ['kaffee', 'morgens', '07:05'], ['haehnchen', 'mittags', '12:50'], ['banane', 'nachmittags', '15:45'], ['salat', 'abends', '19:05']],
  [['brot', 'morgens', '07:10'], ['kaffee', 'morgens', '07:10'], ['bolo', 'mittags', '13:00'], ['apfel', 'nachmittags', '16:20'], ['nuesse', 'abends', '20:30']],
  [],
  [['broetchen', 'morgens', '09:10'], ['kaffee', 'morgens', '09:15'], ['pizza', 'abends', '19:30'], ['schoko', 'abends', '22:00']],
  [['hafer', 'morgens', '07:10'], ['kaffee', 'morgens', '07:12'], ['linsen', 'mittags', '12:30'], ['apfel', 'nachmittags', '15:35'], ['pfanne', 'abends', '18:55']],
];

const plus = (tag, n) => {
  const d = new Date(`${tag}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Der Stand für 14 Tage bis `bis` (eingeschlossen). */
export function berichtStand(bis = '2026-12-14', { name = 'Max Muster', ohneFett = false } = {}) {
  const von = plus(bis, -13);
  const tage = {};
  let id = 0;
  PLAN.forEach((tagPlan, i) => {
    const tag = plus(von, i);
    if (!tagPlan.length) return;
    tage[tag] = tagPlan.map(([s, z, uhr, m = 1]) => {
      const { f, ...speise } = SPEISEN[s];
      const e = { id: `e${++id}`, ...speise, m, z, uhr };
      if (f) e.f = f;
      if (ohneFett && i < 7) { delete e.fe; delete e.ba; }
      return e;
    });
  });
  const werte = [];
  for (let i = 0; i < 14; i++) {
    const tag = plus(von, i);
    if (i % 2 === 0) werte.push({ id: `g${i}`, art: 'gewicht', tag, wert: Math.round((104.6 - i * 0.12) * 10) / 10, uhr: '06:50' });
    werte.push({ id: `z${i}`, art: 'zucker', tag, wert: 128 - (i % 5) * 4, wann: 'nuechtern', uhr: '06:55' });
    if (i % 3 === 1) werte.push({ id: `n${i}`, art: 'zucker', tag, wert: 165 - (i % 4) * 6, wann: 'nach', uhr: '14:30' });
    if (i % 4 === 0) werte.push({ id: `d${i}`, art: 'druck', tag, wert: 138 - i, dia: 86 - (i % 3), puls: 72, uhr: '07:05' });
    werte.push({ id: `s${i}`, art: 'schlaf', tag, wert: 380 + (i % 4) * 15 });
    werte.push({ id: `t${i}`, art: 'schritte', tag, wert: 5200 + (i % 5) * 1100 });
  }
  return {
    v: 1,
    protokollName: name,
    tage,
    werte,
    hafer: { art: 'amStueck', proMonat: 3, amStueck: 3, alleMonate: 1, tage: [plus(von, 2), plus(von, 8)] },
    sport: { log: [{ tag: plus(von, 1), art: 'kraft', min: 25 }, { tag: plus(von, 4), art: 'studio', min: 60 }, { tag: plus(von, 6), art: 'beweglich', min: 10 }, { tag: plus(von, 9), art: 'kraft', min: 25 }, { tag: plus(von, 11), art: 'rad', min: 30, stufe: 3 }] },
    aufgaben: {
      teller: {}, baukasten: {}, notizen: {},
      portion: { [plus(von, 3)]: { abends: 'zuviel' }, [plus(von, 5)]: { mittags: 'passt', abends: 'passt' }, [plus(von, 6)]: { abends: 'zuviel' }, [plus(von, 13)]: { morgens: 'passt' } },
    },
    hinweise: {},
  };
}

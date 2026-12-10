/*
 * Wochenblick und „5 am Tag" (v33).
 *
 * Tobi, 10.12.2026: „Dann mach ihm doch mal ein analyse Pop up mit Tipps oder
 * so. Oder können wir irgendwas in der app ergänzen um ihn zu motivieren? Ein
 * belohnungssystem oder so?" – vorher hatte er gefragt, ob Uwe sich ungesund
 * ernährt (viel Brot, Butter, Süßes, wenig Obst und Gemüse).
 *
 * Hier nur Rechnungen, ohne Seite: Was ein Eintrag grob ist (Obst, Gemüse,
 * Süßes, Butter), wie viele Portionen Obst und Gemüse ein Tag hat, die Sterne
 * (ein Stern je Tag mit 5 Portionen) und der Blick auf die letzten 7 Tage mit
 * dem, was gut lief, und höchstens drei Tipps. Erkannt wird an der Kennung
 * aus der Liste (lebensmittel.js) und sonst am Namen – Uwe tippt vieles
 * selbst ein („Letscho", „bayrisch Kraut").
 */
import { LEBENSMITTEL } from './lebensmittel.js';
import { plusTage, summe } from './rechnen.js';

export const ZIEL = 5;

const LISTE = new Map(LEBENSMITTEL.map((l) => [l.id, l]));

const SUESS_IDS = new Set(['kaesekuchen', 'obstkuchen', 'streuselkuchen', 'torte', 'berliner', 'donut', 'muffin', 'teilchen',
  'franzbroetchen', 'nussecke', 'kekse', 'schokokekse', 'lebkuchen', 'spekulatius', 'stollen', 'schokolade', 'schokolade_tafel',
  'schokoriegel', 'gummibaerchen', 'eis_kugel', 'eis_stiel', 'pudding', 'popcorn', 'gebrannte_mandeln']);

const klein = (s) => String(s || '').toLowerCase();

const SUESS = /schoko|keks|kuchen|küchle|kuechle|torte|franzbr|zimtschnecke|quarktasche|berliner|krapfen|donut|muffin|lebkuchen|spekulatius|stollen|plätzchen|plaetzchen|waffel|gummi|bonbon|praline|pudding|\bvla\b|nata|knusper|teilchen|plunder|nussecke|marzipan|nutella|(^|\s|vanille|schoko|erdbeer|speise)eis\b/;
const OBST = /apfel|äpfel|aepfel|birne|banane|orange|mandarine|clementine|kiwi|traube|beere|melone|ananas|mango|pflaume|kirsche|pfirsich|nektarine|grapefruit|\bobst\b/;
const GEMUESE = /gemüse|gemuese|salat|gurke|tomate|paprika|möhre|moehre|karotte|kohlrabi|brokkoli|blumenkohl|zucchini|aubergine|spinat|kraut|kohl\b|rosenkohl|letscho|bohnen|erbsen|linsen|pilz|champignon|lauch|porree|spargel|rote bete|radieschen|sellerie|kürbis|kuerbis|rohkost|ratatouille|avocado/;
const KEIN_GEMUESE = /(eier|kartoffel|nudel|wurst|fleisch|thunfisch|hähnchen|haehnchen|geflügel|gefluegel|reis)salat|saft|schorle|chips/;

/** Was ein Eintrag grob ist: 'obst', 'gemuese', 'suess', 'butter' oder null. */
export function art(e) {
  const l = LISTE.get(e.f);
  if (l && SUESS_IDS.has(l.id)) return 'suess';
  if (e.f === 'butter') return 'butter';
  if (l && l.k === 'obst') return /gurke|tomate|paprika|möhre|rohkost|gemüse|avocado/i.test(l.n) ? 'gemuese' : 'obst';
  const n = klein(e.n);
  if (SUESS.test(n)) return 'suess';
  if (/^butter\b/.test(n)) return 'butter';
  if (KEIN_GEMUESE.test(n)) return null;
  if (OBST.test(n)) return 'obst';
  if (GEMUESE.test(n)) return 'gemuese';
  return null;
}

/** Portionen Obst und Gemüse in einem Eintrag: die Menge, mindestens 1, höchstens 3. */
export function portionen(e) {
  const a = art(e);
  if (a !== 'obst' && a !== 'gemuese') return 0;
  if (e.f === 'smoothie') return 1;
  const m = Number(e.m) > 0 ? Number(e.m) : 1;
  return Math.min(3, Math.max(1, Math.round(m)));
}

/** Portionen Obst und Gemüse an einem Tag. */
export const tagPortionen = (liste = []) => liste.reduce((s, e) => s + portionen(e), 0);

/** Sterne: einer je Tag mit 5 Portionen – heute, in den letzten 7 Tagen (mit heute) und wie viele Tage in Folge. */
export function sterne(stand, heute) {
  const p = (t) => tagPortionen(stand.tage[t]);
  let woche = 0;
  for (let i = 0; i < 7; i++) if (p(plusTage(heute, -i)) >= ZIEL) woche++;
  // Die Serie zählt bis gestern weiter, solange heute noch nicht geschafft ist.
  let serie = 0;
  for (let i = p(heute) >= ZIEL ? 0 : 1; i < 400 && p(plusTage(heute, -i)) >= ZIEL; i++) serie++;
  return { heute: p(heute), woche, serie };
}

/**
 * Die letzten 7 fertigen Tage (ohne heute). null, wenn an weniger als 4
 * davon etwas eingetragen ist – dann sagt der Blick nichts.
 */
export function blick(stand, heute) {
  const tage = [];
  for (let i = 7; i >= 1; i--) {
    const t = plusTage(heute, -i);
    const liste = stand.tage[t] || [];
    if (liste.length) tage.push({ t, liste });
  }
  if (tage.length < 4) return null;
  const alle = tage.flatMap((d) => d.liste);
  const portionenJeTag = tage.map((d) => tagPortionen(d.liste));
  const schnittPortionen = Math.round((portionenJeTag.reduce((a, b) => a + b, 0) / tage.length) * 10) / 10;
  const tageFuenf = portionenJeTag.filter((x) => x >= ZIEL).length;
  const tageObst = tage.filter((d) => d.liste.some((e) => art(e) === 'obst')).length;
  const suess = alle.filter((e) => art(e) === 'suess');
  const suessTage = tage.filter((d) => d.liste.some((e) => art(e) === 'suess')).length;
  const suessKcal = Math.round(summe(suess).kcal);
  const butter = alle.filter((e) => art(e) === 'butter').length;
  const summen = summe(alle);
  const eiweiss = Math.round(summen.ei / tage.length);
  const hafer = alle.filter((e) => /oats|hafer|porridge|müsli|muesli/i.test(e.n) || e.h !== undefined).length;
  const vollkorn = alle.filter((e) => /vollkorn|dinkel|roggen|knäcke|finn crisp/i.test(e.n)).length;
  const brot = alle.filter((e) => /brot|brötchen|broetchen|semmel|toast|brezel|baguette|knäcke|finn crisp/i.test(e.n)).length;

  const gut = [];
  if (tageFuenf) gut.push(`An ${tageFuenf === 1 ? 'einem Tag' : `${tageFuenf} Tagen`} 5 Portionen Obst und Gemüse geschafft ⭐`);
  if (tage.length === 7) gut.push('Jeden Tag eingetragen – das ist die halbe Miete.');
  if (eiweiss >= 80) gut.push(`Viel Eiweiß: im Schnitt ${eiweiss} g am Tag – das hält satt.`);
  if (hafer >= 2) gut.push(`${hafer}× Haferflocken oder Overnight Oats – gute Kohlenhydrate, die lange satt machen.`);
  if (brot >= 4 && vollkorn / brot >= 0.5) gut.push('Beim Brot meistens Vollkorn – richtig so.');
  if (!gut.length && tageObst) gut.push(`An ${tageObst} Tagen war Obst dabei.`);

  const tipps = [];
  if (schnittPortionen < 3) {
    tipps.push({ id: 'gemuese', titel: 'Zu jedem Brot etwas Rohes', text: 'Paprika, Gurke, Möhre oder Tomate in Streifen – schnell geschnitten, kaum Kalorien, und jede Handvoll ist eine Portion. Mit „5 am Tag“ auf „Heute“ ist sie mit einem Tipp eingetragen.' });
  }
  if (suessTage >= 4) {
    tipps.push({ id: 'suess', titel: 'Feste Tage für Süßes', text: `Süßes gab es an ${suessTage} von ${tage.length} Tagen, zusammen etwa ${suessKcal.toLocaleString('de-DE')} kcal. Such dir zwei Tage in der Woche dafür aus – an den anderen ein Stück Obst, Skyr mit Beeren oder eine Handvoll Nüsse.` });
  }
  if (butter >= 4) {
    tipps.push({ id: 'butter', titel: 'Butter nur, wo sie schmeckt', text: `${butter}× Butter in der Woche. Unter Käse, Frischkäse, Ei oder Mett merkt man sie kaum – weglassen spart jedes Mal etwa 75 kcal.` });
  }
  if (schnittPortionen < 3 && tageObst < 4 && tipps.length < 3) {
    tipps.push({ id: 'obst', titel: 'Obst fürs Büro', text: 'Morgens einen Apfel oder zwei Mandarinen einstecken – wenn am Nachmittag der Hunger kommt, ist schon etwas da.' });
  }
  if (!tipps.length) {
    tipps.push({ id: 'weiter', titel: 'Weiter so', text: 'Nichts, was auffällt – genau so weitermachen.' });
  }
  return {
    von: tage[0].t, bis: tage.at(-1).t, tage: tage.length,
    schnittPortionen, tageFuenf, suessTage, suessKcal, butter, eiweiss,
    gut, tipps: tipps.slice(0, 3),
  };
}

/** Schnell eintragen unter „5 am Tag": einfache Sachen aus der Liste. */
export const SCHNELL = ['apfel', 'mandarine', 'banane', 'paprika', 'gurke', 'moehre', 'tomate', 'rohkost'];

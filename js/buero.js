/*
 * Büro und Zuhause: welche Übung wohin gehört.
 *
 *     „Hab im büro immer nichts zu tun und hab n einzelbüro und kann tun und
 *      lassen was ich will. Dann könnte ich ja theoretisch bodyweight Workout
 *      immer im Büro machen oder?"
 *     „Ich denk mal, nicht jede Übung eignet sich fürs Büro oder? Meiner
 *      Erfahrung nach sind Flaschen usw zb für Rudern nie schwer genug.
 *      Liegestütze auf der anderen Seite kann man ja gut machen. Kann mans
 *      nicht so machen dass ich die Übungen bei denen es Sinn macht immer im
 *      Büro mach und die anderen zuhause?"
 *
 * Eine Einheit, zwei Orte: Im Büro kommt, was ohne Hanteln so gut geht wie
 * mit (Liegestütze, alles am Band, Waden, Bauch) – in der Bodyweight-Fassung.
 * Zu Hause bleibt, was die Klimmzugstange braucht, was mit Hanteln deutlich
 * schwerer ist oder im Sitzen besser geht, und was glatten Boden braucht (im
 * Büro liegt Teppich).
 *
 * Hier steht nur die Zuordnung je Übung. Was daraus in einer Einheit wird,
 * rechnet teilung() in js/plan.js; wie es aussieht, steht in js/app.js.
 *
 * Die Vorgabe ist eine Entscheidung, keine Messung – deshalb lässt sich jede
 * Übung unter Mehr → Womit trainierst du umstellen (`bueroWahl` im Store).
 * Nur die Stange nicht: Die hängt zu Hause.
 */
import * as store from './store.js';
import { EX_BY_ID } from './uebung.js';
import { addDays, parseISO, toISO } from './dates.js';

/*
 * Warum eine Übung von sich aus zu Hause bleibt, steht seit v297 bei der
 * Übung selbst: `zuhause` in tools/exercise-meta.json (über js/data.js).
 *
 *   last   Die Last ist der Reiz, und ohne Hantel gibt es keine, die reicht:
 *          Goblet Squat (beide), Rumänisches Kreuzheben, Split Squat, Hip
 *          Thrust, Rudern – und das Rucksack-Rudern, der Ersatz für Klimmzüge
 *          ohne Stange („Flaschen usw … nie schwer genug").
 *   boden  Im Büro liegt Teppich, und auf Teppich rutscht nichts: beide
 *          Sliding Leg Curls.
 *   sitz   Ohne Hantel geht es nur stehend, und dort wackelt es: das
 *          Wadenheben mit gebeugtem Knie (seit v300). Einbeinig trägt die
 *          Wade zwar mehr als mit der Hantel, aber das Knie gebeugt halten,
 *          das Gleichgewicht und ein Buch als Stufe – „im Büro irgendwie
 *          komisch ohne Gewicht". Das mit gestrecktem Knie bleibt im Büro.
 *
 * Bis v296 stand die Tabelle hier. Umgezogen ist sie, weil die Wochen bei
 * „Büro + Zuhause" jetzt nach ihr verteilt werden – möglichst wenige Abende
 * zu Hause (HEIMABENDE in tools/build-plan.py, js/lage.js) – und zwei Listen
 * irgendwann zwei Meinungen sind. tests/test-heimabende.mjs hält App und
 * Generator zusammen.
 */
export const BUERO_GRUND = {
  stange: 'braucht die Klimmzugstange',
  last: 'mit Hanteln deutlich schwerer',
  boden: 'braucht glatten Boden',
  sitz: 'geht im Sitzen mit Hantel besser',
};

/** Der Grund aus den Übungsdaten – oder null. */
function heimVorgabe(exId) {
  const ex = EX_BY_ID.get(exId);
  return (ex && ex.zuhause) || null;
}

/** Braucht die Bodyweight-Fassung die Klimmzugstange? Dann nie im Büro. */
export function bueroStange(exId) {
  const ex = EX_BY_ID.get(exId);
  return !!ex && (ex.bw.braucht || []).includes('stange');
}

/** Der Grund, aus dem eine Übung von sich aus zu Hause bleibt – oder null. */
export function bueroVorgabeGrund(exId) {
  if (bueroStange(exId)) return 'stange';
  return heimVorgabe(exId);
}

/** Gehört diese Übung ins Büro? Die eigene Wahl gilt vor der Vorgabe. */
export function bueroTauglich(exId) {
  if (!EX_BY_ID.has(exId) || bueroStange(exId)) return false;
  const wahl = (store.getState().bueroWahl || {})[exId];
  if (wahl === 'buero') return true;
  if (wahl === 'heim') return false;
  return !heimVorgabe(exId);
}

/** Ist „Büro + Zuhause" gewählt? Nur mit Hanteln – ohne gibt es keinen zweiten Teil. */
export function bueroAn() {
  const s = store.getState();
  return !!s.teilen && s.mode === 'db';
}

/* ------------------------------------------------------------------ *
 * Wann das Büro dran ist (v281).
 *
 *     „Find es sollte an Wochentagen schon voreingestellt sein und es sollten
 *      einfach zwei unabhängige Workouts sein. Bedeutet vormittags sieht man
 *      im dashboard nur das Büro Workout und abends wenn ich im Büro trainiert
 *      hab nur das was noch für abends übrig ist"
 *
 * Montag bis Freitag, kein bundesweiter Feiertag, vor BUERO_BIS Uhr: Dann
 * steht eine noch nicht angefangene Einheit als Büro-Workout da
 * (bueroVorgabe() in js/plan.js). Danach, am Wochenende und am Feiertag steht
 * sie ganz da, mit Hanteln. Eine Vorgabe, kein Schloss – der andere Weg
 * bleibt ein kleiner Knopf darunter.
 * ------------------------------------------------------------------ */

/** Ab dieser Stunde ist niemand mehr im Büro: Was dann noch offen ist, kommt zu Hause. */
export const BUERO_BIS = 16;

/** Ostersonntag eines Jahres als ISO-Datum (Gauß, gregorianisch). */
function ostern(jahr) {
  const a = jahr % 19;
  const b = Math.floor(jahr / 100);
  const c = jahr % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31);
  const tag = ((h + l - 7 * m + 114) % 31) + 1;
  return toISO(new Date(jahr, monat - 1, tag));
}

/**
 * Ein Feiertag in ganz Deutschland? Nur die neun, die überall gelten – welche
 * dazukommen, hängt am Bundesland, und das kennt die App nicht. An so einem
 * Tag genügt der kleine Knopf „Heute alles zu Hause".
 */
export function feiertag(iso) {
  const jahr = Number(iso.slice(0, 4));
  const fest = ['01-01', '05-01', '10-03', '12-25', '12-26'];
  if (fest.includes(iso.slice(5))) return true;
  const o = ostern(jahr);
  return [-2, 1, 39, 50].some((d) => addDays(o, d) === iso);
}

/** Ein Tag im Büro: Montag bis Freitag, kein Feiertag. */
export function bueroTag(iso) {
  const wt = parseISO(iso).getDay();
  return wt >= 1 && wt <= 5 && !feiertag(iso);
}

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
 * schwerer ist, und was glatten Boden braucht (im Büro liegt Teppich).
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

/** Warum eine Übung von sich aus zu Hause bleibt – Schlüssel für BUERO_GRUND. */
const HEIM_VORGABE = {
  // Die Last ist hier der Reiz, und ohne Hantel gibt es keine, die reicht.
  'goblet-squat': 'last',
  'fersenerhoehter-goblet-squat': 'last',
  'rumaenisches-kreuzheben': 'last',
  'split-squat': 'last',
  'hip-thrust': 'last',
  'einarmiges-kh-rudern': 'last',
  // Der Ersatz für Klimmzüge ohne Stange – „Flaschen usw … nie schwer genug".
  'rucksack-rudern': 'last',
  // Im Büro liegt Teppich, und auf Teppich rutscht nichts.
  'sliding-leg-curl': 'boden',
  'einbeiniger-sliding-leg-curl': 'boden',
};

export const BUERO_GRUND = {
  stange: 'braucht die Klimmzugstange',
  last: 'mit Hanteln deutlich schwerer',
  boden: 'braucht glatten Boden',
};

/** Braucht die Bodyweight-Fassung die Klimmzugstange? Dann nie im Büro. */
export function bueroStange(exId) {
  const ex = EX_BY_ID.get(exId);
  return !!ex && (ex.bw.braucht || []).includes('stange');
}

/** Der Grund, aus dem eine Übung von sich aus zu Hause bleibt – oder null. */
export function bueroVorgabeGrund(exId) {
  if (bueroStange(exId)) return 'stange';
  return HEIM_VORGABE[exId] || null;
}

/** Gehört diese Übung ins Büro? Die eigene Wahl gilt vor der Vorgabe. */
export function bueroTauglich(exId) {
  if (!EX_BY_ID.has(exId) || bueroStange(exId)) return false;
  const wahl = (store.getState().bueroWahl || {})[exId];
  if (wahl === 'buero') return true;
  if (wahl === 'heim') return false;
  return !HEIM_VORGABE[exId];
}

/** Ist „Büro + Zuhause" gewählt? Nur mit Hanteln – ohne gibt es keinen zweiten Teil. */
export function bueroAn() {
  const s = store.getState();
  return !!s.teilen && s.mode === 'db';
}

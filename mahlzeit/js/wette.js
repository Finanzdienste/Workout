/*
 * Die Wette mit Tobi (v35).
 *
 * Tobi, 12.12.2026: „Kann man nicht iwie machen Uwe überweist mir 200€ und
 * für jeden Tag an dem er gewisse Ziele erreicht hat überweis Ich ihm 10€
 * zurück oder so?“ – und am 13.12.: „Kannst ihm den Vorschlag ja als Pop up
 * einspielen und er klickt ja oder nein“.
 *
 * Uwe überweist 200 €. Vier Wochen lang, ab dem Tag nach seinem „Ja“, gibt es
 * für jeden Tag mit beidem 10 € zurück: 5 Portionen Obst und Gemüse (zählt
 * die App, js/wochenblick.js) und 10.000 Schritte (von der Uhr oder selbst
 * eingetragen). Mit 20 guten Tagen ist alles zurück; mehr als der Einsatz
 * geht nicht zurück.
 *
 * Bewusst kein Geld für „unter dem Kalorienziel“: Dafür müsste er nur weniger
 * eintragen – und er trägt schon zu wenig ein (v32). Beide Ziele werden mit
 * mehr Eintragen bzw. von der Uhr erfüllt. Überweisen kann die App nicht; sie
 * zählt mit, und Tobi sieht den Stand (lebenszeichen.js wetteMelden).
 *
 * Ohne DOM, damit es in Node geprüft werden kann (tests/test-mz-wette.mjs).
 */
import { plusTage, abstand } from './rechnen.js';
import { tagPortionen } from './wochenblick.js';

export const WETTE = { einsatz: 200, jeTag: 10, tage: 28, portionen: 5, schritte: 10000 };

const schritteAm = (stand, t) => Math.max(0, ...(stand.werte || []).filter((w) => w.art === 'schritte' && w.tag === t).map((w) => Number(w.wert) || 0));

/** Was an einem Tag geschafft ist. */
export function tagStand(stand, t) {
  const portionen = tagPortionen(stand.tage?.[t]);
  const schritte = schritteAm(stand, t);
  return { portionen, schritte, ok: portionen >= WETTE.portionen && schritte >= WETTE.schritte };
}

/** Die Antwort festhalten: „ja“ beginnt morgen, „nein“ beendet die Frage. */
export function antworten(ja, heute) {
  return ja ? { antwort: 'ja', am: heute, start: plusTage(heute, 1) } : { antwort: 'nein', am: heute };
}

/**
 * Der Stand der Wette: null ohne „Ja“. Gezählt sind die fertigen Tage (bis
 * gestern, höchstens bis zum letzten Tag); heute läuft noch.
 */
export function wetteStand(stand, heute) {
  const w = stand.wette;
  if (!w || w.antwort !== 'ja' || !w.start) return null;
  const ende = plusTage(w.start, WETTE.tage - 1);
  const bis = heute > ende ? ende : plusTage(heute, -1);
  const okTage = [];
  for (let t = w.start; t <= bis; t = plusTage(t, 1)) if (tagStand(stand, t).ok) okTage.push(t);
  const zurueck = Math.min(WETTE.einsatz, okTage.length * WETTE.jeTag);
  const vorher = heute < w.start;
  const vorbei = heute > ende;
  return {
    start: w.start, ende, okTage, zurueck, beiTobi: WETTE.einsatz - zurueck,
    vorher, vorbei, tagNr: vorher ? 0 : Math.min(WETTE.tage, abstand(w.start, heute) + 1),
    heute: vorher || vorbei ? null : tagStand(stand, heute),
  };
}

/** Was an Tobi geht: die Antwort und, wenn sie läuft, die geschafften Tage. Keine Einträge, keine Werte. */
export function fuerTobi(stand, heute) {
  const w = stand.wette;
  if (!w?.antwort) return null;
  const s = wetteStand(stand, heute);
  return {
    antwort: w.antwort, am: w.am,
    ...(s ? { start: s.start, ende: s.ende, ok_tage: s.okTage, zurueck: s.zurueck } : {}),
  };
}

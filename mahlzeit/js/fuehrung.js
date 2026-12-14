/*
 * Führung durch das Neue (v39). Tobi, 14.12.2026: „mach ihm n Pop up was in
 * das fragt und wo er das eintragen soll und was ihn durch die ganzen neuen
 * Funktionen durchführt“.
 *
 * Schritt 1 ist die Rückfrage der Ernährungsberatung: Wie groß ist eine
 * Portion seines Ingwershots (mit Kurkuma, 7,5 g Zucker je 100 ml)? Uwe
 * wählt die Menge, die App legt den Shot unter „⭐ Eigene“ an und schreibt
 * die Antwort als Text zum Weiterschicken. Danach je ein Schritt zu dem, was
 * seit v33 dazugekommen ist, mit „Zeig mir das“ – die Führung merkt sich,
 * wo sie war, und geht auf „Heute“ weiter.
 */

/** Je 100 ml: Zucker laut Rückfrage, der Rest übliche Werte für Ingwershots (geschätzt). */
export const SHOT_100 = { kcal: 42, kh: 9, zu: 7.5, ei: 0.3, fe: 0.1, ba: 0.3 };
export const SHOT_ID = 'eigen-ingwershot';
export const SHOT_NAME = 'Ingwershot mit Kurkuma';
export const SHOT_MENGEN = [30, 50, 60, 100];

/** Die Menge in ml, wie Uwe sie eintippt („60“, „60 ml“, „0,1 l“) – 10 bis 500 ml, sonst null. */
export function mlLesen(text) {
  const t = String(text ?? '').trim().toLowerCase().replace(',', '.');
  const m = t.match(/^(\d+(?:\.\d+)?)\s*(ml|cl|l)?$/);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] === 'l' ? 1000 : m[2] === 'cl' ? 10 : 1);
  return n >= 10 && n <= 500 ? Math.round(n) : null;
}

const r1 = (x) => Math.round(x * 10) / 10;

/** Der Shot als eigenes Lebensmittel, je Portion. */
export function shotSache(ml) {
  const f = ml / 100;
  return {
    id: SHOT_ID,
    n: SHOT_NAME,
    p: `1 Shot (${ml} ml)`,
    kcal: Math.round(SHOT_100.kcal * f),
    kh: r1(SHOT_100.kh * f),
    zu: r1(SHOT_100.zu * f),
    ei: r1(SHOT_100.ei * f),
    fe: r1(SHOT_100.fe * f),
    ba: r1(SHOT_100.ba * f),
    quelle: 'fuehrung',
    hinweis: '7,5 g Zucker je 100 ml (von der Flasche); Kalorien geschätzt.',
  };
}

const deZahl = (x) => String(x).replace('.', ',');

/** Die Antwort für die Ernährungsberatung, zum Weiterschicken. */
export function shotAntwort(ml) {
  return `Eine Portion von meinem Ingwershot sind ${ml} ml – bei 7,5 g Zucker je 100 ml also etwa ${deZahl(r1(SHOT_100.zu * ml / 100))} g Zucker.`;
}

export const SCHRITTE = [
  { id: 'shot', titel: '🥤 Eine Frage aus der Ernährungsberatung' },
  {
    id: 'aufgabe', titel: '📝 Jede Woche eine Aufgabe', seite: 'heute', ziel: '#aufgabe-karte',
    text: 'Auf „Heute“ steht jetzt die Aufgabe der Woche aus deiner Ernährungsberatung – diese Woche die Portionsgrößen: nach dem Essen kurz antippen, ob weniger gereicht hätte. Zu jeder Aufgabe kannst du unter „Mehr dazu“ eine Notiz schreiben, und „📋 Für den nächsten Termin“ fasst alles zum Mitnehmen zusammen. Jeden Montag kommt die nächste, sechs Wochen lang.',
  },
  {
    id: 'vorrat', titel: '🏠 Was du zu Hause hast', seite: 'einkauf', sicht: 'vorrat', ziel: '#vr-form',
    text: 'Unter „🛒 Einkauf“ → „🏠 Zu Hause“ trägst du ein, was im Kühlschrank und im Schrank ist – eintippen, antippen oder den Strichcode scannen, auf Wunsch mit „Haltbar bis“. Was bald abläuft, steht oben – so siehst du, was du noch aufbrauchen willst. Nach dem Einkauf: „🏠 Gekauftes in den Vorrat“.',
  },
  {
    id: 'ki', titel: '✨ Rezepte aus dem, was da ist', seite: 'einkauf', sicht: 'vorrat', ziel: '#vr-ki',
    text: 'Unter dem Vorrat schlägt die App Rezepte vor. Mit dem Freischalt-Code macht dir die KI drei Rezepte nur aus dem, was du zu Hause hast – nach dem Tellerprinzip, mit Kalorien. „＋ Gegessen“ trägt eine Portion ein, „🛒 Fehlendes auf die Liste“ setzt den Rest auf den Einkaufszettel.',
  },
  {
    id: 'heute', titel: '🍎 5 am Tag und 💡 Vorschläge', seite: 'heute', ziel: '#fuenf',
    text: 'Auf „Heute“ zählt „5 am Tag“ dein Obst und Gemüse – ein Tipp auf Apfel, Möhre & Co. trägt es ein. Morgens und mittags steht dort ein Vorschlag (Tobis Frühstücks-Bowl, Hähnchen mit Gemüse). Einmal die Woche kommt „📊 Deine Woche“ mit ein paar Tipps.',
  },
  {
    id: 'naehr', titel: '🧈 Fett und Ballaststoffe', seite: 'heute', ziel: '#summe-naehr',
    text: 'Unter den Kalorien stehen jetzt auch Fett und Ballaststoffe – neben Kohlenhydraten, Eiweiß und Zucker. Beim Strichcode kommen sie von der Packung, bei Rezepten rechnet die App sie mit.',
  },
  {
    id: 'protokoll', titel: '📋 Für den nächsten Termin', seite: 'mehr', ziel: '#karte-protokoll',
    text: 'Unter „Mehr“ → „📋 Ernährungsprotokoll“ machst du aus deinen Einträgen eine Liste für die Ernährungsberatung – 7, 14 oder 30 Tage, zum Teilen oder als PDF.',
  },
];

/** Ist die Führung beim Öffnen dran? Nicht fertig, nicht abgestellt, heute noch nicht weggeklickt. */
export function faellig(stand, h) {
  const f = stand.hinweise || {};
  return !!f.willkommen && !f.fuehrungFertig && f.fuehrungSpaeter !== h;
}

/** Bei welchem Schritt es weitergeht (0, wenn noch nicht angefangen). */
export function schritt(stand) {
  const n = Number(stand.hinweise?.fuehrungSchritt);
  return Number.isInteger(n) && n >= 0 && n < SCHRITTE.length ? n : 0;
}

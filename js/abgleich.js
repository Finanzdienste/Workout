/*
 * Zwei Stände zusammenführen – der Kern des Abgleichs zwischen Geräten.
 *
 *     „Ich will meine Workout App auch im Browser bei der Arbeit haben."
 *     „Ja bau den automatischen Abgleich" (Tobi, 16.12.2026)
 *
 * Bis v286 gehörte ein Stand genau einem Browser. Zwei Geräte mit demselben
 * Schlüssel hielten die Sicherung an und fragten, welcher Stand gelten soll
 * (js/sicherung.js, „Zwei Geräte, ein Schlüssel") – der andere war dann weg.
 * Jetzt teilen sich Geräte mit demselben Schlüssel einen Stand: Jedes holt,
 * was das andere geschrieben hat, und schreibt, was es selbst geändert hat.
 *
 * Fast immer ist das ein einfaches Übernehmen: Das eine Gerät hat trainiert,
 * das andere seitdem nichts getan – dann gilt dessen Stand, ganz. Diese Datei
 * ist für den anderen Fall: Beide haben seit dem letzten gemeinsamen Stand
 * etwas geändert. Das Handy im Keller ohne Netz, während das Büro-Workout vom
 * PC schon auf dem Server liegt. Dann darf nichts überschrieben werden
 * („zusammengeführt statt überschrieben", CLAUDE.md „Offline zuerst").
 *
 * **Drei Stände, nicht zwei.** Aus zweien allein lässt sich nicht sagen, wer
 * etwas geändert hat: Fehlt ein Satz hier, weil er dort dazukam – oder weil er
 * hier gelöscht wurde? Darum merkt sich jedes Gerät den Stand, bei dem es
 * zuletzt mit dem Server einig war (die Basis, js/sicherung.js). Verglichen
 * wird Feld für Feld gegen sie:
 *
 *   nur hier geändert      → der von hier
 *   nur dort geändert      → der von dort
 *   beide gleich geändert  → der
 *   beide verschieden      → eine Ebene tiefer weiter; ganz unten gewinnt
 *                            das Gerät, das zuletzt trainiert hat
 *
 * „Zuletzt trainiert" ist dieselbe Regel, nach der das Kalender-Skript unter
 * zwei Geräten wählt (sendungVergleichen() in js/kalender-vorschau.js): Wer
 * zuletzt einen Satz abgehakt hat, hat den Stand, auf den es ankommt.
 *
 * Was die Datei nicht weiß: wie der Stand zum Server kommt, wann geholt wird,
 * was ein Gerät für sich behält (welcher Reiter offen ist, die laufende
 * Pause). Das steht in js/sicherung.js. Hier ist nur Rechnung – ohne Speicher,
 * ohne Uhr, ohne Netz, und darum in Node prüfbar
 * (tests/test-abgleich-kern.mjs).
 */

/** Ein Objekt mit Schlüsseln – keine Liste, nicht null. */
export const istObjekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const einfach = (x) => x === null || ['string', 'number', 'boolean'].includes(typeof x);

/** Inhaltlich gleich? Die Reihenfolge der Schlüssel zählt nicht, die einer Liste schon. */
export function gleich(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => gleich(x, b[i]));
  }
  if (!istObjekt(a) || !istObjekt(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && gleich(a[k], b[k]));
}

/**
 * Ein kurzer Fingerabdruck eines Textes – zweimal FNV-1a mit verschiedenem
 * Anfang, 16 Hex-Zeichen. Nicht geheim und nicht gegen Absicht sicher: Er
 * beantwortet nur „ist das noch derselbe Stand wie vorhin?", und zwar sofort,
 * ohne auf crypto.subtle zu warten (der Start der App wartet auf nichts).
 */
export function fingerabdruck(text) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x85ebca6b) + 0x9e3779b9;
  }
  const hex = (x) => (x >>> 0).toString(16).padStart(8, '0');
  return hex(a) + hex(b);
}

/**
 * Wann wurde in diesem Stand zuletzt trainiert (ms)? Der letzte Eintrag über
 * alle Einheiten, auch die der abgelegten Runden; ohne Uhrzeit der späteste
 * Tag, an dem eine Einheit begann. 0, wenn nie.
 */
export function letzteRegung(stand) {
  let t = 0;
  const ms = (tag) => {
    const x = typeof tag === 'string' ? Date.parse(`${tag}T00:00:00Z`) : NaN;
    return Number.isFinite(x) ? x : 0;
  };
  const schau = (log) => Object.values(istObjekt(log) ? log : {}).forEach((e) => {
    if (!istObjekt(e)) return;
    if (Number.isFinite(e.zuletzt)) t = Math.max(t, e.zuletzt);
    t = Math.max(t, ms(e.startedOn), ms(e.weiterAm));
  });
  schau(stand && stand.log);
  (Array.isArray(stand && stand.rounds) ? stand.rounds : []).forEach((r) => schau(r && r.log));
  return t;
}

/** Die Sätze einer Übung: log.<einheit>.db|bw.<übung> – die einzige Liste, die Platz für Platz gemischt wird. */
const satzListe = (pfad) => pfad.length === 4 && pfad[0] === 'log' && (pfad[2] === 'db' || pfad[2] === 'bw');

/**
 * Drei Stände zu einem: `basis` ist der letzte gemeinsame, `hier` und `dort`
 * sind, was die beiden Geräte daraus gemacht haben. Gibt { stand, konflikte }
 * zurück – `konflikte` sind die Pfade, an denen beide dasselbe Feld
 * verschieden geändert haben und `vorrang` ('hier' | 'dort') entschieden hat.
 * `undefined` heißt überall „gibt es nicht".
 *
 *   Objekte   Schlüssel für Schlüssel (so kommen die Sätze vom PC und die vom
 *             Handy in dieselbe Einheit)
 *   Listen aus einfachen Werten (Beschwerden, abgewählte Geräte, …)
 *             als Menge: was eine Seite dazunahm, kommt dazu; was eine
 *             herausnahm, geht heraus
 *   die Sätze einer Übung
 *             Platz für Platz – zwei Sätze dort, drei hier ergeben drei, und
 *             ein Satz ist abgehakt, wenn er es auf einer Seite ist
 *   `zuletzt` der spätere Zeitpunkt
 *   alles andere (eine Zahl, ein Text, eine Liste von Einträgen wie die
 *             eigenen Einheiten oder die abgelegten Runden)
 *             ganz von der Seite mit Vorrang
 */
export function zusammenfuehren(basis, hier, dort, { vorrang = 'dort' } = {}) {
  const konflikte = [];
  const misch = (b, l, r, pfad) => {
    if (gleich(l, r)) return l;
    if (gleich(b, l)) return r;
    if (gleich(b, r)) return l;
    const schluessel = pfad[pfad.length - 1];
    if (schluessel === 'zuletzt' && Number.isFinite(l) && Number.isFinite(r)) return Math.max(l, r);
    if (istObjekt(l) && istObjekt(r)) {
      const bo = istObjekt(b) ? b : {};
      const out = {};
      [...Object.keys(l), ...Object.keys(r).filter((k) => !Object.prototype.hasOwnProperty.call(l, k))].forEach((k) => {
        const m = misch(bo[k], l[k], r[k], [...pfad, k]);
        if (m !== undefined) out[k] = m;
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r)) {
      const ba = Array.isArray(b) ? b : [];
      if ([...ba, ...l, ...r].every(einfach)) {
        const hat = (liste, x) => liste.includes(x);
        return [
          ...l.filter((x) => !(hat(ba, x) && !hat(r, x))),
          ...r.filter((x) => !hat(l, x) && !hat(ba, x)),
        ];
      }
      if (satzListe(pfad)) {
        const out = [];
        for (let i = 0; i < Math.max(l.length, r.length); i++) {
          const m = misch(ba[i], l[i], r[i], [...pfad, String(i)]);
          if (m !== undefined) out.push(m);
        }
        return out;
      }
    }
    // Ein Satz, den beide abgehakt haben – mit verschiedenem Gewicht, einer
    // mit Antwort auf „wie war's": abgehakt bleibt abgehakt.
    if (schluessel === 'done' && (l === true || r === true) && typeof l !== 'string' && typeof r !== 'string') return true;
    konflikte.push(pfad.join('.'));
    return vorrang === 'hier' ? l : r;
  };
  const stand = misch(basis, hier, dort, []);
  return { stand, konflikte };
}

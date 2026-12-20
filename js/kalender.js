/*
 * Die Termine, wie ein Kalender sie zeigen soll – aus der Rechnung der App.
 *
 *     „Es soll von selbst einfach das optimale passieren"
 *
 * Zwei Wege führen in einen Kalender, und beide nehmen ihre Termine von hier:
 * die Kalenderdatei zum Einlesen (downloadICS() in js/app.js) und der
 * Kalender „Workout", den ein kleines Skript in Tobis eigenem Google-Konto
 * selbst angleicht, auch wenn die App zu ist (js/kalender-vorschau.js, README
 * „Google Kalender automatisch"). Vorher baute downloadICS() seine Liste
 * selbst zusammen; eine zweite Liste daneben hätte beim nächsten Umbau etwas
 * anderes gezeigt als die erste.
 *
 * Ein Termin ist eine Einheit an ihrem tatsächlichen Tag (effDate(), also
 * nach dem Nachrücken), mit Titel und Übungsliste wie in der Kalenderdatei
 * (terminText() in js/ics.js) und der Dauer, die die Kalenderdatei schätzt
 * (duration()). Die Uhrzeit steht nicht hier: Die Datei schreibt 18:00 ohne
 * Zeitzone, der Kalender nimmt, was in der App eingestellt ist – Standard
 * 17:30 Berliner Zeit (KALENDER_MINUTEN).
 *
 * **Mit Zusatz.** Steckt heute ein Zusatztag in der Einheit (einheitEx() in
 * js/plan.js), stehen seine Übungen im Kalender mit drin – so, wie die App
 * die Einheit zeigt und wie trainiert wird. Die Kalenderdatei bleibt beim
 * Plan der Einheit (exOf(), `zusatz: false`), wie bisher. Ein Zusatztag, der
 * an einem Tag ohne Planeinheit allein steht („Heute · Zusatztag",
 * naechsteEinheit() in js/tagstart.js), ist ein eigener Termin an diesem Tag;
 * ein angefangener bleibt an seinem Tag stehen. Eigene Workouts nicht – die
 * entstehen, wenn sie gemacht werden, und sind kein Plan.
 *
 * **Die Kennung** bleibt dieselbe, solange es dieselbe Einheit ist:
 * „<fokus>-<runde>-<n>", für einen Zusatztag „<fokus>-<runde>-z<woche>".
 * Nicht die Nummer allein wie in der Kalenderdatei (UID workout-N): Nach dem
 * Rundenende fängt Workout 1 wieder an, und mit derselben Kennung hätte der
 * Abgleich das erledigte Workout 1 der alten Runde aus der Vergangenheit auf
 * den neuen Tag gezogen. Dasselbe beim Fokuswechsel – Workout 12 im Cut ist
 * eine andere Einheit als Workout 12 im Aufbau. Die Runde ist die Zahl der
 * abgelegten Durchläufe dieses Fokus plus eins; sie steigt mit jedem Rundenende
 * und bleibt beim Hin- und Herwechseln des Fokus stehen, weil wechsleFokus()
 * den Verlauf des Ziels aus der Ablage zurückholt.
 *
 * Nur Rechnung, keine Oberfläche – dieselben Zeilen laufen in der App und in
 * der Vorschau (Worker, Node).
 */
import * as store from './store.js';
import { PLAN } from './data.js';
import { ZUSATZ_NAME, bueroVorgabe, completedMode, effDate, exOf, resolve, teilung, workoutByNo } from './plan.js';
import { todayISO } from './dates.js';
import { terminText } from './ics.js';
import { naechsteEinheit } from './tagstart.js';

/** Beginn im Kalender, Minuten nach Mitternacht (Europe/Berlin): 17:30. */
export const KALENDER_MINUTEN = 17 * 60 + 30;
/** Erinnerung vor dem Beginn, in Minuten. */
export const KALENDER_ERINNERUNG = 30;
/** So sieht eine Kennung aus – das Skript fasst nur Termine mit einer solchen an. */
export const KENNUNG = /^[a-z0-9]{1,24}-\d{1,4}-z?\d{1,4}$/;

/**
 * Die Übungen einer Einheit in ihrer Variante, aufgelöst (Name, Wiederholungen,
 * Pause). `zusatz`: wie trainiert wird (einheitEx()) oder nur der Plan der
 * Einheit (exOf()) wie in der Kalenderdatei.
 */
function posten(n, zusatz) {
  const mode = store.workoutMode(n);
  // Büro + Zuhause (v279): Eine geteilte Einheit steht im Kalender, wie sie
  // gemacht wird – der Büro-Teil ohne Hanteln, der Rest mit (teilung() in
  // js/plan.js). Aus einem Modus allein stünden die Klimmzüge als
  // Bodyweight-Fassung da oder die Liegestütze als Floor Press.
  if (zusatz && store.istGeteilt(n)) {
    const t = teilung(n);
    if (t) return [...t.buero.map((it) => resolve(it, 'bw')), ...t.heim.map((it) => resolve(it, 'db'))];
  }
  const w = workoutByNo(n, mode);
  return (zusatz ? w.ex : exOf(w, mode)).map((it) => resolve(it, mode));
}

/**
 * Was von dieser Einheit zu Hause zu machen ist – oder null, wenn sie nicht
 * zwischen Büro und Zuhause geteilt ist (dann gilt posten()).
 *
 *     „So und aufm handy will ich nur die Workouts todos sehen die ich
 *      zuhause machen muss aber das soll sich auch immer aktualisieren, also
 *      hier sollten ja dann jetzt 3 Übungen stehen" (Tobi, 16.12.2026)
 *
 * Bis v290 stand im Kalender „Workout" und in To Do die ganze Einheit, Büro-
 * und Heimteil zusammen („Workout · 5 Übungen · 15 Sätze") – obwohl der
 * Büro-Teil seit v285 als eigene Aufgabe im Arbeits-Outlook steht. Jetzt
 * steht hier nur, was zu Hause dran ist:
 *
 *   - noch nicht angefangen und als Büro-Workout vorgesehen (bueroVorgabe():
 *     Büro-Tag, heute nur vor 16 Uhr) → der Heimteil. Nach 16 Uhr ist niemand
 *     mehr im Büro, dann ist es wieder die ganze Einheit – wie auf der
 *     Startseite.
 *   - mitten im Büro-Workout → weiter der Heimteil (nicht nach jeder fertigen
 *     Übung ein anderer Titel).
 *   - Büro-Teil beendet, oder ganz fertig → alles außer dem, was im Büro
 *     fertig wurde (heimSicht): Was dort liegen blieb, kommt zu Hause dazu.
 *
 * Eine Übung, die „heute zu Hause" verlegt ist, zählt in teilung() schon zum
 * Heimteil.
 *
 * Bleibt zu Hause nichts übrig, ist die Liste leer – und der Tag hat auf dem
 * Handy keinen Termin und keine Aufgabe (seit v297). Bis v296 galt dann die
 * ganze Einheit, „ein Tag ohne Termin sähe aus wie ein Ruhetag": Das war die
 * Ausnahme (wer von Hand alles ins Büro gelegt hatte). Seit die Übungen jeder
 * Woche so liegen, dass möglichst wenig für abends bleibt (js/lage.js), ist
 * es die Regel – etwa jeder Freitag –, und „Workout · 5 Übungen" in To Do
 * hieße an so einem Tag, zu Hause sei noch etwas zu tun. Das Büro-Workout
 * steht weiter im Arbeits-Outlook (bueroText() in js/kalender-vorschau.js).
 * Wird im Büro nicht trainiert, steht ab 16 Uhr wieder die ganze Einheit da
 * (bueroVorgabe() gibt dann null zurück), und was im Büro liegen blieb, steht
 * nach dessen Ende im Rest (heimSicht).
 */
function zuHause(n) {
  let heim = null;
  if (store.istGeteilt(n)) {
    const t = teilung(n);
    if (t) heim = store.workoutMode(n) === 'bw' ? t.heim : t.heimSicht;
  } else {
    const t = bueroVorgabe(n);
    if (t) heim = t.heim;
  }
  return heim ? heim.map((it) => resolve(it, 'db')) : null;
}

/**
 * Alle Einheiten der laufenden Runde mit Tag und Übungen: [{ n, datum, posten }].
 * Die Grundlage der Kalenderdatei – sie nimmt jede Einheit, auch erledigte.
 */
export function kalenderEinheiten({ zusatz = true } = {}) {
  return PLAN.map((w) => ({ n: w.n, datum: effDate(w), posten: posten(w.n, zusatz) }));
}

/** Fokus und Runde für die Kennung: { fokus, runde }. */
export function kalenderRunde() {
  const s = store.getState();
  const f = s.focus || 'standard';
  const runde = (s.rounds || []).filter((r) => (r.focus || 'standard') === f).length + 1;
  return { fokus: String(f).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'plan', runde };
}

/**
 * Die Termine zwischen `von` und `bis` (ISO-Tage, beide eingeschlossen; ohne
 * Grenze alle): [{ kennung, n, datum, dauer, titel, beschreibung, fertig }],
 * nach Tag sortiert. Eine Einheit ohne Übungen – ein Termin schont an dem Tag
 * alles – ist kein Termin, wie in der Kalenderdatei; am Tag danach rückt sie
 * nach und ist wieder einer. `fertig`: abgeschlossen (completedMode()).
 *
 * `runde` setzt die Nummer der Runde in der Kennung – nur für die Ferne der
 * Kalender-Vorschau, die Runden vorausrechnet, die es noch nicht gibt
 * (js/kalender-vorschau.js). Dort steht die Zahl fest (die laufende plus eins,
 * plus zwei …), egal ob das gespielte Rundenende ein Protokoll ablegen konnte;
 * beim echten legt rundeWeiter() immer eins ab, und die Kennung ist dieselbe.
 */
export function kalenderTermine({ von = null, bis = null, zusatz = true, runde = null } = {}) {
  const r = kalenderRunde();
  const vorn = `${r.fokus}-${runde === null ? r.runde : runde}`;
  const drin = (d) => !!d && (!von || d >= von) && (!bis || d <= bis);
  const out = [];
  const termin = (kennung, n, datum, name, liste) => {
    const t = terminText(name, liste);
    out.push({
      kennung, n, datum, dauer: t.dauer, titel: t.titel, beschreibung: t.beschreibung,
      fertig: !!completedMode(n),
    });
  };
  // Der Titel ohne Nummer: „Workout · 5 Übungen · 15 Sätze" (v271) – „Die
  // Workout Nummer ist mir in to Do und Kalender und in meiner App übrigens
  // komplett egal". Die Nummer bleibt in der Kennung, an der das Skript
  // Termin und Aufgabe wiederfindet; den neuen Titel gleicht es beim nächsten
  // Lauf an (terminAngleichen_(), todoAbgleichen_() in
  // kalender/workout-kalender.gs) – ohne neuen Code dort.
  PLAN.forEach((w) => {
    const datum = effDate(w);
    if (!drin(datum)) return;
    // Seit v291 bei „Büro + Zuhause" nur, was zu Hause dran ist (zuHause()).
    const liste = (zusatz && zuHause(w.n)) || posten(w.n, zusatz);
    if (liste.length) termin(`${vorn}-${w.n}`, w.n, datum, 'Workout', liste);
  });
  if (zusatz) {
    let heute = null;
    store.customs().forEach((c) => {
      const z = ZUSATZ_NAME.exec(c.name);
      if (!z) return;
      let datum = store.startedOn(c.id);
      if (!store.isStarted(c.id)) {
        // Unberührt steht er nur an dem Tag im Kalender, an dem die App ihn
        // als Einheit des Tages zeigt.
        if (heute === null) heute = naechsteEinheit();
        datum = heute === c.id ? todayISO() : null;
      }
      if (!drin(datum)) return;
      const liste = posten(c.id, true);
      if (liste.length) termin(`${vorn}-z${z[1]}`, c.id, datum, c.name, liste);
    });
  }
  const rang = (t) => (typeof t.n === 'number' ? t.n : 1e6);
  return out.sort((a, b) => a.datum.localeCompare(b.datum) || rang(a) - rang(b) || a.kennung.localeCompare(b.kennung));
}

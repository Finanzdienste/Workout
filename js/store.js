import { daysBetween, todayISO } from './dates.js';

const KEY = 'workout.state.v1';

/* Die Ablage liegt in einem eigenen Schlüssel, und das hat einen gemessenen
 * Grund: `persist()` schreibt bei **jedem abgehakten Satz** den ganzen Zustand.
 * Ein abgeschlossener Durchlauf über 84 Einheiten ist dabei rund 65 KB groß,
 * und vorher lagen alle im selben Schlüssel:
 *
 *     1 abgelegte Runde   65 KB je abgehaktem Satz
 *     3 Runden           194 KB
 *     5 Runden           324 KB
 *
 * Das wuchs mit jedem Durchlauf und wurde nie wieder kleiner – auf einem Handy
 * mitten im Training ist das die eine Stelle, an der die App von selbst träger
 * wird, je länger man sie benutzt.
 *
 * Ehrlich dazugesagt: Der *laufende* Durchlauf steht weiterhin im
 * Hauptschlüssel und muss das auch, denn er ändert sich bei jedem Tipp. Der
 * Schreibweg ist also nicht klein, sondern **begrenzt** – höchstens eine Runde
 * statt einer Runde plus allem, was je vorher war. Die Ablage selbst ändert
 * sich nur beim Neustart des Plans, beim Zurückholen und beim Einlesen einer
 * Sicherung, also zwei-, dreimal im halben Jahr.
 *
 * Nachgemessen wird das in tests/test-speicher.mjs, nicht nur behauptet. */
const KEY_RUNDEN = 'workout.rounds.v1';
// Der Stand direkt vor dem letzten Import, damit er sich zurückholen lässt.
const KEY_VOR_IMPORT = 'workout.state.v1.vorImport';

const DEFAULT_STATE = {
  // Die zuletzt gewaehlte Variante: 'db' (Hanteln) | 'bw' (Bodyweight). Kein
  // Standard, sondern ein Ausgangspunkt - eine Einheit, die noch keine eigene
  // Wahl hat, faengt damit an. Siehe modusWahl() in js/app.js.
  mode: 'db',
  shift: 0,              // Tage, um die der noch offene Plan verschoben ist
  useExerciseRest: true, // Pause je Übung statt einer festen Länge
  restSeconds: 90,       // feste Pause, wenn useExerciseRest aus ist; 0 = keine
  shareCount: 0,         // wie oft der Link oder der Stand weitergeschickt wurde
  share: true,           // Stand an den Betreiber melden (nur wenn js/config.js einen Server nennt)
  deviceId: null,        // zufällige Kennung dieses Geräts für genau diese Meldung
  lastShare: null,       // { on, ok, msg } – wann zuletzt gemeldet wurde und was schiefging
  tabs: ['stats'],       // frei wählbare Reiter unten; Dashboard und Mehr stehen immer
  level: 'geuebt',       // Erfahrung: anfaenger | geuebt | fortgeschritten – skaliert die Startgewichte
  // Eigene Wahl der Fassung je Übung: { <Plan-Übung>: <gewählte Übung> }.
  // Schlägt die Erfahrungsstufe, in beide Richtungen – siehe
  // anfaengerFassung() in js/plan.js. Der Schlüssel ist immer die Übung, wie
  // sie im Plan steht, nie die gerade angezeigte.
  fassung: {},
  focus: 'standard',     // Trainingsfokus – welche Planvariante gilt (siehe js/data.js)
  theme: 'orange',       // Farbdesign: orange | rosa | blau | gruen | violett
  name: '',              // Anzeigename – steht nur in diesem Browser, kein Konto
  greeted: false,        // Willkommensseite gesehen
  sound: true,           // Töne: Pausenende, Start, Übung fertig, Workout komplett
  soundSets: true,       // zusätzlich ein kurzer Ton bei jedem abgehakten Satz
  notify: false,         // Systemhinweis am Pausenende, wenn die App im Hintergrund ist
  // Erinnerung am Trainingstag: { an, werktags, wochenende }, Uhrzeiten "HH:MM".
  // Getrennte Zeiten, weil der Tag anders läuft: unter der Woche nach der
  // Arbeit, am Wochenende früh. Siehe js/erinnerung.js.
  erinnerung: { an: false, werktags: '16:00', wochenende: '06:30' },
  // Tage, an denen etwas anderes ansteht: [{ datum, name, schont }]. `schont`
  // ist einer der Körbe aus js/termine.js. Am Termintag und am Tag davor fallen
  // die betroffenen Übungen aus der Einheit – siehe dort, auch zu dem Preis:
  // Die Woche verfehlt dann ihr Ziel für diese Gruppen.
  termine: [],
  // Welche Stangen und Scheiben es hier gibt: { lh: {stange, scheiben}, kh: … }.
  // null heißt „nicht eingetragen" – dann rechnet die App mit freien Schritten
  // wie früher, statt sich einen Scheibensatz auszudenken. Siehe js/scheiben.js.
  scheiben: null,
  // Aufwärmsätze über den schweren Übungen anzeigen. Steht auf an: Wer sie
  // nicht will, tippt einmal; wer sie braucht, weiß meist nicht, dass es sie
  // gäbe. Siehe aufwaermsaetze() in js/gewichte.js.
  aufwaermen: true,
  // Der Fingerabdruck des Plans, unter dem der laufende Verlauf entstanden ist
  // – je Fokus. Ändert sich der Plan (neue Übungen, neu verteilt), zeigt ein
  // alter Eintrag auf etwas anderes als das, was gemacht wurde. Siehe
  // planWechsel() in js/tagstart.js.
  planStand: {},
  // Dasselbe für die Satzzahlen allein (PLANS[f].saetze) – siehe satzWechsel()
  // in js/tagstart.js.
  planSaetze: {},
  // Übungen, die von Hand nach vorn geholt wurden, weil sie sonst regelmäßig
  // ausfallen. Kostet womöglich einen zusätzlichen Umbau – siehe js/muster.js.
  vorne: [],
  // Supersätze: zwei verträgliche Übungen im Wechsel statt lange Pausen.
  // Welche zwei zusammenpassen, entscheidet js/supersatz.js.
  supersatz: false,
  // „Büro + Zuhause" (v279): eine Einheit, zwei Orte – im Büro, was ohne
  // Hanteln gut geht, zu Hause der Rest mit Hanteln. Gilt nur zusammen mit
  // `mode: 'db'` (bueroAn() in js/buero.js). `bueroWahl` ist die eigene
  // Zuordnung je Übung, wo sie von der Vorgabe abweicht: { exId: 'buero' |
  // 'heim' }. An der Einheit selbst steht `teil: true`, sobald sie im Büro
  // angefangen wurde (bueroStart()); ihr Modus sagt dann, wo man gerade ist –
  // 'bw' im Büro, 'db' zu Hause.
  teilen: false,
  bueroWahl: {},
  // „Heute zu Hause" (v282): Übungen, die nur in einer Einheit vom Büro nach
  // Hause verlegt sind – { n: { tag, ex: [exId] } }. `tag` ist der Tag, für
  // den das gilt; siehe heimHeute().
  heimHeute: {},
  rest: null,            // laufende Pause: { endsAt, total, next }
  weights: {},           // Arbeitsgewicht je Übung in kg, vom Nutzer gepflegt
  bands: {},             // Bandstärke je Übung: 'gelb' (leicht) oder 'rot' (schwer)
  // Übungen, die abgewählt sind. Wie `fehlt` eine Liste des *Abgewählten*: Ein
  // leeres Feld heißt „alle da", und neue Übungen im Katalog sind automatisch
  // an. Der Plan ersetzt sie wie eine Übung, deren Gerät fehlt – siehe
  // js/vorrat.js.
  ausUebungen: [],
  // Geräte, die gerade *nicht* da sind – IDs aus GERAETE in js/vorrat.js.
  //
  // Abgewählt statt angewählt, und das ist der ganze Trick: Ein leeres Feld
  // heißt „alles da". Wer die App seit Monaten benutzt, merkt vom Vorrat
  // deshalb nichts, und eine Sicherung ohne dieses Feld schaltet nicht
  // versehentlich den halben Plan ab. Entstanden bei den Eltern, ohne Bänder
  // und ohne Klimmzugstange.
  fehlt: [],
  friends: {},           // zuletzt geschickter Stand anderer: { id: { n, w, s, kg, r, p, d, am } }
  customs: [],           // eigene Einheiten: [{ id: 'c1', name, ex: [{id, sets}], warum? }]
                         // `warum` nur am Zusatztag: woher seine Übungen kommen (normWarum())
  session: null,         // laufendes Training: { n }
  clock: null,           // Uhr der Einheit: { n, on, spent, since, halt } – siehe startSession()
  lastBackup: null,      // { on, done } – Stand der letzten Sicherung
  // Hat der Browser zugesagt, diesen Speicher nicht von selbst freizugeben?
  // Ergebnis von storage.persist(), einmal beim Start erfragt – gemerkt, damit
  // die Einstellungen den Stand nennen können, statt ihn zu behaupten.
  dauerhaft: false,
  // Stand der zuletzt erzeugten Kalenderdatei: { on, shift, seq }. Aus `shift`
  // ergibt sich, ob die Termine im Kalender noch stimmen; `seq` zählt hoch,
  // damit ein erneuter Import die alten Termine überschreibt statt sie stehen
  // zu lassen.
  lastIcs: null,
  // Google Kalender automatisch (js/kalender-sync.js): { token, url, minuten,
  // erinnerung } oder null. Das Kennwort entsteht beim ersten „Code kopieren"
  // und bleibt dann – ein zweites Kopieren gibt denselben Code. Es reist mit
  // Sicherung und Exportdatei: Ein neues Handy, das die Sicherung einliest,
  // schickt danach von selbst weiter. Was nur dieses Gerät angeht (seine
  // Kennung für das Skript, der Zähler, wann zuletzt etwas ankam), steht nicht
  // hier, sondern in workout.kalender.v1 – stünde „zuletzt angekommen" im
  // Zustand, änderte jede Sendung den Zustand und löste die nächste aus.
  // Geprüft wird über normKalender(), beim Laden und beim Einlesen.
  kalender: null,
  rounds: [],            // abgeschlossene Durchläufe: [{ finishedOn, log, verlassen? }]
  // Tage, an denen der laufende Verlauf schon einmal verlassen wurde und aus
  // der Ablage zurückkam (wechsleFokus()): ['2026-09-23', …]. Das finishedOn
  // der zurückgeholten Runde ginge sonst verloren, und mit ihm der Tag, ab dem
  // ausfallTage() in js/plan.js nicht mehr nach diesem Plan rechnen darf.
  verlassen: [],
  // Angehakte Verletzungen als IDs aus js/injuries.js. Sie gelten für alle
  // kommenden Trainings, bis der Haken wieder weg ist – nicht nur für heute.
  injuries: [],
  tab: 'dashboard',      // zuletzt sichtbarer Tab, damit ein Neuladen nicht herausreißt
  // Zusätzliche Wiederholungen im Bodyweight-Modus, je Übung. Dort gibt es
  // kein Gewicht, das man erhöhen könnte – die Steigerung sind die Wdh.
  bwPlus: {},
  // Stufen, in die die App von selbst hochgestuft hat: ['geuebt', ...].
  // Jeder Schritt kommt genau einmal. Wer danach von Hand zurückstellt, wird
  // nicht wieder hochgestuft – sonst wäre die Wahl keine.
  aufstiege: [],
  // Der zuletzt vollzogene Aufstieg, solange der Hinweis noch nicht weggetippt
  // ist: { nach, von, am, einheiten, tonnen }.
  aufstieg: null,
  // Wochen, für die der Zusatztag ausdrücklich weggetippt wurde. Ohne dieses
  // Gedächtnis legt ihn der nächste Start wieder an – „brauch ich nicht" wäre
  // dann keine Antwort, sondern eine Wiederholungsschleife.
  zusatzNein: [],
  // Ein von selbst angelegter Zusatztag, solange sein Hinweis offen ist:
  // { id, name, woche, uebungen, saetze, fehlt, gruppen, am }. Die Einheit
  // selbst steht in `customs` und bleibt auch, wenn der Hinweis weg ist.
  zusatztag: null,
  // Liegen gebliebene Einheiten, die sich am Folgetag selbst abgeschlossen
  // haben, solange die Zeile dazu auf der Startseite steht:
  // { am, einheiten: [{ n, tag, done, total }] }. `am` ist der Tag des
  // Abschlusses, `tag` der Tag der Einheit (ihr startedOn), `done`/`total` die
  // Sätze, mit denen sie abgeschlossen wurde. Seit v244 ohne Knopf – weg geht
  // sie von selbst: mit dem ersten Eintrag in einer anderen Einheit, mit einem
  // Eintrag in einer Einheit der Zeile oder ihrem Zurücksetzen (die gehört
  // dann nicht mehr dazu), mit einem neuen Tagesabschluss und spätestens nach
  // dem Tag danach (ABSCHLUSS_ZEILE_TAGE). Siehe tagAbschliessen() in
  // js/app.js; gelesen wird nur über tagesabschluss() hier, das prüft, statt
  // zu glauben.
  tagesabschluss: null,
  // (Hier stand bis v241 `letzterEintrag: { n, at }` – ein Platz für alle
  // Einheiten. Er steht jetzt je Einheit im Protokoll, `zuletzt` unten;
  // eintragUmziehen() holt einen alten Stand nach.)
  //
  // Ein abgeschaffter Trainingsfokus, auf den dieses Gerät noch stand, solange
  // der Hinweis dazu offen ist: { von, nach, am, abgelegt }. `von` und `nach`
  // sind Klarnamen, keine Schlüssel – den alten Plan gibt es nicht mehr, und
  // sein Name steht sonst nirgends. Siehe fokusUmzug() in js/tagstart.js.
  fokusUmzug: null,
  // Dasselbe eine Etage tiefer: Der Fokus bleibt, aber der *Inhalt* des Plans
  // ist ein anderer geworden. Siehe planWechsel() in js/tagstart.js.
  // { fest, einheiten, repariert, fokus }: `einheiten` zählt die
  // festgeschriebenen Einheiten, `repariert` die von festReparieren() wieder
  // vervollständigten – getrennt, weil beide Hinweise zugleich offen sein können.
  planUmbau: null,
  // { [workoutNo]: { db: {exId: [{w,done,wie}]}, bw: {...}, mode, startedOn,
  //                   soll, nach, fest, festAus, festNetto, paare, lage } }
  // Je Satz:
  //   w    benutztes Gewicht, beim Abhaken mitgeschrieben
  //   done abgehakt
  //   wie  'unter' | 'drin' | 'oben' – wo im Wiederholungsbereich der Satz
  //        lag, falls beantwortet. Fehlt, wenn die Frage übergangen wurde;
  //        das ist der Normalfall und kostet nichts.
  //   seite 'l' | 'r' – bei einer einseitigen Übung („je Bein") die Seite,
  //        die schon steht, solange die andere fehlt. Mit der zweiten wird
  //        der Satz `done`, und `seite` geht weg (updateSet()). Ein halber
  //        Satz zählt nirgends als Satz, aber als angefangen.
  // Je Einheit, neben mode und startedOn:
  //   soll    Satzzahl je Übung an diesem Tag, beim ersten Anzeigen festgehalten
  //   nach    wie viele Sätze davon Nacharbeit waren, je Übung (merkeNach())
  //   nachFest  die Nacharbeit der Einheit, festgehalten mit dem ersten Satz:
  //           { db: { exId: k }, bw: { … } } – ab da gilt sie, statt neu
  //           gerechnet zu werden (halteNachFest(), nacharbeit() in js/plan.js)
  //   nachWarum  woher diese Nacharbeit kam, im selben Schritt festgehalten:
  //           { db: { exId: { g: [Gruppe], q: [[n, exId, abgehakt, von]] } },
  //           bw: { … } } – die Zeile unter der Satzzahl (nachWarum() in js/plan.js)
  //   fest    nach einem Planwechsel die eigene Übungsliste
  //           [{ id, sets, bwSets }] – ohne Nacharbeit, die kommt in exOf()
  //           dazu; `bwSets` fehlt, wo es gleich `sets` ist, und in Listen
  //           von vor dieser Angabe (dort gilt `sets` für beide Modi)
  //   festNetto  die Satzzahlen in `fest` sind ohne Nacharbeit – geprüft von
  //           festNachReparieren() in js/tagstart.js, einmal je Liste
  //   festAus woher `fest` stammt: der Stand des Plans davor oder der, unter
  //           dem das Protokoll entstand (planWechsel()), oder der Plan, aus
  //           dem festReparieren() die Liste vervollständigt hat
  //           (festErsetzen()). Fehlt nur an Listen aus Planwechseln bis
  //           v219, darunter den kurzen von v215 – und nur die repariert
  //           festReparieren() in js/tagstart.js, gegen den Plan, aus dem sie kamen.
  //   paare   je Modus die Supersatz-Paarung, festgehalten mit dem ersten
  //           abgehakten Satz: { db: { key, gruppen: [[id, id], [id]] } }
  //           (superGruppen() in js/app.js)
  //   zusatz  nur an Planeinheiten: der in diese Einheit eingefügte
  //           Zusatztag, festgehalten mit dem ersten Eintrag und nie
  //           überschrieben: { woche, ex: [{ id, sets, bwSets }], warum:
  //           { exId: { g, q } } }. Seine Sätze stehen im gewohnten Eimer
  //           (db/bw), gehören in der Wochenbilanz aber der Woche `woche`
  //           (halteZusatz(), festerZusatz() und einheitEx() in js/plan.js).
  //           Verwerfen und Zurücksetzen löschen ihn.
  //   weiterAm  der letzte spätere Tag, an dem in dieser Einheit in einer
  //           Sitzung und nach einer Pause von mindestens LIEGT_AB_MS wieder
  //           abgehakt wurde – „Doch noch weitermachen" nach dem
  //           Tagesabschluss (eingetragen()). startedOn bleibt der Tag
  //           der Einheit (Kalender, Statistik); weiterAm zählt nur für die
  //           Frage „heute schon trainiert?" (trainiertAm()).
  //   zuletzt  der letzte Eintrag in dieser Einheit, in ms (eingetragen()).
  //           Daran erkennt der Tagesabschluss, ob an einer Einheit von
  //           gestern eben noch trainiert wurde (über Mitternacht) oder ob sie
  //           liegt (lebenszeichen()). Gelesen nur über eintragZuletzt().
  //   lage    nur an Planeinheiten, seit v297 und nur mit „Büro + Zuhause":
  //           { l, p, ex } – die Verteilung, unter der diese Einheit
  //           angefangen wurde ('b' für den Plan, sonst '4', '34', '3', '2',
  //           '1'), ihre Stelle in der Woche (0 bis 3) und ihre Liste
  //           [[id, sets, bwSets]] (js/lage.js). Fehlt, wenn es der Plan an
  //           seiner eigenen Stelle war. Geschrieben mit dem ersten Handgriff
  //           (syncStartedOn()), weg, wenn die Einheit wieder leer ist. Die
  //           Einheit liest ihre Übungen ab da aus dem Vermerk, die übrigen
  //           der Woche nehmen, was von der Verteilung noch offen ist.
  log: {},
};

function clone(o) { return JSON.parse(JSON.stringify(o)); }

/**
 * Die Stufe des Zustands – für den Abgleich zwischen Geräten (v287,
 * js/sicherung.js „Abgleich zwischen Geräten").
 *
 * importJSON() lässt Felder fallen, die es nicht kennt. Zwei Geräte mit
 * demselben Schlüssel teilen sich einen Stand; läuft auf einem noch eine
 * ältere Fassung der App, übernähme es den Stand des anderen ohne das neue
 * Feld und schriebe ihn so zurück – das Feld wäre für beide weg. Darum trägt
 * jeder Stand, der zum Server geht, diese Zahl, und ein Gerät mit kleinerer
 * Zahl gleicht nicht ab, bis seine App aktualisiert ist.
 *
 * **Hochzählen, wenn DEFAULT_STATE ein Feld bekommt** (oder eines seine
 * Bedeutung so ändert, dass eine ältere App es falsch zurückschriebe).
 * tests/test-abgleich-kern.mjs hält die Liste der Felder fest und wird rot,
 * wenn sie sich ändert, ohne dass die Stufe mitgeht.
 */
export const STAND_STUFE = 1;

/** Die Felder des Zustands, sortiert – für die Prüfung oben. */
export const standFelder = () => Object.keys(DEFAULT_STATE).sort();

/** Was beim Abgleich auf dem Gerät bleibt, auf dem es steht (importJSON()). */
const ABGLEICH_HIER = ['tab', 'rest', 'fokusOffen', 'dauerhaft', 'lastBackup'];

// Muss vor load() stehen: load() läuft schon bei der Modulauswertung, und eine
// weiter unten deklarierte Variable wäre dort noch nicht initialisiert.
let wandert = false;

/**
 * Zählt jede Änderung am Stand – für Zwischenergebnisse, die an ihm hängen und
 * nicht bei jedem Lesen neu gerechnet werden sollen (wochenLagen() in
 * js/lage.js). Zuhören allein reicht dafür nicht: Zwischen persist() und
 * emit() wird schon gelesen.
 *
 * Auch das steht hier oben, aus demselben Grund wie `wandert`: Wandert beim
 * Laden die Ablage einer früheren Runde in ihren eigenen Schlüssel, ruft die
 * Modulauswertung persist() – und das zählt hier hoch. Weiter unten deklariert
 * endete jeder Start mit einem solchen Stand in einem ReferenceError
 * (gefunden von tests/test-heimabende.mjs, Abschnitt 9, bevor es ausgeliefert
 * war).
 */
let standNummer = 0;
export const standNr = () => standNummer;

/**
 * Ein geschickter Stand, auf genau seine Felder und Typen gebracht.
 *
 * Gefunden bei der Durchsicht der ganzen App, und es war das Schwerste auf der
 * Liste: Ein Stand kommt aus einem Link, den *jemand anders* gebaut hat. Geprüft
 * wurden nur `v` und `n`; die Zahlen `w`, `p`, `s` wanderten ungeprüft in die
 * Seite und dann in den Speicher. Ein Link mit einem HTML-Schnipsel statt einer
 * Zahl lief damit als Skript in der App – beim Öffnen, und nach dem Übernehmen
 * bei jedem Öffnen der Statistik wieder.
 *
 * Deshalb hier und nicht an den Anzeigestellen: Was durch diese Funktion geht,
 * sind Zahlen, kurze Zeichenketten und Datumsangaben, und sonst nichts. Sie läuft
 * beim Dekodieren eines Links, beim Speichern eines Freundes, beim Laden und beim
 * Einlesen einer Sicherung – damit auch ein schon gespeicherter Stand entschärft
 * wird, der vor dieser Fassung hereinkam.
 */
const STAND_DATUM = /^\d{4}-\d{2}-\d{2}$/;
const standZahl = (x) => (Number.isFinite(Number(x)) && Number(x) >= 0 ? Math.round(Number(x)) : 0);
// Spitze Klammern haben in einem Namen oder Fokus nichts verloren. Angezeigt
// wird ohnehin maskiert; das hier ist die zweite Sicherung, falls eine
// künftige Anzeigestelle esc() vergisst.
const standText = (x, max) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, max) : '');
export function normStand(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return null;
  const n = standText(roh.n, 40).trim();
  if (!n) return null;
  const out = {
    v: standZahl(roh.v), n,
    w: standZahl(roh.w), s: standZahl(roh.s), kg: standZahl(roh.kg), r: standZahl(roh.r), p: standZahl(roh.p),
    d: STAND_DATUM.test(roh.d) ? roh.d : null,
    f: standText(roh.f, 40),
    z: STAND_DATUM.test(roh.z) ? roh.z : null,
  };
  if (STAND_DATUM.test(roh.am)) out.am = roh.am;
  return out;
}

function normFreunde(freunde) {
  const out = {};
  if (!freunde || typeof freunde !== 'object' || Array.isArray(freunde)) return out;
  Object.entries(freunde).forEach(([id, f]) => {
    const g = normStand(f);
    if (g && /^[\w-]{1,80}$/.test(id)) out[id] = g;
  });
  return out;
}

/**
 * Eigene Workouts aus fremder Hand auf ihre Felder bringen.
 *
 * Eine Sicherung ist eine Datei, die man auch weitergibt – „Sicherung
 * weitergeben" steht als Knopf in der App. Geprüft wurde bisher nur, dass
 * `customs` eine Liste ist. Eine präparierte Kennung landete dann als
 * Attribut in der Seite, und eine Liste mit fehlenden Feldern legte die
 * Ansicht „Eigenes" ohne Fehlermeldung lahm. Gefunden bei der Durchsicht.
 */
function normCustoms(liste) {
  if (!Array.isArray(liste)) return [];
  return liste.map((c) => {
    if (!c || typeof c !== 'object') return null;
    const id = typeof c.id === 'string' && /^c[\w-]{1,40}$/.test(c.id) ? c.id : null;
    if (!id) return null;
    const ex = (Array.isArray(c.ex) ? c.ex : []).map((x) => (x && typeof x.id === 'string'
      && /^[a-z0-9-]{1,60}$/.test(x.id)
      ? { id: x.id, sets: Math.min(10, Math.max(1, Math.round(Number(x.sets)) || 3)) } : null))
      .filter(Boolean);
    const out = { id, name: standText(c.name, 60) || 'Eigenes Workout', ex };
    // Die Herkunft eines Zusatztags (siehe normWarum()) – nur, wenn es eine gibt.
    if (c.warum !== undefined) out.warum = normWarum(c.warum, ex.map((x) => x.id));
    return out;
  }).filter(Boolean);
}

/*
 * Woher die Übungen eines Zusatztags kommen – an seinem Träger in `customs`
 * (`warum`) und, sobald er in einer Einheit festgehalten ist, an log[n].zusatz.
 * Dieselbe Form wie `nachWarum`: je Übung { g: [Gruppe, …], q: [[n, exId,
 * abgehakt, von, Modus], …] }.
 *
 * Auch das reist in der Sicherung mit, und die kommt von irgendwoher. Was hier
 * durchgeht, sind kurze Wörter, kleine ganze Zahlen und bekannte Kennungen –
 * nur für Übungen, die im selben Eintrag stehen. Alles andere fällt weg.
 */
const WARUM_GRUPPE = /^[a-zA-Z]{1,30}$/;
const WARUM_UEBUNG = /^[a-z0-9-]{1,60}$/;
const ganzIn = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
export function normWarum(roh, ids) {
  const out = {};
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return out;
  const erlaubt = new Set(ids || []);
  Object.keys(roh).forEach((id) => {
    const w = roh[id];
    if (!erlaubt.has(id) || !w || typeof w !== 'object' || Array.isArray(w)) return;
    const g = (Array.isArray(w.g) ? w.g : [])
      .filter((x) => typeof x === 'string' && WARUM_GRUPPE.test(x)).slice(0, 2);
    const q = (Array.isArray(w.q) ? w.q : [])
      .filter((t) => Array.isArray(t) && ganzIn(t[0], 1, 999)
        && typeof t[1] === 'string' && WARUM_UEBUNG.test(t[1])
        && ganzIn(t[2], 0, 20) && ganzIn(t[3], 1, 20) && (t[4] === 'db' || t[4] === 'bw'))
      .slice(0, 3)
      .map((t) => [t[0], t[1], t[2], t[3], t[4]]);
    out[id] = { g, q };
  });
  return out;
}

/*
 * Der Tagesabschluss und sein Lebenszeichen aus fremder Hand.
 *
 * Beides reist in der Sicherung mit (importJSON() übernimmt jedes Feld, dessen
 * Vorgabe null ist, mit jedem Typ), und die Zeile auf der Startseite schreibt
 * die Zahlen in die Seite. Was hier durchgeht: ISO-Tage, kleine ganze Zahlen,
 * höchstens acht Einheiten – sonst nichts. Gelesen wird immer über diese
 * Funktionen, nicht über das rohe Feld.
 */
const ABSCHLUSS_TAG = /^\d{4}-\d{2}-\d{2}$/;
export function normAbschluss(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh) || !ABSCHLUSS_TAG.test(roh.am || '')) return null;
  const einheiten = (Array.isArray(roh.einheiten) ? roh.einheiten : [])
    .filter((e) => e && typeof e === 'object' && ganzIn(e.n, 1, 999) && ABSCHLUSS_TAG.test(e.tag || '')
      && e.tag <= roh.am && ganzIn(e.total, 1, 200) && ganzIn(e.done, 0, e.total))
    .slice(0, 8)
    .map((e) => ({ n: e.n, tag: e.tag, done: e.done, total: e.total }));
  return einheiten.length ? { am: roh.am, einheiten } : null;
}

/*
 * Die Verbindung zum Kalender-Skript, auf genau ihre Felder gebracht.
 *
 * Sie kommt aus einer Sicherung oder einer Exportdatei, und hinter `url` geht
 * das Kennwort hinaus. Deshalb nur eine Adresse, die eine Web-App von Google
 * Apps Script ist (…/exec, auch unter einer eigenen Domain eines
 * Google-Workspace-Kontos) – eine Datei, in der jemand eine andere Adresse
 * eingetragen hat, schickt das Kennwort nirgendwohin sonst. Ohne gültiges
 * Kennwort gibt es nichts zu verbinden (null). Die Standards sind die aus
 * js/kalender.js (KALENDER_MINUTEN 17:30, KALENDER_ERINNERUNG 30) – dort
 * nicht importierbar, dieses Modul steht ganz unten; tests/test-kalender-sync.mjs
 * vergleicht beide.
 */
export const KALENDER_URL = /^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[A-Za-z0-9.-]{1,100})\/s\/[A-Za-z0-9_-]{10,200}\/exec$/;
export const KALENDER_TOKEN = /^[A-Za-z0-9_-]{16,128}$/;
const kalGanz = (x, lo, hi, standard) => (Number.isInteger(x) && x >= lo && x <= hi ? x : standard);
export function normKalender(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return null;
  if (typeof roh.token !== 'string' || !KALENDER_TOKEN.test(roh.token)) return null;
  return {
    token: roh.token,
    url: typeof roh.url === 'string' && KALENDER_URL.test(roh.url) ? roh.url : null,
    minuten: kalGanz(roh.minuten, 0, 1439, 17 * 60 + 30),
    erinnerung: kalGanz(roh.erinnerung, 0, 1440, 30),
  };
}

/** Der letzte Eintrag von v241: { n, at } mit einer Kennung wie im Protokoll und ms – sonst null. */
function normEintrag(roh) {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return null;
  const n = String(roh.n ?? '');
  if (!/^(\d{1,3}|c[\w-]{1,40})$/.test(n) || !Number.isFinite(roh.at) || roh.at <= 0) return null;
  return { n, at: roh.at };
}

/**
 * Ein Stand von v241 (beim Laden, aus einer Sicherung): Sein `letzterEintrag`
 * zieht in die Einheit um, zu der er gehört (`zuletzt`), wenn dort nichts
 * Neueres steht – und das alte Feld ist weg. Ein Wert aus der Zukunft zieht mit
 * um und zählt dort so wenig wie vorher (eintragZuletzt()).
 */
function eintragUmziehen(s, roh) {
  delete s.letzterEintrag;
  const l = normEintrag(roh);
  const e = l && s.log && typeof s.log === 'object' ? s.log[l.n] : null;
  if (!e || typeof e !== 'object' || Array.isArray(e)) return;
  if (!(Number.isFinite(e.zuletzt) && e.zuletzt >= l.at)) e.zuletzt = l.at;
}

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const state = Object.assign(clone(DEFAULT_STATE), parsed);
    // Das Betreiber-Passwort lag früher hier. Es gehört in den Tab-Speicher
    // (siehe adminPassMerken in js/app.js) und nicht in eine Sicherungsdatei –
    // ein alter Stand wird deshalb beim Laden davon befreit.
    if ('adminPass' in state) delete state.adminPass;
    state.friends = normFreunde(state.friends);
    state.customs = normCustoms(state.customs);
    state.tagesabschluss = normAbschluss(state.tagesabschluss);
    state.kalender = normKalender(state.kalender);
    eintragUmziehen(state, state.letzterEintrag);
    // Die Ablage: Steht sie noch im Hauptschlüssel, gilt sie und wird gleich
    // ausgelagert – das ist entweder ein Stand aus der Fassung davor oder ein
    // von Hand gesetzter (Sicherung, Tests). Sonst kommt sie aus ihrem eigenen
    // Schlüssel.
    if (Array.isArray(parsed.rounds)) {
      state.rounds = parsed.rounds;
      wandert = true;
    } else {
      const roh = localStorage.getItem(KEY_RUNDEN);
      if (roh !== null) {
        try { state.rounds = JSON.parse(roh) || []; } catch { state.rounds = []; }
      }
    }
    // Wer schon etwas gespeichert hat, ist nicht neu hier: Die Willkommensseite
    // fragt nach dem Namen und erklärt die App – für jemanden, der seit Wochen
    // trainiert, wäre sie eine Zumutung. Der Schlüssel fehlt genau dann, wenn
    // der Stand aus einer Fassung vor der Seite stammt.
    if (!('greeted' in parsed)) {
      state.greeted = true;
      // Und dann fehlt auch der Name. Diese App ist für einen bestimmten
      // Menschen gebaut, und dessen Stand ist genau der, in dem `greeted` noch
      // nicht vorkam – also trägt er sich hier selbst ein. Wer den Namen nicht
      // will, ändert ihn unter Mehr in einer Zeile.
      if (!state.name) state.name = 'Tobi';
    }
    /*
     * Ein Aufstieg, der als „schon dagewesen" gebucht ist, obwohl er nie
     * stattgefunden hat.
     *
     * `aufstiege` merkt sich vollzogene Schritte, damit die App niemanden
     * zweimal hochstuft. Eingetragen wurde bis eben aber auch, wer seine Stufe
     * *selbst* wählte – und das tut jeder genau einmal, bei der Einrichtung.
     * Wer dort „Anfänger" antippte, hatte damit den einzigen Aufstieg, den es
     * für ihn gibt, im selben Moment verbraucht: Die App hätte ihn nie
     * hochgestuft, egal wie lange er trainiert.
     *
     *     „Wenn die App mich bisher noch nicht hochgestuft hat, bin ich ja
     *      anscheinend noch Anfänger."
     *
     * Eben nicht. Deshalb hier die Heilung, und sie ist eindeutig: Ein Eintrag
     * über der eigenen Stufe kann kein vollzogener Aufstieg sein – dann stünde
     * die Stufe dort. Er kommt weg, und ab dem nächsten abgehakten Satz zählt
     * die App wieder mit.
     */
    const RANG = ['anfaenger', 'geuebt', 'fortgeschritten'];
    if (Array.isArray(state.aufstiege)) {
      const meine = RANG.indexOf(state.level || 'geuebt');
      state.aufstiege = state.aufstiege.filter((k) => RANG.indexOf(k) <= meine);
    }
    return state;
  } catch {
    return clone(DEFAULT_STATE);
  }
}

let saveTimer = null;

/**
 * Warum nicht gespeichert werden kann – und das sind zwei verschiedene Lagen.
 *
 *   'gesperrt'  Der Browser lässt gar nicht erst speichern: privates Fenster,
 *               eingebettete Ansicht, Website-Daten blockiert. Nichts von dem,
 *               was eingetragen wird, überlebt das Neuladen – aber es war auch
 *               nie etwas da.
 *
 *   'voll'      Es ging bisher, und jetzt nicht mehr. Das ist die gefährliche
 *               Lage: Ein halbes Jahr Training liegt gespeichert, der heutige
 *               Satz kommt nicht mehr dazu, und der Rat „öffne die Seite direkt
 *               im Browser" hilft daran gar nichts. Hier gehört die Sicherung
 *               hin, sofort.
 *
 * Vorher stand für beides derselbe Satz da, und er beschrieb nur die erste.
 */
function warumNicht(fehler) {
  // Chrome/Safari melden QuotaExceededError, Firefox NS_ERROR_DOM_QUOTA_REACHED,
  // ältere Fassungen nur den Code 22. Alles andere ist eine Sperre.
  const name = fehler && (fehler.name || '');
  const code = fehler && fehler.code;
  return (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || code === 22 || code === 1014) ? 'voll' : 'gesperrt';
}

let speicherFehler = null;

let storageOk = (() => {
  try {
    localStorage.setItem(`${KEY}.probe`, '1');
    localStorage.removeItem(`${KEY}.probe`);
    return true;
  } catch (e) {
    // Beim Start ist auch ein voller Speicher eine Sperre: Es gibt noch nichts
    // zu retten, und der einzige Rat wäre derselbe wie bei jeder anderen.
    speicherFehler = 'gesperrt';
    return false;
  }
})();

/*
 * Die Ablage hat ihren eigenen Fehlerstand.
 *
 * Gefunden bei der Durchsicht der App: Scheiterte das Schreiben der Ablage
 * (Speicher voll), setzte schreibeRunden() die Warnung – und das nächste
 * write() des Hauptschlüssels, der ohne das gerade abgelegte Protokoll kleiner
 * war und passte, nahm sie 120 ms später wieder weg. Nach dem Neuladen war die
 * Runde weg, ein halbes Jahr Training, und niemand war gewarnt worden.
 *
 * Jetzt: restartPlan() und wechsleFokus() rollen zurück, wenn die Ablage nicht
 * geschrieben werden kann, und dieser Fehler bleibt stehen, bis ein Schreiben
 * der Ablage gelingt – write() rührt ihn nicht an.
 */
let rundenFehler = null;
// Liegt die Ablage noch im Hauptschlüssel (alte Fassung) und ließ sie sich
// nicht umziehen, muss write() sie dort lassen – sonst wäre sie weg.
let rundenImHaupt = false;

/** false, wenn der Browser nichts speichern kann – Eintragungen sind flüchtig. */
export function canPersist() { return storageOk && !rundenFehler; }

/** 'gesperrt', 'voll' oder null – siehe warumNicht(). */
export function speicherGrund() { return !storageOk ? speicherFehler : rundenFehler; }

/** Eintragungen werden gespeichert, nur die Ablage einer Runde ging nicht. */
export function ablageKlemmt() { return storageOk && !!rundenFehler; }

// Kam die Ablage aus dem Hauptschlüssel, muss sie **sofort** in ihren eigenen –
// nicht erst beim nächsten abgehakten Satz. Dazwischen hätte der Hauptschlüssel
// sie beim ersten write() verloren, während der neue noch leer wäre.
if (wandert) {
  if (!schreibeRunden()) rundenImHaupt = true;
  persist();
}

function write() {
  saveTimer = null;
  const vorher = canPersist();
  try {
    // Ohne die Ablage – die steht in KEY_RUNDEN und ändert sich fast nie.
    const { rounds, ...schlank } = state;
    localStorage.setItem(KEY, JSON.stringify(rundenImHaupt ? state : schlank));
    storageOk = true;
    speicherFehler = null;
  } catch (e) {
    storageOk = false;
    speicherFehler = warumNicht(e);
  }
  // Beim Wechsel melden, in **beide** Richtungen. Nötig, weil dieser
  // Schreibvorgang *nach* dem Rendern läuft – persist() wartet 120 ms. Ohne
  // diese Meldung stünde die Warnung einen verlorenen Satz zu spät da; und
  // wäre nur das Scheitern gemeldet, bliebe sie nach dem Aufräumen kleben, bis
  // von selbst etwas anderes neu zeichnet. Wer darauf reagiert: js/app.js.
  if (canPersist() !== vorher) emit();
}

/** Die Ablage schreiben. Nur aufrufen, wo sie sich wirklich ändert. true, wenn es ging. */
function schreibeRunden() {
  try {
    localStorage.setItem(KEY_RUNDEN, JSON.stringify(state.rounds || []));
    rundenFehler = null;
    rundenImHaupt = false;
    return true;
  } catch (e) {
    rundenFehler = warumNicht(e);
    return false;
  }
}

/**
 * Eine Änderung, die die Ablage betrifft, nur ganz oder gar nicht.
 * `aendern` schreibt am Zustand; gelingt danach das Ablegen nicht, kommt der
 * vorherige Zustand zurück, und es bleibt beim Fehler. Rückgabe: ob es ging.
 */
function mitAblage(aendern) {
  // Die Zeile zum Tagesabschluss gehört dazu: Ein Fokuswechsel nimmt sie weg
  // (wechsleFokus()), und scheitert er am vollen Speicher, steht sie wieder da
  // – sonst wäre sie still verschwunden, obwohl sich sonst nichts geändert hat.
  const vorher = {
    log: state.log, rounds: state.rounds, shift: state.shift, focus: state.focus,
    session: state.session, clock: state.clock, rest: state.rest, verlassen: state.verlassen,
    tagesabschluss: state.tagesabschluss,
  };
  state.rounds = [...(state.rounds || [])];
  aendern();
  if (!schreibeRunden()) {
    Object.assign(state, vorher);
    emit();
    return false;
  }
  persist();
  emit();
  return true;
}

function persist() {
  standNummer += 1;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 120);
}

/**
 * Ausstehenden Schreibvorgang sofort ausführen. Nötig, bevor die App in den
 * Hintergrund geht: mobile Browser verwerfen die Seite dort ohne Vorwarnung,
 * und der letzte abgehakte Satz wäre sonst verloren.
 */
export function flush() {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  write();
}

/**
 * Alle, die zuhören, nach einer Änderung. `was` sagt es genauer, wo das einen
 * Unterschied macht: 'pause' – geändert hat sich allein die laufende Pause
 * (setRest() – Start, Ende, „+30 s"); 'ansicht' – nur, was die App gerade
 * zeigt (der Reiter, die offene Einheit; setSetting() aus js/app.js, seit
 * v247). Die Vorschau für den Kalender liest beides nicht und rechnet dann
 * nicht neu (kalenderGeaendert() in js/kalender-sync.js); die Sicherung hört
 * wie immer und zählt beides ohnehin nicht als Änderung (SICHERUNG_FLUECHTIG
 * in js/sicherung.js).
 */
function emit(was) {
  listeners.forEach((fn) => fn(state, was));
}

/** `fn(state, was)` nach jeder Änderung – `was` siehe emit(). */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() { return state; }

/**
 * Die Wahl unter Mehr – sie gilt für jede Einheit, die noch nicht angefasst ist.
 *
 * Eine Einheit trägt ihre eigene Variante erst, wenn in ihr etwas steht
 * (updateSet(), completeWorkout()). Bis v229 legte aber schon das bloße
 * Ansehen ihrer Übungsliste einen Eintrag mit dem damaligen Modus an (ensure()),
 * und der überstimmte danach jede neue Wahl: Workout 2 einmal vorab
 * angeschaut, dann auf Bodyweight gestellt – und Workout 2 kam beim nächsten
 * Training trotzdem mit Hanteln, entgegen „die nächsten nehmen sie von
 * selbst". ensure() setzt deshalb keinen Modus mehr, und was aus der Zeit davor
 * noch so dasteht, gibt die Wahl hier frei. Trainiertes und Abgeschlossenes
 * bleibt in seiner Variante.
 */
export function setMode(mode, teilen = false) {
  state.mode = mode === 'bw' ? 'bw' : 'db';
  // „Büro + Zuhause" gibt es nur mit Hanteln; jede Wahl unter Mehr sagt es neu.
  state.teilen = !!teilen && state.mode === 'db';
  Object.keys(state.log).forEach((k) => {
    const e = state.log[k];
    if (!e || e.done) return;
    if (e.mode && !isStarted(k)) delete e.mode;
    // Eine geteilte Einheit, die noch läuft, folgt der neuen Wahl wie jede
    // andere: Ohne „Büro + Zuhause" ist sie eine gewöhnliche Einheit, in der
    // die Sätze beider Varianten zusammen zählen. Mit bleibt sie geteilt.
    if (e.teil && (!state.teilen || !isStarted(k))) delete e.teil;
  });
  persist();
  emit();
}

/**
 * Büro + Zuhause: die Einheit im Büro anfangen (oder dorthin zurück).
 *
 * Ihr Modus wird 'bw', ohne die Wahl unter Mehr anzufassen – die nächste
 * Einheit steht wieder mit Hanteln da, bis auch sie im Büro angefangen wird.
 * setWorkoutMode() täte genau das Falsche: Es stellt die Wahl für alle um.
 */
export function bueroStart(n) {
  const e = ensure(n);
  e.mode = 'bw';
  e.teil = true;
  persist();
  emit();
}

/** Büro + Zuhause: zu Hause weiter – der Rest mit Hanteln. Geteilt bleibt sie. */
export function heimWeiter(n) {
  const e = state.log[n];
  if (!e || !e.teil) return;
  e.mode = 'db';
  persist();
  emit();
}

/** Ist diese Einheit geteilt (im Büro angefangen)? */
export function istGeteilt(n) {
  const e = state.log[n];
  return !!(e && e.teil);
}

/**
 * Büro + Zuhause: Was in dieser einen Einheit vom Büro nach Hause verlegt ist
 * (v282) – eine Liste von Übungen, meist leer.
 *
 *     „Hab mein Band vergessen. Kann also Band seitheben nicht im Büro machen."
 *     „Hier würde es doch mehr sinn machen wenn ich die eine Übung dann
 *      einfach zuhause mach"
 *
 * Gilt für den Tag, an dem es getippt wurde (`tag`), und darüber hinaus nur,
 * solange an der Einheit schon trainiert ist: Eine angefangene Einheit soll
 * sich um Mitternacht nicht umsortieren. Eine, die unberührt auf morgen
 * rutscht, steht dort wieder wie eingestellt – morgen ist das Band dabei.
 */
export function heimHeute(n, heute = todayISO()) {
  const e = (state.heimHeute || {})[n];
  if (!e || !Array.isArray(e.ex)) return [];
  if (e.tag < heute && !isStarted(n)) return [];
  return e.ex;
}

/** Eine Übung für diese Einheit nach Hause verlegen (`an`) oder zurückholen. */
export function setHeimHeute(n, exId, an, tag = todayISO()) {
  const heute = todayISO();
  const alle = {};
  // Dabei aufräumen: Was abgelaufen oder abgeschlossen ist, bleibt nicht liegen.
  Object.entries(state.heimHeute || {}).forEach(([k, e]) => {
    const log = state.log[k];
    if (!e || !Array.isArray(e.ex) || (log && log.done)) return;
    if (e.tag < heute && !isStarted(k)) return;
    alle[k] = e;
  });
  const ex = new Set((alle[n] && alle[n].ex) || []);
  if (an) ex.add(exId); else ex.delete(exId);
  if (ex.size) alle[n] = { tag, ex: [...ex] };
  else delete alle[n];
  state.heimHeute = alle;
  persist();
  emit();
}

/**
 * Die Teilung zurücknehmen, solange in der Einheit nichts steht – wie
 * endSession() es nach einem Start ohne Satz tut. Für den Fall, dass alles
 * fürs Büro nach Hause verlegt wurde: Dann gibt es kein Büro-Workout mehr.
 */
export function teilAufheben(n) {
  const e = state.log[n];
  if (!e || !e.teil || e.done || isStarted(n)) return;
  delete e.teil;
  delete e.mode;
  persist();
  emit();
}

/** Die eigene Zuordnung einer Übung: 'buero', 'heim' oder null für die Vorgabe. */
export function setBueroWahl(exId, wahl) {
  const neu = { ...(state.bueroWahl || {}) };
  if (wahl === 'buero' || wahl === 'heim') neu[exId] = wahl;
  else delete neu[exId];
  state.bueroWahl = neu;
  persist();
  emit();
}

/**
 * Modus, in dem ein konkretes Workout bearbeitet wird.
 *
 * Die eigene Wahl der Einheit gilt immer, wenn es eine gibt. Frueher hing das
 * an einem Schalter `keepModePerWorkout`, der zu einem globalen „Standardmodus"
 * gehoerte - beide sind weg: *„Hier schaltet man immer zwischen Hanteln und
 * bodyweight hin und her je nachdem was man grad hat. Nichts davon ist
 * Standard."* Ohne Standard braucht es auch keinen Schalter, der ihn ueberstimmt.
 */
export function workoutMode(n) {
  const entry = state.log[n];
  return (entry && entry.mode) || state.mode;
}

export function setWorkoutMode(n, mode) {
  const entry = ensure(n);
  entry.mode = mode;
  state.mode = mode;
  persist();
  emit();
}

// Ohne `mode`: Wer bloß hinsieht, wählt keine Variante (siehe setMode()).
function ensure(n) {
  if (!state.log[n]) state.log[n] = { db: {}, bw: {} };
  const e = state.log[n];
  if (!e.db) e.db = {};
  if (!e.bw) e.bw = {};
  return e;
}

/**
 * Wie viele Sätze von `soll[exId]` an diesem Tag Nacharbeit waren – mit `soll`
 * zusammen geschrieben, nie getrennt davon.
 *
 * `soll` hält die Satzzahl, die auf dem Bildschirm stand, und die enthält die
 * „+1 nachgeholt". Für den Tag selbst ist das richtig. Ein Planwechsel schreibt
 * aus `soll` aber die feste Liste der Einheit (vorherFassung() in js/plan.js),
 * und die ist die *Basis*: exOf() legt die Nacharbeit darauf noch einmal
 * obendrauf. Gemessen an einer angefangenen BBP-Einheit stand danach der Goblet
 * Squat mit 5 statt 4 Sätzen da, die Einheit mit 23 statt 21. Wer den Vermerk
 * hat, kann die Nacharbeit wieder herausrechnen.
 *
 * `nach` undefined heißt „unbekannt" (ein Aufrufer, der es nicht weiß) – dann
 * wird nichts vermerkt. Gespeichert wird auch die Null: Fehlt der Eintrag,
 * stammt `soll` aus der Zeit vor diesem Vermerk oder von einem solchen
 * Aufrufer, und nur dann darf festNachReparieren() in js/tagstart.js schätzen.
 */
function merkeNach(e, exId, nach) {
  if (nach === undefined) return;
  if (!e.nach) e.nach = {};
  e.nach[exId] = Math.max(0, Number(nach) || 0);
}

/** Satz-Array für eine Übung in einem Workout; legt es bei Bedarf an. */
export function getSets(n, mode, exId, setCount, nach) {
  const e = ensure(n);
  const bucket = e[mode];
  let arr = bucket[exId];
  if (!Array.isArray(arr)) {
    arr = bucket[exId] = [];
    // Wie viele Sätze diese Übung an diesem Tag hatte – einmal festgehalten,
    // in dem Augenblick, in dem die App sich entscheidet.
    //
    // Ohne diese Zahl misst die Nacharbeit eine vergangene Einheit an der
    // Satzzahl von *heute*, und die ändert sich: Sie hängt an der
    // Erfahrungsstufe, und was eine Stufe bedeutet, kann sich ebenfalls ändern
    // ("Anfänger" hieß gestern zwei Sätze und heute drei). Beides machte jede
    // fertig trainierte Einheit derselben Woche rückwirkend zu kurz, und die
    // Nacharbeit erfand einen Rückstand, den es nie gab. Eine Einstellung darf
    // keine Arbeit erzeugen. Siehe offenInWoche() in js/plan.js.
    //
    // Am Speicher allein ist das nicht abzulesen: Die Zeile unten füllt die
    // Satzliste beim bloßen Ansehen auf die heutige Zahl auf, und ein leerer
    // dritter Satz sieht danach aus wie einer, den jemand ausgelassen hat.
    if (!e.soll) e.soll = {};
    if (e.soll[exId] === undefined) {
      e.soll[exId] = setCount;
      merkeNach(e, exId, nach);
    }
  }
  // Ein Satz ist: benutztes Gewicht, abgehakt, und – wenn beantwortet – wie er
  // gelaufen ist (`wie`, siehe updateSet). Ein Feld `r` für Wiederholungen
  // stand hier jahrelang mit drin und wurde **nie beschrieben**: leer angelegt,
  // leer gespeichert, leer ausgewertet. Es ist raus. Ein Feld, das aussieht,
  // als würde es gefüllt, ist schlimmer als keins – die Volumenrechnung sah
  // danach aus, als kenne sie die Wiederholungen, und rechnete in Wahrheit mit
  // der Untergrenze des geplanten Bereichs.
  while (arr.length < setCount) arr.push({ w: '', done: false });
  // Gekürzt wird nur, was leer ist. Seit die Erfahrungsstufe die Satzzahl
  // bestimmt (drei Sätze für Geübte, zwei für Anfänger), würde ein Wechsel
  // sonst rückwirkend den dritten Satz jeder protokollierten Übung löschen –
  // eine Einstellung darf keine Trainingsgeschichte wegräumen.
  // `r` steht in alten Ständen noch drin und darf einen Satz nicht am Leben
  // halten: geprüft wird auf leer im Sinne von "nichts eingetragen".
  const leer = (x) => !x.done && !x.w && !x.wie && !x.seite;
  while (arr.length > setCount && leer(arr[arr.length - 1])) arr.pop();
  return arr;
}

/** Wurde an diesem Workout überhaupt schon etwas eingetragen oder abgehakt? */
export function isStarted(n) {
  const e = state.log[n];
  if (!e) return false;
  return ['db', 'bw'].some((m) => Object.values(e[m] || {}).some(
    (arr) => Array.isArray(arr) && arr.some((s) => s.done || !!s.w || !!s.wie || !!s.seite),
  ));
}

/** Tag, an dem tatsächlich trainiert wurde – oder null, solange nichts erfasst ist. */
export function startedOn(n) {
  const e = state.log[n];
  return (e && e.startedOn) || null;
}

/**
 * Wer sagt, unter welcher Verteilung eine Einheit gerade angefangen wird:
 * `fn(n)` → { l, p, ex } oder null. Gesetzt von js/plan.js (der Speicher kennt
 * den Plan nicht); ohne bleibt alles, wie es war.
 */
let lageGeber = null;
export function setzeLageGeber(fn) { lageGeber = typeof fn === 'function' ? fn : null; }

/**
 * Büro + Zuhause (v297, js/lage.js): mit dem ersten Handgriff festhalten,
 * unter welcher Verteilung die Einheit läuft – und wieder lösen, wenn sie leer
 * ist.
 *
 * Vor dem Tag (`startedOn`): Gefragt wird, was vor diesem Handgriff galt. Eine
 * Einheit, die schon einen Tag trägt, ist längst angefangen – für sie ist
 * entschieden.
 *
 * Vermerkt wird nur, was nicht der Plan an seiner eigenen Stelle ist: Dann
 * gibt der Geber null zurück. So steht bei allen, die nicht „Büro + Zuhause"
 * trainieren, nichts Neues im Protokoll, und was vor v297 angefangen wurde,
 * braucht keinen Umzug (lageFest() in js/lage.js liest „angefangen, ohne
 * Vermerk" als den Plan selbst).
 */
function merkeLage(n, e) {
  if (e.startedOn || !lageGeber || !/^\d+$/.test(String(n))) return;
  const g = lageGeber(Number(n));
  if (g && typeof g.l === 'string' && Array.isArray(g.ex) && g.ex.length) {
    e.lage = { l: g.l, p: g.p, ex: g.ex.map((x) => [x[0], x[1], x[2]]) };
  } else {
    // Ein alter Vermerk an einer leeren Einheit (zurückgesetzt auf einem Gerät
    // mit älterer App) gilt nicht mehr.
    delete e.lage;
  }
}

/** Hält fest, wann eine Einheit begonnen wurde, bzw. löst die Markierung wieder. */
function syncStartedOn(n) {
  const e = state.log[n];
  if (!e) return;
  const angefangen = isStarted(n);
  if (angefangen || e.done) merkeLage(n, e);
  else delete e.lage;
  if (angefangen) {
    if (!e.startedOn) e.startedOn = todayISO();
  } else {
    delete e.startedOn;
    delete e.weiterAm;
  }
}

/*
 * Wann eine Einheit „liegt".
 *
 *     „Wieso steht da samstag? Heute ist Sonntag"
 *
 * Workout 12 war am Samstag angefangen (4 von 17 Sätzen) und nie
 * abgeschlossen. Ab dem nächsten Tag schließt sie sich deshalb selbst ab
 * (tagAbschliessen() in js/tagstart.js) – aber nicht, solange an ihr noch trainiert
 * wird: Wer um 23:40 bei Satz 9 ist, hat um 0:05 keine liegen gebliebene
 * Einheit, sondern ein Training über Mitternacht.
 *
 * Den Unterschied macht die Zeit seit dem letzten Lebenszeichen der Einheit:
 * ihr letzter Eintrag (`zuletzt`), das Anhalten ihrer Uhr (`halt` –
 * App weggeschaltet oder Seite geschlossen) oder, wenn die Seite hart beendet
 * wurde und die Uhr noch lief, der Moment, seit dem sie lief (`since`).
 *
 * **Drei Stunden.** Eine Pause dauert höchstens drei Minuten, ein Anruf oder
 * das Abendessen mitten im Training eine Stunde; wer drei Stunden nichts
 * eingetragen hat, trainiert nicht mehr. Und drei Stunden sind kurz genug,
 * dass eine Einheit vom späten Abend am nächsten Morgen erledigt ist – auch
 * wenn sie erst nach Mitternacht liegen blieb.
 */
export const LIEGT_AB_MS = 3 * 3600 * 1000;

/** Ein Zeitpunkt in ms, der als Lebenszeichen gilt: eine Zahl, nicht aus der Zukunft. */
function lebtNoch(t, jetzt) {
  return Number.isFinite(t) && t > 0 && t <= jetzt + 60000;
}

/**
 * Der letzte Eintrag in der Einheit `n` in ms – 0, wenn keiner gilt.
 *
 * Je Einheit, nicht einer für alle. Bis v241 gab es einen Platz
 * (`letzterEintrag`), und jeder Eintrag überschrieb ihn – auch ein Fehltipp in
 * einer anderen Einheit: Samstag bis 23:50 in Workout 12 abgehakt, um 23:55 in
 * Workout 13 einen Satz an und gleich wieder ab, und um Mitternacht war
 * Workout 12 „liegen geblieben" und abgeschlossen – zehn Minuten nach dem
 * letzten Satz statt drei Stunden. In einer Sitzung machte derselbe Fehltipp
 * aus dem nächsten Satz nach Mitternacht einen zweiten Trainingstag
 * (eingetragen()). `zuletzt` kommt auch aus einer Sicherung, also aus fremder
 * Hand: Unsinn und Werte aus der Zukunft zählen nicht.
 */
function eintragZuletzt(n, jetzt) {
  const e = state.log[n];
  return e && lebtNoch(e.zuletzt, jetzt) ? e.zuletzt : 0;
}

/**
 * Das letzte Lebenszeichen der Einheit `n` in ms – 0, wenn keines bekannt ist
 * (ein Stand von vor diesem Vermerk: dann liegt sie). Werte aus der Zukunft
 * zählen nicht – eine Sicherung von einem Gerät mit falsch gehender Uhr hielte
 * die Einheit sonst für immer offen.
 */
export function lebenszeichen(n, jetzt = Date.now()) {
  const k = String(n);
  const gilt = (t) => lebtNoch(t, jetzt);
  let t = eintragZuletzt(k, jetzt);
  const c = state.clock;
  if (c && String(c.n) === k) {
    if (gilt(c.halt)) t = Math.max(t, c.halt);
    if (gilt(c.since)) t = Math.max(t, c.since);
  }
  return Math.min(t, jetzt);
}

/**
 * Wurde am Tag `iso` in dieser Einheit trainiert? An ihrem Tag (startedOn)
 * oder an einem späteren, an dem in ihr nach einer langen Pause in einer
 * Sitzung weiter abgehakt wurde (`weiterAm`) – „Doch noch weitermachen" nach
 * dem Tagesabschluss.
 *
 * Gefragt von allem, was wissen will, ob *heute* schon trainiert wurde: dem
 * Zusatztag (zusatzEinheit() in js/plan.js, naechsteEinheit() und zusatzLage()
 * in js/app.js) und der Zeile am Ruhetag. Mit startedOn allein galt ein
 * Sonntag, an dem der Rest vom Samstag nachgeholt wurde, als frei: „Heute
 * frei", und der Zusatztag stand als nächste Einheit für heute da.
 */
export function trainiertAm(k, iso) {
  const e = state.log[k];
  return !!e && (e.startedOn === iso || (e.weiterAm === iso && isStarted(k)));
}

/**
 * Nach jedem Eintrag: Lebenszeichen setzen, einen späteren Trainingstag
 * vermerken und die Zeile zum Tagesabschluss nachführen – ist damit eine
 * *andere* Einheit angefangen, hat sie ausgedient; ist es eine Einheit *aus*
 * der Zeile, gehört die nicht mehr hinein (abschlussOhne()).
 *
 * `weiterAm` nur in einer laufenden Sitzung dieser Einheit – „Doch noch
 * weitermachen" startet eine. Ein Haken ohne Sitzung ist Nachtragen: der
 * vergessene dritte Floor-Press-Satz von gestern, in der
 * Liste nachgeholt (tests/test-nacharbeit-ruhetag.mjs, R12). Der macht aus
 * heute keinen Trainingstag. Und nur nach einer Pause von mindestens
 * LIEGT_AB_MS seit dem letzten Eintrag in derselben Einheit: Über Mitternacht
 * weiter trainiert ist kein zweiter Trainingstag – das Training gehört zum
 * Tag des ersten Satzes.
 *
 * **Und die Uhr nach langer Stille.** Der Deckel in clockStop() sah nur beim
 * Anhalten nach, wie lange das letzte Lebenszeichen her ist. Tablet, App
 * sichtbar: Start 10:00, ein Satz um 10:45, dann fast vier Stunden weg. Um
 * 14:30 der nächste Satz – damit war das Lebenszeichen frisch –, um 14:45
 * „Abschließen": gebucht 4 h 45 statt einer Stunde, und das ging als fertige
 * Einheit in die Zeiteichung. Wer zuerst auf „Abschließen" tippte, bekam 45
 * Minuten. Jetzt bemerkt schon der Eintrag die Stille: Die Uhr hält am alten
 * Lebenszeichen an (clockStop() mit Deckel) und läuft ab jetzt weiter.
 */
function eingetragen(n, warAngefangen, gehakt) {
  const e = state.log[n];
  const jetzt = Date.now();
  const heute = todayISO();
  const c = state.clock;
  if (c && String(c.n) === String(n) && c.since !== null && jetzt - lebenszeichen(n, jetzt) >= LIEGT_AB_MS) {
    clockStop();
    state.clock = { ...state.clock, since: jetzt };
  }
  const vorher = eintragZuletzt(n, jetzt);
  const amStueck = vorher > 0 && jetzt - vorher < LIEGT_AB_MS;
  const inSitzung = !!state.session && String(state.session.n) === String(n);
  if (gehakt && inSitzung && e && e.startedOn && e.startedOn < heute && (e.weiterAm === heute || !amStueck)) {
    e.weiterAm = heute;
  }
  if (e) e.zuletzt = jetzt;
  if (!warAngefangen && isStarted(n) && state.tagesabschluss) state.tagesabschluss = null;
  else abschlussOhne(n);
}

/*
 * Wie lange die Zeile zum Tagesabschluss höchstens steht: am Tag des
 * Abschlusses (`am`) und am Tag danach.
 *
 *     „Ich will nicht zwischen ok und Rest heute wählen können. Es soll von
 *      selbst einfach das optimale passieren"
 *
 * Bis v242 ging sie mit „OK" weg oder mit „Rest heute machen". Die Knöpfe sind
 * raus, die Zeile ist eine Auskunft – und eine Auskunft, die niemand wegtippen
 * kann, muss von selbst gehen. Meist geht sie mit dem ersten Satz der nächsten
 * Einheit (eingetragen()). Wird gar nicht trainiert, stünde sie sonst ewig –
 * eine Woche später noch „Workout 12 vom Samstag, 24. Oktober ist
 * abgeschlossen".
 *
 * Zwei Tage, weil der Abschluss oft an einem Ruhetag kommt (Sonntag, Workout
 * 12 vom Samstag) und die Zeile am Tag danach sagt, was in die Einheit von
 * heute kommt („Von den 11 offenen Sätzen kommen heute 3 dazu.", bis v270
 * „… in Workout 13 mit rein."). Vergeht auch der ohne Training, ist es keine Neuigkeit mehr – was
 * nachgeholt wird, steht dann an den Übungen selbst (die Herkunftszeile) und
 * an einem Ruhetag in der Zeile darunter (ruhetagZeile() in js/app.js).
 */
export const ABSCHLUSS_ZEILE_TAGE = 2;

/**
 * Die Zeile zum Tagesabschluss, geprüft (normAbschluss()) – oder null, auch
 * wenn sie abgelaufen ist (ABSCHLUSS_ZEILE_TAGE) oder `am` nach `heute` liegt
 * (eine Sicherung von einem Gerät mit falsch gehender Uhr – sonst stünde sie,
 * bis dieser Tag kommt).
 */
export function tagesabschluss(heute = todayISO()) {
  const a = normAbschluss(state.tagesabschluss);
  if (!a) return null;
  const tage = daysBetween(a.am, heute);
  return tage >= 0 && tage < ABSCHLUSS_ZEILE_TAGE ? a : null;
}

/**
 * Die Einheit `n` gehört nicht mehr in die Zeile zum Tagesabschluss: An ihr
 * wurde weitergemacht oder nachgetragen, oder sie ist zurückgesetzt. Was die
 * Zeile über sie sagt („4 von 15 Sätzen", „ist abgeschlossen"), stimmt dann
 * nicht mehr – und wer dort etwas einträgt, weiß, wie es um sie steht. Die
 * übrigen Einheiten der Zeile bleiben; war sie die einzige, ist die Zeile weg.
 */
function abschlussOhne(n) {
  const a = normAbschluss(state.tagesabschluss);
  if (!a || !a.einheiten.some((e) => String(e.n) === String(n))) return;
  state.tagesabschluss = normAbschluss({ ...a, einheiten: a.einheiten.filter((e) => String(e.n) !== String(n)) });
}

/** Eine abgelaufene Zeile aus dem Zustand nehmen; true, wenn eine dastand. */
export function abschlussAufraeumen() {
  if (!state.tagesabschluss || tagesabschluss()) return false;
  setzeTagesabschluss(null);
  return true;
}

export function setzeTagesabschluss(wert) {
  state.tagesabschluss = normAbschluss(wert);
  persist();
  emit();
}

/**
 * Laufende Pause setzen oder beenden. Gespeichert wird der Endzeitpunkt, nicht
 * die Restdauer – so stimmt die Anzeige auch, wenn das Handy zwischendurch
 * gesperrt war und die App erst später wieder in den Vordergrund kommt.
 */
export function setRest(rest) {
  state.rest = rest;
  persist();
  emit('pause');
}

/** Arbeitsgewicht einer Übung; null, solange der Nutzer nichts geändert hat. */
export function weightOf(exId) {
  const w = state.weights[exId];
  return typeof w === 'number' ? w : null;
}

export function setWeight(exId, kg) {
  // Auf Viertelkilo runden, nicht auf halbe: die Gewichtsschritte gehen je
  // Übung, und die kleinen liegen bei 1,25 kg. Mit halben Kilo wurde aus dem
  // Vorschlag "auf 21,25 kg" beim Annehmen still 21,5.
  const v = Math.max(0, Math.round(kg * 4) / 4);
  state.weights[exId] = v;
  persist();
  emit();
  return v;
}

/* Die Uhr des Trainings.
 *
 * Sie misst nicht die Zeit seit dem Startknopf, sondern die Zeit, die wirklich
 * trainiert wurde: Sie läuft, solange die App offen ist oder eine Pause läuft,
 * und steht, wenn beides nicht zutrifft. Wer zwischendurch aufs Handy verzichtet
 * oder die App weglegt, bekommt sonst eine Einheit von zwei Stunden angezeigt,
 * in der er vierzig Minuten trainiert hat.
 *
 * `clock` hält deshalb zwei Zahlen: `spent` ist die schon gezählte Zeit in
 * Millisekunden, `since` der Zeitpunkt, seit dem sie wieder läuft (oder null,
 * wenn sie steht). Beides hängt an der Einheit und am Tag, damit Fortsetzen
 * kein Neuanfang ist – und damit am nächsten Morgen nicht eine zwölfstündige
 * Einheit dasteht.
 */

export function startSession(n) {
  const c = state.clock;
  const weiter = c && c.n === n && c.on === todayISO();
  state.clock = {
    n, on: todayISO(), spent: weiter ? c.spent : 0, since: Date.now(),
    // Mitgenommen wird auch, was davon schon ins Protokoll gebucht ist –
    // sonst zählte eine fortgesetzte Einheit ihre bisherige Zeit doppelt.
    gebucht: weiter ? (c.gebucht || 0) : 0,
  };
  state.session = { n };
  persist();
  emit();
}

/** `bis`: siehe clockStop() – nur der Tagesabschluss gibt es mit. */
export function endSession(bis) {
  clockStop(bis);
  // Im Büro gestartet und ohne einen Satz wieder aufgehört: Dann ist nichts
  // geteilt, und die Einheit steht wieder mit Hanteln da (bueroStart()).
  if (state.session) {
    const e = state.log[state.session.n];
    if (e && e.teil && !e.done && !isStarted(state.session.n)) { delete e.teil; delete e.mode; }
  }
  state.session = null;
  persist();
  emit();
}

/**
 * Gezählte Zeit in die Einheit schreiben.
 *
 * Die Uhr lebte bisher nur für die laufende Einheit: `state.clock` wird beim
 * Start der nächsten überschrieben, und damit war die Trainingszeit weg. Sie
 * gehört ins Protokoll, wo auch die Sätze stehen.
 *
 * Gebucht wird die *Differenz* zum schon Gebuchten, nicht die Summe – sonst
 * zählte jede Unterbrechung (App im Hintergrund, Seite verlassen) die bisherige
 * Zeit noch einmal dazu. Nur in eine Einheit, die es schon gibt: Wer startet
 * und ohne einen einzigen Satz aufhört, hat nicht trainiert.
 */
function bucheZeit() {
  const c = state.clock;
  if (!c) return;
  const gesamt = Math.floor(c.spent / 1000);
  const schon = c.gebucht || 0;
  if (gesamt <= schon) return;
  const e = state.log[c.n];
  if (e) e.secs = (e.secs || 0) + (gesamt - schon);
  state.clock = { ...c, gebucht: gesamt };
}

/**
 * Uhr anhalten – App im Hintergrund oder Training beendet.
 *
 * `halt` merkt sich, wann: Daran misst der Tagesabschluss, wie lange eine
 * Einheit schon liegt (lebenszeichen()). Gezählt wird bis jetzt – oder bis
 * `bis`, wenn eine liegen gebliebene Einheit beendet wird, deren Uhr noch lief
 * (Seite hart beendet, App über Nacht offen): Dann gehört nur die Zeit bis zu
 * ihrem letzten Lebenszeichen zum Training, nicht die Nacht danach.
 *
 * **Und nie über drei Stunden Stille hinaus** (LIEGT_AB_MS), ganz gleich, wer
 * anhält. Blieb die App über Nacht sichtbar und kam die Uhr um Mitternacht
 * nicht dran – Rechner oder Tablet geschlafen –, hielten am Morgen das
 * Wegschalten, das Neuladen (pagehide) oder „Abschließen" die Uhr bis *jetzt*
 * an: 14 Stunden gebucht statt 45 Minuten. Und weil `halt` dann frisch war,
 * galt die Einheit als eben noch trainiert und blieb offen. Jetzt endet die
 * Zählung an ihrem letzten Lebenszeichen, wenn das drei Stunden und mehr her
 * ist – wer so lange nichts eingetragen hat, trainiert nicht mehr –, und
 * `halt` bleibt dort: Beim Zurückkommen oder Laden schließt der
 * Tagesabschluss sie regulär ab. Kommt nach der Stille zuerst ein neuer
 * Eintrag, wäre das Lebenszeichen hier schon frisch – den Fall fängt
 * eingetragen() ab, bevor es das wird.
 */
export function clockStop(bis) {
  const c = state.clock;
  if (!c || c.since === null) return;
  const jetzt = Date.now();
  let ende = Number.isFinite(bis) ? Math.min(jetzt, bis) : jetzt;
  const zuletzt = lebenszeichen(c.n, jetzt);
  if (zuletzt && jetzt - zuletzt >= LIEGT_AB_MS) ende = Math.min(ende, zuletzt);
  state.clock = { ...c, spent: c.spent + Math.max(0, ende - c.since), since: null, halt: ende };
  bucheZeit();
  persist();
}

/** Uhr weiterlaufen lassen – App wieder da. */
export function clockStart() {
  const c = state.clock;
  if (!state.session || !c || c.since !== null) return;
  state.clock = { ...c, since: Date.now() };
  persist();
}

/**
 * Nachträglich Zeit gutschreiben, die zum Training gehört.
 *
 * Es gibt genau einen Fall: Wer die App mitten in einer Pause verlässt, dessen
 * Pause läuft weiter – sie gehört zum Training, auch wenn man dabei nicht aufs
 * Handy schaut. Der Rest der Abwesenheit gehört nicht dazu.
 *
 *     „Die Zeit geht iwie immer weiter wenn ich aus der app rausgeh"
 *
 * Und so war es: Solange eine Pause lief, hielt die Uhr beim Verlassen gar
 * nicht an – auch nicht, wenn die Pause zwei Minuten später abgelaufen war und
 * das Handy noch eine halbe Stunde in der Tasche lag. Jetzt hält sie immer an,
 * und beim Zurückkommen wird genau die Pause nachgetragen, die währenddessen
 * noch offen war.
 */
export function clockCredit(ms) {
  const c = state.clock;
  const dazu = Math.max(0, Math.round(Number(ms) || 0));
  if (!c || !dazu) return;
  state.clock = { ...c, spent: c.spent + dazu };
  bucheZeit();
  persist();
}

/**
 * Beim Laden der Seite: die Lücke seit dem letzten Mal nicht mitzählen.
 *
 * Normalerweise hält `pagehide` die Uhr an, bevor die Seite verschwindet. Wird
 * der Browser abgeschossen oder das Handy hart ausgeschaltet, bleibt `since`
 * stehen – und ohne diese Zeile stünden beim nächsten Öffnen die Stunden
 * dazwischen in der Einheit.
 */
export function clockResync() {
  const c = state.clock;
  if (!c || c.since === null) return;
  state.clock = { ...c, since: Date.now() };
  persist();
}

/** Bisher gezählte Trainingszeit der laufenden Einheit, in Sekunden. */
export function sessionSeconds() {
  const c = state.clock;
  if (!c) return 0;
  return Math.floor((c.spent + (c.since ? Date.now() - c.since : 0)) / 1000);
}

/**
 * Verschiebung des offenen Plans in Tagen.
 *
 * Auch negativ: Die Termine kommen aus der Excel und liegen unter Umständen in
 * der Zukunft. Vorher war hier eine Untergrenze von 0 – wer früher anfangen
 * wollte als die Tabelle vorsah, konnte nur warten.
 */
export function setShift(days) {
  const v = Math.round(Number(days) || 0);
  if (v === state.shift) return;
  state.shift = v;
  persist();
  emit();
}

/**
 * Die festgehaltene Supersatz-Paarung einer Einheit in einem Modus, oder null:
 * { key, gruppen: [[id, id], [id]] }. Siehe superGruppen() in js/app.js.
 */
export function paarung(n, mode) {
  const e = state.log[n];
  return (e && e.paare && e.paare[mode]) || null;
}

export function setPaarung(n, mode, wert) {
  const e = ensure(n);
  if (!e.paare || typeof e.paare !== 'object') e.paare = {};
  e.paare[mode] = wert;
  persist();
}

/** Nur lesen – legt nichts an, damit reines Blättern den Speicher nicht füllt. */
export function peekSets(n, mode, exId) {
  const e = state.log[n];
  const arr = e && e[mode] && e[mode][exId];
  return Array.isArray(arr) ? arr : null;
}

export function updateSet(n, mode, exId, setCount, index, patch, nach) {
  const war = isStarted(n);
  const arr = getSets(n, mode, exId, setCount, nach);
  const halbVorher = !!arr[index].done || !!arr[index].seite;
  Object.assign(arr[index], patch);
  // Eine Seite steht nur, solange der Satz nicht ganz steht – `seite: null`
  // nimmt sie weg, `done` macht sie überflüssig.
  if (arr[index].done || !arr[index].seite) delete arr[index].seite;
  // Neu abgehakt ist auch die erste Seite eines Satzes – nicht aber die, die
  // stehen bleibt, wenn man bei einem fertigen Satz die andere zurücknimmt.
  const gehakt = !!(patch && patch.done) || (!!arr[index].seite && !halbVorher);
  const e = ensure(n);
  // Beim Antippen zählt, was gerade auf dem Bildschirm steht: Wer die Stufe
  // mitten in einer Einheit wechselt, trainiert ab da die neue Satzzahl.
  if (!e.soll) e.soll = {};
  e.soll[exId] = setCount;
  // Und mit ihr, wie viel davon Nacharbeit ist (siehe merkeNach()). Ohne
  // Angabe passt ein alter Vermerk nicht mehr zur neuen Zahl – dann lieber
  // keiner als ein falscher.
  if (nach === undefined) { if (e.nach) delete e.nach[exId]; } else merkeNach(e, exId, nach);
  e.mode = mode;
  syncStartedOn(n);
  eingetragen(n, war, gehakt);
  persist();
  emit();
}

export function resetWorkout(n, mode) {
  const e = state.log[n];
  if (!e) return;
  e[mode] = {};
  if (e.done === mode) delete e.done;
  // Ein neuer Anlauf paart neu – nach dem Gewicht von jetzt.
  if (e.paare) delete e.paare[mode];
  // Verworfen ist verworfen: Der nächste Anlauf an dieser Einheit fängt die
  // Zeit wieder bei null an.
  if (state.clock && state.clock.n === n) state.clock = null;
  syncStartedOn(n);
  // Steht danach nichts mehr, ist der nächste Anlauf ein neuer – mit der
  // Nacharbeit, die dann gilt, und mit dem Zusatztag, der dann gilt.
  if (!isStarted(n)) {
    delete e.nachFest; delete e.nachWarum; delete e.zusatz;
    // Und geteilt ist sie auch nicht mehr (bueroStart()): wieder mit Hanteln.
    if (e.teil && !e.done) { delete e.teil; delete e.mode; }
  }
  // Nicht mehr abgeschlossen – dann sagt die Zeile zum Tagesabschluss über sie
  // nichts mehr, was stimmt.
  if (!e.done) abschlussOhne(n);
  persist();
  emit();
}

/**
 * Eine Einheit ganz verwerfen – beide Varianten.
 *
 * Abbrechen hieß bisher resetWorkout() im eingestellten Modus. Seit das
 * Umschalten mitten im Training gewollt ist, stehen die Sätze aber womöglich
 * in beiden: Zwei Sätze mit Hanteln, dann unter Mehr auf Bodyweight, dann
 * „Abbrechen" – die Rückfrage nannte die zwei Sätze, gelöscht wurde der leere
 * Bodyweight-Eimer, und der Toast meldete „nichts gespeichert", während die
 * Einheit angefangen auf dem Dashboard stand.
 */
export function verwirfEinheit(n) {
  const e = state.log[n];
  if (!e) return;
  e.db = {};
  e.bw = {};
  delete e.done;
  delete e.paare;
  delete e.nachFest;
  delete e.nachWarum;
  // Und die Teilung: Eine verworfene Einheit steht wieder da wie vor dem
  // Start – mit Hanteln, ungeteilt (bueroStart()).
  if (e.teil) { delete e.teil; delete e.mode; }
  // Und der eingefügte Zusatztag: Verworfen ist verworfen. pruefeZusatztag()
  // in js/tagstart.js legt danach einen neuen Träger an, und die Einheit zeigt ihn
  // wieder – neu gerechnet, wie vor dem ersten Satz.
  delete e.zusatz;
  if (state.clock && state.clock.n === n) state.clock = null;
  syncStartedOn(n);
  abschlussOhne(n);
  persist();
  emit();
}

/**
 * Den Zusatztag in einer Einheit festhalten – einmal, mit dem ersten Eintrag,
 * und im selben Schritt seinen Träger verbrauchen.
 *
 * `wert` ist { woche, ex: [{ id, sets, bwSets }], warum }. Danach gilt in
 * dieser Einheit, was gerade auf dem Bildschirm stand (zusatzListe() in
 * js/plan.js), und der Träger „Zusatztag Woche N" samt seinem Protokoll ist
 * weg – in *einem* Schreibvorgang, damit nie beides zugleich dasteht: die
 * Übungen fest in der Einheit und noch einmal als eigener Zusatztag daneben.
 */
export function halteZusatz(n, wert, traegerId) {
  const e = ensure(n);
  const z = e.zusatz;
  if (z && typeof z === 'object' && Number.isInteger(z.woche) && Array.isArray(z.ex) && z.ex.length) return;
  e.zusatz = clone(wert);
  if (traegerId) {
    state.customs = customs().filter((c) => c.id !== traegerId);
    delete state.log[traegerId];
    // Und eine Sitzung, die noch auf dem Träger stand – angetippt an seinem
    // Ruhetag, ohne einen Satz. Blieb sie stehen, zeigte die Einheit, in der
    // er jetzt steckt, „Eigenes Workout läuft noch. Zurück zu Eigenes
    // Workout" – eine zweite Einheit, die es gar nicht mehr gab.
    if (state.session && state.session.n === traegerId) state.session = null;
    if (state.clock && state.clock.n === traegerId) state.clock = null;
  }
  persist();
  emit();
}

/**
 * Eine Sitzung ohne Buchung beenden – für eine Einheit, die nicht mehr für
 * sich steht: einen Zusatztag, der jetzt in der Einheit des Tages steckt
 * (traegerSitzungLoesen() in js/tagstart.js). Gebucht wird nichts, weil es nichts
 * zu buchen gibt: Ein Träger, der sich einfügen lässt, hat keinen Satz, und
 * seine Zeit gehört keiner Einheit, die es noch gibt.
 */
export function sitzungVerwerfen(n) {
  const s = state.session && state.session.n === n;
  const c = state.clock && state.clock.n === n;
  if (!s && !c) return;
  if (s) state.session = null;
  if (c) state.clock = null;
  persist();
  emit();
}

/**
 * Die Nacharbeit einer Einheit festhalten – einmal, mit dem ersten Satz.
 * `jeModus` ist { db: { exId: k }, bw: { … } }. Siehe nacharbeit() in
 * js/plan.js: Ab hier wird sie nicht mehr neu gerechnet.
 *
 * `warum` ist ihre Herkunft in derselben Form ({ db: { exId: { g, q } } }),
 * und sie wird im selben Schritt festgehalten: Eine Erklärung, die später neu
 * gerechnet wird, könnte einen Satz mit einem Rückstand begründen, aus dem er
 * nicht stammt – etwa wenn in der Einheit davor noch ein Satz nachgetragen
 * wird. Die Sätze stehen fest, also steht auch ihr Grund fest.
 */
export function halteNachFest(n, jeModus, warum) {
  const e = ensure(n);
  if (e.nachFest) return;
  e.nachFest = { db: { ...(jeModus.db || {}) }, bw: { ...(jeModus.bw || {}) } };
  if (warum) e.nachWarum = { db: { ...(warum.db || {}) }, bw: { ...(warum.bw || {}) } };
  persist();
  emit();
}

export function completeWorkout(n, mode, exList) {
  const war = isStarted(n);
  const e = ensure(n);
  e.mode = mode;
  exList.forEach((item) => {
    const arr = getSets(n, mode, item.id, item.sets, item.nach || 0);
    // `w` mitschreiben, sonst fehlt der Eintrag später überall dort, wo das
    // Gewicht zählt: in der Verlaufskurve und in der Steigerungsserie.
    arr.forEach((s) => { s.done = true; delete s.seite; if (item.w && s.w === '') s.w = item.w; });
  });
  syncStartedOn(n);
  eingetragen(n, war, true);
  persist();
  emit();
}

/* Reha-Übungen einer Einheit. Sie hängen am Workout, nicht am Tag: Gemacht
 * werden sie im Anschluss ans Training, und wer eine Einheit zurücksetzt, setzt
 * sie mit zurück. In die Volumenrechnung gehen sie nicht ein – Reha-Arbeit ist
 * kein Muskelaufbau. */
export function careDone(n, key) {
  const e = state.log[n];
  return !!(e && e.care && e.care[key]);
}

export function toggleCare(n, key) {
  const e = ensure(n);
  const care = e.care || (e.care = {});
  if (care[key]) delete care[key];
  else care[key] = true;
  syncStartedOn(n);
  persist();
  emit();
}

/**
 * Einheit für erledigt erklären, auch wenn nicht jeder Satz steht.
 *
 * "Abschließen" heißt genau das: Ich bin für heute fertig. Wer den letzten Satz
 * Wadenheben weglässt, hat trotzdem trainiert – und der Tag soll im Kalender
 * und in der Serie als trainiert zählen. Gespeichert wird die Variante, in der
 * abgeschlossen wurde; ein Zurücksetzen nimmt sie wieder zurück.
 */
/**
 * Ein Eintrag einer festen Liste: die Übung und ihre Satzzahl in *beiden*
 * Modi. Bis hierher ging nur `sets` mit, die Zahl des Modus, in dem trainiert
 * wurde – wer die Einheit danach in der anderen Variante weitermachte (das
 * Umschalten ist ausdrücklich erlaubt, siehe set-modus in js/app.js), bekam
 * die Satzzahl des Hantel-Tages: hängendes Knieheben mit 3 statt 4 Sätzen.
 * Alte Listen ohne `bwSets` gelten weiter mit `sets` für beide Modi, so wie
 * bisher (gestufteSaetze() in js/plan.js).
 */
function festEintrag({ id, sets, bwSets }) {
  return bwSets === undefined || bwSets === sets ? { id, sets } : { id, sets, bwSets };
}

/**
 * Einheiten auf ihre eigene Übungsliste festschreiben – siehe planWechsel()
 * in js/tagstart.js. `einheiten`: { [n]: [{ id, sets, bwSets }] }. Was schon eine hat,
 * behält sie: Festgeschrieben wird der Stand des Tages, an dem trainiert
 * wurde, nicht der des zweiten Planwechsels danach.
 *
 * `ausPlan`: { [n]: Stand } für Listen, die ganz aus dem Plan davor kommen
 * statt aus dem Protokoll. Der Stand landet als `festAus` an der Einheit –
 * festReparieren() lässt solche Listen in Ruhe.
 */
export function festschreiben(einheiten, ausPlan = {}) {
  let neu = 0;
  Object.entries(einheiten).forEach(([n, liste]) => {
    const e = state.log[n];
    if (!e || e.fest || !liste.length) return;
    e.fest = liste.map(festEintrag);
    if (ausPlan[n]) e.festAus = ausPlan[n];
    neu += 1;
  });
  if (neu) { persist(); emit(); }
  return neu;
}

/**
 * Festgeschriebene Listen ersetzen – nur für festReparieren() in js/tagstart.js,
 * das die Fälle eng eingrenzt. festschreiben() lässt vorhandene bewusst stehen.
 * Die neue Liste stammt aus dem Plan `stand` und trägt ihn als `festAus`:
 * Einmal repariert ist sie vollständig, auch wenn später eine Beschwerde
 * wegfällt und der Plan davor dann länger aussähe.
 */
export function festErsetzen(einheiten, stand) {
  let neu = 0;
  Object.entries(einheiten).forEach(([n, liste]) => {
    const e = state.log[n];
    if (!e || e.done || !liste.length) return;
    e.fest = liste.map(festEintrag);
    if (stand) e.festAus = stand;
    neu += 1;
  });
  if (neu) { persist(); emit(); }
  return neu;
}

/**
 * Feste Listen als „ohne Nacharbeit" vermerken, wo nötig mit berichtigten
 * Satzzahlen – nur für festNachReparieren() in js/tagstart.js. `einheiten`:
 * { [n]: Liste }. Gibt zurück, wie viele Listen sich dabei geändert haben.
 */
export function festNetto(einheiten) {
  let geaendert = 0;
  let neu = 0;
  Object.entries(einheiten).forEach(([n, liste]) => {
    const e = state.log[n];
    if (!e || e.festNetto || !Array.isArray(e.fest)) return;
    const jetzt = liste.map(festEintrag);
    if (JSON.stringify(jetzt) !== JSON.stringify(e.fest)) { e.fest = jetzt; geaendert += 1; }
    e.festNetto = true;
    neu += 1;
  });
  if (neu) { persist(); emit(); }
  return geaendert;
}

export function markDone(n, mode) {
  const e = ensure(n);
  e.done = mode;
  // Mit Supersätzen dauert eine Einheit rund 40 % kürzer, und die
  // Zeitformel kennt keine – die Eichung (zeitEichung in js/app.js) lässt
  // solche Einheiten deshalb aus. Dafür muss sie wissen, welche es waren.
  if (state.supersatz) e.super = true;
  else delete e.super;
  syncStartedOn(n);
  persist();
  emit();
}

/* Eigene Einheiten. Sie stehen neben dem Plan, nicht darin: Der Plan rechnet
 * sein Wochenvolumen aus 84 festen Einheiten, und eine dazwischengeschobene
 * würde diese Rechnung stillschweigend verschieben. Was hier abgehakt wird,
 * zählt deshalb in der Statistik mit – bei Sätzen und Volumen –, aber nicht als
 * erledigte Plan-Einheit. */
export function customs() { return state.customs || []; }

export function customById(id) { return customs().find((c) => c.id === id) || null; }

export function saveCustom(entwurf) {
  const liste = customs();
  const id = entwurf.id || `c${Date.now().toString(36)}`;
  const eintrag = { id, name: entwurf.name || 'Eigenes Workout', ex: entwurf.ex || [] };
  // Die Herkunft eines Zusatztags, nur wenn sie im Entwurf steht. Der Baukasten
  // reicht keine durch – wer einen Zusatztag von Hand umbaut, hat danach ein
  // eigenes Workout, und dessen Übungen kommen von ihm, nicht aus einer Woche.
  if (entwurf.warum !== undefined) eintrag.warum = normWarum(entwurf.warum, eintrag.ex.map((x) => x.id));
  const i = liste.findIndex((c) => c.id === id);
  if (i >= 0) liste[i] = eintrag;
  else liste.push(eintrag);
  state.customs = liste;
  persist();
  emit();
  return id;
}

export function removeCustom(id) {
  state.customs = customs().filter((c) => c.id !== id);
  delete state.log[id];
  persist();
  emit();
}

/* Freunde. Kein Konto und kein Server – hier liegt nur, was jemand einem
 * geschickt hat, mit dem Tag, an dem es angekommen ist. */
export function setFriend(id, stand) {
  const g = normStand(stand);
  if (!g) return;
  state.friends[id] = { ...g, am: todayISO() };
  persist();
  emit();
}

export function removeFriend(id) {
  delete state.friends[id];
  persist();
  emit();
}

/* Bandstärke statt Gewicht. Am Band gibt es keine Kilo, aber zwei Bänder –
 * gelb leicht, rot schwer. Das ist die Steigerung: gleiche Übung, stärkeres
 * Band. Gespeichert wird sie je Übung, genau wie das Arbeitsgewicht. */
export function bandOf(exId) { return state.bands[exId] || null; }

export function setBand(exId, farbe) {
  if (farbe) state.bands[exId] = farbe;
  else delete state.bands[exId];
  persist();
  emit();
}

/** Aufschlag an Wiederholungen im Bodyweight-Modus. */
export function bwPlusOf(exId) { return state.bwPlus[exId] || 0; }

/**
 * „+Wdh." – meldet sich wie jede Änderung. Bis v247 schwieg es: Die
 * automatische Sicherung erfuhr vom Aufschlag erst mit der nächsten Meldung,
 * und wer danach nichts mehr antippte, hatte ihn nur auf diesem Gerät.
 *
 * Die Vorschau für den Kalender rechnet dabei mit, und das mit Grund: Die
 * Texte der Termine nennen zwar die geplanten Wiederholungen, nicht den
 * Aufschlag (terminText() in js/ics.js), aber `bwPlus` zählt zur Einstufung
 * (leistungsStand() in js/stufen.js). Die prüft jeder Start, also auch jeder
 * Tag der Vorschau (pruefeAufstieg() in tagNachziehen(), js/tagstart.js) –
 * hebt ein Aufschlag den Median über die nächste Stufe, steht ab morgen ein
 * Satz mehr in den Terminen. Kommt dasselbe heraus, geht nichts hinaus
 * (gleicher Fingerabdruck); ein Tipp auf „+Wdh." ist selten, und er kostet
 * eine Rechnung im Worker.
 */
export function addBwPlus(exId, delta) {
  state.bwPlus[exId] = Math.max(0, (state.bwPlus[exId] || 0) + delta);
  persist();
  emit();
}

/**
 * Verletzung an- oder abhaken. Gilt für alle kommenden Trainings – und damit
 * für die Termine im Kalender und die Sicherung: Beide hören auf die Meldung.
 * Bis zum Gegenlesen von v246 kam keine, und seit die Pause die Vorschau
 * nicht mehr neu rechnet, ging nach einer Beschwerde mitten im Training die
 * Vorschau von davor hinaus, mit der gesperrten Übung.
 */
export function toggleInjury(id, on) {
  const set = new Set(state.injuries || []);
  if (on) set.add(id);
  else set.delete(id);
  state.injuries = [...set];
  persist();
  emit();
}

/** Alle Haken auf einmal entfernen. */
export function clearInjuries() {
  state.injuries = [];
  persist();
  emit();
}

/** `was`: wie bei emit() – 'ansicht' für den Reiter und die offene Einheit. */
export function setSetting(key, value, was) {
  state[key] = value;
  persist();
  emit(was);
}

/** Hält fest, dass gesichert wurde – gemessen an der Zahl erledigter Einheiten. */
export function markBackup(done) {
  state.lastBackup = { on: todayISO(), done };
  persist();
  emit();
}

/**
 * Plan von vorn beginnen. Der bisherige Verlauf wandert in `rounds`, die
 * Gewichte bleiben stehen – Runde zwei startet also auf dem erreichten Stand
 * und nicht wieder bei den Anfangswerten.
 *
 * `bilanz` ist die Zusammenfassung dessen, was in dieser Runde geleistet wurde:
 * {einheiten, saetze, volumen, db, bw}. Sie kommt aus js/app.js, weil nur die
 * App den Plan kennt – und sie kommt **jetzt**, weil sie später nicht mehr
 * sauber nachzurechnen ist: Ein Protokoll speichert nur die angetippten
 * Übungen, nicht die geplanten. Aus dem Log allein lässt sich deshalb nicht
 * unterscheiden, ob jemand eine Einheit fertig gemacht oder nach der ersten
 * Übung aufgehört hat. Ohne diesen Vermerk müsste der Stufenaufstieg raten.
 */
export function restartPlan(shiftDays, bilanz) {
  return mitAblage(() => {
    if (Object.keys(state.log).length) {
      // Der Fokus gehört dazu: Ein Protokoll ist nach Workout-Nummer abgelegt,
      // und Workout 3 im Beinplan hat andere Übungen als Workout 3 im
      // ausgewogenen. Ohne diesen Vermerk ließe sich ein Verlauf in einen Plan
      // zurückholen, in den er nicht gehört.
      state.rounds.push({
        finishedOn: todayISO(), log: state.log, focus: state.focus,
        ...(verlassenSpur()),
        ...(bilanz ? { bilanz } : {}),
      });
    }
    state.log = {};
    state.verlassen = [];
    state.session = null;
    state.clock = null;
    state.rest = null;
    state.shift = Math.round(Number(shiftDays) || 0);
  });
}

/**
 * Trainingsfokus wechseln, ohne dass etwas verschwindet.
 *
 * *„Hab auf cut gewechselt und anscheinend hat er damit vergessen dass ich
 * gestern und vorgestern trainiert hab. Die Übergänge von cut zu Aufbau usw
 * müssen natürlich flüssig sein."*
 *
 * Der Wechsel ging bisher über restartPlan(): Verlauf in die Ablage, neuer Plan
 * bei null. Zurückholen ließ er sich nur von Hand, über einen Knopf unter Mehr,
 * den man kennen muss. Wer zwischen Aufbau und Cut hin und her wechselt – und
 * genau dafür sind die Varianten da –, verlor damit jedes Mal seinen Stand aus
 * den Augen.
 *
 * Ein Protokoll steht weiterhin nach Workout-Nummer, und Workout 3 im Cut-Plan
 * hat andere Übungen als Workout 3 im Aufbau. Zusammenführen lässt sich das
 * nicht. Was geht: **je Fokus einen eigenen Verlauf halten.** Der laufende
 * wandert beim Wechsel in die Ablage, und der Verlauf des Ziel-Fokus kommt von
 * dort zurück, samt seiner Verschiebung – der Cut-Plan steht also wieder genau
 * da, wo man ihn verlassen hat. Zurück nach Aufbau, und der Aufbau-Plan steht
 * wieder da, wo *er* war.
 *
 * `startShift` gilt nur für einen Fokus, der noch keinen Verlauf hat: Damit legt
 * die App fest, auf welchen Tag dessen Workout 1 fällt (siehe frischerStart()
 * in js/tagstart.js). Ohne das begänne ein neuer Plan am Tag nach dem letzten
 * Training – oder heute, als dritter Trainingstag in Folge.
 */
export function wechsleFokus(key, bilanz, startShift) {
  const alt = state.focus || 'standard';
  if (key === alt) return false;
  return mitAblage(() => {
    if (Object.keys(state.log).length) {
      state.rounds.push({
        finishedOn: todayISO(), log: state.log, focus: alt, shift: state.shift,
        ...(verlassenSpur()),
        ...(bilanz ? { bilanz } : {}),
      });
    }
    const zurueck = letzteRunde(key);
    if (zurueck) state.rounds = state.rounds.filter((r) => r !== zurueck);
    state.log = (zurueck && zurueck.log) || {};
    // Der Tag, an dem dieser Verlauf verlassen wurde, kommt mit zurück – als
    // Spur, nicht als finishedOn: Der Verlauf läuft ja weiter. Siehe
    // ausfallTage() in js/plan.js.
    state.verlassen = zurueck
      ? [...(Array.isArray(zurueck.verlassen) ? zurueck.verlassen : []), zurueck.finishedOn].filter(Boolean)
      : [];
    state.shift = Math.round(Number(zurueck ? zurueck.shift : startShift) || 0);
    state.session = null;
    state.clock = null;
    state.rest = null;
    state.focus = key;
    // Die Zeile zum Tagesabschluss sprach vom alten Plan. Nach dem Wechsel
    // stand über „Morgen · Workout 1" im Aufbau weiter „✓ Workout 12 vom
    // Samstag ist abgeschlossen – 4 von 15 Sätzen." – Workout 12 des neuen
    // Plans liegt aber in 20 Tagen und ist unberührt. Bis v242 ließ sie sich
    // mit „OK" wegtippen; ohne Knopf stand sie bis zum ersten Satz oder bis
    // Dienstag. Der Wechsel ist ein Ende wie der neue Tagesabschluss: Was sie
    // sagte, gilt für diesen Plan nicht. Auch beim Umzug eines alten Fokus
    // (fokusUmzug() in js/tagstart.js), der denselben Weg geht.
    state.tagesabschluss = null;
  });
}

/** Die Spur `verlassen` für eine Runde, die gerade abgelegt wird – nur, wenn es eine gibt. */
function verlassenSpur() {
  return Array.isArray(state.verlassen) && state.verlassen.length ? { verlassen: state.verlassen } : {};
}

/**
 * Der zuletzt abgelegte Verlauf genau dieses Fokus – oder null.
 *
 * Anders als restorable() **ohne** die Nachsicht für Runden ohne Fokus-Vermerk:
 * Die stammen aus einer Fassung, die nur einen Plan kannte, und ließen sich
 * deshalb keinem der heutigen zuordnen. Von Hand zurückgeholt ist das eine
 * Entscheidung, hier liefe es ungefragt.
 */
function letzteRunde(key) {
  const liste = state.rounds || [];
  for (let i = liste.length - 1; i >= 0; i--) {
    if (liste[i].focus === key) return liste[i];
  }
  return null;
}

/**
 * Den zuletzt abgelegten Verlauf zurückholen.
 *
 * `restartPlan` ist die einzige Stelle, an der ein Protokoll aus dem laufenden
 * Plan verschwindet – und sie hängt an einer einzigen Rückfrage, die man auch
 * aus Versehen wegklickt. Ohne Rückweg wäre das eine Falltür. (Der Wechsel des
 * Trainingsfokus ging früher denselben Weg; er holt seinen Verlauf inzwischen
 * von selbst zurück, siehe wechsleFokus().)
 *
 * Zusammengeführt wird pro Einheit: Was seit dem Neustart abgehakt wurde, bleibt
 * stehen; alles andere kommt zurück.
 *
 * Nur aus demselben Trainingsfokus: siehe restoreRound() weiter unten.
 */
export function restoreRound() {
  const runde = restorable();
  if (!runde) return false;
  return mitAblage(() => {
    state.rounds = state.rounds.filter((r) => r !== runde);
    const zurueck = runde.log || {};
    state.log = { ...state.log };
    Object.keys(zurueck).forEach((n) => {
      if (!state.log[n]) state.log[n] = zurueck[n];
    });
    // Ihre Spur kommt mit: Die Einheiten, zu denen sie gehört, stehen jetzt hier.
    if (Array.isArray(runde.verlassen) && runde.verlassen.length) {
      state.verlassen = [...new Set([...(state.verlassen || []), ...runde.verlassen])].sort();
    }
  });
}

/**
 * Der zuletzt abgelegte Verlauf, der in den heutigen Plan gehört – oder null.
 *
 * Ein Protokoll ist nach Workout-Nummer abgelegt, die Übungen dahinter stehen
 * aber im Plan. Aus einem anderen Fokus zurückgeholt, markierte es Einheiten
 * als erledigt, die jemand nie gemacht hat. Verläufe ohne Vermerk stammen aus
 * einer Fassung, die nur einen Plan kannte, und gelten deshalb als passend.
 */
export function restorable() {
  const liste = state.rounds || [];
  for (let i = liste.length - 1; i >= 0; i--) {
    const r = liste[i];
    if (!r.focus || r.focus === (state.focus || 'standard')) return r;
  }
  return null;
}

/**
 * Hält fest, dass eine Kalenderdatei erzeugt wurde, und zählt SEQUENCE hoch.
 *
 * `plan` ({ focus, stand }) sagt, aus welchem Plan die Termine stammen. Jeder
 * Termin trägt Übungsliste, Satzzahl und Dauer; ändert ein Plan-Update, was
 * hinter den Nummern steht, stimmt der Kalender nicht mehr, obwohl kein Tag
 * verschoben ist (icsStale() in js/app.js). Eine Datei aus lauter Absagen hat
 * keinen Plan – nach ihr steht nichts mehr im Kalender, was veralten könnte.
 */
export function markIcs(count = 0, plan = null) {
  const seq = (state.lastIcs && state.lastIcs.seq) || 0;
  // `count` merkt sich, wie viele Termine in der Datei standen. Beim nächsten
  // Export weiß die App damit, welche Nummern abzusagen sind.
  state.lastIcs = {
    on: todayISO(), shift: state.shift, seq: seq + 1, count,
    ...(plan ? { focus: plan.focus, stand: plan.stand } : {}),
  };
  persist();
  emit();
  return state.lastIcs;
}

/**
 * Einem Export ohne Planangabe den Plan nachtragen, unter dem er entstand.
 *
 * Exporte von vor dieser Angabe kennen ihren Plan nicht. Beim Start ist er
 * aber noch zu sagen: Der Export kam spätestens aus der letzten Sitzung, und
 * in der galt der Plan, den `planStand` zuletzt vermerkt hat. Danach meldet
 * icsStale() auch für ihn das nächste Plan-Update. Nur einmal, und nicht nach
 * einer Datei aus lauter Absagen (`count` 0).
 */
export function icsPlanNachtragen(focus, stand) {
  const i = state.lastIcs;
  if (!i || i.count === 0 || i.stand !== undefined || !stand) return;
  state.lastIcs = { ...i, focus, stand };
  persist();
  emit();
}

/** Die Verbindung zum Kalender-Skript – { token, url, minuten, erinnerung } oder null. */
export function kalender() { return state.kalender; }

/**
 * Die Verbindung ändern: `teil` wird übernommen und geprüft (normKalender()),
 * null trennt ganz. Gibt zurück, was jetzt gilt. Geschrieben wird gleich – das
 * Kennwort muss im Speicher stehen, bevor der Code mit ihm die App verlässt.
 */
export function setzeKalender(teil) {
  state.kalender = teil === null ? null : normKalender({ ...(state.kalender || {}), ...teil });
  persist();
  flush();
  emit();
  return state.kalender;
}

/**
 * Alles für die Sicherung – bis auf das Betreiber-Passwort.
 *
 * Eine Sicherungsdatei wird weitergegeben, auf einen anderen Rechner, in eine
 * Cloud, per Mail an sich selbst. Das Passwort für die Übersicht hat darin
 * nichts zu suchen; es öffnet die Daten aller anderen. Es steht ohnehin nicht
 * mehr im Zustand – die Zeile hier ist der Riegel für alte Stände, die es noch
 * mitschleppen.
 */
export function exportJSON() {
  const { adminPass, ...rest } = state;
  return JSON.stringify(rest, null, 2);
}

/**
 * Sicherung einlesen.
 *
 * Geprüft wird nicht aus Misstrauen, sondern weil eine halb passende Datei
 * sonst still einen Zustand hinterlässt, in dem die App merkwürdig wird –
 * `injuries` als Zeichenkette etwa, oder ein `log` voller Fremdformate. Alles
 * Unbekannte fällt weg, alles Bekannte wird auf seinen Typ gebracht.
 *
 * `abgleich`: der Stand eines anderen eigenen Geräts (js/sicherung.js,
 * „Abgleich zwischen Geräten") – ohne Ablage, und was an diesem Gerät hängt,
 * bleibt.
 */
export function importJSON(text, { abgleich = false } = {}) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
      || !parsed.log || typeof parsed.log !== 'object' || Array.isArray(parsed.log)) {
    throw new Error('Unerwartetes Format – "log" fehlt.');
  }
  const fresh = clone(DEFAULT_STATE);
  Object.keys(DEFAULT_STATE).forEach((key) => {
    const v = parsed[key];
    if (v === undefined || v === null) return;
    const soll = DEFAULT_STATE[key];
    if (Array.isArray(soll) !== Array.isArray(v)) return;
    if (soll !== null && typeof soll !== typeof v) return;
    fresh[key] = v;
  });
  if (typeof fresh.shift !== 'number' || !Number.isFinite(fresh.shift)) fresh.shift = 0;
  fresh.injuries = fresh.injuries.filter((x) => typeof x === 'string');
  fresh.friends = normFreunde(fresh.friends);
  fresh.customs = normCustoms(fresh.customs);
  fresh.tagesabschluss = normAbschluss(fresh.tagesabschluss);
  // Die Verbindung zum Kalender kommt mit der Datei – ein neues Handy schickt
  // damit weiter. Kennt die Datei keine Adresse (eine Sicherung von vor dem
  // „Verbinden"), bleibt die dieses Geräts: Sie gehört zu Tobis Google-Konto,
  // nicht zum Trainingsstand, und ein Einlesen trennte sonst still einen
  // Kalender, der dann sechs Wochen lang nach einer alten Vorschau schöbe.
  const kalDatei = normKalender(fresh.kalender);
  fresh.kalender = kalDatei && (kalDatei.url || !(state.kalender && state.kalender.url))
    ? kalDatei : (state.kalender || null);
  eintragUmziehen(fresh, parsed.letzterEintrag);
  // Was an *diesem Gerät* hängt, kommt nicht aus der Datei. Vorher übernahm
  // der Import auch `share`, `deviceId` und `lastShare`: Eine bewusst
  // abgeschaltete Telemetrie war danach still wieder an, und zwei Geräte
  // meldeten unter derselben Kennung. Die Zusage „abschaltbar" gilt auch über
  // einen Umzug hinweg.
  ['share', 'deviceId', 'lastShare'].forEach((k) => { fresh[k] = state[k]; });
  if (abgleich) {
    // Der Stand eines anderen eigenen Geräts (Abgleich, v287): Was nur dieses
    // Gerät angeht, bleibt – welcher Reiter offen ist, die laufende Pause, ob
    // der Browser den Speicher zugesagt hat. Und keine Ablage: Das ist kein
    // Einlesen, das jemand rückgängig machen wollte, sondern derselbe Verlauf
    // von nebenan; die Ablage von einem echten Import bliebe sonst nicht stehen.
    ABGLEICH_HIER.forEach((k) => { fresh[k] = state[k]; });
  } else {
    // Der bisherige Stand wird beiseitegelegt, bevor er ersetzt wird – eine
    // versehentlich gewählte ältere Sicherung kostete sonst ohne Rückweg alles
    // seit damals. Klappt das nicht (Speicher voll), geht der Import trotzdem:
    // Gefragt wurde vorher.
    try {
      localStorage.setItem(KEY_VOR_IMPORT, JSON.stringify({ am: new Date().toISOString(), stand: state }));
    } catch { /* kein Platz – dann eben ohne Rückweg */ }
  }
  state = fresh;
  // Passt die eingelesene Ablage nicht in ihren Schlüssel, bleibt sie im
  // Hauptschlüssel – sonst schriebe write() den Stand ohne sie.
  if (!schreibeRunden()) rundenImHaupt = true;
  persist();
  emit();
}

/** Gibt es einen Stand von vor dem letzten Import? { am } oder null. */
export function vorImport() {
  try {
    const roh = localStorage.getItem(KEY_VOR_IMPORT);
    return roh ? { am: JSON.parse(roh).am } : null;
  } catch { return null; }
}

/** Den Stand von vor dem letzten Import zurückholen – einmal, dann ist er weg. */
export function vorImportZurueck() {
  const roh = localStorage.getItem(KEY_VOR_IMPORT);
  if (!roh) return false;
  const { stand } = JSON.parse(roh);
  localStorage.removeItem(KEY_VOR_IMPORT);
  importJSON(JSON.stringify(stand));
  // importJSON hat eben den *eingelesenen* Stand beiseitegelegt; der ist
  // hier nicht gefragt, sonst gäbe es ein endloses Hin und Her.
  localStorage.removeItem(KEY_VOR_IMPORT);
  return true;
}

export function resetAll() {
  state = clone(DEFAULT_STATE);
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY_RUNDEN);
    localStorage.removeItem('workout.satzuhr.v1');   // Pausenuhr der Supersätze (js/app.js)
    // Das Diagnoseprotokoll räumt js/app.js (reset-all, diagnoseLeeren('reset'));
    // seinen Schalter workout.diagnose.aus lässt es stehen.
  } catch { /* ignorieren */ }
  persist();
  emit();
}

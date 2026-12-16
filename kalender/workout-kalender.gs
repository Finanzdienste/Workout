/*
 * Workout-Kalender – das Skript in deinem eigenen Google-Konto
 * ============================================================
 *
 *     „Ja aber nur wenn es wirklich keinen Weg gibt wie verschoben wird auch
 *      wenn ich die app nicht öffne"
 *
 *     „Klappt alles aber bisschen wenig Termine. Lass doch mal ein Jahr
 *      machen"
 *
 * Ohne Öffnen der App ändert sich der Plan nur dadurch, dass Tage vergehen.
 * Die Workout-App rechnet deshalb vor, was sie an jedem der nächsten 42 Tage
 * zeigen würde, wenn bis dahin nicht trainiert wird – und je Tag, wie es ein
 * Jahr lang weitergeht, wenn ab dann nach Plan trainiert wird –, und schickt
 * diese Vorschau hierher. Das Skript legt sie ab und hält den Kalender
 * „Workout" danach aktuell: sofort und dann jede Stunde mit der Liste für
 * heute (Berliner Zeit) – auch wenn die App zu ist. Es rechnet nichts selbst,
 * es wählt nur den Tag. Trainierst du, schickt die App eine neue Vorschau, und
 * die alte ist überholt.
 *
 * EINRICHTEN (einmal, am Handy im Browser mit „Desktop-Website"):
 *   1. Diesen Code ganz einfügen – in der App unter Mehr → Kalender
 *      „Code kopieren" – und speichern.
 *   2. Oben „einrichten" wählen und „Ausführen" tippen, den Zugriff erlauben.
 *      Es räumt die Probe weg, legt den Kalender „Workout" an (oder findet
 *      ihn wieder) und genau einen stündlichen Auslöser. Was es getan hat,
 *      steht unten im Ausführungsprotokoll.
 *   3. Bereitstellen → Bereitstellungen verwalten → Bearbeiten (Stift) →
 *      Version: Neue Version → Bereitstellen. Die URL bleibt dieselbe.
 *      Gibt es noch keine: Bereitstellen → Neue Bereitstellung → Web-App,
 *      „Ausführen als: Ich", „Zugriff: Jeder" (nicht „Jeder mit
 *      Google-Konto" – dann käme die App nie an).
 *   4. Die URL in der App einfügen und „Verbinden" tippen.
 *
 * NEUER CODE (etwa von Fassung 1 auf 2 – die App sagt es dir): im selben
 * Projekt den ganzen Code ersetzen, speichern, oben „einrichten" wählen und
 * „Ausführen" tippen (fragt Google noch einmal nach Zugriff: erlauben; es
 * gleicht sofort ab und kann ein paar Minuten laufen), dann Schritt 3.
 * „einrichten" gehört zu jedem Code-Tausch: Einen stündlichen Auslöser, den
 * das Skript selbst angelegt hat (die App kam an, bevor je eingerichtet
 * wurde), legt doPost aus der bereitgestellten Version an – und so einer
 * lief bei Tobi am 28.10. nach „Neue Version" weiter mit dem alten Code.
 * „einrichten" legt den Auslöser im Editor neu an; der nimmt immer den
 * zuletzt gespeicherten Code. Kalender und Termine bleiben dabei, wie sie
 * sind. Ohne „Neue Version" liefe die Web-App mit dem alten Code weiter,
 * während der stündliche Auslöser schon den neuen nimmt – darum liest der
 * neue Code alles, was ein alter gespeichert hat, und die App schickt dem
 * alten weiter, was er versteht.
 *
 * WAS ES DARF UND TUT
 * - Google fragt nach Zugriff auf alle deine Kalender; so ist CalendarApp
 *   gebaut. Das Skript fasst aber nur seinen eigenen Kalender „Workout" an,
 *   und dort nur Termine, die es selbst angelegt hat (eine unsichtbare
 *   Markierung am Termin). Von Hand eingetragene oder eingelesene Termine
 *   bleiben, wie sie sind. Das ist eine Regel dieses Codes, keine Sperre von
 *   Google. (Mit To Do verbunden dazu den eigenen Kalender „An To Do" – dort
 *   wird jeder Termin zur Aufgabe und dann gelöscht; dafür ist er da.)
 * - Seine eigenen Termine überschreibt es beim nächsten Abgleich: Uhrzeit
 *   (Standard 17:30) und Erinnerung stellst du in der App ein.
 * - Ein Jahr Termine anzulegen dauert länger, als ein Lauf darf (sechs
 *   Minuten bei Google). Das Skript macht deshalb die nächsten Tage zuerst,
 *   hört nach gut vier Minuten auf und macht ein paar Minuten später weiter
 *   (ein einmaliger Auslöser „weiter"), bis alles steht. Die Beschreibung des
 *   Kalenders sagt, bis wann die Termine stehen und wie viel noch offen ist.
 * - Gespeichert wird nur die letzte Vorschau (Tage, Titel, Übungen) in den
 *   Skript-Eigenschaften dieses Projekts – in deinem Konto, sonst nirgends.
 *   Das Kennwort wird nicht mitgespeichert.
 *
 * MICROSOFT TO DO (freiwillig, seit v248):
 *
 *     „Kann man machen dass immer wenn ich an dem Tag n workout machen muss,
 *      das als todo in meine app kommt und halt automatisch verschiebt usw?"
 *
 *   Oben „todoVerbinden" wählen und „Ausführen" tippen. Unten im Protokoll
 *   stehen eine Adresse von Microsoft und ein Code: die Adresse öffnen, den
 *   Code eingeben, mit dem Microsoft-Konto anmelden, in dem dein To Do liegt,
 *   und den Zugriff erlauben. Spätestens eine Minute danach steht in To Do die
 *   Liste „Workout" (an Ruhetagen leer). Ab dann steht dort an jedem
 *   Trainingstag eine Aufgabe mit den Übungen, fällig heute – aus derselben
 *   Liste für heute wie der Termin im Kalender: Verpasst du es, rückt sie mit,
 *   trainierst du in der App, hakt sie sich ab. Das Skript fasst in To Do nur
 *   Aufgaben an, die es selbst angelegt hat. Trennen: oben „todoTrennen".
 *
 * AUFGABEN ÜBER DEN KALENDER „AN TO DO" (seit v284, nur mit To Do verbunden):
 *
 *     „Was? Wieso kannst du nichts anlegen? Dann lass dafür sorgen dass du
 *      das kannst" – „Ja Aufgaben von dir sollen angenommen werden können"
 *
 *   „einrichten" legt einen zweiten eigenen Kalender an, „An To Do". Ein
 *   Termin dort wird zur Aufgabe in deiner To-Do-Liste „Aufgaben": der Titel
 *   ist die Aufgabe, der Tag die Fälligkeit, die Uhrzeit die Erinnerung
 *   (ganztägig: ohne), die Beschreibung die Notiz. Danach löscht das Skript
 *   den Termin. So kann dir Claude eine Aufgabe anlegen – es kommt an deinen
 *   Google-Kalender, aber nicht an dein To Do –, und du selbst auch. Das
 *   Skript springt an, sobald sich dort etwas ändert, spätestens mit dem
 *   stündlichen Lauf. Was zuletzt geschah, steht in der Beschreibung des
 *   Kalenders. Die Aufgabe fasst das Skript danach nicht mehr an.
 *
 * DAS BÜRO-WORKOUT ALS MAIL (freiwillig, seit v285):
 *
 *     „Ich benutz bei der Arbeit ja meinen Outlook to Do Liste. Kann man das
 *      nicht connecten?" – „Mail mit Fähnchen ist doch gut, wir können die
 *      mails ja bestimmt automatisiert ausblenden oder in nen unterordner
 *      ablegen"
 *
 *   Tobis Firma lässt keine fremde App an sein Arbeitskonto („Administrator-
 *   genehmigung erforderlich", 16.12.2026). Eine Mail kommt hinein: Unten bei
 *   BUERO_MAIL die Arbeitsadresse zwischen die Anführungszeichen schreiben,
 *   speichern, „einrichten" ausführen. Ab dann schickt das Skript an jedem
 *   Tag, an dem die App morgens ein Büro-Workout zeigen würde („Büro +
 *   Zuhause", Montag bis Freitag, kein Feiertag), mit dem ersten Lauf ab 6 Uhr
 *   eine Mail dorthin: Betreff „Büro-Workout · 4 Übungen · 12 Sätze", darin
 *   die Übungen. Eine Regel im Outlook dort (Absender und „Büro-Workout" im
 *   Betreff → Ordner, Fähnchen für heute) macht daraus eine Aufgabe in To Do.
 *   Eine Mail je Tag, keine am Wochenende, keine, wenn die Einheit schon
 *   angefangen ist. In das Postfach kommt das Skript nicht, nur die Mail.
 *   Abhaken geht deshalb über eine zweite (seit v286): Meldet die App, dass
 *   das Büro-Workout durch ist, schickt das Skript „Workout erledigt ·
 *   JJJJ-MM-TT" hinterher, und ein kleines Skript an deinem Arbeits-PC
 *   (kalender/outlook-haken.ps1 der Workout-App, alle fünf Minuten) hakt
 *   daraufhin die Aufgabe ab und räumt die Mail weg. Ohne das bleibt das
 *   Abhaken bei dir. Die Adresse merkt sich das Skript in
 *   seinen Eigenschaften; nach einem neuen Code musst du sie nicht wieder
 *   eintragen. Abstellen: oben „bueroMailAus" wählen und ausführen.
 *
 * GEHEIM ist nur die Zeile mit TOKEN. Wer sie und die URL kennt, kann Termine
 * in „Workout" schreiben, sonst nichts. Den Code deshalb nicht weitergeben.
 * Ist To Do verbunden, liegt der Zugang zu deinem To Do in den
 * Skript-Eigenschaften dieses Projekts – in deinem Konto, wie die Vorschau;
 * nur wer das Projekt bearbeiten darf, sieht ihn.
 *
 * Außerhalb von Google ruft das Skript nur Microsoft auf (Anmeldung und
 * To Do), und nur, wenn To Do verbunden ist oder gerade verbunden wird.
 * Mails schickt es nur an die eine Adresse aus BUERO_MAIL, von deinem
 * Google-Konto aus – nie an eine Adresse, die mit einer Sendung der App kommt.
 *
 * Herkunft: kalender/workout-kalender.gs der Workout-App, Prüfung in
 * tests/test-kalender-gas.mjs. Den Vertrag mit der App beschreibt
 * js/kalender-vorschau.js (Fassung 2); die Regeln unten (nutzlastPruefen_,
 * sendungVergleichen_, vorschauFuer_, fernListe_, bleibtStehen_) sind von
 * dort Zeile für Zeile übernommen. Funktionen mit _ am Ende sind intern –
 * Apps Script zeigt sie oben in der Auswahl nicht an.
 */

// Das Kennwort dieses Kalenders. Die App setzt es beim „Code kopieren" ein;
// der Platzhalter kommt in dieser Datei genau einmal vor.
const TOKEN = '<<KENNWORT-AUS-DER-APP>>';

// Das Büro-Workout als Mail (seit v285, oben „DAS BÜRO-WORKOUT ALS MAIL"):
// hier die Arbeitsadresse zwischen die Anführungszeichen, dann „einrichten"
// ausführen. Leer lassen ändert nichts – eine Adresse, die „einrichten" schon
// einmal übernommen hat, gilt weiter (abstellen: „bueroMailAus").
const BUERO_MAIL = '';

// Die Fassung dieses Codes. Sie steht in jeder Antwort und in der Beschreibung
// des Kalenders. Daran wählt die App, was sie schickt (ab Fassung 2 die
// Ferne), und ist sie älter als die, die die App mitbringt, bittet die App um
// neuen Code.
const FASSUNG = 2;

const KALENDER_NAME = 'Workout';
const ZONE = 'Europe/Berlin';
// Nie umbenennen: Der Auslöser ruft die Funktion bei diesem Namen, auch einer,
// den eine ältere Fassung angelegt hat.
const AUSLOESER = 'stuendlich';
// Der einmalige Auslöser, der einen Lauf fortsetzt, der nicht fertig wurde.
const FOLGE = 'weiter';

// Tobis Probe vom 26.10.2026: Kalender „Workout-Probe", seine id in „kal".
const PROBE_NAME = 'Workout-Probe';
const PROBE_EIGENSCHAFT = 'kal';

// Der Vertrag (js/kalender-vorschau.js). Fassung 1 und 2 werden angenommen.
const VORSCHAU_V = 2;
const VORSCHAU_MAX_BYTES = 64 * 1024;
const VORSCHAU_MAX_BYTES_2 = 192 * 1024;
const FERNE_MAX = 400;
const KENNUNG_MUSTER = /^[a-z0-9]{1,24}-\d{1,4}-z?\d{1,4}$/;
const TAG = /^\d{4}-\d{2}-\d{2}$/;
const ZEICHEN = /^[A-Za-z0-9_-]+$/;
// Was von einer Sendung aufbewahrt wird – alles außer dem Kennwort.
const FELDER = ['v', 'geraet', 'seq', 'gesendet', 'app', 'minuten', 'erinnerung', 'ab', 'fenster', 'stand', 'texte', 'tage', 'ferne', 'buero'];

// Der Speicher (Skript-Eigenschaften). Format 1: die Sendung als JSON in
// Stücken (Google erlaubt 9 KB je Wert, 500 KB insgesamt), dazu eine kleine
// Meta-Zeile, die sagt, welche Stücke gelten. Fassung 2 schreibt dasselbe
// Format – eine Sendung mit Ferne ist nur länger.
const SPEICHER_FORMAT = 1;
const P_KALENDER = 'workout.kalender';
const P_PROJEKT = 'workout.projekt';
const P_META = 'workout.meta';
const P_TEIL = 'workout.teil.';
const P_ABGLEICH = 'workout.abgleich';
const P_OFFEN = 'workout.offen';
// Der Anfang des Fensters der zuletzt ganz angeglichenen Liste – davor kann
// kein offener eigener Termin mehr liegen (siehe angleichArbeit_()).
const P_LISTE = 'workout.liste';
// Welche Sendung an welchem Tag in welchem Kalender zuletzt samt Ferne ganz
// angeglichen ist – solange alles gleich bleibt, prüft ein Lauf nur noch die
// Nähe.
const P_FERNE = 'workout.ferne';
// Der einmalige Auslöser „weiter", den das Skript zuletzt angelegt hat:
// { id, faellig } – nur der zählt als unterwegs (folgeSichern_()).
const P_FOLGE = 'workout.folge';
const TEIL_BYTES = 8000;

// Die unsichtbaren Markierungen am Termin.
const T_KENNUNG = 'workout';          // <fokus>-<runde>-<n>, wie in der Vorschau
const T_QUELLE = 'workoutSkript';     // von diesem Skript angelegt (Projekt-Kennung)
const T_TEXT = 'workoutText';         // Fingerabdruck der Beschreibung, die es gesetzt hat
const T_HINWEIS = 'workoutHinweis';   // der Hinweis „Vorschau aufgebraucht"
const HINWEIS_ART = '!hinweis';

// Microsoft To Do (unten, Abschnitt „Microsoft To Do"). Die App-ID ist die
// „Anwendungs-ID (Client)" der Microsoft-App „Workout": nur persönliche
// Microsoft-Konten, öffentliche Clientflows an, Tasks.ReadWrite. Sie ist kein
// Geheimnis – sie sagt Microsoft nur, welche App um Zugriff bittet; den
// Zugriff gibt erst die Anmeldung in todoVerbinden(). Leer: To Do bleibt aus.
// Seit v251 Tobis App (registriert am 1.11.2026).
const TODO_APP = 'aec9b2f8-2993-4680-9ac0-c4123a905323';
const TODO_LISTE = 'Workout';
// Die einzigen Adressen außerhalb von Google. „consumers": nur persönliche
// Microsoft-Konten – dort liegt ein privates To Do.
const TODO_ANMELDUNG = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/';
const TODO_GRAPH_BASIS = 'https://graph.microsoft.com/v1.0/';
const TODO_GRAPH = TODO_GRAPH_BASIS + 'me/todo/';
const TODO_RECHTE = 'Tasks.ReadWrite offline_access';
const TODO_APP_MUSTER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Nie umbenennen: Der Minuten-Auslöser ruft die Funktion bei diesem Namen.
const TODO_WARTEN = 'todoWarten';
// Der Speicher: Stand { liste, seit, zuletzt, fehler, gemeldet }, der
// Erneuerungs-Token, der Zugang { token, bis }, eine ausstehende Anmeldung
// { geraet, code, uri, bis } und je Kennung die Aufgabe, die das Skript
// angelegt hat: { id, tag, erledigt, weg, abdruck }.
const P_TODO = 'workout.todo';
const P_TODO_ERNEUERN = 'workout.todo.erneuern';
const P_TODO_ZUGANG = 'workout.todo.zugang';
const P_TODO_CODE = 'workout.todo.code';
const P_TODO_AUFGABEN = 'workout.todo.aufgaben';
// So lange vor seinem Ablauf holt das Skript einen neuen Zugang.
const TODO_VORLAUF_MS = 5 * 60 * 1000;
// Damit sagt Microsoft: Dieser Erneuerungs-Token gilt nicht mehr (abgelaufen,
// Zugriff entzogen, Passwort geändert, App-Registrierung geändert).
const TODO_ABGEWIESEN = ['invalid_grant', 'interaction_required', 'consent_required', 'invalid_client', 'unauthorized_client'];
// Erledigte und in To Do gelöschte Aufgaben vergisst es nach so vielen Tagen.
const TODO_VERGESSEN = 14;
// So lange darf To Do in doPost brauchen, bevor der Kalender drankommt (seit
// v278 läuft To Do zuerst, todoZuerst_()): gewöhnlich ein, zwei Aufrufe bei
// Microsoft. Bis v277 lief To Do nach dem Kalender, der dafür diese Zeit
// freihielt – aber nur beim Ändern: Bei jeder neuen Sendung liest er erst das
// ganze Jahr, und das Lesen kennt keine Uhr. Dauerte es lange, blieb für To Do
// nichts, und die Aufgabe hakte sich erst mit der nächsten Stunde ab.
const TODO_POST_MS = 6 * 1000;
// Kommt To Do so lange nicht durch – Lauf für Lauf „später" (Microsoft bremst,
// hakt, ist nicht erreichbar), ohne einen Abgleich, der klappt –, ist es ein
// Fehler: mit dem Grund, einmal als Mail, und in der App (seit v258). Bis dahin
// hieß „später" immer nur „der nächste Lauf versucht es wieder", ohne Grund
// und ohne Ende: Am 13.11.2026 stand die Aufgabe von gestern so einen halben
// Tag in To Do. Drei Stunden wie KAL_TODO_STILL in js/kalender-sync.js.
const TODO_STILL_MS = 3 * 60 * 60 * 1000;

// Der Posteingang für To Do (seit v284, unten „Posteingang"): ein eigener
// Kalender; ein Termin dort wird zur Aufgabe in To Do und dann gelöscht.
const EINGANG_NAME = 'An To Do';
// Nie umbenennen: Der Kalender-Auslöser ruft die Funktion bei diesem Namen.
const TODO_EINGANG = 'todoEingang';
const P_EINGANG = 'workout.eingang';
// Am Termin, sobald seine Aufgabe in To Do steht: ihre id. Scheitert danach
// das Löschen, entsteht beim nächsten Lauf keine zweite Aufgabe.
const T_EINGANG = 'workoutAnToDo';
// So weit zurück und voraus liest ein Lauf den Posteingang, und so viele
// Termine nimmt er höchstens mit (der Rest folgt mit dem nächsten).
const EINGANG_ZURUECK = 30;
const EINGANG_VORAUS = 400;
const EINGANG_MAX = 20;
const EINGANG_MS = 30 * 1000;
const EINGANG_TITEL_MAX = 255;
const EINGANG_TEXT_MAX = 8000;
// Seit v292: Ein Termin mit so einem Titel hakt die offene Aufgabe dieses
// Namens ab, statt eine anzulegen („✓ Titel", „Erledigt: Titel").
const EINGANG_HAKEN = /^\s*(?:[✓✔☑]|erledigt\s*:)\s*(\S.*)$/i;
// So viele Seiten (je 100 offene Aufgaben) liest das Abhaken je Liste.
const EINGANG_SEITEN = 5;

// Das Büro-Workout als Mail (seit v285, unten „Büro-Mail"). Die Adresse, an
// die es geht (von „einrichten" aus BUERO_MAIL übernommen), und der Stand:
// { tag, um, titel } der letzten Mail, { fehler, fehlerUm }, wenn die letzte
// nicht hinausging.
const P_MAIL_AN = 'workout.mail.an';
const P_MAIL = 'workout.mail';
// Ab dieser Minute nach Mitternacht (Berlin) geht die Mail hinaus – mit dem
// ersten Lauf danach, bei Tobi dem von 6:30. Bis wann, sagt die App
// (buero.bis, 16 Uhr): Danach ist niemand mehr im Büro.
const MAIL_AB = 6 * 60;
// So fängt der Betreff an – BUERO_TITEL in js/kalender-vorschau.js. Daran
// hängt die Regel in Tobis Outlook; ein Titel, der anders anfängt, geht nicht
// hinaus.
const MAIL_BETREFF = 'Büro-Workout';
// Der Betreff der zweiten Mail (seit v286), dahinter „ · JJJJ-MM-TT": Das
// Büro-Workout dieses Tages ist durch. Ohne „Büro-Workout" darin – die Regel
// in Outlook soll ihr kein Fähnchen geben. Das Skript an Tobis Arbeits-PC
// (kalender/outlook-haken.ps1) sucht genau diesen Anfang.
const MAIL_ERLEDIGT = 'Workout erledigt';
const MAIL_MUSTER = /^[^\s@<>(),;:"']{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,180}[A-Za-z0-9])?\.[A-Za-z]{2,24}$/;

// Zeit und Kontingent schonen. Ein Lauf darf bei Google sechs Minuten; nach
// viereinhalb hört dieser auf, und der Rest kommt im nächsten. Die Antwort an
// die App wartet nicht so lange: Die App wartet höchstens 45 Sekunden, also
// ist doPost 25 Sekunden nach Eingang der Anfrage mit dem Angleichen fertig –
// das Nächste zuerst – und überlässt den Rest dem Auslöser. Das Warten auf die
// Sperre (bis 30 s, ein Lauf „weiter" hält sie bis zu viereinhalb Minuten)
// zählt mit: Bis zur Prüfung des Entwurfs begannen die 25 s erst danach, und
// in der Probe kam die Antwort nach 56 s – die App hatte schon aufgegeben.
const ZEIT_BUDGET_MS = 4.5 * 60 * 1000;
const POST_BUDGET_MS = 25 * 1000;
const MAX_AENDERUNGEN = 400;
const PAUSE_MS = 100;
// Bleibt so viel offen (oder etwas aus den nächsten vier Wochen), kommt der
// Rest nicht erst in einer Stunde, sondern nach ein paar Minuten (FOLGE).
const FOLGE_AB = 10;
const FOLGE_MS = 3 * 60 * 1000;
// So lange nach seiner Zeit gilt ein gemerkter „weiter" noch als unterwegs.
// Google sagt bei after() nur „frühestens", keine Obergrenze; feuert er bis
// dahin nicht, legt der nächste Lauf einen neuen an (folgeSichern_()).
const FOLGE_FRIST = 30 * 60 * 1000;
// So weit vor und hinter dem Fenster sucht der Abgleich noch nach einem Termin
// derselben Einheit, um ihn zu verschieben statt einen zweiten anzulegen.
const SUCHE_ZURUECK = 35;
const SUCHE_VORAUS = 7;
// Nach dem Abschalten: so weit voraus räumt das Skript seine Termine weg.
const AUS_VORAUS = FERNE_MAX + SUCHE_VORAUS;

const SPAETER = 'Google bremst gerade – der Rest folgt mit dem nächsten stündlichen Abgleich.';
const TAGESKONTINGENT = 'Google lässt heute keine weiteren Kalender-Änderungen zu (Tageskontingent aufgebraucht) – morgen geht es von selbst weiter.';

/* ------------------------------------------------------------------ *
 * Was du oben auswählen kannst
 * ------------------------------------------------------------------ */

/**
 * Von Hand ausführen – beim Einrichten und nach jedem neuen Code, vor „Neue
 * Version". Räumt die Probe weg, legt den Kalender „Workout" an oder findet
 * den eigenen wieder, legt genau einen stündlichen Auslöser an – aus dem
 * Editor, also mit dem zuletzt gespeicherten Code – und sagt im Protokoll,
 * was es getan hat. Beliebig oft wiederholbar, ohne dass etwas doppelt
 * entsteht.
 */
function einrichten() {
  // Mit „einzelnen Häkchen" im Zustimmungsdialog fragt Google sonst nur
  // einen Teil der Rechte ab, und der Auslöser scheitert später still.
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const P = PropertiesService.getScriptProperties();
  const melde = melder_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    throw new Error('Gerade läuft ein Abgleich. In einer Minute noch einmal „einrichten" ausführen.');
  }
  try {
    melde('Workout-Kalender, Fassung ' + FASSUNG + ': einrichten');
    probeWegraeumen_(P, melde);
    kalenderSichern_(P, melde, true);
    ausloeserNeu_(melde);
    melde(tokenGesetzt_()
      ? '✓ Das Kennwort steht im Code.'
      : '✗ Im Code fehlt das Kennwort. In der App unter Mehr → Kalender „Code kopieren" und hier alles ersetzen.');
    const meta = metaLesenSanft_(P);
    // To Do zuerst, wie in jedem Lauf (todoZuerst_()) – dann sagt die
    // Beschreibung des Kalenders gleich, wie es um To Do steht. Im Protokoll
    // steht es weiter unter dem Kalender.
    const todoZeilen = todoEinrichten_(P, Date.now() + 60 * 1000);
    eingangEinrichten_(P, (z) => todoZeilen.push(z));
    // Die Büro-Mail vor dem Kalender, wie To Do: Dann steht in dessen
    // Beschreibung gleich, ob heute eine hinausging.
    mailEinrichten_(P, (z) => todoZeilen.push(z));
    if (meta && !meta.aus) melde(zusammenfassung_(abgleichenSicher_(P, ZEIT_BUDGET_MS)));
    else if (meta) melde('– In der App abgeschaltet: Das Skript gleicht nichts an, bis wieder eine Vorschau kommt.');
    else melde('– Noch keine Vorschau von der App. Bis sie kommt, bleibt der Kalender leer.');
    todoZeilen.forEach(melde);
    melde('Nächster Schritt: Bereitstellen → Bereitstellungen verwalten → Bearbeiten (Stift) → '
      + 'Version: Neue Version → Bereitstellen. Danach in der App „Verbinden" – ist sie schon verbunden, '
      + 'merkt sie den neuen Code von selbst. Nach jedem neuen Code hier wieder erst „einrichten", dann „Neue Version".');
  } finally {
    lock.releaseLock();
  }
  if (!tokenGesetzt_()) {
    throw new Error('Im Code fehlt das Kennwort – in der App „Code kopieren" und hier alles ersetzen. '
      + '(Kalender und Auslöser sind trotzdem eingerichtet.)');
  }
  return melde.zeilen.join('\n');
}

/**
 * Läuft jede Stunde von selbst (Auslöser). Gleicht – wenn verbunden –
 * Microsoft To Do mit der Liste für heute an, nimmt mit, was im Posteingang
 * „An To Do" liegt (seit v284), schickt – wenn eingerichtet und heute fällig
 * – das Büro-Workout als Mail (seit v285), danach den Kalender (in dieser Reihenfolge
 * seit v278, todoZuerst_()). Bemerkt das Skript einen Fehler,
 * wirft es – dann schickt Google eine Mail („Summary of failures"), statt
 * dass es still stehen bleibt. Ein Fehler bei To Do nur einmal, nicht jede
 * Stunde wieder (todoAbgleichenSicher_()).
 */
function stuendlich() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    console.log('Gerade läuft schon ein Abgleich – er macht auch den Rest, oder die nächste Stunde.');
    return null;
  }
  let r;
  let t = null;
  let g = null;
  let b = null;
  try {
    const P = PropertiesService.getScriptProperties();
    t = todoZuerst_(P, Date.now() + 60 * 1000, true);
    g = todoEingangSicher_(P, Date.now() + EINGANG_MS, true);
    b = bueroMailSicher_(P);
    r = abgleichenSicher_(P, ZEIT_BUDGET_MS);
  } finally {
    lock.releaseLock();
  }
  console.log(zusammenfassung_(r));
  if (b) console.log(b);
  if (t && t.gelaufen) console.log(todoSatz_(t));
  if (g.gelaufen && (g.angelegt || g.haken.length || g.wartet || g.fehler)) console.log(eingangSatz_(g));
  const fehler = [r.fehler, t && t.melden ? t.fehler : null, g.melden ? g.fehler : null].filter(Boolean);
  if (fehler.length) throw new Error(fehler.join(' · '));
  return r;
}

/** Dasselbe von Hand: jetzt gleich abgleichen. */
function abgleichen() {
  return stuendlich();
}

/**
 * Läuft von selbst ein paar Minuten nach einem Lauf, der nicht fertig wurde –
 * ein Jahr Termine anzulegen dauert länger, als ein Lauf darf. Räumt seinen
 * einmaligen Auslöser weg und gleicht weiter an; bleibt wieder viel offen,
 * legt der Lauf den nächsten an.
 *
 * Zuerst vergisst es, dass einer unterwegs ist – das ist dieser hier. Ein
 * gefeuerter einmaliger Auslöser bleibt bei Google gelistet, bis ihn jemand
 * löscht. Scheitert das Löschen, zählt folgeSichern_() ihn trotzdem nicht
 * mehr; bis zur Prüfung des Entwurfs hielt so ein Rest das Nachtragen für
 * immer an, während die Beschreibung „in den nächsten Minuten" versprach.
 */
function weiter() {
  try {
    PropertiesService.getScriptProperties().deleteProperty(P_FOLGE);
  } catch (err) {
    // Dann hält folgeSichern_() ihn nach seiner Frist für verbraucht.
  }
  try {
    ScriptApp.getProjectTriggers().forEach((t) => {
      if (t.getHandlerFunction() === FOLGE) ScriptApp.deleteTrigger(t);
    });
  } catch (err) {
    console.log('Den einmaligen Auslöser konnte das Skript nicht wegräumen: ' + bereinigt_(err));
  }
  return stuendlich();
}

/**
 * Hier kommt die App an. Klein und stabil: prüfen, ablegen, abgleichen
 * versuchen – und immer mit JSON antworten, auch bei jedem Fehler. Sonst sähe
 * die App nur einen CORS-Fehler und könnte nicht sagen, was los ist.
 */
function doPost(e) {
  let a;
  try {
    a = annehmen_(e);
  } catch (err) {
    a = antwort_(false, 'fehler', { hinweis: 'Unerwarteter Fehler im Skript: ' + bereinigt_(err) });
  }
  return ausgabe_(a);
}

/**
 * Ein Lebenszeichen für den Browser – ohne Kennwort, ohne Stand, ohne
 * Kalender-ID, und ohne einen Blick in den Speicher: doGet ist öffentlich
 * („Zugriff: Jeder"), und wer nur die URL hat, soll damit kein Kontingent
 * leeren (Skript-Eigenschaften: 50 000 Zugriffe am Tag). Wie es steht, sagt
 * „Verbinden" (probe) – die braucht das Kennwort. Die App fragt doGet nur,
 * wenn „Verbinden" keine lesbare Antwort bekam: Antwortet es, ist der neue
 * Code bereitgestellt und „Zugriff: Jeder" gesetzt.
 */
function doGet(e) {
  return ausgabe_(antwort_(true, 'status', {
    kennwort: tokenGesetzt_(),
    hinweis: tokenGesetzt_() ? undefined : 'Im Code fehlt das Kennwort – in der App „Code kopieren".',
  }));
}

/* ------------------------------------------------------------------ *
 * Annehmen
 * ------------------------------------------------------------------ */

function annehmen_(e) {
  // Ab Eingang der Anfrage – das Warten auf die Sperre zählt zu den 25 s.
  const t0 = Date.now();
  const budget = () => Math.max(0, POST_BUDGET_MS - (Date.now() - t0));
  const body = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : null;
  if (body === null) return antwort_(false, 'format', { hinweis: 'Keine Daten angekommen.' });
  // Vor dem Lesen: Was über der Grenze liegt, wird gar nicht erst ausgepackt.
  if (utf8Bytes_(body) > VORSCHAU_MAX_BYTES_2) return antwort_(false, 'format', { hinweis: 'Zu groß – höchstens 192 KiB.' });
  let n;
  try {
    n = JSON.parse(body);
  } catch (err) {
    // Die Meldung von JSON.parse zitiert den Text – nicht zurückgeben.
    return antwort_(false, 'format', { hinweis: 'Kein JSON.' });
  }
  if (!n || typeof n !== 'object' || Array.isArray(n)) return antwort_(false, 'format', { hinweis: 'Kein Objekt.' });
  if (!tokenGesetzt_()) {
    return antwort_(false, 'token', { hinweis: 'Im Skript steht noch kein Kennwort – in der App „Code kopieren" und in Apps Script alles ersetzen.' });
  }
  if (!gleich_(typeof n.token === 'string' ? n.token : '', TOKEN)) {
    return antwort_(false, 'token', { hinweis: 'Das Kennwort passt nicht – in der App „Code kopieren" und in Apps Script alles ersetzen.' });
  }
  const grund = nutzlastPruefen_(n);
  if (grund) {
    let hinweis = 'Die Sendung passt nicht zum Vertrag (' + grund + ').';
    if (grund === 'v') hinweis = 'Die App ist neuer als dieses Skript – „Kalender-Code erneuern".';
    if (grund === 'groesse') hinweis = 'Zu groß – höchstens ' + (n.v === 2 ? '192' : '64') + ' KiB.';
    return antwort_(false, 'format', { hinweis: hinweis });
  }
  const P = PropertiesService.getScriptProperties();
  if (n.probe === true) return probeAntwort_(P);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    return antwort_(false, 'fehler', { hinweis: 'Das Skript ist gerade beschäftigt – die App schickt es später noch einmal.' });
  }
  try {
    // Ein kaputter Speicher heilt mit der nächsten gültigen Sendung – aber nur
    // einer, der sich lesen ließ. Scheitert schon das Lesen (Google: „Service
    // error"), weiß das Skript nicht, was gilt: Eine ältere Sendung gälte als
    // neu, und speichern_() räumte die Stücke der geltenden weg. Bis zum
    // Gegenlesen von v246 ging es so weiter, und scheiterte danach noch ein
    // Zugriff, zeigte die Meta-Zeile auf gelöschte Stücke – jeder Lauf warf, bis
    // eine Sendung durchkam. Jetzt schickt die App es einfach noch einmal.
    let alt;
    try {
      alt = metaVorSendung_(P);
    } catch (err) {
      return antwort_(false, 'fehler', { hinweis: 'Das Skript kam gerade nicht an seinen Speicher – die App schickt es später noch einmal.' });
    }
    if (n.aus === true) return abschalten_(P, n, alt, budget);
    const urteil = sendungVergleichen_(alt, n);
    if (urteil === 'alt' || urteil === 'aelter') {
      return antwort_(false, urteil, {
        stand: alt.stand || null,
        seq: alt.seq,
        hinweis: urteil === 'alt'
          ? 'Eine frühere Sendung dieses Geräts – die spätere gilt schon.'
          : 'Ein anderes Gerät hat zuletzt trainiert – der Kalender bleibt bei dessen Plan.',
      });
    }
    const meta = urteil === 'neu' ? speichern_(P, n, alt) : alt;
    // Nie „einrichten" ausgeführt, aber die Probe ist noch da – naheliegend,
    // Tobi hat bei der Probe schon eine Funktion dieses Namens ausgeführt.
    // Dann räumt die erste Vorschau sie weg, wie einrichten() es täte.
    let probeHinweis = null;
    if (P.getProperty(PROBE_EIGENSCHAFT)) {
      try {
        const z = melder_();
        probeWegraeumen_(P, z);
        probeHinweis = 'Die Probe ist weggeräumt (Kalender „' + PROBE_NAME + '").';
      } catch (err) {
        probeHinweis = 'Die Probe ließ sich nicht wegräumen – in Apps Script einmal „einrichten" ausführen.';
      }
    }
    // Erst den Auslöser: Den Rest des Abgleichs macht er.
    let auslHinweis = null;
    try {
      auslHinweis = ausloeserSichern_(P);
    } catch (err) {
      auslHinweis = 'Den stündlichen Auslöser konnte das Skript nicht prüfen – in Apps Script „einrichten" ausführen.';
    }
    // Zuerst To Do (seit v278): So hakt sich die Aufgabe ab, sobald die App
    // das Training schickt – auch wenn der Kalender danach das ganze Jahr
    // liest und die 25 Sekunden damit um sind.
    const t = todoZuerst_(P, Date.now() + TODO_POST_MS, false);
    if (t && t.gelaufen) console.log(todoSatz_(t));
    // Die Büro-Mail auch hier (seit v285): Kommt die erste Vorschau mit
    // Büro-Workout an einem Bürotag um neun, soll die Mail nicht bis zur
    // nächsten halben Stunde warten. Eine je Tag – war sie schon draußen,
    // kostet das einen Blick in den Speicher.
    const b = bueroMailSicher_(P);
    if (b) console.log(b);
    // Bleibt nach dem Warten nichts übrig, gleicht doPost so gut wie nichts an
    // – offen und folge sagen es, und „weiter" macht es in ein paar Minuten.
    const r = abgleichenSicher_(P, budget());
    // Kam To Do eben nicht durch (Microsoft bremst, hakt, ist nicht
    // erreichbar), versucht es „weiter" in ein paar Minuten noch einmal –
    // nicht erst die nächste Stunde. Einmal je Sendung: „weiter" selbst legt
    // dafür keinen neuen an.
    if (t && t.spaeter && !t.fehler && !r.fremd) folgeSichern_(true);
    // Was offen bleibt, steht in offen, stehen, folge und morgen – daraus
    // macht die App ihren eigenen Satz, auch später, wenn eine Probe den neuen
    // Stand holt. Im Hinweis stünde es sonst doppelt und bald veraltet.
    return antwort_(true, urteil === 'neu' ? 'angekommen' : 'gleich', {
      todo: todoStandFuerApp_(P),
      tag: r.tag,
      geaendert: r.geaendert,
      offen: r.offen,
      bis: r.bis,
      stehen: r.vollBis,
      folge: r.offen ? !!r.folge : null,
      morgen: r.offen ? r.fehler === TAGESKONTINGENT : null,
      stand: meta.stand,
      seq: meta.seq,
      hinweis: r.fehler || r.hinweis || (r.fremd ? null : auslHinweis) || probeHinweis || undefined,
    });
  } finally {
    lock.releaseLock();
  }
}

/** „Verbinden": nichts speichern, nur sagen, wie es steht. */
function probeAntwort_(P) {
  const meta = metaLesenSanft_(P);
  const kid = P.getProperty(P_KALENDER);
  const kal = kid ? CalendarApp.getCalendarById(kid) : null;
  const ausloeser = ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === AUSLOESER);
  const letzter = jsonSanft_(P.getProperty(P_ABGLEICH));
  const besitzer = kal ? besitzer_(kal) : null;
  let hinweis;
  if (kid && !kal) hinweis = 'Der Kalender „Workout" fehlt – in Apps Script „einrichten" noch einmal ausführen.';
  else if (besitzer && besitzer !== P.getProperty(P_PROJEKT)) {
    hinweis = 'Den Kalender „Workout" pflegt ein anderes Skript-Projekt – diese URL gehört zum alten. Die URL des neuen nehmen, oder hier „einrichten" ausführen.';
  } else if (!ausloeser) hinweis = 'Verbunden, aber ohne stündlichen Auslöser – in Apps Script „einrichten" ausführen.';
  else if (!meta && P.getProperty(PROBE_EIGENSCHAFT)) {
    hinweis = 'Verbunden. Die erste Vorschau räumt die Probe weg (Kalender „' + PROBE_NAME + '") und legt „Workout" an.';
  } else if (meta && meta.aus) hinweis = 'Verbunden. In der App abgeschaltet – es geht weiter, sobald wieder eine Vorschau kommt.';
  else if (!meta) hinweis = 'Verbunden. Noch keine Vorschau angekommen' + (kal ? '.' : ' – der Kalender „Workout" entsteht mit der ersten.');
  else {
    hinweis = 'Verbunden.' + (letzter ? ' Zuletzt abgeglichen ' + zeitDe_(letzter.zeit) + '.' : '')
      + (letzter && letzter.offen ? ' Noch ' + letzter.offen + (letzter.offen === 1 ? ' Änderung' : ' Änderungen') + ' offen.' : '');
  }
  // Wie weit der letzte Abgleich kam – die App fragt so nach, solange das
  // Skript das Jahr noch einträgt. Dazu, ob das Tageskontingent aufgebraucht
  // ist: Bis zum Gegenlesen von v246 erfuhr die App das nur, wenn es schon in
  // doPost ausging. Ging es in einem Lauf „weiter" aus – so trägt sich das Jahr
  // gewöhnlich ein –, versprach die Karte „mit dem nächsten stündlichen
  // Abgleich", während die Beschreibung des Kalenders „morgen" sagte.
  return antwort_(true, 'probe', {
    tag: letzter ? letzter.tag : null,
    offen: letzter && Number.isInteger(letzter.offen) ? letzter.offen : null,
    bis: letzter && letzter.bis ? letzter.bis : null,
    stehen: letzter && letzter.stehen ? letzter.stehen : null,
    folge: letzter && letzter.offen ? !!letzter.folge : null,
    morgen: letzter && letzter.offen ? !!letzter.morgen : null,
    stand: meta && !meta.aus ? meta.stand : null,
    seq: meta ? meta.seq : null,
    hinweis: hinweis,
    todo: todoStandFuerApp_(P),
  });
}

/**
 * „Abschalten": eigene Termine ab heute weg, die Vorschau weg, nichts mehr
 * angleichen, bis wieder eine kommt. Von jedem Gerät mit dem Kennwort – nur
 * eine verspätete frühere Sendung desselben Geräts zählt nicht mehr.
 */
function abschalten_(P, n, alt, budget) {
  if (alt && alt.geraet === n.geraet && sendungVergleichen_(alt, n) === 'alt') {
    return antwort_(false, 'alt', { stand: alt.stand || null, seq: alt.seq, hinweis: 'Eine frühere Sendung dieses Geräts – die spätere gilt schon.' });
  }
  const meta = {
    format: SPEICHER_FORMAT, aus: true, geraet: n.geraet, seq: n.seq, gesendet: n.gesendet, stand: null, empfangen: Date.now(),
  };
  P.setProperty(P_META, JSON.stringify(meta));
  teileAufraeumen_(P, null);
  // Abgeschaltet: auch die offenen Aufgaben in To Do weg (todoSoll_()) – To Do
  // zuerst, wie bei jeder Sendung.
  todoZuerst_(P, Date.now() + TODO_POST_MS, false);
  const r = abgleichenSicher_(P, budget());
  return antwort_(true, 'aus', {
    geaendert: r.geaendert, offen: r.offen, seq: n.seq, hinweis: r.fehler || (r.gebremst ? SPAETER : offenSatz_(r)) || undefined,
    todo: todoStandFuerApp_(P),
  });
}

/* ------------------------------------------------------------------ *
 * Der Abgleich
 * ------------------------------------------------------------------ */

/** Wie abgleichen_(), wirft aber nie – das Ergebnis sagt, was war. */
function abgleichenSicher_(P, budget) {
  let r;
  try {
    r = abgleichen_(P, budget);
  } catch (err) {
    if (tagesKontingent_(err)) r = leer_({ fehler: TAGESKONTINGENT });
    else if (zuOft_(err)) r = leer_({ spaeter: true, gebremst: true, hinweis: SPAETER });
    else r = leer_({ fehler: 'Abgleich gescheitert: ' + bereinigt_(err) });
  }
  if (r.gelaufen !== false) {
    try {
      // morgen: Das Tageskontingent ist aufgebraucht – die Probe sagt es der
      // App, auch wenn es erst in einem Lauf „weiter" ausging (probeAntwort_()).
      P.setProperty(P_ABGLEICH, JSON.stringify({
        zeit: Date.now(), tag: r.tag, geaendert: r.geaendert, offen: r.offen, bis: r.bis, stehen: r.vollBis, folge: !!r.folge,
        morgen: r.fehler === TAGESKONTINGENT, spaeter: r.spaeter, fehler: !!r.fehler,
      }));
    } catch (err) {
      // Nur eine Auskunft für „Verbinden" – der Abgleich selbst ist durch.
    }
  }
  return r;
}

/** Ein leeres Ergebnis eines Abgleichs, mit dem, was schon feststeht. */
function leer_(mehr) {
  const r = {
    tag: null, geaendert: null, offen: null, bis: null, vollBis: null, spaeter: false, gebremst: false, folge: false,
    hinweis: null, fehler: null,
  };
  Object.keys(mehr || {}).forEach((k) => {
    r[k] = mehr[k];
  });
  return r;
}

/**
 * Den Kalender an die Liste für heute angleichen – die Nähe und, bei einer
 * Sendung der Fassung 2, die Ferne bis ein Jahr voraus. Ein Skript, das noch
 * keine Vorschau angenommen hat, fasst ihn gar nicht an – ein zweites,
 * vergessenes Projekt räumt so nicht im Kalender des ersten herum.
 *
 * `budget`: so lange darf es dauern (doPost kurz, der Auslöser länger). Was
 * nicht fertig wird, macht der nächste Lauf – das Nächste zuerst: die nächsten
 * vier Wochen, dann die letzten Tage, dann die Ferne der Reihe nach.
 *
 * Die Ferne wird nur geprüft, wenn sich etwas geändert haben kann: eine neue
 * Sendung, ein neuer Tag, ein anderer Kalender, oder der letzte Lauf wurde
 * nicht fertig. Eine Stunde wie die davor prüft nur die Nähe (P_FERNE) –
 * sonst läse jede Stunde rund 200 Termine, von denen sich nichts bewegt hat.
 */
function abgleichen_(P, budget) {
  const start = Date.now();
  const r = leer_();
  // Wirft bei kaputtem Speicher: Dann bleibt der Kalender, wie er ist.
  const meta = metaLesen_(P);
  if (!meta) {
    r.hinweis = 'Noch keine Vorschau von der App – das Skript fasst den Kalender nicht an.';
    r.gelaufen = false;
    return r;
  }
  if (meta.aus) {
    r.hinweis = 'In der App abgeschaltet – das Skript gleicht nichts an, bis wieder eine Vorschau kommt.';
    // Abgeschaltet und den Kalender gelöscht: Das ist Aufräumen, kein Fehler.
    const kid = P.getProperty(P_KALENDER);
    if (!kid || !CalendarApp.getCalendarById(kid)) return r;
  }
  const kal = kalenderSichern_(P, stumm_, false);
  if (!kal) {
    r.fehler = 'Der Kalender „Workout" fehlt (gelöscht?). In Apps Script „einrichten" noch einmal ausführen.';
    return r;
  }
  const projekt = projektKennung_(P);
  const besitzer = besitzer_(kal);
  if (besitzer && besitzer !== projekt) {
    // Zuletzt eingerichtet hat ein anderes Projekt. Dieses hier legt sich
    // schlafen, statt im selben Kalender gegen das andere anzuschreiben.
    ausloeserAus_();
    r.fremd = true;
    r.hinweis = 'Den Kalender „Workout" pflegt inzwischen ein anderes Skript-Projekt. Dieses hier fasst ihn nicht mehr an '
      + 'und hat seinen Auslöser abgeschaltet – in der App die neue URL nehmen, oder hier „einrichten" ausführen.';
    return r;
  }
  offenNachholen_(P, kal, projekt);
  const heute = tagIn_(new Date());
  if (meta.aus) {
    nachLauf_(r, abarbeiten_(eigeneAbHeute_(kal, heute), start, budget, r), heute, budget);
    beschreibungSchreiben_(P, kal, projekt, meta, r);
    return r;
  }
  const n = vorschauLesen_(P, meta);
  const wahl = vorschauFuer_(n.tage, heute);
  if (!wahl) {
    r.hinweis = 'Die Vorschau beginnt erst am ' + datumDe_(n.ab) + ' – bis dahin bleibt der Kalender, wie er ist.';
  } else if (wahl.aufgebraucht) {
    // Sechs Wochen ohne neue Sendung: nichts mehr verschieben – geraten wäre
    // jeder weitere Tag. Stattdessen ein Hinweis-Termin, der auffällt.
    r.hinweis = 'Die Vorschau ist aufgebraucht: Die App hat seit ' + datumDe_(n.ab) + ' keinen neuen Plan geschickt, und sie reichte bis '
      + datumDe_(meta.bis) + '. Der Kalender verschiebt deshalb nicht mehr – einmal die App mit Netz öffnen.';
    nachLauf_(r, abarbeiten_(hinweisArbeit_(P, kal, heute, n, projekt, meta), start, budget, r), heute, budget);
  } else {
    r.tag = wahl.tag;
    const zweite = n.v === 2 && !!n.ferne;
    const nahBis = plusTage_(heute, n.fenster[1]);
    r.bis = zweite ? plusTage_(heute, n.ferne.bis) : nahBis;
    // Fertig heißt auch: in diesem Kalender. Legt „einrichten" einen
    // gelöschten neu an, ist er leer – bis zum Gegenlesen von v246 bekam er
    // am selben Tag nur die vier Wochen, und die Beschreibung sagte trotzdem
    // „Termine bis <in einem Jahr>".
    const fertig = jsonSanft_(P.getProperty(P_FERNE));
    const voll = zweite && !(fertig && fertig.gen === meta.gen && fertig.heute === heute && fertig.kal === kal.getId());
    const umfang = voll
      ? { bis: r.bis, oben: plusTage_(heute, FERNE_MAX + SUCHE_VORAUS), weg: true }
      : { bis: nahBis, oben: plusTage_(nahBis, SUCHE_VORAUS), weg: false };
    const liste = wahl.liste.concat(fernListe_(n, wahl.tag));
    nachLauf_(r, abarbeiten_(angleichArbeit_(P, kal, n, liste, heute, projekt, umfang), start, budget, r), heute, budget);
    // Ganz angeglichen: Ab jetzt liegt kein offener eigener Termin mehr vor
    // dem Fenster dieser Liste – und die Ferne steht bis zu ihrem Ende. Nicht
    // nach einem halben Lauf: dann gilt die frühere, weitere Grenze, und der
    // nächste Lauf prüft die Ferne noch einmal.
    if (!r.offen && !r.fehler) {
      try {
        P.setProperty(P_LISTE, plusTage_(heute, -n.fenster[0]));
        if (voll) P.setProperty(P_FERNE, JSON.stringify({ gen: meta.gen, heute: heute, bis: r.bis, kal: kal.getId() }));
      } catch (err) {
        // Nur Suchgrenzen – ohne sie sucht der nächste Lauf wie bisher.
      }
    }
  }
  beschreibungSchreiben_(P, kal, projekt, meta, r);
  return r;
}

/**
 * Nach dem Abarbeiten: wie viel offen blieb, bis wann die Termine schon
 * stehen, und ob ein Folge-Auslöser den Rest in ein paar Minuten macht.
 *
 * Nicht nach einem ganzen Lauf, der gar nichts ändern konnte (`budget` voll,
 * die Zeit ging schon beim Lesen drauf): Läufe ohne Fortschritt im
 * Minutentakt zehrten nur die 90 Minuten Laufzeit auf, die Google den
 * Auslösern am Tag gibt – dann macht die nächste Stunde weiter. doPost hat
 * nur Sekunden und legt ihn immer an.
 */
function nachLauf_(r, rest, heute, budget) {
  r.offen = (r.offen || 0) + rest.length;
  const kommend = rest.filter((a) => a.datum >= heute).map((a) => a.datum).sort();
  if (!r.bis) r.vollBis = null;
  else if (!rest.length) r.vollBis = r.bis;
  else r.vollBis = kommend.length && kommend[0] > heute ? plusTage_(kommend[0], -1) : null;
  if (r.vollBis && r.vollBis > r.bis) r.vollBis = r.bis;
  if (r.offen && !r.gebremst && !r.fehler) {
    const nah = rest.some((a) => a.rang.charAt(0) === '0' || a.rang.charAt(0) === '1');
    const voran = r.geaendert > 0 || budget < ZEIT_BUDGET_MS;
    r.folge = folgeSichern_((r.offen >= FOLGE_AB || nah) && voran);
  }
  if (r.gebremst) r.hinweis = SPAETER;
}

/** Wann der Rest kommt, als Satzende – für die Beschreibung und die Antwort an die App. */
function wannSatz_(r) {
  if (r.fehler === TAGESKONTINGENT) return 'sie folgen morgen.';
  if (r.gebremst) return 'sie folgen, sobald Google wieder lässt.';
  return r.folge ? 'sie folgen in den nächsten Minuten.' : 'sie folgen mit dem nächsten stündlichen Abgleich.';
}

/** Ein Satz zu dem, was offen blieb – für die Antwort an die App. */
function offenSatz_(r) {
  if (!r || !r.offen || r.gebremst) return null;
  return 'Noch ' + r.offen + (r.offen === 1 ? ' Änderung' : ' Änderungen') + ' offen – ' + wannSatz_(r);
}

/**
 * Den einmaligen Folge-Auslöser sichern, wenn nötig. true, wenn einer kommt.
 *
 * Gezählt wird nur der, den das Skript zuletzt selbst angelegt und sich
 * gemerkt hat (P_FOLGE), und nur bis FOLGE_FRIST nach seiner Zeit. Ein
 * gefeuerter einmaliger Auslöser bleibt bei Google gelistet, bis ihn jemand
 * löscht – scheiterte das in weiter(), oder brach Google den Lauf vor seiner
 * ersten Zeile ab, stand bis zur Prüfung des Entwurfs für immer einer da, der
 * nie mehr feuert: Kein neuer kam, und Beschreibung und App versprachen
 * weiter „in den nächsten Minuten". Jetzt kommen solche Reste weg (jeder für
 * sich – einer, der sich nicht löschen lässt, zählt nur zu den 20 Auslösern),
 * und ein neuer kommt dazu.
 */
function folgeSichern_(noetig) {
  if (!noetig) return false;
  try {
    const P = PropertiesService.getScriptProperties();
    const gemerkt = jsonSanft_(P.getProperty(P_FOLGE));
    const da = ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === FOLGE);
    if (gemerkt && Number.isFinite(gemerkt.faellig) && Date.now() < gemerkt.faellig + FOLGE_FRIST
      && da.some((t) => t.getUniqueId() === gemerkt.id)) return true;
    da.forEach((t) => {
      try {
        ScriptApp.deleteTrigger(t);
      } catch (err) {
        console.log('Einen alten Auslöser „weiter" konnte das Skript nicht wegräumen: ' + bereinigt_(err));
      }
    });
    const t = ScriptApp.newTrigger(FOLGE).timeBased().after(FOLGE_MS).create();
    P.setProperty(P_FOLGE, JSON.stringify({ id: t.getUniqueId(), faellig: Date.now() + FOLGE_MS }));
    return true;
  } catch (err) {
    // Dann eben der nächste stündliche Lauf – und die Beschreibung sagt das.
    return false;
  }
}

/**
 * Was zu tun ist, damit der Kalender die Liste zeigt – als Arbeitsliste, nur
 * mit dem, was sich wirklich ändert, das Nächste zuerst (rangFuer_()).
 *
 * Je Eintrag genau ein eigener Termin, wiedergefunden über die Kennung –
 * verschoben, nicht neu angelegt, auch wenn er knapp außerhalb des Fensters
 * liegt; Termine von Fassung 1 sind dieselben. Ein eigener Termin im Fenster
 * ohne Eintrag kommt weg oder bleibt stehen, wie bleibtStehen_() es sagt.
 * Hinter dem Fenster: bei Fassung 2 weg (die App hat die Ferne gekürzt),
 * sonst bleibt er. Fremde Termine (ohne Markierung) fasst das Skript nie an.
 *
 * `umfang` { bis, oben, weg }: bis wohin dieser Lauf angleicht, bis wohin er
 * sucht, und ob eigene Termine hinter `bis` wegkommen. Ein Eintrag hinter
 * `bis` bleibt in diesem Lauf, wie er ist.
 */
function angleichArbeit_(P, kal, n, liste, heute, projekt, umfang) {
  const von = plusTage_(heute, -n.fenster[0]);
  const rang = rangFuer_(heute, plusTage_(heute, n.fenster[1]));
  // Gesucht wird bis 35 Tage vor dem Fenster – und mindestens bis zum Fenster
  // der zuletzt ganz angeglichenen Liste (P_LISTE): War die Vorschau lange
  // aufgebraucht (sechs Wochen und mehr ohne Sendung), stehen ihre offenen
  // Termine weit vor dem heutigen Fenster. Ohne diese Grenze fände der
  // Abgleich sie nicht, legte jede Einheit neu an, und die alten stünden für
  // immer doppelt da (gemessen bei der Prüfung: 17 nach zwölf Wochen).
  let unten = plusTage_(von, -SUCHE_ZURUECK);
  const zuletzt = P.getProperty(P_LISTE);
  if (zuletzt && TAG.test(zuletzt) && zuletzt < unten) unten = zuletzt;
  const vorhanden = kal.getEvents(beginn_(unten), beginn_(plusTage_(umfang.oben, 1)));
  const eigene = {};
  const arbeit = [];
  vorhanden.forEach((ev) => {
    if (!ev.getTag(T_QUELLE)) return;
    if (ev.getTag(T_HINWEIS)) {
      // Der Hinweis „aufgebraucht" ist erledigt, sobald wieder eine Liste gilt.
      arbeit.push({ datum: heute, rang: rang(heute), tun: () => loeschen_(ev) });
      return;
    }
    const k = ev.getTag(T_KENNUNG);
    if (!k || !KENNUNG_MUSTER.test(k)) return;
    (eigene[k] = eigene[k] || []).push({ ev: ev, datum: tagIn_(ev.getStartTime()) });
  });
  const alle = {};
  liste.forEach((e) => {
    if (!alle[e[0]]) alle[e[0]] = e;
  });
  Object.keys(alle).forEach((k) => {
    const e = alle[k];
    if (e[1] > umfang.bis) return;
    const soll = terminSoll_(e, n);
    // Liegt einer schon am richtigen Tag, bleibt der; weitere derselben
    // Einheit sind doppelt und kommen weg.
    const da = (eigene[k] || []).slice().sort((a, b) => (a.datum === e[1] ? 0 : 1) - (b.datum === e[1] ? 0 : 1));
    const behalten = da.length ? da[0].ev : null;
    if (!behalten || terminAnders_(behalten, soll, projekt)) {
      arbeit.push({ datum: e[1], rang: rang(e[1]), tun: () => terminAngleichen_(P, kal, behalten, soll, projekt) });
    }
    da.slice(1).forEach((x) => arbeit.push({ datum: x.datum, rang: rang(x.datum), tun: () => loeschen_(x.ev) }));
  });
  Object.keys(eigene).forEach((k) => {
    if (alle[k]) return;
    eigene[k].forEach((x) => {
      if (x.datum < von) return;
      if (x.datum > umfang.bis) {
        if (umfang.weg) arbeit.push({ datum: x.datum, rang: rang(x.datum), tun: () => loeschen_(x.ev) });
        return;
      }
      if (bleibtStehen_({ kennung: k, datum: x.datum }, liste, heute)) return;
      arbeit.push({ datum: x.datum, rang: rang(x.datum), tun: () => loeschen_(x.ev) });
    });
  });
  return arbeit.sort(nachRang_);
}

/**
 * Wie dringend eine Änderung ist: heute und die nächsten vier Wochen zuerst,
 * aufsteigend; dann die letzten Tage, von gestern rückwärts; dann die Ferne,
 * aufsteigend – die nächsten Wochen stimmen so nach jedem Lauf, bevor die
 * Ferne drankommt.
 */
function rangFuer_(heute, nahBis) {
  return (d) => {
    if (d < heute) return '1' + String(99999999 - Number(d.replace(/-/g, '')));
    return (d <= nahBis ? '0' : '2') + d;
  };
}

function nachRang_(a, b) {
  if (a.rang === b.rang) return 0;
  return a.rang < b.rang ? -1 : 1;
}

/** Wie ein Eintrag im Kalender stehen soll. */
function terminSoll_(e, n) {
  const fertig = e[4] === 1;
  const text = n.texte[e[3]];
  const beginn = zeitpunkt_(e[1], n.minuten);
  return {
    kennung: e[0],
    titel: (fertig ? '✓ ' : '') + text[0],
    beschreibung: text[1],
    abdruck: abdruck_(text[1]),
    beginn: beginn,
    ende: new Date(beginn.getTime() + e[2] * 60000),
    erinnerung: !fertig && n.erinnerung > 0 ? [n.erinnerung] : [],
  };
}

/** Steht ein eigener Termin anders da, als er soll? Nur lesen. */
function terminAnders_(ev, s, projekt) {
  return ev.getStartTime().getTime() !== s.beginn.getTime() || ev.getEndTime().getTime() !== s.ende.getTime()
    || ev.getTitle() !== s.titel || ev.getTag(T_TEXT) !== s.abdruck || !erinnerungStimmt_(ev, s.erinnerung)
    || ev.getTag(T_QUELLE) !== projekt;
}

/**
 * Ein Termin wie im Eintrag – angelegt, oder nur geändert, was nicht stimmt:
 * Verschieben ist ein Schreibzugriff, Titel, Beschreibung und Erinnerung nur,
 * wenn sie anders sind. Gibt 1 bei einer Änderung, sonst 0.
 */
function terminAngleichen_(P, kal, ev, s, projekt) {
  if (!ev) {
    const neu = kal.createEvent(s.titel, s.beginn, s.ende, { description: s.beschreibung });
    markieren_(P, neu, s.kennung, projekt, s.abdruck);
    // Immer, nicht nur bei einer Abweichung: Ein neuer Termin trägt die
    // Voreinstellung des Kalenders, und ob getPopupReminders() die meldet,
    // ist nicht belegt. Sonst behielten erledigte Termine und alle bei „keine
    // Erinnerung" sie still.
    erinnerungSetzen_(neu, s.erinnerung);
    Utilities.sleep(PAUSE_MS);
    return 1;
  }
  let anders = false;
  if (ev.getStartTime().getTime() !== s.beginn.getTime() || ev.getEndTime().getTime() !== s.ende.getTime()) {
    ev.setTime(s.beginn, s.ende);
    anders = true;
  }
  if (ev.getTitle() !== s.titel) {
    ev.setTitle(s.titel);
    anders = true;
  }
  // Verglichen wird der Fingerabdruck dessen, was das Skript gesetzt hat –
  // nicht der Text, den Google zurückgibt: Formt Google ihn um (Zeilenenden,
  // HTML), schriebe das Skript sonst jede Stunde jede Beschreibung neu.
  if (ev.getTag(T_TEXT) !== s.abdruck) {
    ev.setDescription(s.beschreibung);
    ev.setTag(T_TEXT, s.abdruck);
    anders = true;
  }
  if (!erinnerungStimmt_(ev, s.erinnerung)) {
    erinnerungSetzen_(ev, s.erinnerung);
    anders = true;
  }
  if (ev.getTag(T_QUELLE) !== projekt) {
    ev.setTag(T_QUELLE, projekt);
    anders = true;
  }
  return anders ? 1 : 0;
}

/**
 * Ein neuer Termin bekommt seine Markierung. Zwischen Anlegen und Markieren
 * kann Google bremsen – dann stünde ein Termin ohne Markierung da, sähe aus
 * wie ein fremder und bliebe für immer doppelt. Darum merkt sich das Skript
 * die id vorher; der nächste Lauf holt die Markierung nach (offenNachholen_()).
 */
function markieren_(P, ev, art, projekt, abdruck) {
  const offen = jsonSanft_(P.getProperty(P_OFFEN)) || {};
  offen[ev.getId()] = art;
  P.setProperty(P_OFFEN, JSON.stringify(offen));
  if (art === HINWEIS_ART) ev.setTag(T_HINWEIS, '1');
  else ev.setTag(T_KENNUNG, art);
  ev.setTag(T_QUELLE, projekt);
  ev.setTag(T_TEXT, abdruck);
  delete offen[ev.getId()];
  if (Object.keys(offen).length) P.setProperty(P_OFFEN, JSON.stringify(offen));
  else P.deleteProperty(P_OFFEN);
}

/**
 * Markierungen nachholen, die ein abgebrochener Lauf nicht mehr setzen konnte.
 * Je id für sich: Bremst Google, bleibt sie gemerkt, und die nächste Stunde
 * versucht es wieder. Scheitert Google an einem Termin aus einem anderen Grund
 * (gelöscht, im Papierkorb …), wird die id aufgegeben – schlimmstenfalls
 * bleibt ein Termin ohne Markierung stehen. Vorher hielt eine solche id jeden
 * Abgleich für immer an, und der Kalender verschob nichts mehr.
 */
function offenNachholen_(P, kal, projekt) {
  const offen = jsonSanft_(P.getProperty(P_OFFEN));
  if (!offen) return;
  const uebrig = {};
  let gebremst = null;
  Object.keys(offen).forEach((id) => {
    if (gebremst) {
      uebrig[id] = offen[id];
      return;
    }
    try {
      const ev = kal.getEventById(id);
      if (!ev || ev.getTag(T_QUELLE)) return;
      if (offen[id] === HINWEIS_ART) ev.setTag(T_HINWEIS, '1');
      else ev.setTag(T_KENNUNG, offen[id]);
      // Ohne Fingerabdruck: Der Abgleich setzt die Beschreibung gleich noch einmal.
      ev.setTag(T_QUELLE, projekt);
    } catch (err) {
      if (zuOft_(err) || tagesKontingent_(err)) {
        gebremst = err;
        uebrig[id] = offen[id];
        return;
      }
      console.log('Eine Markierung ließ sich nicht nachholen und ist aufgegeben: ' + bereinigt_(err));
    }
  });
  if (Object.keys(uebrig).length) P.setProperty(P_OFFEN, JSON.stringify(uebrig));
  else P.deleteProperty(P_OFFEN);
  if (gebremst) throw gebremst;
}

/**
 * Die Vorschau ist aufgebraucht: genau ein Hinweis-Termin heute zur
 * Trainingszeit, mit Erinnerung. Die übrigen Termine bleiben, wie sie sind.
 */
function hinweisArbeit_(P, kal, heute, n, projekt, meta) {
  const da = kal.getEvents(beginn_(plusTage_(heute, -SUCHE_ZURUECK)), beginn_(plusTage_(heute, 2)))
    .filter((ev) => ev.getTag(T_QUELLE) && ev.getTag(T_HINWEIS));
  const titel = 'Workout-App öffnen – der Kalender verschiebt nicht mehr';
  const beschreibung = 'Die Workout-App hat seit dem ' + datumDe_(n.ab) + ' keinen neuen Plan geschickt, und die Vorschau reichte bis '
    + datumDe_(meta.bis) + '. Seitdem verschiebt der Kalender „Workout" nicht mehr, die Termine darin stimmen vielleicht nicht. '
    + 'Einmal die App mit Netz öffnen genügt – dann verschwindet dieser Hinweis von selbst.';
  const beginn = zeitpunkt_(heute, n.minuten);
  const ende = new Date(beginn.getTime() + 15 * 60000);
  const erinnerung = n.erinnerung > 0 ? [n.erinnerung] : [];
  const abdruck = abdruck_(beschreibung);
  const rang = '0' + heute;
  const arbeit = da.slice(1).map((ev) => ({ datum: heute, rang: rang, tun: () => loeschen_(ev) }));
  const ev = da.length ? da[0] : null;
  arbeit.unshift({
    datum: heute,
    rang: rang,
    tun: () => {
      if (!ev) {
        const neu = kal.createEvent(titel, beginn, ende, { description: beschreibung });
        markieren_(P, neu, HINWEIS_ART, projekt, abdruck);
        erinnerungSetzen_(neu, erinnerung);
        return 1;
      }
      let anders = false;
      if (ev.getStartTime().getTime() !== beginn.getTime() || ev.getEndTime().getTime() !== ende.getTime()) {
        ev.setTime(beginn, ende);
        anders = true;
      }
      if (ev.getTitle() !== titel) {
        ev.setTitle(titel);
        anders = true;
      }
      if (ev.getTag(T_TEXT) !== abdruck) {
        ev.setDescription(beschreibung);
        ev.setTag(T_TEXT, abdruck);
        anders = true;
      }
      if (!erinnerungStimmt_(ev, erinnerung)) {
        erinnerungSetzen_(ev, erinnerung);
        anders = true;
      }
      return anders ? 1 : 0;
    },
  });
  return arbeit;
}

/** Abgeschaltet: alle eigenen Termine ab heute (auch einen Hinweis) als Arbeitsliste zum Löschen, die nächsten zuerst. */
function eigeneAbHeute_(kal, heute) {
  return kal.getEvents(beginn_(heute), beginn_(plusTage_(heute, AUS_VORAUS)))
    .filter((ev) => ev.getTag(T_QUELLE) && (ev.getTag(T_HINWEIS) || KENNUNG_MUSTER.test(ev.getTag(T_KENNUNG) || ''))
      && tagIn_(ev.getStartTime()) >= heute)
    .map((ev) => {
      const d = tagIn_(ev.getStartTime());
      return { datum: d, rang: '0' + d, tun: () => loeschen_(ev) };
    })
    .sort(nachRang_);
}

/**
 * Die Arbeitsliste abarbeiten, bis sie leer ist, die Zeit um ist oder Google
 * bremst. Gibt zurück, was liegen blieb – das holt der nächste Lauf nach.
 */
function abarbeiten_(arbeit, start, budget, r) {
  let geaendert = 0;
  let i = 0;
  for (; i < arbeit.length; i++) {
    if (geaendert >= MAX_AENDERUNGEN || Date.now() - start > budget) {
      r.spaeter = true;
      break;
    }
    try {
      geaendert += arbeit[i].tun();
    } catch (err) {
      if (tagesKontingent_(err)) {
        r.fehler = TAGESKONTINGENT;
        break;
      }
      if (zuOft_(err)) {
        r.spaeter = true;
        r.gebremst = true;
        break;
      }
      if (!r.fehler) r.fehler = 'Ein Termin ließ sich nicht angleichen: ' + bereinigt_(err);
    }
  }
  r.geaendert = (r.geaendert || 0) + geaendert;
  return arbeit.slice(i);
}

function loeschen_(ev) {
  ev.deleteEvent();
  Utilities.sleep(PAUSE_MS);
  return 1;
}

/** Stimmen die Erinnerungen? Nur Popups in genau dieser Länge, keine Mails – auch keine Voreinstellung des Kalenders. */
function erinnerungStimmt_(ev, soll) {
  const popup = ev.getPopupReminders().slice().sort((a, b) => a - b);
  return ev.getEmailReminders().length === 0 && popup.length === soll.length && popup.every((m, i) => m === soll[i]);
}

function erinnerungSetzen_(ev, soll) {
  ev.removeAllReminders();
  soll.forEach((m) => ev.addPopupReminder(m));
}

/* ------------------------------------------------------------------ *
 * Der Kalender
 * ------------------------------------------------------------------ */

/**
 * Der eigene Kalender „Workout": über die gespeicherte id; sonst einer, den
 * dieses Skript früher – in einem anderen Projekt – angelegt hat (er trägt
 * die Zeile „Skript-Kennung" in der Beschreibung); sonst ein neuer. Nie still
 * ein zweiter. `einrichten`: true legt einen gelöschten neu an und holt einen
 * zurück, den inzwischen ein anderes Projekt pflegt; aus dem Abgleich heraus
 * nie – ein gelöschter Kalender gibt dort null.
 */
function kalenderSichern_(P, melde, einrichten) {
  const projekt = projektKennung_(P);
  const id = P.getProperty(P_KALENDER);
  if (id) {
    const k = CalendarApp.getCalendarById(id);
    if (k) {
      if (einrichten) {
        const b = besitzer_(k);
        melde(b && b !== projekt
          ? '✓ Kalender „Workout" wiedergefunden – ab jetzt pflegt ihn wieder dieses Projekt.'
          : '✓ Kalender „Workout" wiedergefunden – kein zweiter.');
        besitzSetzen_(k, projekt);
      }
      return k;
    }
    if (!einrichten) return null;
    melde('– Der Kalender „Workout" von früher ist nicht mehr da (gelöscht?) – das Skript legt ihn neu an.');
  }
  const gleichnamig = CalendarApp.getOwnedCalendarsByName(KALENDER_NAME).filter((k) => k.getName() === KALENDER_NAME);
  const vonSkript = gleichnamig.filter((k) => besitzer_(k) !== null);
  if (vonSkript.length) {
    const k = vonSkript[0];
    P.setProperty(P_KALENDER, k.getId());
    besitzSetzen_(k, projekt);
    melde('✓ Kalender „Workout" aus einer früheren Einrichtung übernommen – kein zweiter. '
      + 'Ein älteres Skript-Projekt fasst ihn ab jetzt nicht mehr an.');
    if (vonSkript.length > 1) {
      melde('– Es gibt ' + vonSkript.length + ' Kalender „Workout" aus diesem Skript. Die übrigen kannst du in Google Kalender löschen.');
    }
    return k;
  }
  if (gleichnamig.length) {
    melde('– Es gibt schon einen Kalender „Workout", den nicht dieses Skript angelegt hat. Er bleibt, wie er ist; '
      + 'das Skript legt einen eigenen an.');
  }
  const k = CalendarApp.createCalendar(KALENDER_NAME, { timeZone: ZONE });
  P.setProperty(P_KALENDER, k.getId());
  besitzSetzen_(k, projekt);
  melde('✓ Kalender „Workout" angelegt (Zeitzone ' + ZONE + ').');
  return k;
}

/** Die Projekt-Kennung aus der Beschreibung des Kalenders, oder null. */
function besitzer_(kal) {
  const m = /Skript-Kennung: ([A-Za-z0-9-]+)/.exec(kal.getDescription() || '');
  return m ? m[1] : null;
}

function besitzSetzen_(kal, projekt) {
  kal.setDescription(beschreibungText_(projekt, ['Noch kein Abgleich.']));
}

/**
 * Die Beschreibung des Kalenders: wer ihn pflegt, wann zuletzt abgeglichen
 * wurde, bis wann die Termine stehen und was noch offen ist, von wann der
 * Plan ist, wie es um Microsoft To Do steht (todoZeile_(), seit v278), und ein
 * Hinweis, wenn etwas nicht stimmt. Kurz vor dem Schreiben noch einmal
 * nachgesehen: Hat ihn inzwischen ein anderes Projekt übernommen, bleibt
 * dessen Zeile stehen.
 */
function beschreibungSchreiben_(P, kal, projekt, meta, r) {
  const z = [];
  z.push('Zuletzt abgeglichen: ' + zeitDe_(Date.now())
    + (r.tag ? ' – Liste für ' + datumDe_(r.tag) + (r.geaendert !== null ? ', ' + r.geaendert + (r.geaendert === 1 ? ' Änderung' : ' Änderungen') : '') : '')
    + '.');
  if (r.offen) {
    // Ist das Tageskontingent aufgebraucht, nicht „mit dem nächsten
    // stündlichen Abgleich" – darunter stünde sonst „morgen" (wannSatz_()).
    z.push((r.vollBis ? 'Termine bis ' + datumDe_(r.vollBis) + ' – noch ' : 'Noch ') + r.offen
      + (r.offen === 1 ? ' Änderung' : ' Änderungen') + ' offen, ' + wannSatz_(r));
  } else if (r.tag && r.bis) {
    z.push('Termine bis ' + datumDe_(r.bis) + '.');
  }
  if (meta && meta.aus) z.push('In der App abgeschaltet am ' + zeitDe_(meta.empfangen) + '.');
  else if (meta) {
    z.push('Plan aus der App: gesendet ' + zeitDe_(meta.gesendet) + (meta.app ? ' (' + meta.app + ')' : '')
      + ', verschiebt von selbst bis ' + datumDe_(meta.bis) + '.');
  }
  const todo = todoZeile_(P);
  if (todo) z.push(todo);
  const mail = mailZeile_(P);
  if (mail) z.push(mail);
  const h = r.fehler || r.hinweis;
  if (h) z.push('Hinweis: ' + h);
  const text = beschreibungText_(projekt, z);
  try {
    const jetzt = kal.getDescription() || '';
    const b = besitzer_(kal);
    if (jetzt !== text && (!b || b === projekt)) kal.setDescription(text);
  } catch (err) {
    if (!zuOft_(err)) throw err;
  }
}

function beschreibungText_(projekt, zeilen) {
  return ['Gepflegt vom Skript „Workout-Kalender" (Fassung ' + FASSUNG + '). Termine hier überschreibt es beim nächsten Abgleich – '
    + 'Uhrzeit und Erinnerung stellst du in der Workout-App ein.'].concat(zeilen, ['Skript-Kennung: ' + projekt]).join('\n');
}

/** Eine zufällige Kennung dieses Projekts – am Kalender und an jedem eigenen Termin. */
function projektKennung_(P) {
  let p = P.getProperty(P_PROJEKT);
  if (!p) {
    p = 'wk-' + Utilities.getUuid().replace(/[^0-9a-fA-F]/g, '').slice(0, 12).toLowerCase();
    P.setProperty(P_PROJEKT, p);
  }
  return p;
}

/**
 * Die Probe vom 26.10.: Kalender „Workout-Probe" (über „kal" und über den
 * Namen, falls sie zweimal lief) und die Eigenschaft „kal". Gelöscht wird nur
 * ein eigener Kalender mit genau diesem Namen.
 */
function probeWegraeumen_(P, melde) {
  const id = P.getProperty(PROBE_EIGENSCHAFT);
  // Erst alle einsammeln, dann löschen: Derselbe Kalender kommt über den Namen
  // und über „kal" – nach dem Löschen ist er für jede weitere Frage weg.
  const kandidaten = [];
  const gesehen = {};
  const dazu = (k) => {
    if (!k) return;
    const kid = k.getId();
    if (gesehen[kid]) return;
    gesehen[kid] = true;
    kandidaten.push(k);
  };
  CalendarApp.getOwnedCalendarsByName(PROBE_NAME).forEach(dazu);
  if (id) dazu(CalendarApp.getCalendarById(id));
  let weg = 0;
  kandidaten.forEach((k) => {
    if (k.getName() !== PROBE_NAME || !k.isOwnedByMe()) {
      melde('– „' + k.getName() + '" ist nicht die Probe und bleibt stehen.');
      return;
    }
    k.deleteCalendar();
    weg += 1;
  });
  if (id) P.deleteProperty(PROBE_EIGENSCHAFT);
  if (weg) {
    melde('✓ Probe weggeräumt: Kalender „' + PROBE_NAME + '" gelöscht' + (weg > 1 ? ' (' + weg + ' Stück)' : '')
      + (id ? ', Eigenschaft „' + PROBE_EIGENSCHAFT + '" entfernt.' : '.'));
  } else {
    melde(id ? '✓ Eigenschaft „' + PROBE_EIGENSCHAFT + '" der Probe entfernt (ihr Kalender war schon weg).' : '✓ Keine Probe mehr da.');
  }
}

/* ------------------------------------------------------------------ *
 * Auslöser
 * ------------------------------------------------------------------ */

/** Alle Auslöser dieses Projekts weg (auch die der Probe und ein wartendes „weiter"), genau einer neu. */
function ausloeserNeu_(melde) {
  const alte = ScriptApp.getProjectTriggers();
  alte.forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(AUSLOESER).timeBased().everyHours(1).create();
  melde((alte.length ? '✓ ' + alte.length + ' alte(r) Auslöser gelöscht (' + alte.map((t) => t.getHandlerFunction()).join(', ') + '). ' : '')
    + '✓ Genau ein Auslöser: „' + AUSLOESER + '" jede Stunde.');
}

/**
 * Kam die App an, ohne dass je eingerichtet wurde: den stündlichen Auslöser
 * nachholen. Gibt einen Hinweis oder null. Nicht, wenn den Kalender ein
 * anderes Projekt pflegt – dann hat sich dieses hier schlafen gelegt.
 */
function ausloeserSichern_(P) {
  if (ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === AUSLOESER)) return null;
  const kid = P.getProperty(P_KALENDER);
  const kal = kid ? CalendarApp.getCalendarById(kid) : null;
  const b = kal ? besitzer_(kal) : null;
  if (b && b !== projektKennung_(P)) return null;
  ScriptApp.newTrigger(AUSLOESER).timeBased().everyHours(1).create();
  return 'Der stündliche Auslöser fehlte – jetzt angelegt.';
}

function ausloeserAus_() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  console.log('Den Kalender „Workout" pflegt ein anderes Projekt – dieses hier hat seine Auslöser abgeschaltet.');
}

/* ------------------------------------------------------------------ *
 * Speicher, Format 1
 * ------------------------------------------------------------------ */

/**
 * Eine angenommene Sendung ablegen: ohne Kennwort, als JSON in Stücken unter
 * einer neuen Generation; erst danach zeigt die Meta-Zeile auf sie, und erst
 * dann gehen die alten Stücke. Bricht etwas dazwischen ab, gilt die alte.
 *
 * Vorher weg, was zu keiner geltenden Sendung gehört (`alt` ist die
 * Meta-Zeile, die jetzt gilt): Reste eines Wegräumens, das mittendrin
 * scheiterte. Bis zur Prüfung des Entwurfs blieben sie für immer – jede neue
 * Sendung brauchte Platz für die Reste, die geltende und sich selbst, und nach
 * einem einzigen gescheiterten Löschen nahm das Skript keine große Sendung
 * mehr an (Speicher voll), sondern glich weiter nach der alten an.
 */
function speichern_(P, n, alt) {
  teileAufraeumen_(P, alt && !alt.aus && alt.gen ? alt.gen : null);
  const ohne = {};
  FELDER.forEach((k) => {
    if (n[k] !== undefined) ohne[k] = n[k];
  });
  const text = JSON.stringify(ohne);
  const teile = teilen_(text, TEIL_BYTES);
  const gen = Utilities.getUuid().replace(/[^0-9a-fA-F]/g, '').slice(0, 10).toLowerCase();
  const neu = {};
  teile.forEach((t, i) => {
    neu[P_TEIL + gen + '.' + i] = t;
  });
  P.setProperties(neu);
  const tage = Object.keys(n.tage).sort();
  const meta = {
    format: SPEICHER_FORMAT,
    v: n.v,
    gen: gen,
    teile: teile.length,
    zeichen: text.length,
    pruef: abdruck_(text),
    geraet: n.geraet,
    seq: n.seq,
    gesendet: n.gesendet,
    stand: n.stand,
    app: n.app || null,
    ab: n.ab,
    bis: tage[tage.length - 1],
    empfangen: Date.now(),
  };
  P.setProperty(P_META, JSON.stringify(meta));
  // Ab hier gilt die neue Sendung. Scheitert das Wegräumen der alten, ist das
  // kein Fehler der Sendung: Die Reste gehen mit der nächsten (oben).
  try {
    teileAufraeumen_(P, gen);
  } catch (err) {
    console.log('Alte Stücke der Vorschau ließen sich nicht ganz wegräumen – das holt die nächste Sendung nach: ' + bereinigt_(err));
  }
  return meta;
}

/** Stücke, die zu keiner geltenden Generation gehören, weg (gen null: alle). */
function teileAufraeumen_(P, gen) {
  P.getKeys().forEach((k) => {
    if (k.indexOf(P_TEIL) === 0 && (gen === null || k.indexOf(P_TEIL + gen + '.') !== 0)) P.deleteProperty(k);
  });
}

/**
 * Die Meta-Zeile lesen. Jede Fassung dieses Codes liest alle Formate, die
 * eine frühere geschrieben hat: Die Web-App läuft auf der bereitgestellten
 * Fassung, ein im Editor angelegter Auslöser auf der zuletzt gespeicherten –
 * einer, den doPost anlegte, auf der Fassung seiner Bereitstellung. Bis jetzt gibt es
 * Format 1 – Fassung 1 und 2 schreiben es beide; Tobis Probe hatte keins
 * („kal" räumt einrichten() weg).
 */
function metaLesen_(P) {
  return metaAus_(P.getProperty(P_META));
}

/** Die Meta-Zeile aus ihrem Text: null, wenn keine da ist; wirft, wenn sie kaputt ist oder ein unbekanntes Format hat. */
function metaAus_(roh) {
  if (!roh) return null;
  let m;
  try {
    m = JSON.parse(roh);
  } catch (err) {
    throw new Error('Der Speicher des Skripts ist beschädigt (Meta). Die nächste Sendung der App ersetzt ihn.');
  }
  if (m && m.format === 1) return m;
  throw new Error('Unbekanntes Speicherformat ' + (m && m.format) + ' – diesen Code durch die neue Fassung aus der App ersetzen.');
}

function metaLesenSanft_(P) {
  try {
    return metaLesen_(P);
  } catch (err) {
    return null;
  }
}

/**
 * Die Meta-Zeile vor dem Annehmen einer Sendung: null, wenn keine da ist oder
 * sie kaputt ist – die Sendung ersetzt sie. Wirft nur, wenn schon das Lesen
 * scheitert (annehmen_()).
 */
function metaVorSendung_(P) {
  const roh = P.getProperty(P_META);
  try {
    return metaAus_(roh);
  } catch (err) {
    return null;
  }
}

/** Die gespeicherte Vorschau (Format 1), geprüft wie beim Annehmen. Wirft, wenn etwas fehlt oder nicht passt. */
function vorschauLesen_(P, meta) {
  const alle = P.getProperties();
  let text = '';
  for (let i = 0; i < meta.teile; i++) {
    const t = alle[P_TEIL + meta.gen + '.' + i];
    if (typeof t !== 'string') {
      throw new Error('Die gespeicherte Vorschau ist unvollständig (Stück ' + (i + 1) + ' von ' + meta.teile + ' fehlt). Die nächste Sendung der App ersetzt sie.');
    }
    text += t;
  }
  if (text.length !== meta.zeichen || abdruck_(text) !== meta.pruef) {
    throw new Error('Die gespeicherte Vorschau ist beschädigt. Die nächste Sendung der App ersetzt sie.');
  }
  const n = JSON.parse(text);
  const pruefling = { token: 'gespeichert-ohne-kennwort' };
  FELDER.forEach((k) => {
    if (n[k] !== undefined) pruefling[k] = n[k];
  });
  const grund = nutzlastPruefen_(pruefling);
  if (grund) throw new Error('Die gespeicherte Vorschau passt nicht zum Vertrag (' + grund + ').');
  return n;
}

/** Text in Stücke von höchstens `max` Byte (UTF-8), ohne ein Zeichen zu zerteilen. */
function teilen_(text, max) {
  const teile = [];
  let anfang = 0;
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    let len = c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    let breite = 1;
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      len = 4;
      breite = 2;
    }
    if (bytes + len > max) {
      teile.push(text.slice(anfang, i));
      anfang = i;
      bytes = 0;
    }
    bytes += len;
    i += breite - 1;
  }
  teile.push(text.slice(anfang));
  return teile;
}

/** Länge in Byte (UTF-8) – wie TextEncoder, den es hier nicht gibt. */
function utf8Bytes_(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      n += 4;
      i += 1;
    } else n += 3;
  }
  return n;
}

/* ------------------------------------------------------------------ *
 * Die Regeln des Vertrags – aus js/kalender-vorschau.js übernommen
 * ------------------------------------------------------------------ */

function ganz_(x, lo, hi) {
  return Number.isInteger(x) && x >= lo && x <= hi;
}

function zeichenkette_(x, lo, hi) {
  return typeof x === 'string' && x.length >= lo && x.length <= hi && ZEICHEN.test(x);
}

function eigen_(o, k) {
  return Object.prototype.hasOwnProperty.call(o, k);
}

/** nutzlastPruefen(): null, wenn die Sendung passt, sonst der erste Grund. Fassung 1 und 2. */
function nutzlastPruefen_(n, optionen) {
  const kennung = (optionen && optionen.kennung) || KENNUNG_MUSTER;
  if (!n || typeof n !== 'object' || Array.isArray(n)) return 'kein Objekt';
  if (n.v !== 1 && n.v !== VORSCHAU_V) return 'v';
  if (!zeichenkette_(n.token, 16, 128)) return 'token';
  if (!zeichenkette_(n.geraet, 4, 64)) return 'geraet';
  if (!ganz_(n.seq, 0, Number.MAX_SAFE_INTEGER)) return 'seq';
  if (!ganz_(n.gesendet, 1, Number.MAX_SAFE_INTEGER)) return 'gesendet';
  if (n.probe === true || n.aus === true) return null;
  if (utf8Bytes_(JSON.stringify(n)) > (n.v === 2 ? VORSCHAU_MAX_BYTES_2 : VORSCHAU_MAX_BYTES)) return 'groesse';
  if (!ganz_(n.minuten, 0, 1439)) return 'minuten';
  if (!ganz_(n.erinnerung, 0, 1440)) return 'erinnerung';
  if (!TAG.test(n.ab || '')) return 'ab';
  if (!Array.isArray(n.fenster) || n.fenster.length !== 2 || !n.fenster.every((x) => ganz_(x, 0, 60))) return 'fenster';
  const st = n.stand;
  if (!st || !ganz_(st.einheiten, 0, 1e7) || !ganz_(st.saetze, 0, 1e8) || !ganz_(st.zuletzt, 0, Number.MAX_SAFE_INTEGER)) {
    return 'stand';
  }
  if (!n.texte || typeof n.texte !== 'object' || Array.isArray(n.texte)) return 'texte';
  const texte = Object.entries(n.texte);
  if (texte.length > (n.v === 2 ? 3000 : 500)) return 'texte';
  for (const [h, t] of texte) {
    if (!/^[0-9a-z]{1,12}$/.test(h) || !Array.isArray(t) || t.length !== 2
      || typeof t[0] !== 'string' || t[0].length > 200 || typeof t[1] !== 'string' || t[1].length > 4000) return 'texte';
  }
  if (!n.tage || typeof n.tage !== 'object' || Array.isArray(n.tage)) return 'tage';
  const tage = Object.entries(n.tage);
  if (!tage.length || tage.length > 60) return 'tage';
  for (const [tag, liste] of tage) {
    if (!TAG.test(tag) || !Array.isArray(liste) || liste.length > 200) return 'tage';
    for (const e of liste) {
      if (!Array.isArray(e) || e.length !== 5 || typeof e[0] !== 'string' || !kennung.test(e[0])
        || !TAG.test(e[1] || '') || !ganz_(e[2], 1, 600) || typeof e[3] !== 'string' || !eigen_(n.texte, e[3])
        || (e[4] !== 0 && e[4] !== 1)) {
        return 'eintrag';
      }
    }
  }
  if (n.buero !== undefined && !bueroPassend_(n)) return 'buero';
  if (n.v === 2) return fernePruefen_(n, kennung);
  return null;
}

/** Das Büro-Workout je Tag (seit v285, darf fehlen): { bis, tage: { tag: hash }, durch? } – passt das Feld? */
function bueroPassend_(n) {
  const b = n.buero;
  if (!b || typeof b !== 'object' || Array.isArray(b) || !ganz_(b.bis, 0, 1440)) return false;
  if (!b.tage || typeof b.tage !== 'object' || Array.isArray(b.tage)) return false;
  if (b.durch !== undefined && (typeof b.durch !== 'string' || !TAG.test(b.durch) || !eigen_(n.tage, b.durch))) return false;
  return Object.entries(b.tage).every(([tag, h]) => TAG.test(tag) && eigen_(n.tage, tag) && typeof h === 'string' && eigen_(n.texte, h));
}

/** Fassung 2: die Ferne – null oder 'ferne'. */
function fernePruefen_(n, kennung) {
  const f = n.ferne;
  if (!f || typeof f !== 'object' || Array.isArray(f)) return 'ferne';
  if (!ganz_(f.bis, n.fenster[1], FERNE_MAX)) return 'ferne';
  const eintrag = (e) => Array.isArray(e) && e.length === 5 && typeof e[0] === 'string' && kennung.test(e[0])
    && ganz_(e[1], 0, 2000) && ganz_(e[2], 1, 600) && typeof e[3] === 'string' && eigen_(n.texte, e[3]) && (e[4] === 0 || e[4] === 1);
  if (!Array.isArray(f.listen) || !f.listen.length || f.listen.length > 60) return 'ferne';
  for (const l of f.listen) {
    if (!Array.isArray(l) || l.length > 600 || !l.every(eintrag)) return 'ferne';
  }
  if (!Array.isArray(f.tage) || !f.tage.length || f.tage.length > 60) return 'ferne';
  for (const s of f.tage) {
    if (!Array.isArray(s) || (s.length !== 2 && s.length !== 4) || !ganz_(s[0], 0, f.listen.length - 1) || !ganz_(s[1], -1000, 1000)) return 'ferne';
    if (s.length === 4) {
      if (!Array.isArray(s[2]) || s[2].length > 600 || !s[2].every((k) => typeof k === 'string' && kennung.test(k))) return 'ferne';
      if (!Array.isArray(s[3]) || s[3].length > 600 || !s[3].every(eintrag)) return 'ferne';
    }
  }
  // Jeder Tag der Vorschau hat seinen Satz.
  for (const tag of Object.keys(n.tage)) {
    const k = tageZwischen_(n.ab, tag);
    if (!(k >= 0 && k < f.tage.length)) return 'ferne';
  }
  return null;
}

/**
 * sendungVergleichen(): 'neu' | 'gleich' | 'alt' | 'aelter'. Dasselbe Gerät:
 * die spätere Sendung. Ein anderes: das, mit dem zuletzt trainiert wurde –
 * nicht das, das zuletzt gesendet hat (das Tablet aus der Schublade).
 */
function sendungVergleichen_(alt, neu) {
  if (!alt) return 'neu';
  if (neu.geraet === alt.geraet) {
    if (neu.seq === alt.seq && neu.gesendet === alt.gesendet) return 'gleich';
    return neu.seq > alt.seq || neu.gesendet > alt.gesendet ? 'neu' : 'alt';
  }
  const a = alt.stand || {};
  const b = neu.stand || {};
  for (const k of ['zuletzt', 'einheiten', 'saetze']) {
    if ((b[k] || 0) !== (a[k] || 0)) return (b[k] || 0) > (a[k] || 0) ? 'neu' : 'aelter';
  }
  return 'neu';
}

/**
 * bleibtStehen(): ein eigener Termin, dessen Kennung in der Liste (Nähe und
 * Ferne) fehlt – bleibt er? Nach heute nie; heute und davor nur, wenn er zu
 * einer früheren Runde oder einem anderen Fokus gehört (Verlauf) – nicht zur
 * laufenden und nicht zu einer, die erst noch kommt (eine Schätzung der Ferne).
 */
function bleibtStehen_(termin, liste, heute) {
  if (termin.datum > heute) return false;
  const teile = (k) => /^(.*)-(\d+)-z?\d+$/.exec(String(k)) || [String(k), String(k), '0'];
  const t = teile(termin.kennung);
  const fokus = t[1];
  const runde = t[2];
  const l = liste || [];
  if (l.some((e) => teile(e[0])[1] === fokus && teile(e[0])[2] === runde)) return false;
  return !l.some((e) => teile(e[0])[1] === fokus && Number(teile(e[0])[2]) < Number(runde));
}

/** vorschauFuer(): die Liste für heute, sonst die letzte davor – { tag, liste, aufgebraucht } oder null. */
function vorschauFuer_(tage, heute) {
  const vorher = Object.keys(tage || {}).filter((t) => TAG.test(t) && t <= heute).sort();
  if (!vorher.length) return null;
  const tag = vorher[vorher.length - 1];
  return { tag: tag, liste: tage[tag], aufgebraucht: tag !== heute };
}

/**
 * fernListe(): die Ferne des Tages `tag` – listen[r] um v verschoben, ohne
 * weg, mit dazu, nach dem Tag bis tag + bis, ohne die Kennungen der Nähe.
 * Leer bei Fassung 1.
 */
function fernListe_(n, tag) {
  const f = n && n.ferne;
  const nah = n && n.tage && n.tage[tag];
  if (!f || !Array.isArray(nah)) return [];
  const k = tageZwischen_(n.ab, tag);
  const s = f.tage[k];
  if (!s || !f.listen[s[0]]) return [];
  const nahe = {};
  nah.forEach((e) => {
    nahe[e[0]] = true;
  });
  return entschluesseln_(f.listen[s[0]], s[1], s[2] || [], s[3] || [], k + 1, k + f.bis, nahe)
    .map((e) => [e[0], plusTage_(n.ab, e[1]), e[2], e[3], e[4]]);
}

function entschluesseln_(liste, versatz, weg, dazu, von, ende, nahe) {
  const raus = {};
  weg.forEach((k) => {
    raus[k] = true;
  });
  dazu.forEach((e) => {
    raus[e[0]] = true;
  });
  const out = [];
  liste.forEach((e) => {
    if (!raus[e[0]]) out.push([e[0], e[1] + versatz, e[2], e[3], e[4]]);
  });
  dazu.forEach((e) => out.push([e[0], e[1], e[2], e[3], e[4]]));
  return out.filter((e) => e[1] >= von && e[1] <= ende && !nahe[e[0]]).sort(nachTag_);
}

function kennungRang_(k) {
  const m = /-(z?)(\d+)$/.exec(k);
  return m && !m[1] ? Number(m[2]) : 1e6;
}

function nachTag_(a, b) {
  if (a[1] !== b[1]) return a[1] < b[1] ? -1 : 1;
  const r = kennungRang_(a[0]) - kennungRang_(b[0]);
  if (r) return r;
  if (a[0] === b[0]) return 0;
  return a[0] < b[0] ? -1 : 1;
}

/* ------------------------------------------------------------------ *
 * Microsoft To Do
 * ------------------------------------------------------------------ */

/**
 * Von Hand ausführen, einmal: verbindet das Skript mit deinem Microsoft To Do.
 * Angemeldet wird mit einem Code (Gerätecode-Anmeldung) – ohne Weiterleitung
 * an diese Web-App und ohne Geheimnis im Code. Das Skript holt den Code bei
 * Microsoft und schreibt ihn mit der Adresse unten ins Protokoll; dort gibst
 * du ihn ein und meldest dich mit dem Konto an, in dem dein To Do liegt. Bis
 * dahin fragt der Auslöser „todoWarten" jede Minute nach, so lange der Code
 * gilt (bei Microsoft 15 Minuten). Noch einmal ausführen verbindet neu – etwa
 * mit einem anderen Konto; bis das durch ist, bleibt die alte Verbindung.
 */
function todoVerbinden() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  if (!todoAppGesetzt_()) {
    throw new Error('In diesem Code fehlt die App-ID von Microsoft (TODO_APP) – in der Workout-App „Code kopieren" und hier alles ersetzen.');
  }
  const P = PropertiesService.getScriptProperties();
  const melde = melder_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    throw new Error('Gerade läuft ein Abgleich. In einer Minute noch einmal „todoVerbinden" ausführen.');
  }
  try {
    const a = todoAnmeldung_('devicecode', { client_id: TODO_APP, scope: TODO_RECHTE });
    const j = a.json || {};
    if (a.code !== 200 || typeof j.device_code !== 'string' || typeof j.user_code !== 'string' || typeof j.verification_uri !== 'string') {
      throw new Error('Microsoft hat keinen Code gegeben (' + todoGrund_(a) + '). Bei der App-Registrierung prüfen: Kontotyp '
        + '„Nur persönliche Microsoft-Konten", „Öffentliche Clientflows zulassen" auf Ja.');
    }
    const gilt = Number(j.expires_in) > 0 ? Number(j.expires_in) : 900;
    const c = { geraet: j.device_code, code: j.user_code, uri: j.verification_uri, bis: Date.now() + gilt * 1000 };
    P.setProperty(P_TODO_CODE, JSON.stringify(c));
    todoWartenSichern_();
    melde('Microsoft To Do verbinden:');
    melde('1. ' + c.uri + ' öffnen (neuer Tab).');
    melde('2. Den Code ' + c.code + ' eingeben, mit dem Microsoft-Konto anmelden, in dem dein To Do liegt, und den Zugriff erlauben.');
    melde('3. Fertig. Das Skript fragt jede Minute nach – spätestens eine Minute nach der Anmeldung steht in To Do die Liste „'
      + TODO_LISTE + '" (an Ruhetagen leer). Der Code gilt bis ' + zeitDe_(c.bis).slice(-5) + ' Uhr; danach hier noch einmal „todoVerbinden".');
  } finally {
    lock.releaseLock();
  }
  return melde.zeilen.join('\n');
}

/**
 * Läuft von selbst jede Minute, solange eine Anmeldung bei Microsoft aussteht
 * (todoVerbinden()), und fragt einmal nach. Ist die Anmeldung durch, merkt es
 * sich den Zugang, räumt seinen Auslöser weg und trägt gleich ein, was heute
 * ansteht. Ohne ausstehende Anmeldung räumt es nur seinen Auslöser weg – ein
 * vergessener Minuten-Auslöser zehrte sonst an den 90 Minuten Laufzeit, die
 * Google den Auslösern am Tag gibt.
 */
function todoWarten() {
  const P = PropertiesService.getScriptProperties();
  const c = jsonSanft_(P.getProperty(P_TODO_CODE));
  if (!c || typeof c.geraet !== 'string') {
    todoWartenAus_();
    return null;
  }
  if (!(Date.now() < c.bis)) {
    P.deleteProperty(P_TODO_CODE);
    todoWartenAus_();
    const satz = 'Der Code für To Do ist abgelaufen, bevor die Anmeldung fertig war – in Apps Script oben „todoVerbinden" noch einmal ausführen.';
    todoStandSetzen_(P, { fehler: satz });
    console.log(satz);
    return null;
  }
  const lock = LockService.getScriptLock();
  // Läuft gerade ein Abgleich: dann in einer Minute.
  if (!lock.tryLock(30000)) return null;
  let t;
  try {
    const a = todoAnmeldung_('token', { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: TODO_APP, device_code: c.geraet });
    const j = a.json || {};
    const fehler = typeof j.error === 'string' ? j.error : '';
    // Noch nicht angemeldet – oder Microsoft gerade nicht erreichbar: in einer Minute wieder.
    if (fehler === 'authorization_pending' || fehler === 'slow_down' || (a.code !== 200 && !(a.code >= 400 && a.code < 500))) return null;
    P.deleteProperty(P_TODO_CODE);
    todoWartenAus_();
    if (a.code !== 200 || typeof j.access_token !== 'string' || typeof j.refresh_token !== 'string') {
      let satz = 'Microsoft hat die Anmeldung nicht angenommen (' + todoGrund_(a) + ')';
      if (fehler === 'authorization_declined') satz = 'Die Anmeldung bei Microsoft wurde abgelehnt';
      if (fehler === 'expired_token') satz = 'Der Code für To Do ist abgelaufen';
      satz += ' – in Apps Script oben „todoVerbinden" noch einmal ausführen.';
      todoStandSetzen_(P, { fehler: satz });
      throw new Error(satz);
    }
    todoZugangMerken_(P, j);
    // Neu verbunden: Die Liste sucht das Skript neu – ein anderes Konto hat
    // eine andere. Offene gemerkte Aufgaben gleicht es gleich noch einmal an
    // (ohne Tag sind sie „veraltet"): im selben Konto ein Schreibzugriff, aus
    // einem anderen sind sie dort nicht da, und es legt sie neu an.
    todoStandSetzen_(P, { seit: Date.now(), liste: null, eingangListe: null, fehler: null, gemeldet: null, eingangGemeldet: null });
    // Der Posteingang „An To Do" gehört zu To Do: jetzt anlegen, nicht erst
    // mit dem nächsten „einrichten".
    eingangEinrichten_(P, (z) => console.log(z));
    const auf = jsonSanft_(P.getProperty(P_TODO_AUFGABEN));
    if (auf && typeof auf === 'object') {
      Object.keys(auf).forEach((k) => {
        if (auf[k] && !auf[k].erledigt && !auf[k].weg) auf[k].tag = '';
      });
      P.setProperty(P_TODO_AUFGABEN, JSON.stringify(auf));
    }
    t = todoAbgleichenSicher_(P, Date.now() + 60 * 1000, true);
    console.log('✓ Mit Microsoft To Do verbunden. ' + todoSatz_(t));
  } finally {
    lock.releaseLock();
  }
  if (t.melden) throw new Error(t.fehler);
  return t;
}

/**
 * Von Hand: Microsoft To Do trennen. Offene Aufgaben, die das Skript angelegt
 * hat, kommen weg – erledigte bleiben, die Liste „Workout" auch (die löschst
 * du in To Do selbst, wenn du willst). Danach vergisst es den Zugang und fasst
 * To Do nicht mehr an. Bei Microsoft ganz entziehen:
 * account.live.com/consent/Manage → „Workout" → Entfernen.
 */
function todoTrennen() {
  const P = PropertiesService.getScriptProperties();
  const melde = melder_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    throw new Error('Gerade läuft ein Abgleich. In einer Minute noch einmal „todoTrennen" ausführen.');
  }
  try {
    P.deleteProperty(P_TODO_CODE);
    todoWartenAus_();
    if (P.getProperty(P_TODO_ERNEUERN)) {
      const t = todoAbgleichenSicher_(P, Date.now() + 60 * 1000, false, true);
      if (t.fehler || t.spaeter) {
        melde('– Nicht jede offene Aufgabe ließ sich aus To Do entfernen' + (t.fehler ? ' (' + t.fehler + ')' : '')
          + ' – die übrigen kannst du dort selbst löschen.');
      } else {
        melde('✓ ' + t.geaendert + (t.geaendert === 1 ? ' offene Aufgabe' : ' offene Aufgaben') + ' aus To Do entfernt.');
      }
    } else {
      melde('– Microsoft To Do war nicht verbunden.');
    }
    [P_TODO_ERNEUERN, P_TODO_ZUGANG, P_TODO_AUFGABEN, P_TODO].forEach((k) => P.deleteProperty(k));
    eingangAusloeserAus_();
    melde('✓ Getrennt: Das Skript fasst To Do nicht mehr an. Wieder verbinden: oben „todoVerbinden".');
    if (P.getProperty(P_EINGANG)) {
      melde('– Der Kalender „' + EINGANG_NAME + '" bleibt stehen; solange To Do getrennt ist, wird aus einem Termin dort keine Aufgabe. '
        + 'Du kannst ihn in Google Kalender löschen.');
    }
    melde('Den Zugriff bei Microsoft ganz entziehen: account.live.com/consent/Manage → „Workout" → Entfernen.');
  } finally {
    lock.releaseLock();
  }
  return melde.zeilen.join('\n');
}

/** Für einrichten(): wie es um To Do steht, und abgleichen, wenn verbunden. */
function todoEinrichten_(P, bis) {
  if (!todoAppGesetzt_()) return [];
  const c = jsonSanft_(P.getProperty(P_TODO_CODE));
  if (c && Date.now() < c.bis) {
    // ausloeserNeu_() hat eben alle Auslöser weggeräumt, auch „todoWarten".
    todoWartenSichern_();
    return ['– Microsoft To Do: Die Anmeldung steht noch aus (Code ' + c.code + ', gilt bis ' + zeitDe_(c.bis).slice(-5)
      + ' Uhr) – das Skript fragt weiter jede Minute nach.'];
  }
  if (c) P.deleteProperty(P_TODO_CODE);
  if (!P.getProperty(P_TODO_ERNEUERN)) {
    const st = todoStand_(P);
    return [st.fehler ? '✗ Microsoft To Do: ' + st.fehler
      : '– Microsoft To Do ist nicht verbunden. Die Workouts auch als Aufgabe in To Do: oben „todoVerbinden" wählen und ausführen.'];
  }
  const t = todoAbgleichenSicher_(P, bis, false);
  return [t.fehler ? '✗ Microsoft To Do: ' + t.fehler : '✓ Microsoft To Do verbunden (Liste „' + TODO_LISTE + '"). ' + todoSatz_(t)];
}

/**
 * To Do angleichen, bevor der Kalender drankommt – in jedem Lauf und bei jeder
 * Sendung (seit v278). null: nicht verbunden, oder den Kalender pflegt ein
 * anderes Projekt.
 *
 *     „Hab heute Workout abgeschlossen. Müsste dann nicht nicht Instant das
 *      todo abgehakt werden?" (Tobi, 5.12.2026)
 *
 * Doch. Bis v277 lief To Do aber nach dem Kalender, und der liest bei jeder
 * neuen Sendung erst das ganze Jahr (über tausend Lesezugriffe), ohne auf die Uhr
 * zu sehen – die 6 Sekunden, die er To Do freihielt (TODO_POST_MS), galten nur
 * fürs Ändern. To Do braucht den Kalender nicht: Es liest dieselbe Liste für
 * heute aus dem Speicher (todoSoll_()) und kostet ein, zwei Aufrufe. Also
 * zuerst – und es wirft nie in den Kalender hinein (todoAbgleichenSicher_()).
 */
function todoZuerst_(P, bis, melden) {
  if (!todoVerbunden_(P) || kalenderFremd_(P)) return null;
  return todoAbgleichenSicher_(P, bis, melden);
}

/**
 * Pflegt den Kalender „Workout" inzwischen ein anderes Skript-Projekt? Dann
 * legt sich dieses schlafen (abgleichen_()) – auch für To Do. Gefragt vor dem
 * Abgleich, weil To Do zuerst drankommt. Lässt es sich nicht lesen: nein – den
 * Fehler meldet der Abgleich des Kalenders.
 */
function kalenderFremd_(P) {
  try {
    const kid = P.getProperty(P_KALENDER);
    const kal = kid ? CalendarApp.getCalendarById(kid) : null;
    const b = kal ? besitzer_(kal) : null;
    return !!b && b !== projektKennung_(P);
  } catch (err) {
    return false;
  }
}

/**
 * Eine Zeile für die Beschreibung des Kalenders: wie es um To Do steht (seit
 * v278). Dort sieht man es ohne die App und ohne das Protokoll – am 5.12.2026
 * blieb die Aufgabe nach dem Training offen, und nirgends stand, ob das Skript
 * sie beim Senden angefasst hatte. null: To Do gibt es hier nicht (keine
 * App-ID, nie verbunden, getrennt ohne Fehler).
 */
function todoZeile_(P) {
  if (!todoAppGesetzt_()) return null;
  try {
    const st = todoStand_(P);
    if (typeof st.fehler === 'string' && st.fehler) return 'Microsoft To Do: ✗ ' + bereinigt_(st.fehler);
    if (!P.getProperty(P_TODO_ERNEUERN)) return null;
    const geaendert = Number.isFinite(st.geaendertUm) ? ' Zuletzt etwas geändert: ' + zeitDe_(st.geaendertUm) + '.' : '';
    if (Number.isFinite(st.spaeterSeit)) {
      return 'Microsoft To Do: seit ' + zeitDe_(st.spaeterSeit) + ' nicht angeglichen'
        + (typeof st.spaeter === 'string' && st.spaeter ? ' (' + bereinigt_(st.spaeter) + ')' : '')
        + ' – der nächste Lauf versucht es wieder.' + geaendert;
    }
    if (!Number.isFinite(st.zuletzt)) return null;
    return 'Microsoft To Do: angeglichen ' + zeitDe_(st.zuletzt) + '.' + geaendert;
  } catch (err) {
    return null;
  }
}

/** Ein Ergebnis des Abgleichs mit To Do. */
function todoErgebnis_(mehr) {
  // grund: warum „später" (todoSpaeter_()); still: seit wann es so nicht durchkommt, wenn das ein Fehler wurde.
  const t = { gelaufen: false, geaendert: 0, spaeter: false, grund: null, still: null, fehler: null, hinweis: null, melden: false };
  Object.keys(mehr || {}).forEach((k) => {
    t[k] = mehr[k];
  });
  return t;
}

/**
 * Wie todoAbgleichen_(), wirft aber nie – auch nicht in den Kalender. `bis`:
 * Zeitpunkt (ms), bis zu dem es fertig sein soll. `melden`: true in den
 * Läufen der Auslöser – dann sagt `melden`, ob dieser Fehler neu ist. Nur
 * dann wirft der Lauf, und Google schickt einmal eine Mail, nicht jede Stunde
 * eine. doPost meldet nichts; die App zeigt To Do nicht an.
 */
function todoAbgleichenSicher_(P, bis, melden, alleWeg) {
  let t;
  try {
    t = todoAbgleichen_(P, bis, !!alleWeg);
  } catch (err) {
    t = todoErgebnis_({ gelaufen: true, fehler: todoFehlerSatz_(err) });
  }
  if (!t.gelaufen) return t;
  try {
    const st = todoStand_(P);
    // „Später" seit über drei Stunden (TODO_STILL_MS): ein Fehler, mit dem
    // Grund. Gezählt ab dem ersten „später" nach dem letzten Abgleich, der
    // klappte (spaeterSeit) – ein Bremsen nach einer ruhigen Nacht ist kein
    // Ausfall. Ein Stand von vor v258 kennt spaeterSeit nicht: dann ab dem
    // letzten Abgleich, der klappte, sonst ab dem Verbinden – so meldet sich ein
    // Ausfall, der schon läuft, gleich mit dem ersten Lauf des neuen Codes.
    // Gemeldet wird er einmal je Ausfall, nicht bei jedem neuen Grund.
    let spaeterSeit = null;
    if (t.spaeter && !t.fehler) {
      const neuerStand = Object.prototype.hasOwnProperty.call(st, 'spaeterSeit');
      const vorher = neuerStand ? st.spaeterSeit : Number.isFinite(st.zuletzt) ? st.zuletzt : st.seit;
      spaeterSeit = Number.isFinite(vorher) ? vorher : Date.now();
      if (Date.now() - spaeterSeit > TODO_STILL_MS) {
        t.fehler = 'To Do kommt seit ' + zeitDe_(spaeterSeit) + ' nicht mehr durch (' + (t.grund || 'ohne Grund')
          + ') – der nächste Lauf versucht es wieder.';
        t.still = spaeterSeit;
      }
    }
    const neu = { fehler: t.fehler || null, spaeter: t.spaeter ? t.grund || null : null, spaeterSeit: spaeterSeit };
    if (!t.fehler && !t.spaeter) neu.zuletzt = Date.now();
    // Wann zuletzt wirklich etwas in To Do geändert wurde – für die
    // Beschreibung des Kalenders (todoZeile_()).
    if (t.geaendert > 0) neu.geaendertUm = Date.now();
    if (melden) {
      const schluessel = t.still ? 'still ' + t.still : t.fehler;
      t.melden = !!t.fehler && schluessel !== st.gemeldet;
      neu.gemeldet = t.fehler ? schluessel : null;
    }
    todoStandSetzen_(P, neu);
  } catch (err) {
    // Nur eine Auskunft – angeglichen ist, was angeglichen ist.
  }
  return t;
}

/**
 * To Do an die Liste für heute angleichen – dieselbe, nach der der Kalender
 * geht (vorschauFuer_()), nur der heutige Tag: Je Einheit, die heute ansteht,
 * eine Aufgabe in der Liste „Workout", fällig heute, mit den Übungen. Meldet
 * die Vorschau sie als fertig, hakt das Skript sie ab. Verpasst: Die App
 * schiebt die Einheit auf den nächsten Tag, in dessen Liste steht sie wieder
 * – und dieselbe Aufgabe rückt mit, statt dass eine zweite entsteht. Was nicht
 * mehr ansteht (anderer Plan, abgeschaltet), kommt weg, wenn es offen ist;
 * erledigte bleiben stehen.
 *
 * Das Skript merkt sich, was es in To Do angelegt hat (P_TODO_AUFGABEN): Es
 * fasst nur eigene Aufgaben an und ruft Microsoft nur, wenn sich etwas ändert
 * – eine Stunde wie die davor gar nicht, auch nicht für einen Zugang.
 * `alleWeg`: alle offenen eigenen weg (todoTrennen()).
 */
function todoAbgleichen_(P, bis, alleWeg) {
  const t = todoErgebnis_();
  if (!P.getProperty(P_TODO_ERNEUERN)) return t;
  t.gelaufen = true;
  const soll = alleWeg ? todoNichts_() : todoSoll_(P);
  if (!soll) {
    t.hinweis = 'keine Liste für heute – To Do bleibt, wie es ist';
    return t;
  }
  const auf = jsonSanft_(P.getProperty(P_TODO_AUFGABEN)) || {};
  const vergessen = todoVergessen_(auf, soll.heute);
  const arbeit = todoArbeit_(soll, auf);
  if (vergessen && !arbeit.length) P.setProperty(P_TODO_AUFGABEN, JSON.stringify(auf));
  for (let i = 0; i < arbeit.length; i++) {
    if (Date.now() > bis) {
      t.spaeter = true;
      t.grund = 'keine Zeit mehr in diesem Lauf';
      break;
    }
    try {
      t.geaendert += todoSchritt_(P, soll, auf, arbeit[i]);
    } catch (err) {
      if (err && err.todo === 'spaeter') {
        t.spaeter = true;
        t.grund = err.grund || bereinigt_(err);
      } else {
        t.fehler = todoFehlerSatz_(err);
      }
      break;
    } finally {
      // Nach jedem Schritt: Bricht der Lauf ab, weiß der nächste, was steht.
      P.setProperty(P_TODO_AUFGABEN, JSON.stringify(auf));
    }
  }
  return t;
}

/**
 * Was heute in To Do stehen soll: { heute, aufgaben, fertig }. `aufgaben` je
 * Kennung, die heute ansteht: { fertig, titel, text, abdruck } – Titel und
 * Übungen wie im Termin. `fertig`: jede Kennung, die die Liste irgendwo als
 * fertig führt – eine Aufgabe von gestern, deren Einheit gestern Abend noch
 * fertig wurde, wird abgehakt statt gelöscht. null: nichts anfassen – keine
 * Vorschau, oder sie ist aufgebraucht. Dann rät das Skript nicht; die offene
 * Aufgabe steht in To Do als überfällig da, der Kalender zeigt seinen Hinweis.
 * Ebenso bei einem kaputten Speicher – den meldet schon der Abgleich des
 * Kalenders, und die nächste Sendung heilt ihn. Abgeschaltet: nichts soll
 * offen sein.
 */
function todoSoll_(P) {
  const meta = metaLesenSanft_(P);
  if (!meta) return null;
  const soll = todoNichts_();
  if (meta.aus) return soll;
  let n;
  try {
    n = vorschauLesen_(P, meta);
  } catch (err) {
    return null;
  }
  const wahl = vorschauFuer_(n.tage, soll.heute);
  if (!wahl || wahl.aufgebraucht) return null;
  wahl.liste.forEach((e) => {
    if (e[4] === 1) soll.fertig[e[0]] = true;
    if (e[1] !== soll.heute || eigen_(soll.aufgaben, e[0])) return;
    const text = n.texte[e[3]];
    soll.aufgaben[e[0]] = { fertig: e[4] === 1, titel: text[0], text: text[1], abdruck: abdruck_(text[0] + '\n' + text[1]) };
  });
  return soll;
}

function todoNichts_() {
  return { heute: tagIn_(new Date()), aufgaben: {}, fertig: {} };
}

/**
 * Was zu tun ist: [{ art, k }], art anlegen | aendern | abhaken | loeschen.
 * Eine Aufgabe, die Tobi heute in To Do gelöscht hat, bleibt heute weg; an
 * einem neuen Tag kommt sie wieder, wenn die Einheit dann noch ansteht. Eine,
 * die er abgehakt hat, ohne dass die App ein Training sah, wird an einem neuen
 * Tag wieder offen – wie der Termin im Kalender, der dann auch weiterrückt.
 */
function todoArbeit_(soll, auf) {
  const arbeit = [];
  Object.keys(soll.aufgaben).sort().forEach((k) => {
    const s = soll.aufgaben[k];
    const a = eigen_(auf, k) ? auf[k] : null;
    if (s.fertig) {
      if (a && !a.erledigt && !a.weg) arbeit.push({ art: 'abhaken', k: k });
      return;
    }
    if (!a || (a.weg && a.tag !== soll.heute)) arbeit.push({ art: 'anlegen', k: k });
    else if (a.weg) return;
    else if (a.tag !== soll.heute || a.erledigt || a.abdruck !== s.abdruck) arbeit.push({ art: 'aendern', k: k });
  });
  Object.keys(auf).sort().forEach((k) => {
    if (eigen_(soll.aufgaben, k) || auf[k].erledigt || auf[k].weg) return;
    arbeit.push({ art: eigen_(soll.fertig, k) ? 'abhaken' : 'loeschen', k: k });
  });
  return arbeit;
}

/** Einen Schritt bei To Do ausführen; gibt 1 bei einer Änderung, sonst 0. */
function todoSchritt_(P, soll, auf, s) {
  const heute = soll.heute;
  const x = soll.aufgaben[s.k];
  const a = auf[s.k];
  if (s.art === 'anlegen') {
    auf[s.k] = { id: todoAnlegen_(P, x, heute), tag: heute, erledigt: false, weg: false, abdruck: x.abdruck };
    return 1;
  }
  if (s.art === 'aendern') {
    const aenderung = { title: x.titel, body: { content: x.text, contentType: 'text' }, dueDateTime: todoTag_(heute) };
    if (a.tag !== heute || a.erledigt) aenderung.status = 'notStarted';
    if (todoAufgabe_(P, 'patch', a.id, aenderung)) {
      auf[s.k] = { id: a.id, tag: heute, erledigt: false, weg: false, abdruck: x.abdruck };
      return 1;
    }
    // In To Do gelöscht: heute nicht wieder anlegen.
    if (a.tag === heute && !a.erledigt) {
      a.weg = true;
      return 0;
    }
    auf[s.k] = { id: todoAnlegen_(P, x, heute), tag: heute, erledigt: false, weg: false, abdruck: x.abdruck };
    return 1;
  }
  if (s.art === 'abhaken') {
    if (todoAufgabe_(P, 'patch', a.id, { status: 'completed' })) {
      a.erledigt = true;
      return 1;
    }
    a.weg = true;
    return 0;
  }
  // loeschen – schon weg ist auch weg.
  todoAufgabe_(P, 'delete', a.id, null);
  delete auf[s.k];
  return 1;
}

/** Erledigte und gelöschte nach TODO_VERGESSEN Tagen vergessen – und alles, was nicht mehr ins Format passt. */
function todoVergessen_(auf, heute) {
  const grenze = plusTage_(heute, -TODO_VERGESSEN);
  let weg = false;
  Object.keys(auf).forEach((k) => {
    const a = auf[k];
    if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !KENNUNG_MUSTER.test(k)
      || ((a.erledigt || a.weg) && !(a.tag >= grenze))) {
      delete auf[k];
      weg = true;
    }
  });
  return weg;
}

/**
 * Eine Aufgabe anlegen, in der Liste „Workout". Ist die Liste weg – in To Do
 * gelöscht –, sucht oder legt das Skript sie einmal neu an.
 */
function todoAnlegen_(P, x, heute) {
  const neu = { title: x.titel, body: { content: x.text, contentType: 'text' }, dueDateTime: todoTag_(heute) };
  const pfad = (liste) => 'lists/' + encodeURIComponent(liste) + '/tasks';
  let r = todoGraph_(P, 'post', pfad(todoListe_(P)), neu);
  if (r.code === 404) {
    todoStandSetzen_(P, { liste: null });
    r = todoGraph_(P, 'post', pfad(todoListe_(P)), neu);
  }
  if (!((r.code === 201 || r.code === 200) && r.json && typeof r.json.id === 'string')) throw todoFehler_('Aufgabe anlegen', r);
  return r.json.id;
}

/** Eine eigene Aufgabe ändern oder löschen: true, wenn es geklappt hat; false, wenn sie (oder ihre Liste) nicht mehr da ist. */
function todoAufgabe_(P, methode, id, aenderung) {
  const r = todoGraph_(P, methode, 'lists/' + encodeURIComponent(todoListe_(P)) + '/tasks/' + encodeURIComponent(id), aenderung);
  if (r.code === 404) return false;
  if (r.code >= 200 && r.code < 300) return true;
  throw todoFehler_(methode === 'delete' ? 'Aufgabe löschen' : 'Aufgabe ändern', r);
}

/**
 * Die Liste „Workout": die gemerkte; sonst eine eigene Liste dieses Namens
 * (auch eine, die Tobi selbst angelegt hat – das Skript fasst dort trotzdem
 * nur seine eigenen Aufgaben an); sonst eine neue.
 */
function todoListe_(P) {
  const st = todoStand_(P);
  if (typeof st.liste === 'string' && st.liste) return st.liste;
  let id = null;
  let pfad = 'lists';
  for (let seite = 0; pfad && !id && seite < 10; seite++) {
    const r = todoGraph_(P, 'get', pfad, null);
    if (r.code !== 200 || !r.json || !Array.isArray(r.json.value)) throw todoFehler_('Listen lesen', r);
    const da = r.json.value.filter((l) => l && l.displayName === TODO_LISTE && typeof l.id === 'string'
      && (l.wellknownListName || 'none') === 'none');
    if (da.length) id = da[0].id;
    pfad = typeof r.json['@odata.nextLink'] === 'string' ? r.json['@odata.nextLink'] : null;
  }
  if (!id) {
    const r = todoGraph_(P, 'post', 'lists', { displayName: TODO_LISTE });
    if (!((r.code === 201 || r.code === 200) && r.json && typeof r.json.id === 'string')) throw todoFehler_('Liste anlegen', r);
    id = r.json.id;
  }
  todoStandSetzen_(P, { liste: id });
  return id;
}

/**
 * Fällig am Tag `tag`. To Do kennt nur den Tag: Graph legt Mitternacht UTC
 * dieses Tages ab und zeigt dieses Datum, egal in welcher Zone das Handy ist.
 * Mit Berliner Mitternacht (22 oder 23 Uhr UTC am Vortag) stünde die Aufgabe
 * einen Tag zu früh da – so beschrieben in Microsofts Q&A (Frage 1237380).
 */
function todoTag_(tag) {
  return { dateTime: tag + 'T00:00:00', timeZone: 'UTC' };
}

/**
 * Ein Aufruf bei To Do, mit Zugang. Läuft der Zugang mittendrin ab (401),
 * einmal mit frischem. Bremst Microsoft (429), hakt es (5xx) oder ist es
 * nicht erreichbar, wirft es „später" – den Rest macht der nächste Lauf. Der
 * Zugang geht nur an To Do, nie an eine Adresse, die in einer Antwort stand.
 */
function todoGraph_(P, methode, pfad, aenderung) {
  const absolut = /^[a-z]+:/i.test(pfad);
  if (absolut && pfad.indexOf(TODO_GRAPH_BASIS) !== 0) throw new Error('To Do nannte eine fremde Adresse – nicht aufgerufen.');
  const url = absolut ? pfad : TODO_GRAPH + pfad;
  let r = todoHolen_(methode, url, aenderung, todoZugang_(P, false));
  if (r.code === 401) r = todoHolen_(methode, url, aenderung, todoZugang_(P, true));
  if (r.code === 0 || r.code === 429 || r.code >= 500) throw todoSpaeter_(r, todoWas_(methode, pfad));
  return r;
}

/** Welcher Aufruf bei To Do das war – für den Grund von „später": „Aufgabe ändern", „Listen lesen" … */
function todoWas_(methode, pfad) {
  const tun = { get: 'lesen', post: 'anlegen', patch: 'ändern', delete: 'löschen' }[methode] || methode;
  if (/\/tasks/.test(pfad)) return 'Aufgabe ' + tun;
  return (methode === 'get' ? 'Listen ' : 'Liste ') + tun;
}

function todoHolen_(methode, url, aenderung, zugang) {
  const o = { method: methode, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + zugang } };
  if (aenderung) {
    o.contentType = 'application/json';
    o.payload = JSON.stringify(aenderung);
  }
  return todoAntwort_(() => UrlFetchApp.fetch(url, o));
}

/** Bei der Anmeldung von Microsoft: `endpunkt` devicecode oder token, `form` als Formular. */
function todoAnmeldung_(endpunkt, form) {
  return todoAntwort_(() => UrlFetchApp.fetch(TODO_ANMELDUNG + endpunkt, { method: 'post', payload: form, muteHttpExceptions: true }));
}

/** Eine Antwort von Microsoft als { code, json } – ohne Netz code 0 und der Grund. */
function todoAntwort_(holen) {
  let res;
  try {
    res = holen();
  } catch (err) {
    return { code: 0, json: null, grund: bereinigt_(err) };
  }
  return { code: res.getResponseCode(), json: jsonSanft_(res.getContentText()) };
}

/**
 * Ein gültiger Zugang zu To Do: der gemerkte, solange er noch fünf Minuten
 * hält; sonst ein neuer über den Erneuerungs-Token, den Microsoft dabei auch
 * erneuert – der neue ersetzt den alten. Nimmt Microsoft ihn nicht mehr an
 * (abgelaufen, Zugriff entzogen, Passwort geändert), vergisst das Skript ihn:
 * To Do ist dann getrennt, bis todoVerbinden() wieder verbindet, und kein
 * Lauf fragt Microsoft mehr umsonst.
 */
function todoZugang_(P, neu) {
  const z = jsonSanft_(P.getProperty(P_TODO_ZUGANG));
  if (!neu && z && typeof z.token === 'string' && Date.now() < z.bis - TODO_VORLAUF_MS) return z.token;
  const erneuern = P.getProperty(P_TODO_ERNEUERN);
  if (!erneuern) throw todoAnmeldungWeg_();
  const a = todoAnmeldung_('token', { grant_type: 'refresh_token', client_id: TODO_APP, refresh_token: erneuern, scope: TODO_RECHTE });
  if (a.code === 200 && a.json && typeof a.json.access_token === 'string') {
    todoZugangMerken_(P, a.json);
    return a.json.access_token;
  }
  // Nur was eindeutig heißt „dieser Zugang gilt nicht mehr" – alles andere
  // (Microsoft hakt, kein Netz) versucht der nächste Lauf mit demselben Token.
  const grund = a.json && typeof a.json.error === 'string' ? a.json.error : '';
  if ((a.code === 400 || a.code === 401) && TODO_ABGEWIESEN.indexOf(grund) >= 0) {
    P.deleteProperty(P_TODO_ERNEUERN);
    P.deleteProperty(P_TODO_ZUGANG);
    throw todoAnmeldungWeg_();
  }
  throw todoSpaeter_(a, 'Anmeldung');
}

function todoZugangMerken_(P, j) {
  const gilt = Number(j.expires_in) > 0 ? Number(j.expires_in) : 3600;
  P.setProperty(P_TODO_ZUGANG, JSON.stringify({ token: j.access_token, bis: Date.now() + gilt * 1000 }));
  if (typeof j.refresh_token === 'string' && j.refresh_token) P.setProperty(P_TODO_ERNEUERN, j.refresh_token);
}

/** Genau ein Minuten-Auslöser „todoWarten" – für die Zeit der Anmeldung. */
function todoWartenSichern_() {
  todoWartenAus_();
  ScriptApp.newTrigger(TODO_WARTEN).timeBased().everyMinutes(1).create();
}

function todoWartenAus_() {
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() !== TODO_WARTEN) return;
    try {
      ScriptApp.deleteTrigger(t);
    } catch (err) {
      console.log('Den Auslöser „todoWarten" konnte das Skript nicht wegräumen: ' + bereinigt_(err));
    }
  });
}

function todoStand_(P) {
  const st = jsonSanft_(P.getProperty(P_TODO));
  return st && typeof st === 'object' ? st : {};
}

function todoStandSetzen_(P, neu) {
  const st = todoStand_(P);
  Object.keys(neu).forEach((k) => {
    st[k] = neu[k];
  });
  P.setProperty(P_TODO, JSON.stringify(st));
}

/**
 * Was die App über To Do erfährt („Verbinden" und jede angenommene Sendung):
 * verbunden, ob eine Anmeldung aussteht, wann zuletzt angeglichen, und ein
 * Hinweis, wenn etwas nicht stimmt. Kein Zugang, keine Adresse.
 */
function todoStandFuerApp_(P) {
  if (!todoAppGesetzt_()) return null;
  try {
    const st = todoStand_(P);
    return {
      verbunden: !!P.getProperty(P_TODO_ERNEUERN),
      wartet: !!P.getProperty(P_TODO_CODE),
      zuletzt: Number.isFinite(st.zuletzt) ? st.zuletzt : null,
      hinweis: typeof st.fehler === 'string' && st.fehler ? bereinigt_(st.fehler) : null,
    };
  } catch (err) {
    return null;
  }
}

function todoSatz_(t) {
  if (!t || !t.gelaufen) return 'To Do: nicht verbunden.';
  const teile = [t.geaendert ? t.geaendert + (t.geaendert === 1 ? ' Änderung' : ' Änderungen') : 'nichts zu tun'];
  if (t.spaeter && !t.still) teile.push('der Rest folgt mit dem nächsten Lauf' + (t.grund ? ' (' + t.grund + ')' : ''));
  if (t.fehler) teile.push('✗ ' + t.fehler);
  else if (t.hinweis) teile.push(t.hinweis);
  return 'To Do: ' + teile.join(' · ');
}

function todoAppGesetzt_() {
  return TODO_APP_MUSTER.test(TODO_APP);
}

function todoVerbunden_(P) {
  try {
    return !!P.getProperty(P_TODO_ERNEUERN);
  } catch (err) {
    return false;
  }
}

/** Der Grund aus einer Antwort, kurz und ohne wechselnde Kennungen: „HTTP 404, ErrorItemNotFound". */
function todoGrund_(r) {
  if (!r || !r.code) return 'kein Netz' + (r && r.grund ? ': ' + r.grund : '');
  const j = r.json || {};
  let art = '';
  if (typeof j.error === 'string') art = j.error;
  else if (j.error && typeof j.error.code === 'string') art = j.error.code;
  return 'HTTP ' + r.code + (art ? ', ' + art.slice(0, 60) : '');
}

function todoFehler_(was, r) {
  const e = new Error('To Do: ' + was + ' ging nicht (' + todoGrund_(r) + ').');
  e.todo = 'fehler';
  return e;
}

/**
 * Microsoft hat gerade nicht geantwortet, wie es soll – der nächste Lauf
 * versucht es wieder. `was`: welcher Aufruf („Anmeldung", „Aufgabe ändern" …);
 * `grund` trägt ihn mit dem Code und dem, was Microsoft dazu sagte, ins
 * Protokoll und, hält es an, in den Fehler (todoAbgleichenSicher_()).
 */
function todoSpaeter_(r, was) {
  const e = new Error('To Do antwortet gerade nicht (' + todoGrund_(r) + ') – der nächste Lauf versucht es wieder.');
  e.todo = 'spaeter';
  e.grund = bereinigt_((was ? was + ': ' : '') + todoGrund_(r) + todoErklaerung_(r));
  return e;
}

/**
 * Was Microsoft zu einer Absage sagt, kurz: die Beschreibung der Anmeldung
 * (ohne „Trace ID" und was danach kommt) oder die Meldung von Graph – höchstens
 * ein Satz, höchstens 120 Zeichen, mit führendem „ – ". Leer, wenn nichts da ist.
 */
function todoErklaerung_(r) {
  const j = (r && r.json) || {};
  let s = typeof j.error_description === 'string' ? j.error_description
    : j.error && typeof j.error.message === 'string' ? j.error.message : '';
  s = s.split(/\s+Trace ID:|\r?\n/)[0].trim();
  const punkt = s.indexOf('. ');
  if (punkt > 0) s = s.slice(0, punkt + 1);
  return s ? ' – ' + s.slice(0, 120) : '';
}

function todoAnmeldungWeg_() {
  const e = new Error('Die Anmeldung bei Microsoft To Do gilt nicht mehr – in Apps Script oben „todoVerbinden" ausführen.');
  e.todo = 'anmeldung';
  return e;
}

function todoFehlerSatz_(err) {
  const s = String((err && err.message) || err);
  return bereinigt_(/To Do/.test(s) ? s : 'To Do: ' + s);
}

/* ------------------------------------------------------------------ *
 * Posteingang: ein Termin im Kalender „An To Do" wird zur Aufgabe
 * ------------------------------------------------------------------ */

/**
 * Läuft von selbst, sobald sich im Kalender „An To Do" etwas ändert (ein
 * Kalender-Auslöser, eingerichtet von „einrichten"), und macht aus jedem
 * Termin dort eine Aufgabe in To Do. Der stündliche Lauf tut dasselbe – käme
 * der Auslöser einmal nicht, dauert es höchstens eine Stunde. Wirft nie: Was
 * nicht ging, steht in der Beschreibung des Kalenders, und der stündliche
 * Lauf meldet es (einmal) per Mail.
 */
function todoEingang() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    console.log('Gerade läuft ein Abgleich – den Posteingang nimmt der nächste stündliche Lauf mit.');
    return null;
  }
  let g;
  try {
    g = todoEingangSicher_(PropertiesService.getScriptProperties(), Date.now() + EINGANG_MS, false);
  } finally {
    lock.releaseLock();
  }
  if (g.gelaufen) console.log(eingangSatz_(g));
  return g;
}

/**
 * Für einrichten() und nach dem Verbinden: den Kalender „An To Do" sichern
 * und genau einen Kalender-Auslöser dafür. Nur mit To Do verbunden – ohne
 * To Do gibt es keinen Posteingang. Wirft nie; `melde` bekommt, was geschah.
 */
function eingangEinrichten_(P, melde) {
  if (!todoAppGesetzt_() || !todoVerbunden_(P)) return;
  try {
    const projekt = projektKennung_(P);
    const id = P.getProperty(P_EINGANG);
    let kal = id ? CalendarApp.getCalendarById(id) : null;
    let wie = 'wiedergefunden';
    if (!kal) {
      // Einer aus einer früheren Einrichtung (er trägt die Skript-Kennung),
      // sonst ein neuer – nie ein Kalender, den jemand selbst so genannt hat.
      const da = CalendarApp.getOwnedCalendarsByName(EINGANG_NAME).filter((k) => k.getName() === EINGANG_NAME && besitzer_(k) !== null);
      kal = da.length ? da[0] : null;
      wie = 'aus einer früheren Einrichtung übernommen';
      if (!kal) {
        kal = CalendarApp.createCalendar(EINGANG_NAME, { timeZone: ZONE });
        wie = 'angelegt';
        // In der Ansicht abgewählt: Die Termine dort leben nur Minuten.
        try {
          kal.setSelected(false);
        } catch (err) {
          // Dann steht er eben mit Haken in der Liste.
        }
      }
      P.setProperty(P_EINGANG, kal.getId());
    }
    eingangBeschreiben_(P, kal, projekt, true);
    eingangAusloeserAus_();
    let auto = true;
    try {
      ScriptApp.newTrigger(TODO_EINGANG).forUserCalendar(kal.getId()).onEventUpdated().create();
    } catch (err) {
      auto = false;
      console.log('Den Kalender-Auslöser für „' + EINGANG_NAME + '" konnte das Skript nicht anlegen: ' + bereinigt_(err));
    }
    melde('✓ Kalender „' + EINGANG_NAME + '" ' + wie + ': Ein Termin dort wird zur Aufgabe in To Do (Liste „Aufgaben") und dann gelöscht – '
      + (auto ? 'sobald er dort steht (Auslöser „' + TODO_EINGANG + '"), spätestens mit dem stündlichen Lauf.'
        : 'mit dem stündlichen Lauf (einen Auslöser, der sofort anspringt, ließ Google nicht zu).'));
  } catch (err) {
    melde('✗ Den Kalender „' + EINGANG_NAME + '" konnte das Skript nicht einrichten: ' + bereinigt_(err));
  }
}

function eingangAusloeserAus_() {
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() !== TODO_EINGANG) return;
    try {
      ScriptApp.deleteTrigger(t);
    } catch (err) {
      console.log('Den Auslöser „' + TODO_EINGANG + '" konnte das Skript nicht wegräumen: ' + bereinigt_(err));
    }
  });
}

/** Ein Ergebnis des Posteingangs. */
function eingangErgebnis_() {
  // wartet: Termine, die noch dort liegen (und warum: grund); serie: Serientermine, die das Skript liegen lässt.
  // haken: was abgehakt werden sollte – [{ titel, n }], n = wie viele offene Aufgaben so hießen (1 = abgehakt).
  return { gelaufen: false, angelegt: 0, titel: [], haken: [], wartet: 0, grund: null, serie: 0, fehler: null, melden: false };
}

/**
 * Wie todoEingang_(), wirft aber nie – auch nicht in den Kalender. Schreibt
 * in die Beschreibung von „An To Do", was geschah. `melden`: true im
 * stündlichen Lauf – dann sagt `melden`, ob dieser Fehler neu ist (nur dann
 * wirft der Lauf, und Google schickt einmal eine Mail).
 */
function todoEingangSicher_(P, bis, melden) {
  const g = eingangErgebnis_();
  let kal = null;
  try {
    if (!todoAppGesetzt_() || !todoVerbunden_(P)) return g;
    const id = P.getProperty(P_EINGANG);
    kal = id ? CalendarApp.getCalendarById(id) : null;
    if (!kal) return g;
    // Pflegt ihn inzwischen ein anderes Projekt, nimmt dieses nichts heraus –
    // sonst entstünde aus einem Termin zweimal eine Aufgabe.
    const b = besitzer_(kal);
    if (b && b !== projektKennung_(P)) return g;
    g.gelaufen = true;
    todoEingang_(P, kal, bis, g);
  } catch (err) {
    if (err && err.todo === 'spaeter') g.grund = err.grund || bereinigt_(err);
    else if (zuOft_(err)) g.grund = 'Google bremst gerade';
    else g.fehler = todoFehlerSatz_(err);
    // Die Anmeldung gilt nicht mehr: todoZugang_() hat sie vergessen, und der
    // Abgleich mit To Do läuft dann gar nicht erst – also hier festhalten,
    // damit es die App und die Beschreibung von „Workout" sagen.
    if (err && err.todo === 'anmeldung') {
      try {
        todoStandSetzen_(P, { fehler: g.fehler });
      } catch (err2) {
        // Nur eine Auskunft.
      }
    }
  }
  if (!g.gelaufen) return g;
  try {
    const st = todoStand_(P);
    const neu = {};
    let zeile = null;
    if (g.fehler) zeile = '✗ ' + zeitDe_(Date.now()) + ': ' + g.fehler;
    else if (g.grund) {
      zeile = 'Wartet seit ' + (/^Wartet seit (\d\d\.\d\d\.\d{4} \d\d:\d\d)/.exec(st.eingangZeile || '') || [null, zeitDe_(Date.now())])[1]
        + ': ' + g.wartet + (g.wartet === 1 ? ' Termin' : ' Termine') + ' (' + g.grund + ') – der nächste Lauf versucht es wieder.';
    } else if (g.angelegt || g.haken.length) {
      const teile = [];
      if (g.angelegt) {
        teile.push('Zuletzt übernommen: ' + zeitDe_(Date.now()) + ' – „' + g.titel[0] + '"'
          + (g.angelegt > 1 ? ' und ' + (g.angelegt - 1) + ' weitere' : '') + '.');
      }
      g.haken.forEach((h) => {
        if (h.n === 1) teile.push('Zuletzt abgehakt: ' + zeitDe_(Date.now()) + ' – „' + h.titel + '".');
        else if (h.n === 0) teile.push('Nicht abgehakt: ' + zeitDe_(Date.now()) + ' – „' + h.titel + '" steht in To Do nicht offen.');
        else teile.push('Nicht abgehakt: ' + zeitDe_(Date.now()) + ' – „' + h.titel + '" steht ' + h.n + '-mal offen in To Do.');
      });
      zeile = teile.join(' ') + (g.wartet ? ' Noch ' + g.wartet + ' offen – der nächste Lauf macht weiter.' : '');
    } else if (/^(✗|Wartet)/.test(st.eingangZeile || '')) {
      zeile = 'Nichts offen (' + zeitDe_(Date.now()) + ').';
    }
    if (g.serie) zeile = (zeile || st.eingangZeile || 'Noch nichts übernommen.').replace(/ Serientermine übernimmt das Skript nicht\.$/, '')
      + ' Serientermine übernimmt das Skript nicht.';
    if (zeile !== null && zeile !== st.eingangZeile) neu.eingangZeile = zeile;
    if (melden) {
      g.melden = !!g.fehler && g.fehler !== st.eingangGemeldet;
      if ((g.fehler || null) !== (st.eingangGemeldet || null)) neu.eingangGemeldet = g.fehler || null;
    }
    if (Object.keys(neu).length) todoStandSetzen_(P, neu);
    if (Object.prototype.hasOwnProperty.call(neu, 'eingangZeile')) eingangBeschreiben_(P, kal, projektKennung_(P), false);
  } catch (err) {
    // Nur eine Auskunft – übernommen ist, was übernommen ist.
  }
  return g;
}

/**
 * Jeden Termin im Posteingang zur Aufgabe machen und löschen – die ältesten
 * zuerst. Erst die Aufgabe, dann die Markierung am Termin (T_EINGANG), dann
 * löschen: Bricht es dazwischen ab, entsteht beim nächsten Lauf keine zweite
 * Aufgabe. Nichts geht verloren – was nicht ging, bleibt als Termin liegen.
 * Wirft, wenn es für diesen Lauf nicht weitergeht (todoEingangSicher_()).
 */
function todoEingang_(P, kal, bis, g) {
  const jetzt = Date.now();
  const termine = kal.getEvents(new Date(jetzt - EINGANG_ZURUECK * 86400000), new Date(jetzt + EINGANG_VORAUS * 86400000));
  const offen = [];
  termine.forEach((ev) => {
    if (ev.isRecurringEvent()) g.serie += 1;
    else offen.push(ev);
  });
  g.wartet = offen.length;
  for (let i = 0; i < offen.length && i < EINGANG_MAX; i++) {
    if (Date.now() > bis) {
      g.grund = 'keine Zeit mehr in diesem Lauf';
      break;
    }
    const ev = offen[i];
    try {
      if (!ev.getTag(T_EINGANG)) {
        const neu = eingangAufgabe_(ev);
        const haken = EINGANG_HAKEN.exec(neu.title);
        if (haken) {
          // Abhaken statt anlegen. Auch wenn es keine oder mehrere gab, kommt
          // der Termin weg – sonst fragte er jede Stunde wieder dasselbe.
          const titel = haken[1].trim();
          const n = eingangAbhaken_(P, titel);
          g.haken.push({ titel, n });
          ev.setTag(T_EINGANG, 'haken-' + n);
        } else {
          const id = eingangAnlegen_(P, neu);
          g.angelegt += 1;
          g.titel.push(neu.title);
          ev.setTag(T_EINGANG, id);
        }
      }
      ev.deleteEvent();
      g.wartet -= 1;
    } catch (err) {
      // Microsoft antwortet nicht, die Anmeldung gilt nicht mehr, Google
      // bremst: Das trifft jeden Termin – aufhören. Alles andere trifft nur
      // diesen einen (To Do nimmt ihn so nicht an): Er bleibt liegen, der
      // erste solche Fehler wird gemeldet, und die übrigen kommen trotzdem an.
      if ((err && (err.todo === 'spaeter' || err.todo === 'anmeldung')) || zuOft_(err) || tagesKontingent_(err)) throw err;
      if (!g.fehler) g.fehler = todoFehlerSatz_(err);
    }
  }
}

/**
 * Die Aufgabe zu einem Termin: Titel = Aufgabe, Beschreibung = Notiz, Tag =
 * fällig. Mit Uhrzeit: Erinnerung zu dieser Zeit. Ganztägig: keine Erinnerung
 * – Google gibt den Tag dann als Mitternacht in der Zeitzone des Projekts.
 */
function eingangAufgabe_(ev) {
  const neu = { title: String(ev.getTitle() || '').replace(/\s+/g, ' ').trim().slice(0, EINGANG_TITEL_MAX) || 'Aufgabe' };
  const text = eingangText_(ev.getDescription());
  if (text) neu.body = { content: text, contentType: 'text' };
  if (ev.isAllDayEvent()) {
    neu.dueDateTime = todoTag_(Utilities.formatDate(ev.getAllDayStartDate(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
  } else {
    const a = ev.getStartTime();
    neu.dueDateTime = todoTag_(tagIn_(a));
    neu.isReminderOn = true;
    neu.reminderDateTime = { dateTime: Utilities.formatDate(a, 'UTC', 'yyyy-MM-dd') + 'T' + Utilities.formatDate(a, 'UTC', 'HH:mm:ss'), timeZone: 'UTC' };
  }
  return neu;
}

/** Die Beschreibung eines Termins als Text – Google liefert sie als HTML, wenn sie im Kalender bearbeitet wurde. */
function eingangText_(roh) {
  let s = String(roh || '');
  if (/<[a-z!/][^>]*>/i.test(s)) {
    s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n').replace(/<li[^>]*>/gi, '– ').replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }
  return s.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, EINGANG_TEXT_MAX);
}

/** Eine Aufgabe in der Standardliste anlegen. Ist die gemerkte Liste weg, einmal neu suchen. */
function eingangAnlegen_(P, neu) {
  const pfad = (liste) => 'lists/' + encodeURIComponent(liste) + '/tasks';
  let r = todoGraph_(P, 'post', pfad(eingangListe_(P)), neu);
  if (r.code === 404) {
    todoStandSetzen_(P, { eingangListe: null });
    r = todoGraph_(P, 'post', pfad(eingangListe_(P)), neu);
  }
  if (!((r.code === 201 || r.code === 200) && r.json && typeof r.json.id === 'string')) throw todoFehler_('Aufgabe anlegen', r);
  return r.json.id;
}

/**
 * Eine offene Aufgabe abhaken (seit v292): Ein Termin „✓ Titel" (auch
 * „Erledigt: Titel") im Posteingang hakt die offene Aufgabe mit genau diesem
 * Titel ab, statt eine anzulegen.
 *
 *     „Workout Arbeits to do testen können wir ja abhaken" – „ja mach"
 *     (Tobi, 16.12.2026; bis dahin konnte der Assistent in To Do nur anlegen)
 *
 * Gesucht wird in allen Listen außer „Workout" (die gleicht das Skript selbst
 * an – ein Haken dort käme beim nächsten Lauf zurück), ohne Groß/Klein und
 * mit zusammengezogenem Leerraum. Abgehakt wird nur, wenn genau eine offene
 * Aufgabe so heißt: Bei keiner oder mehreren bleibt alles, wie es ist, und
 * die Beschreibung des Kalenders sagt es. Gibt zurück, wie viele es waren.
 */
function eingangAbhaken_(P, titel) {
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const ziel = norm(titel);
  const eigen = todoStand_(P).liste || null;
  const listen = [];
  let pfad = 'lists';
  for (let seite = 0; pfad && seite < 10; seite++) {
    const r = todoGraph_(P, 'get', pfad, null);
    if (r.code !== 200 || !r.json || !Array.isArray(r.json.value)) throw todoFehler_('Listen lesen', r);
    r.json.value.forEach((l) => { if (l && typeof l.id === 'string' && l.id !== eigen) listen.push(l.id); });
    pfad = typeof r.json['@odata.nextLink'] === 'string' ? r.json['@odata.nextLink'] : null;
  }
  const treffer = [];
  listen.forEach((liste) => {
    // Kodiert: Eine Adresse mit Leerzeichen nimmt UrlFetchApp nicht an.
    let p = 'lists/' + encodeURIComponent(liste) + '/tasks?$filter=' + encodeURIComponent("status ne 'completed'") + '&$top=100';
    for (let seite = 0; p && seite < EINGANG_SEITEN; seite++) {
      const r = todoGraph_(P, 'get', p, null);
      // Die Liste ist inzwischen weg: dann steht die Aufgabe dort nicht.
      if (r.code === 404) return;
      if (r.code !== 200 || !r.json || !Array.isArray(r.json.value)) throw todoFehler_('Aufgaben lesen', r);
      r.json.value.forEach((a) => {
        if (a && typeof a.id === 'string' && a.status !== 'completed' && norm(a.title) === ziel) treffer.push({ liste, id: a.id });
      });
      p = typeof r.json['@odata.nextLink'] === 'string' ? r.json['@odata.nextLink'] : null;
    }
  });
  if (treffer.length === 1) {
    const r = todoGraph_(P, 'patch', 'lists/' + encodeURIComponent(treffer[0].liste) + '/tasks/' + encodeURIComponent(treffer[0].id), { status: 'completed' });
    if (!(r.code >= 200 && r.code < 300)) throw todoFehler_('Aufgabe ändern', r);
  }
  return treffer.length;
}

/**
 * Die Liste, in die der Posteingang schreibt: die Standardliste von To Do
 * („Aufgaben") – dort sucht man eine Aufgabe, die nicht zum Training gehört.
 * Gibt es sie nicht (das kommt nicht vor), die Liste „Workout".
 */
function eingangListe_(P) {
  const st = todoStand_(P);
  if (typeof st.eingangListe === 'string' && st.eingangListe) return st.eingangListe;
  let id = null;
  let pfad = 'lists';
  for (let seite = 0; pfad && !id && seite < 10; seite++) {
    const r = todoGraph_(P, 'get', pfad, null);
    if (r.code !== 200 || !r.json || !Array.isArray(r.json.value)) throw todoFehler_('Listen lesen', r);
    const da = r.json.value.filter((l) => l && l.wellknownListName === 'defaultList' && typeof l.id === 'string');
    if (da.length) id = da[0].id;
    pfad = typeof r.json['@odata.nextLink'] === 'string' ? r.json['@odata.nextLink'] : null;
  }
  if (!id) id = todoListe_(P);
  todoStandSetzen_(P, { eingangListe: id });
  return id;
}

/**
 * Die Beschreibung von „An To Do": wofür er da ist, was zuletzt geschah, und
 * die Skript-Kennung (daran erkennt ihn eine spätere Einrichtung wieder).
 * `uebernehmen`: aus einrichten – dann gehört er ab jetzt diesem Projekt.
 */
function eingangBeschreiben_(P, kal, projekt, uebernehmen) {
  const st = todoStand_(P);
  const text = ['Posteingang für Microsoft To Do (Skript „Workout-Kalender"). Ein Termin hier wird zur Aufgabe in To Do, Liste „Aufgaben": '
    + 'Titel = Aufgabe, Tag = fällig, Uhrzeit = Erinnerung (ganztägig: ohne), Beschreibung = Notiz. Danach löscht das Skript den Termin. '
    + 'Ein Termin „✓ Titel" hakt stattdessen die offene Aufgabe ab, die genau so heißt.',
  typeof st.eingangZeile === 'string' && st.eingangZeile ? st.eingangZeile : 'Noch nichts übernommen.',
  'Skript-Kennung: ' + projekt].join('\n');
  const b = besitzer_(kal);
  if (!uebernehmen && b && b !== projekt) return;
  if ((kal.getDescription() || '') !== text) kal.setDescription(text);
}

function eingangSatz_(g) {
  const teile = [];
  if (g.angelegt) teile.push(g.angelegt + (g.angelegt === 1 ? ' Aufgabe' : ' Aufgaben') + ' angelegt (' + g.titel.map((t) => '„' + t + '"').join(', ') + ')');
  g.haken.forEach((h) => teile.push(h.n === 1 ? '„' + h.titel + '" abgehakt' : '„' + h.titel + '" nicht abgehakt (' + (h.n ? h.n + '-mal offen' : 'nicht offen') + ')'));
  if (!teile.length) teile.push('nichts zu tun');
  if (g.wartet) teile.push(g.wartet + (g.wartet === 1 ? ' Termin wartet' : ' Termine warten') + (g.grund ? ' (' + g.grund + ')' : ''));
  if (g.serie) teile.push(g.serie + (g.serie === 1 ? ' Serientermin bleibt' : ' Serientermine bleiben') + ' liegen');
  if (g.fehler) teile.push('✗ ' + g.fehler);
  return 'Posteingang „' + EINGANG_NAME + '": ' + teile.join(' · ');
}

/* ------------------------------------------------------------------ *
 * Büro-Mail: das Büro-Workout morgens an die Arbeitsadresse (seit v285)
 *
 * Tobis Firma lässt keine fremde App an sein Arbeitskonto – To Do dort ist
 * für das Skript zu. Eine Mail kommt an, und eine Regel in seinem Outlook
 * macht aus ihr eine Aufgabe (Ordner „Workout", Fähnchen für heute). Was
 * drinsteht, rechnet die App: buero.tage[heute] der Vorschau – der Tag, an
 * dem sie morgens das Büro-Workout zeigen würde. Das Skript wählt nur den
 * Tag und die Stunde.
 *
 * Eine Mail je Tag, mit dem ersten Lauf zwischen MAIL_AB und buero.bis
 * (Berlin). Was danach in der App geschieht (eine Übung für heute nach Hause
 * verlegt, doch alles zu Hause), holt die Mail nicht zurück: Sie zeigt den
 * Stand des Morgens, die App den von jetzt. Bleibt das Training liegen,
 * kommt am nächsten Bürotag eine neue Mail – die alte Aufgabe steht dann
 * überfällig daneben, bis trainiert ist.
 *
 * Abhaken (seit v286): „Wieso? Kann mans nicht automatisch abhaken wenn ich
 * in der Workout app das Training beendet hab?" Das Skript kommt nicht ins
 * Postfach, aber eine zweite Mail schon. Meldet die App buero.durch – heute
 * ist trainiert, im Büro steht nichts mehr offen –, geht „Workout erledigt ·
 * JJJJ-MM-TT" hinaus, einmal je Büro-Mail, auch abends und am Wochenende.
 * Den Haken setzt ein kleines Skript an Tobis Arbeits-PC, das alle fünf
 * Minuten in Outlook nachsieht (kalender/outlook-haken.ps1): alle offenen
 * „Büro-Workout"-Mails bis zu diesem Tag als erledigt kennzeichnen, die
 * Meldung löschen.
 *
 * Nur an die eine Adresse aus BUERO_MAIL, die „einrichten" übernommen hat.
 * Eine Sendung der App kann sie nicht setzen: Wer Kennwort und URL kennt,
 * soll Termine in „Workout" schreiben können, aber keine Mails verschicken.
 * ------------------------------------------------------------------ */

/**
 * Von Hand ausführen: stellt die Büro-Mail ab. Die Adresse ist danach aus
 * den Skript-Eigenschaften gelöscht. Wieder an: die Adresse oben bei
 * BUERO_MAIL eintragen und „einrichten" ausführen. Steht sie dort noch,
 * schaltet das nächste „einrichten" die Mail wieder ein – dann auch die
 * Zeile leeren.
 */
function bueroMailAus() {
  const P = PropertiesService.getScriptProperties();
  const war = P.getProperty(P_MAIL_AN);
  P.deleteProperty(P_MAIL_AN);
  P.deleteProperty(P_MAIL);
  const z = war
    ? '✓ Die Büro-Mail ist abgestellt.' + (BUERO_MAIL ? ' Oben steht die Adresse noch bei BUERO_MAIL – die Zeile leeren, sonst stellt das nächste „einrichten" sie wieder an.' : '')
    : '– Die Büro-Mail war nicht eingerichtet.';
  console.log(z);
  return z;
}

/** „einrichten": die Adresse aus BUERO_MAIL übernehmen, sagen, was gilt, und – ist heute eine fällig – gleich schicken. */
function mailEinrichten_(P, melde) {
  const neu = String(BUERO_MAIL || '').trim();
  if (neu && !MAIL_MUSTER.test(neu)) {
    melde('✗ Büro-Mail: Was oben bei BUERO_MAIL steht, ist keine Mail-Adresse. Es gilt weiter, was vorher galt.');
  } else if (neu && neu !== P.getProperty(P_MAIL_AN)) {
    P.setProperty(P_MAIL_AN, neu);
  }
  const an = P.getProperty(P_MAIL_AN);
  if (!an) {
    if (!neu) melde('– Büro-Workout als Mail: nicht eingerichtet (oben bei BUERO_MAIL die Arbeitsadresse eintragen, dann „einrichten").');
    return;
  }
  melde('✓ Büro-Workout als Mail: an Bürotagen ab ' + uhrDe_(MAIL_AB) + ' Uhr an ' + an
    + (neu ? '' : ' (vom letzten Einrichten)') + '. Abstellen: oben „bueroMailAus".');
  const b = bueroMailSicher_(P);
  if (b) melde(b);
}

/**
 * Die Büro-Mail für heute schicken, wenn eine fällig ist. Wirft nie – auch
 * nicht in den Kalender hinein. Gibt einen Satz fürs Protokoll zurück, wenn
 * etwas geschah (gesendet, gescheitert), sonst null.
 */
function bueroMailSicher_(P) {
  try {
    return bueroMail_(P);
  } catch (err) {
    return '✗ Büro-Mail: ' + bereinigt_(err);
  }
}

function bueroMail_(P) {
  const an = P.getProperty(P_MAIL_AN);
  if (!an) return null;
  const jetzt = new Date();
  const heute = tagIn_(jetzt);
  const st = jsonSanft_(P.getProperty(P_MAIL)) || {};
  const uhr = Utilities.formatDate(jetzt, ZONE, 'HH:mm').split(':').map(Number);
  const minute = uhr[0] * 60 + uhr[1];
  // Nichts zu tun, ohne die Vorschau zu lesen: Die Mail für heute ist
  // draußen (oder es ist noch zu früh), und keine Aufgabe wartet aufs Abhaken.
  if (!st.offen && (st.tag === heute || minute < MAIL_AB)) return null;
  // Pflegt den Kalender inzwischen ein anderes Projekt, schläft dieses – auch hier.
  if (kalenderFremd_(P)) return null;
  const meta = metaLesenSanft_(P);
  if (!meta || meta.aus) return null;
  let n;
  try {
    n = vorschauLesen_(P, meta);
  } catch (err) {
    // Den beschädigten Speicher meldet der Abgleich des Kalenders.
    return null;
  }
  const b = n.buero;
  if (!b) return null;
  const saetze = [];
  const merken = () => P.setProperty(P_MAIL, JSON.stringify(st));
  const schicken = (betreff, text, was) => {
    try {
      MailApp.sendEmail(an, betreff, text);
    } catch (err) {
      const fehler = bereinigt_(err);
      // Einmal je Fehler ins Protokoll, nicht jede Stunde wieder.
      if (st.fehler !== fehler) saetze.push('✗ Büro-Mail: ' + was + ' nicht gesendet (' + fehler + ') – der nächste Lauf versucht es wieder.');
      st.fehler = fehler;
      st.fehlerUm = Date.now();
      merken();
      return false;
    }
    delete st.fehler;
    delete st.fehlerUm;
    return true;
  };
  // Zuerst das Abhaken (seit v286): Die App meldet, dass das Büro-Workout
  // durch ist – für einen Tag, der nicht vor der letzten Mail liegt. Vor der
  // neuen Mail, damit „erledigt" nie die von heute Morgen trifft, wenn es um
  // das Training von gestern geht; das Datum im Betreff sagt es dem
  // Arbeits-PC ohnehin (kalender/outlook-haken.ps1).
  if (st.offen && typeof b.durch === 'string' && typeof st.tag === 'string' && b.durch >= st.tag && b.durch <= heute) {
    if (!schicken(MAIL_ERLEDIGT + ' · ' + b.durch,
      'Das Büro-Workout ist für den ' + datumDe_(b.durch) + ' erledigt. Das kleine Skript an deinem Arbeits-PC hakt daraufhin die Aufgabe in Outlook ab '
      + 'und räumt diese Mail weg (kalender/outlook-haken.ps1 der Workout-App).\n'
      + 'Diese Mail schickt dein Skript „Workout-Kalender" – abstellen: dort „bueroMailAus" ausführen.', 'das Abhaken')) return saetze.join(' ') || null;
    st.offen = false;
    st.durch = b.durch;
    st.durchUm = Date.now();
    merken();
    saetze.push('✓ Büro-Mail: „' + MAIL_ERLEDIGT + '" für ' + datumDe_(b.durch) + ' gesendet.');
  }
  // Dann die Mail für heute: eine je Tag, zwischen MAIL_AB und buero.bis,
  // und nicht mehr, wenn das Büro-Workout für heute schon durch ist.
  //
  // Und noch einmal, wenn sich das Büro-Workout von heute geändert hat (seit
  // v290) – Tobi, 16.12.2026: „Hab Band Seitheben ja grad von Büro nach Hause
  // verschoben. Im ToDo steht aber noch „Drei Übungen"". Die App schickt nach
  // dem Verlegen einen anderen Text für heute; solange die Aufgabe offen ist,
  // geht er als neue Mail hinaus, und das Skript am Arbeits-PC schreibt die
  // Aufgabe von heute um, statt eine zweite anzulegen. Welcher Text draußen
  // ist, merkt sich `hash`; der Stand von vor v290 hat nur den Titel.
  const hash = eigen_(b.tage, heute) ? b.tage[heute] : null;
  const text = hash ? n.texte[hash] : null;
  const frisch = st.tag !== heute;
  const geaendert = !frisch && st.offen === true && !!text
    && (typeof st.hash === 'string' ? st.hash !== hash : st.titel !== text[0]);
  if ((frisch || geaendert) && minute >= MAIL_AB && minute < b.bis && text && b.durch !== heute) {
    // Ohne das Wort im Betreff griffe die Regel in Outlook nicht, und die
    // Mail läge im Posteingang. Dann lieber keine.
    if (text[0].indexOf(MAIL_BETREFF) === 0 && schicken(text[0], text[1] + '\n\n'
      + 'Abhaken und Hinweise zu den Übungen: in der Workout-App. Den Rest des Trainings machst du zu Hause.\n'
      + 'Diese Mail schickt dein Skript „Workout-Kalender" an Bürotagen – abstellen: dort „bueroMailAus" ausführen.', 'das Büro-Workout')) {
      st.tag = heute;
      st.um = Date.now();
      st.titel = text[0];
      st.hash = hash;
      st.offen = true;
      merken();
      saetze.push((geaendert ? '✓ Büro-Mail neu gesendet (geändert): „' : '✓ Büro-Mail gesendet: „') + text[0] + '".');
    }
  }
  return saetze.join(' ') || null;
}

/** Eine Zeile für die Beschreibung des Kalenders – ohne die Adresse. null: nicht eingerichtet. */
function mailZeile_(P) {
  try {
    if (!P.getProperty(P_MAIL_AN)) return null;
    const st = jsonSanft_(P.getProperty(P_MAIL)) || {};
    const zuletzt = Number.isFinite(st.um)
      ? 'zuletzt gesendet ' + zeitDe_(st.um) + (st.titel ? ' – „' + st.titel + '"' : '') + '.'
        + (st.offen === false && Number.isFinite(st.durchUm) && st.durchUm >= st.um ? ' Erledigt gemeldet ' + zeitDe_(st.durchUm) + '.' : '')
      : 'eingerichtet, noch keine gesendet.';
    if (typeof st.fehler === 'string' && st.fehler) {
      return 'Büro-Mail: ✗ ' + zeitDe_(st.fehlerUm) + ' nicht gesendet (' + bereinigt_(st.fehler) + '). Davor ' + zuletzt;
    }
    return 'Büro-Mail: ' + zuletzt;
  } catch (err) {
    return null;
  }
}

/** Minuten nach Mitternacht als Uhrzeit: 360 → „6:00". */
function uhrDe_(minuten) {
  return Math.floor(minuten / 60) + ':' + ('0' + (minuten % 60)).slice(-2);
}

/* ------------------------------------------------------------------ *
 * Kleinkram
 * ------------------------------------------------------------------ */

/** Der Tag eines Zeitpunkts in Berlin. Immer mit Zone – die Zeitzone des Projekts zählt hier nirgends. 'yyyy', nicht 'YYYY' (Wochenjahr). */
function tagIn_(d) {
  return Utilities.formatDate(d, ZONE, 'yyyy-MM-dd');
}

/** Ein Tag um `minuten` nach Mitternacht in Berlin – über die Zeitumstellung hinweg richtig. */
function zeitpunkt_(tag, minuten) {
  const hh = ('0' + Math.floor(minuten / 60)).slice(-2);
  const mm = ('0' + (minuten % 60)).slice(-2);
  return Utilities.parseDate(tag + ' ' + hh + ':' + mm, ZONE, 'yyyy-MM-dd HH:mm');
}

/** Mitternacht eines Tages in Berlin. */
function beginn_(tag) {
  return zeitpunkt_(tag, 0);
}

/** ISO-Tag plus k Tage – ohne Uhrzeit, also ohne Zeitumstellung. */
function plusTage_(tag, k) {
  const t = tag.split('-').map(Number);
  return new Date(Date.UTC(t[0], t[1] - 1, t[2] + k)).toISOString().slice(0, 10);
}

/** Ganze Tage von `a` bis `b` (ISO), ohne Uhrzeit. */
function tageZwischen_(a, b) {
  const t = (s) => {
    const x = s.split('-').map(Number);
    return Date.UTC(x[0], x[1] - 1, x[2]);
  };
  return Math.round((t(b) - t(a)) / 86400000);
}

function datumDe_(tag) {
  if (!tag || !TAG.test(tag)) return '?';
  const t = tag.split('-');
  return t[2] + '.' + t[1] + '.' + t[0];
}

function zeitDe_(ms) {
  return Number.isFinite(ms) ? Utilities.formatDate(new Date(ms), ZONE, 'dd.MM.yyyy HH:mm') : '?';
}

/** Fingerabdruck eines Textes (FNV-1a, 32 Bit, Basis 36) – wie der Text-Schlüssel der Vorschau. */
function abdruck_(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Das Kennwort vergleichen, ohne früher aufzuhören, wenn ein Zeichen nicht passt. */
function gleich_(a, b) {
  const n = Math.max(a.length, b.length);
  let unterschied = a.length === b.length ? 0 : 1;
  for (let i = 0; i < n; i++) {
    const x = i < a.length ? a.charCodeAt(i) : 0;
    const y = i < b.length ? b.charCodeAt(i) : 0;
    unterschied |= x ^ y;
  }
  return unterschied === 0;
}

function tokenGesetzt_() {
  return zeichenkette_(TOKEN, 16, 128);
}

/**
 * Bremst Google nur kurz? Die Meldungen kommen je nach Konto auf Englisch oder
 * Deutsch. Ein aufgebrauchtes Tageskontingent („… for one day") zählt nicht
 * dazu: Das holt die nächste Stunde nicht nach – dann soll der Auslöser
 * werfen, damit Google die Fehlermail schickt (tagesKontingent_()).
 */
function zuOft_(err) {
  if (tagesKontingent_(err)) return false;
  return /too many|zu oft|zu viele|zu häufig|rate ?limit|quota|kontingent|try again later|später erneut/i.test(String((err && err.message) || err));
}

/** Ist ein Tageskontingent aufgebraucht (Kalender, Skript-Eigenschaften …)? */
function tagesKontingent_(err) {
  return /for one day|per day|an einem Tag|für einen Tag|pro Tag|täglich/i.test(String((err && err.message) || err));
}

/** Eine Meldung für draußen: ohne Kennwort, ohne Adressen und Kalender-IDs, kurz. */
function bereinigt_(x) {
  let s = String((x && x.message) || x);
  if (tokenGesetzt_()) s = s.split(TOKEN).join('…');
  return s.replace(/https?:\/\/\S+/g, '…').replace(/[\w.+-]+@[\w.-]+/g, '…').slice(0, 300);
}

function antwort_(ok, code, mehr) {
  // todo: der Stand von Microsoft To Do (todoStandFuerApp_()) – bei „Verbinden"
  // und jeder angenommenen Sendung, sonst null.
  const a = {
    ok: ok, code: code, version: FASSUNG, kalender: KALENDER_NAME, tag: null, geaendert: null, offen: null, bis: null, stehen: null, folge: null,
    morgen: null, stand: null, seq: null, todo: null,
  };
  Object.keys(mehr || {}).forEach((k) => {
    if (mehr[k] !== undefined) a[k] = mehr[k];
  });
  if (typeof a.hinweis === 'string') a.hinweis = bereinigt_(a.hinweis);
  return a;
}

function ausgabe_(a) {
  return ContentService.createTextOutput(JSON.stringify(a)).setMimeType(ContentService.MimeType.JSON);
}

function jsonSanft_(s) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch (err) {
    return null;
  }
}

function melder_() {
  const zeilen = [];
  const melde = (z) => {
    zeilen.push(z);
    console.log(z);
  };
  melde.zeilen = zeilen;
  return melde;
}

function stumm_() {}

function zusammenfassung_(r) {
  if (!r) return '';
  const teile = [];
  if (r.tag) teile.push('Liste für ' + datumDe_(r.tag));
  if (r.geaendert !== null && r.geaendert !== undefined) teile.push(r.geaendert + (r.geaendert === 1 ? ' Änderung' : ' Änderungen'));
  if (r.offen) teile.push('noch ' + r.offen + ' offen' + (r.folge ? ' – „weiter" macht in ein paar Minuten weiter' : ''));
  else if (r.tag && r.bis) teile.push('Termine bis ' + datumDe_(r.bis));
  if (r.fehler) teile.push('✗ ' + r.fehler);
  else if (r.hinweis) teile.push(r.hinweis);
  return 'Abgleich: ' + (teile.join(' · ') || 'nichts zu tun');
}

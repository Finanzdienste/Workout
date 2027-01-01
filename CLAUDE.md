# Hinweise für Claude

## Ultracode-Empfehlung
Bevor du mit einer Aufgabe anfängst: Wenn sie sich für einen Workflow eignet
(dieselbe Arbeit über viele Dateien, eine Prüfung über das ganze Projekt oder
eine Aufgabe, die zu groß für einen einzelnen Agenten ist), schlag mir in einem
Satz vor, sie mit „ultracode“ laufen zu lassen, und warte auf meine Antwort.
Bei normalen Aufgaben erwähnst du Ultracode nicht.

## Modell und Aufwand
Bevor du mit einer Aufgabe anfängst: Passt sie deutlich besser zu einem anderen
Modell oder Aufwand als dem laufenden, schlag mir das in einem Satz vor – mit
Grund und dem Befehl, den ich als Nachricht schicke (`/model fable|opus|sonnet`,
`/effort low|medium|high|xhigh|max`). Was gerade läuft, zeigt `get_session`
(`model`, `effort_level`); am 11.11.2026 war es Opus 5.5 mit Aufwand max.
- **Nur melden, wenn etwas zu ändern ist** (Tobi, 26.11.2026: „Dass Opus okay
  ist brauch ich nicht zu wissen, ich brauch nur zu wissen wenn was geändert
  werden muss“): Kein Schlusssatz mehr wie „passt – nichts umstellen“. Sollte
  etwas umgestellt werden (Modell, Aufwand, neuer Chat), am Ende ein Satz mit
  Grund und dem genauen Befehl.
- **Neuer Chat – fast nie** (Tobi, 27.11.2026: „Also eigentlich brauch man
  doch nie nen neuen chat oder?“ – „Dann lass die Regel doch ändern“): Wird
  der Verlauf voll, fasst die Sitzung ihn bei etwa 90 % von selbst zusammen,
  und es geht weiter (am 27.11. von 79 % auf 27 %); das ist nicht schlechter
  als ein neuer Chat (Tobi, 26.11.: „dass hier Infos zusammengefasst wurden
  ist schlechter als bei nem neuen chat komplett von 0 zu beginnen?“ – nein).
  Darum keine Meldung nach Prozent mehr – bis 27.11. hieß es „ab etwa 80 %“
  (26.11.: „in allen Chats bescheid geben wenn ein neuer Chat nötig ist“),
  das kam kurz vor der Zusammenfassung und war überflüssig. Einen neuen Chat
  nur vorschlagen, wenn du merkst, dass du mit veraltetem oder
  widersprüchlichem Stand arbeitest, oder bei einem anderen Projekt – dann
  vorher alles Offene in die Dateien schreiben und einen kurzen Starttext
  zum Einfügen mitgeben. Die Schwelle der Zusammenfassung bleibt (Tobi
  fragte nach 95 %): Sie braucht selbst Platz, und eine einzige große
  Ausgabe (Testlauf, Bilder) kann Zehntausende Tokens haben.
- **Mehr** – vorschlagen und auf meine Antwort warten: `/model fable`, dazu
  `/effort high`, wenn die Ursache nach dem ersten Durchgang unklar ist, ein
  Fehler nach einer Korrektur wiederkommt oder viel ineinandergreift (Service
  Worker, Pausen-Uhr, Kalender-Sync, Sicherung, Planberechnung). Fable kostet kein Nutzungsguthaben (Tobi, 26.11.2026; Guthaben kostet nur
  die Claude-API). Ist der Aufwand gerade gesenkt, zuerst zurück auf
  `/effort max`.
- **Weniger** – nicht warten, erledigen und am Ende in einem Satz sagen, dass
  für Aufgaben dieser Art `/effort high` (oder `medium`) reicht: Texte und
  Zahlen in `tools/exercise-meta.json`, Formulierungen im README. Für eine
  einzelne schwere Frage genügt dann „ultrathink“ in meiner Nachricht.
- Lieber den Aufwand senken als zu Sonnet wechseln, und nicht hin und her: Nach
  einem Modellwechsel wird der ganze Verlauf ohne Zwischenspeicher neu gelesen.
- `/fast` (dasselbe Modell schneller, kostet Guthaben extra) nur, wenn ich auf
  etwas warte, das eilt.

## Offline zuerst
Tobi, 22.11.2026: „Generell sollen all meine Apps auch so weit wie möglich
offline funktionieren.“ Das gilt für jede Änderung und jede neue Funktion:
- Was ohne Netz gehen kann, geht ohne Netz: App-Hülle und zuletzt geladene
  Daten liegen im Vorrat von `sw.js`, ebenso Bilder und Kartenkacheln, die
  man schon gesehen hat.
- Änderungen ohne Netz werden lokal gemerkt und von selbst nachgeschickt –
  beim Ereignis `online`, beim nächsten Abgleich und beim nächsten Start.
  Nichts geht verloren, nichts kommt doppelt an, und was sich inzwischen
  anderswo geändert hat, wird zusammengeführt statt überschrieben.
- Was nur mit Netz geht, wird ohne Netz vorgemerkt und läuft von selbst,
  sobald Netz da ist – Tobi, 22.11.2026: „sowas wie mails senden könnte er sich
  doch vormerken und dann machen sobald er internet hat“. Also Mails senden,
  KI-Aufträge und Ähnliches: sichtbar „wartet auf Netz“ (mit „Nicht senden“),
  vor dem Ausführen gegen den neuesten Stand geprüft, nie doppelt. Braucht es
  eine Anmeldung, die nur nach einem Tipp aufgeht (Google), reicht dann ein Tipp.
  Nur was sich nicht vormerken lässt (neue Angebote, eine Suche, Push), sagt
  ohne Netz in einem Satz, dass es Netz braucht; der Rest bleibt benutzbar.
- Neue Funktionen bekommen einen Test ohne Netz (Server aus oder Anfragen
  abbrechen – Playwrights `setOffline()` schneidet die Anfragen des Service
  Workers nicht ab).

## Das Repository
- **Workout-App** (Wurzel): PWA für Tobi, live unter
  https://finanzdienste.github.io/Workout/. Kein Bauschritt außer zwei
  Generatoren (unten), keine Abhängigkeiten zur Laufzeit.
- **`schilddruese/`**: eigene App mit eigenem Service Worker, eigener `VERSION`
  und eigenen Tests (`tests/test-sd-*.mjs`). Ihre Regeln stehen in
  `schilddruese/README.md`.
- **`mahlzeit/`** (seit v264): Kalorien, Hafertage, Gewicht und Blutzucker für
  einen Arbeitskollegen von Tobi – ohne Fragen beim Start. Eigener Service
  Worker (`VERSION` dort, `FASSUNG` in `js/app.js` und die Fassung oben in
  `index.html` zusammen hochzählen),
  eigene Tests (`tests/test-mz-*.mjs`), Regeln in `mahlzeit/README.md`. Werte
  werden bewusst nicht bewertet (geht an einen Dritten).
- **`apps/`**: nur noch eine Weiterleitung; *Meine Apps* (Tobis Übersicht,
  wer welche seiner Apps wann benutzt) liegt seit a6 in `Finanzdienste/Apps`
  (https://finanzdienste.github.io/Apps/) – mit Test, SQL
  (`tools/apps-uebersicht.sql`) und eigenem README/CLAUDE.md. Unter
  `/Workout/` ließ Android sie nicht als eigene App installieren.
  `apps/sw.js` meldet nur noch den alten Worker ab
  (`tests/test-apps-umzug.mjs`).
- **`freizeit/`**: nur noch eine Weiterleitung; die Freizeit-App liegt in
  `Finanzdienste/Freizeit`.
- **`README.md` ist das Gedächtnis der Workout-App**: jede Entscheidung mit
  Tobis Zitat, was vorher war, was jetzt gilt, warum, und wo es geprüft wird.
  Vor einer Änderung den passenden Abschnitt suchen (grep) und lesen.

## Mit Tobi arbeiten
- Deutsch. Er schreibt kurz, meist vom Handy, oft mit einem Screenshot aus der
  App. Antworten knapp und direkt.
- Jede Rückmeldung wird eine Änderung an der App, nicht bloß eine Erklärung.
  Sagt er „Entscheide du“, entscheiden und in einem Satz begründen.
- **Eine Frage ist eine Frage:** beantworten, nichts umbauen. Eine Änderung
  nur, wenn er sie will oder wenn die App sichtbar etwas falsch macht – und
  sonst höchstens in einem Satz anbieten. Tobi, 29.11.: „Das war btw kein
  Befehl dass du was umstellen sollst sondern nur eine frage“ (auf „Ist das
  optimal?“ war ein Hinweis zur Pause gebaut worden; nicht ausgeliefert).
- Nachfragen nur, wenn die Antwort etwas ändert – meist Zahlen, die nur er
  kennt („Wie viele saubere Chin-ups schaffst du?“).
- **Mehrere Ziele, eine Rangfolge** (Tobi, Dezember 2026, auf den Vorschlag,
  Beine und Rücken aufs Wochenende zu legen – Gesäß zwei Tage hintereinander:
  „Du vergisst irgendwie immer, dass wir mehrere Ziele haben nach denen wir
  optimieren. Immer wenn ich dir was neues nenne optimierst du danach und
  lässt alles andere fast außen vor. Über allem steht möglichst großer
  Muskelaufbau. Es geht nur darum, innerhalb dieses Ziels verschiedene
  Unterziele gegeneinander zu optimieren, aber natürlich möglichst so dass
  man möglichst wenig bei einem ziel aufgeben muss um was beim anderen ziel
  erreichen zu können"). Also: Ein neuer Wunsch (Büro, Zeit, Wochenende …)
  kommt als weiteres Kriterium *unter* alles, was den Muskelaufbau trägt
  (Wochensätze je Muskel, 48 h, Termine je Woche, Lücken, keine doppelte
  Bewegung), und wird nur so weit erfüllt, wie es davon nichts kostet. Kostet
  es doch etwas, das vorher beziffert sagen und ihn entscheiden lassen – nie
  stillschweigend Muskelaufbau gegen Bequemlichkeit tauschen. Der Generator
  (`tools/build-plan.py`, `split_exakt()`, lexikografische RANGFOLGE) arbeitet
  schon so.
- Was er selbst tun muss (in der App einstellen, im Apps-Script-Editor
  einspielen), als genaue Klickfolge sagen.

## Ablauf je Änderung (Workout-App)
1. Ursache finden; den README-Abschnitt dazu lesen.
2. Ändern. Übungsdaten stehen in `tools/exercise-meta.json` (dazu
   `data/Workoutplan_mit_Bodyweight_Equivalent.xlsx`) →
   `python3 tools/build-data.py` schreibt `js/data.js`. Danach immer
   `python3 tools/build-single.py` (`dist/workout.html`).
3. Test: neuer oder erweiterter `tests/test-*.mjs`, der gegen die alte Fassung
   rot ist. So geprüft: `git worktree add <ordner> HEAD`, `node_modules` dorthin
   verlinken, den neuen Test hineinkopieren, dort laufen lassen.
4. README: Abschnitt mit Tobis Zitat, „(vNNN)“ in der Überschrift oder im
   ersten Satz.
5. `const VERSION = 'vNNN'` in `sw.js`, `APP_FASSUNG` in `js/app.js` und die
   Fassung oben in `index.html` zusammen hochzählen, danach `build-single.py`
   (`versionspflicht.py` prüft das, sobald eine Datei geändert ist, die der
   Service Worker vorhält, und lässt keine Abweichung zwischen den dreien
   durch; in `schilddruese/` steht die mittlere in `js/rueckkanal.js`). Weicht
   eine ab, richtet sich das Update auf keinem Handy ein. Wer an `sw.js`, am
   Kopf von `index.html` oder am Start der App etwas ändert, lässt
   `tests/test-update.mjs` (`test-mz-update`, `test-sd-update`) laufen und
   prüft nach dem Veröffentlichen mit einem Browser, der die vorige Fassung
   schon hat – ein frischer merkt nichts.
6. Prüfen: `sh tools/pruefung/tore.sh`, `npm run lint`, die betroffenen Tests;
   bei Änderungen an `js/app.js`, `js/store.js` oder `js/plan.js` die volle
   Suite.
7. Commit (deutsch, erste Zeile endet auf „(vNNN)“; der Haken in
   `.githooks/pre-commit` prüft Bau, Linter und alle Tore). Push auf `main`
   **und** `git push origin main:claude/workout-app-bodyweight-tabs-1lob1j` –
   von diesem Zweig baut GitHub Pages.
8. Live prüfen: `gh run list --repo Finanzdienste/Workout --workflow
   pages-build-deployment --limit 1` (fertig, richtiger Commit), oder `sw.js`
   von der Seite laden, wo das Netz es erlaubt.

## Tests
- Erst `npm ci` (eslint, playwright 1.56.1). Fehlt dessen Chromium:
  `npx playwright install chromium`.
- `node tests/lauf.mjs [teil…]`: Teil ist ein Teilstring des Dateinamens
  („test-nacharbeit“ trifft auch `test-nacharbeit-herkunft`). Ports 8099/8100.
- Die volle Suite dauert 45 bis 60 Minuten: im Hintergrund starten
  (`nohup node tests/lauf.mjs > log 2>&1 &`) und mit einer until-Schleife auf
  das Ende warten. Solange sie läuft, keine Datei ändern – der Testserver
  liefert die Arbeitskopie aus.
- Bekannt rot: `test-kalender-sync.mjs` mit genau 12 Prüfungen (Hintergrund
  des Service Workers in headless Chromium). In CI kippt gelegentlich eine
  einzelne Zeitprüfung dort oder in `test-tagesabschluss.mjs`. Alles andere
  muss grün sein.
- Prozesse nicht mit `pkill -f` beenden (trifft die eigene Shell), sondern
  `pgrep -f "^node tests/lauf.mjs"` und gezielt `kill`.
- Einseitige Übungen („je Bein“) haben zwei Haken je Satz – Tests tippen Sätze
  über `tests/saetze.mjs`.
- Frischer Zustand = neuer Browser-Kontext: Mitten in einer Einheit kam nach
  `localStorage.clear()` und Neuladen der alte Stand zurück – die App schreibt
  beim Verlassen noch einmal weg.
- Töne offline rendern (OfflineAudioContext, siehe `tests/test-sound.mjs`),
  nicht nur Knoten zählen – so wurde der stumme Ton von v250 gefunden.

## Tore (wie der CI-Job „Pläne und erzeugte Dateien“)
`tools/pruefung/tore.sh`: plan-pruefen, weg-nach-unten, geraete, wochen-cap,
plan-frisch, plan-buero, schichten, bewegung, versionspflicht, plan-vorher.
**plan-buero** (seit v297) hält die Verteilungen für „Büro + Zuhause"
(`tools/plan-buero/<plan>/<lage>.json`) gegen ihren Plan. Es schlägt an,
sobald sich ein Plan oder Anteile, Gerät, Bewegung oder `zuhause` in
`tools/exercise-meta.json` ändern – dann `pip install scipy` und
`sh tools/plan-buero.sh` (alle 20 Läufe, rund eine Stunde; `JOBS=3` geht),
danach `build-data.py` und `build-single.py`; vorher die ausgelieferten Lagen
nach `tools/plan-buero-vorher/` (Stand v300). Findet der Generator für eine
Lage nichts, schreibt das Skript `<lage>.fehlt` mit dem Grund. Hält die
bisherige Verteilung noch alles, behält man sie über
`plan-buero.py --uebernehmen <plan> <lage> <alte.json>` (seit v300 `bbp/4` und
`standard/3`), sonst `.fehlt` einchecken. Eine neue
Übung mit `nurErsatz: true` braucht zwei Einträge: `hingenommen` in
`tools/pruefung/plan-eingaben.json` (alle vier Pläne, mit Grund) und
`python3 tools/pruefung/plan-pruefen.py --schreiben` für
`tools/pruefung/befunde.json` – danach im Diff nur die erwarteten Zeilen.
Neue Module: Reihenfolge in `MODULES` von `tools/build-single.py`
(`schichten.py` prüft sie).

## Teile außerhalb des Repos
- **Google Kalender „Workout“**: `kalender/workout-kalender.gs` läuft als Apps
  Script in Tobis Google-Konto. Eine neue Fassung spielt er selbst ein (Code im
  Editor ersetzen, dann `einrichten` ausführen). Uhrzeit und Erinnerung kommen
  aus der App (*Mehr → Google Kalender automatisch*); was man im Kalender
  direkt ändert, gleicht das Skript stündlich wieder an.
- **Microsoft To Do**: dasselbe Skript; Tobis App-ID steht in `TODO_APP`
  (seit v251), verbunden über `todoVerbinden`.
- **Eine Aufgabe in Tobis To Do anlegen** (seit v284, wenn er darum bittet –
  „nicht in meinen Kalender sondern in meine to Do app"): Über den
  Google-Kalender-Connector `list_calendars`, den Kalender „An To Do" suchen,
  dort `create_event` mit dessen `calendarId` – Titel = Aufgabe, Beginn =
  fällig und Erinnerung (`allDay`: ohne Erinnerung), Beschreibung = Notiz als
  Text. Das Skript macht daraus eine Aufgabe in der Liste „Aufgaben" und
  löscht den Termin (sofort über einen Kalender-Auslöser, spätestens zur
  halben Stunde). Danach in der Beschreibung des Kalenders nachsehen:
  „Zuletzt übernommen: … – „Titel"". Gibt es den Kalender nicht, läuft noch
  der Code von vor v284, oder To Do ist getrennt. Nie in den Kalender
  „Workout" schreiben – den verwaltet das Skript.
- **Eine Aufgabe in Tobis To Do abhaken** (seit v292, wenn er darum bittet):
  im selben Kalender „An To Do" `create_event` mit dem Titel
  „✓ <genauer Titel der Aufgabe>" (ganztägig, heute). Das Skript hakt die
  offene Aufgabe dieses Namens ab (alle Listen außer „Workout"; nur wenn
  genau eine so heißt) und löscht den Termin. Danach in der Beschreibung des
  Kalenders nachsehen: „Zuletzt abgehakt: …" oder „Nicht abgehakt: … steht
  in To Do nicht offen / steht 2-mal offen". Fehlt in der Beschreibung der
  Satz „Ein Termin „✓ Titel" hakt stattdessen …", läuft noch der Code von
  vor v292 – dann entstünde eine Aufgabe „✓ …": nicht anlegen. Löschen kann
  das Skript nicht.
- **Sicherung**: verschlüsselt und automatisch (README „Sicherung“); in Tests
  nachgebildet durch `tests/sicherung-labor.mjs`.
- **Nachsehen, was das Skript getan hat**: Über den Google-Kalender-Connector
  (`list_calendars`, dann `list_events` auf „Workout“) – die Beschreibung des
  Kalenders nennt den letzten Abgleich, den Tag der Liste und die letzte
  Sendung der App, die Termine zeigen, ob verschoben wurde. Seit dem Code von
  v278 steht dort auch To Do („Microsoft To Do: angeglichen … Zuletzt etwas
  geändert: …“, oder der Grund, warum nicht); fehlt die Zeile, läuft noch der
  ältere Code. Der stündliche Lauf kommt bei Tobi zur halben Stunde; eine
  Zeit dazwischen ist eine Sendung der App (Web-App).

## Stand (1.1.2027)
- Workout v309: **Sitzendes Seitheben ebenso mit einer Scheibe je Hand.** Tobi
  am 1.1.: „Seitheben mach ich auch mit Scheiben, stell das auch ein".
- Davor v308: **Reverse Fly: je Hand eine Scheibe statt einer Hantel.**
  Tobi am 1.1.: „Hier hab ich immer nur eine hantelscheibe in der Hand … Dann
  könnte ich ja theoretisch auch 1,25 kg machen" – „Jo". Katalogfeld
  `handscheibe` (seit v309 auch am sitzenden Seitheben), `haeltScheibe()`/`geraetJetzt()` in
  `js/gewichte.js`; + und − über 1,25 → 2 → 2,5 → 4 → 5. README „Reverse Fly
  und Seitheben: je Hand eine Scheibe", Test `test-scheiben` 10.
- Davor v307: **Oben im Training kurze Namen unter dem Balken, Zurück und
  Weiter fest in den Ecken der Figur.** Tobi am 1.1.: „unter diesem Balken
  ganz kurz die jeweilige Übung"; „Zurück und weiter Button soll immer auf der
  gleichen Höhe sein". Jede Übung hat `kurz` (`bwKurz`) in
  `tools/exercise-meta.json`, `|` = Trennstelle; eine neue Übung braucht es.
  README „Oben im Training", Test `tests/test-fokus-kopf.mjs`.
- Davor v306, Mahlzeit v45, Schilddrüse v20: **Seite und Code immer aus
  derselben Fassung.** Bis dahin kam die Seite frisch vom Netz und der Code aus
  dem Zwischenspeicher; beim ersten Öffnen nach einem Update passte beides
  nicht immer zusammen (in Tutto am 30.12. eine tote Startseite). Tobi: „Jo"
  auf den Vorschlag, es in allen Apps zu beheben. README „Seite und Code aus
  einer Fassung", Tests `test-update`, `test-mz-update`, `test-sd-update`
  (gemeinsam: `tests/update-probe.mjs`, in Apps, Workout, Boxenstopp, Freizeit
  und Bauchbuch dieselbe Datei). Das Skript ganz oben in den drei `index.html`
  stehen lassen: Es fängt Handys mit alten Service Workern ab.
- Workout v305: **Beide Kurzhanteln: zwei verschiedene Stapel, gleich
  schwer.** Tobi am 30.12. (Bodenpresse 11,5 kg je Hand, + gesperrt, „zu
  leicht"): „Man kann doch die 5 kg Scheiben … auf die eine Seite und 2x2,5
  auf die andere Seite machen". `paarErreichbar()`, `halbiert()`,
  `gefaltet()`, `scheibenJe()` in `js/scheiben.js`; eine gemischte Belegung
  ist `{ seiten: [a, b] }`, keine Liste. Sein Vorrat (aus dem Bildschirmfoto
  geschlossen: 4× 1,25, 4× 2, 4× 2,5, 2× 5, 2× 10) geht damit auf 12,5 / 14 /
  16,5 / 20 … 26,5 kg je Hand. Startgewicht und Aufwärmsätze bleiben beim
  einfachen Aufbau. README „Beide Kurzhanteln: zwei verschiedene Stapel",
  Tests `test-scheiben` 1c/1e, `test-supersatz`.
- Davor v304: **Sliding Leg Curl: + führt zur einbeinigen Fassung.** Tobi
  am 30.12.: „Find sliding leg curl ziemlich leicht". Katalogfeld `leichter`
  an `einbeiniger-sliding-leg-curl` (nur für − und +, kein Tausch über die
  Anfängerstufe; `leichterVon()`/`schwererVon()` in `js/plan.js`). Kein Plan
  ändert sich ohne eigene Wahl. README „Sliding Leg Curl: + führt zur
  einbeinigen Fassung", Test `test-anfaenger` 9. Ob er + getippt hat und ihm
  die einbeinige reicht, ist offen.
- Davor v303: **Unterwegs mit Bändern, ohne Stange: Band-Rudern im Sitzen
  statt Rucksack.** Tobi am 27.12.: „Hab nicht sonen schweren Rucksack". Neue
  Ersatzübung `sitzendes-band-rudern` (10–20 je Arm, `nurErsatz`, Figur
  `rowsit`); der Rucksack kommt nur noch, wenn auch die Bänder fehlen. README
  „Unterwegs ohne Stange", Tests `test-vorrat` 5b2, `test-figur` 10c.
- **Offen (27.12.):** Zum Kreuzheben in Schrittstellung (v302): „Iwie fühl
  ich die Übung auch net so". Vorgeschlagen und noch nicht gebaut: die
  Beinbeuger-Brücke (Ferse auf Sofa/Stuhl, ein Bein, Knie nur leicht gebeugt,
  8–15 je Bein) – einbauen, wenn er sie hinten im Oberschenkel merkt. Nicht
  beantwortet: Bulgarian Split Squat statt der fersenerhöhten Kniebeuge ohne
  Hanteln („Irgendwie schockt das mit so vielen Wiederholungen nicht so",
  vorher Gesäß und 48 h prüfen); Pausentimer „gelöscht", wenn er die App
  verlässt – nicht nachzustellen (kurz weg, neu geladen, beendet), nur eine
  abgelaufene Pause verschwindet.
- Davor v302: **Ohne Hanteln Kreuzheben in Schrittstellung mit Band statt
  der Standwaage.** Tobi am 25.12.: „Hier Kipp ich immer um" (v301: Hand an
  die Wand), dann „Also ich kann mit der Übung iwie nichts anfangen". Nur die
  Bodyweight-Fassung von `rumaenisches-kreuzheben` (10–20 je Bein, Loop-Band,
  Figur `hingestep`), Anteile und Pläne unverändert; ohne Band springt
  `einbeiniges-kreuzheben` ein. Ob sie ihm liegt, ist offen. README „Ohne
  Hanteln: Kreuzheben in Schrittstellung", Tests `test-katalog`, `test-figur`.
- Davor v300: **Wadenheben mit gebeugtem Knie zu Hause; Sätze aus dem Büro
  stehen abgehakt da; Seitheben: Schultern locker.** Tobi: „einbeiniges
  Wadenheben mit gebeugtem Knie ist im Büro irgendwie komisch ohne Gewicht.
  Falls wirs nicht vernünftig hinbekommen lass es nach hause verschieben";
  „Die Sätze die ich im Büro schon gemacht hab, müssten doch eigentlich schon
  abgehakt sein hier" (`fremdePlaetze()` in `js/app.js`); „Bei den
  Schulterübungen merk ich immer schon ziemlich den Nacken". `zuhause: 'sitz'`,
  alle Lagen neu gerechnet (Cut weiter 2,0–2,05 Abende je Woche). Das
  gestreckte Wadenheben bleibt im Büro. **Neue Lagen → vorher die
  ausgelieferten nach `tools/plan-buero-vorher/<plan>.json`** (gepackt wie
  `lagen` in `js/data.js`, `stand` = eindeutiger Name): Eine angefangene Woche
  läuft unter ihnen zu Ende (`lageFassung()` in `js/lage.js`); Tobis Woche ab
  Einheit 25 ist am 23.12. unter v299 angefangen. README „Wadenheben mit
  gebeugtem Knie zu Hause", Tests `test-heimabende` 12/13, `test-buero` 10b,
  `test-katalog`. **Nacken erledigt
  (24.12.):** Er merkt ihn nur danach, „früher auch schon immer so", wächst
  dort schnell („stiernacken"), und es „stört mich nicht" – nichts ändern,
  *Verletzt* „Nackenverspannung" nicht anhaken (sperrte Seitheben,
  Schulterdrücken, Pike-Liegestütze, Crunches), außer bei echten Schmerzen.
- Davor v299: **Supersatz: die übrigen Sätze im Wechsel mit der nächsten
  Übung.** Tobi: „Die letzten beiden Sitzendes Band-Seitheben seitheben sätze
  könnte ich doch im Wechsel mit crunches machen" (Liegestütze 3 Sätze fertig,
  Seitheben 3 von 5). `naechsterWechsel()`, `leihbar()`, `leihtBei()` in
  `js/supersatz.js`; `superWeiter()`, `firstOpenExercise()`, `superRest()`,
  `zuletztDran()` in `js/app.js`. Ist in einer Gruppe nur noch eine Übung
  offen und war sie eben dran, kommt ein Satz der nächsten passenden Übung
  dazwischen; mit Hanteln nur, wenn höchstens eine der beiden einen Aufbau
  hat (dort ändert sich praktisch nichts). README „Die übrigen Sätze im
  Wechsel mit der nächsten Übung", Test `tests/test-supersatz.mjs` Abschnitt
  16. Am selben Vormittag gefragt und nur beantwortet: unterer Rücken bei
  Crunches (nur einrollen, steht unter „Wenn es wehtut"), Curls gestern und
  Liegestütze heute (kein Bizeps), Liegestütze und Seitheben im Wechsel
  (vordere gegen seitliche Schulter, Anteile 0,6/0,1 und 0,15/1,0).
- Davor v298: **Seitheben am Band: Schultern unten, sonst arbeitet der
  Nacken.** Tobi am 21.12.: „Ists normal dass ich Sitzendes
  Band-Seitheben größtenteils im Nacken merke?" – „ja mach". Nur Texte in
  `tools/exercise-meta.json`: `bwCue` beider Band-Fassungen (Schultern nach
  unten, am sitzenden nur so hoch, wie sie unten bleiben, bei Nacken Füße
  enger oder das leichtere Band), „Wenn du es im Nacken merkst" unter „Mehr
  zur Übung" am sitzenden, der Nacken-Hinweis nennt das Band. Kurz darauf:
  „ich bekomms iwie nicht hin die schultern unten zu lassen" – dafür an
  beiden der Absatz „Die Schultern bleiben nicht unten" (einarmig, freie
  Hand auf die Schulter; zur Seite schieben; Probe ohne Widerstand). Ob es
  bei ihm damit klappt, ist offen – sonst die Übung nach Hause, mit leichten
  Hanteln. Kein Plan ändert sich. README „Seitheben am Band", Test `tests/test-katalog.mjs`.
  Der 21.12. (Montag) ist in seinem Plan ein reiner Büro-Tag und der erste
  Tag unter v297; ob Kalender und To Do dafür leer blieben, ist noch nicht
  gesehen.
- Davor v297: **Büro + Zuhause: jede Woche so gelegt, dass wenig für abends
  bleibt.** Tobi: „Kann man nicht den ganzen Plan generell so umstellen dass
  möglichst viele Übungen im Büro machen Kann und die Übungen die nicht im
  Büro gehen möglichst aufs Wochenende schieben?" – „ja bau das so" – und auf
  die Frage, ob die App sich an die wandernden Wochentage anpassen soll:
  „Mach 1 aber wenn du irgendwie nen weg findest, es schlauer zu machen, mach
  es". Der Plan selbst bleibt; je Plan liegen fünf Verteilungen derselben
  Wochen bei (`lagen` in `js/data.js` aus `tools/plan-buero/`, gerechnet mit
  `WK_LAGE` in `tools/build-plan.py` hinter allem, was den Muskelaufbau
  trägt), und `js/lage.js` nimmt je noch nicht angefangener Woche die, die an
  den echten Terminen am besten liegt – gemessen in der Rangfolge 48 h,
  Termine je Gruppe, Abstand, stärkster Tag, dann Abende zu Hause, dann
  Heimübungen an Bürotagen; der Plan selbst ist immer Bewerber. `w.ex` jeder
  Planeinheit ist seitdem eine berechnete Eigenschaft. Eine angefangene Woche
  behält ihre Übungen (Vermerk `log[n].lage = { l, p, ex }`, nur mit „Büro +
  Zuhause"); fällt mittendrin ein Tag aus, tauschen die restlichen Einheiten
  als ganze. Ein Tag ganz im Büro hat auf dem Handy keinen Termin und keine
  Aufgabe mehr (`zuHause()` in `js/kalender.js`). Zahlen: im Cut 2,0–2,1
  statt 3 Abende je Woche in jeder Lage (im Takt Mo 2 Heimübungen, Mi 2, Fr 0,
  Sa 5), ein Abend geht ohne Abstriche nicht (Gesäß dreimal die Woche, nur zu
  Hause). README „Jede Woche so gelegt, dass wenig für abends bleibt", Tests
  `tests/test-heimabende.mjs`, Tor `tools/pruefung/plan-buero.py`. Kein neuer
  Code für Apps Script. Live seit 20.12., 22:47 (CI „Pläne und erzeugte
  Dateien" grün). Volle Suite: rot nur die 12 in `test-kalender-sync` und je
  Lauf eine andere Zeitprüfung in `test-tagesabschluss` (20, dann 5 –
  `hake()` wartet 120 ms, der Speicher schreibt nach 120 ms); direkt
  gestartet 218 grün, auf v296 und v297 nebeneinander. Die Wahl rechnet nur,
  wenn sich ihr Eingang ändert (`lageEingang()`); eine erste Fassung brauchte
  120 ms je abgehaktem Satz – nach einer Änderung an `js/lage.js` nachmessen
  (`lageBeimAnfang()` mit wechselnder Verschiebung, ohne gestellte Uhr:
  `page.clock.setFixedTime` hält auch `performance.now()` an). Nachgestellt
  für Tobis Lage (Mi/Fr/So/Mo, Feiertage): 23.12. und 30.12. abends je eine
  Übung statt zwei, 28.12. und 4.1. ganz Büro statt abends eine; die Woche ab
  6.1. bleibt beim Plan (der Wechsel der Verteilung kostete sonst Abstand).
  **Noch nicht gesehen:** eine echte Woche bei Tobi –
  seine laufende (Einheiten 21–24) ist vor v297 angefangen und bleibt beim
  Plan, die neue Verteilung gilt ab Einheit 25 (Mi 23.12.; am 25.12. und 1.1.
  ist Feiertag, das rechnet die App ein). Wer Tests mit `teilen: true`
  schreibt: Die Listen der Einheiten hängen dann an den Terminen – nicht an
  festen Übungen einer Nummer festmachen.
- **Waden bleiben im Büro (21.12., erledigt ohne Änderung):** Am 20.12.
  fragte Tobi zum einbeinigen Wadenheben im Büro-Workout: „Meint ich nicht
  das ist im Büro irgendwie scheiße?" (gesagt hatte er das über das
  Wadenheben mit gebeugtem Knie, v295). Am 21.12. im Büro auf einem 4 cm
  hohen Buch: „beim Wadenheben im Büro hab ich tatsächlich grad was gemerkt.
  Vllt können wir die Übung also doch bei der Arbeit lassen". Also nichts
  nach Hause verlegt. Mehr Höhe (6–8 cm, etwa ein Paket Kopierpapier unter
  dem Buch) wäre besser – ihm so gesagt, sonst hat er dort nichts zum
  Draufstellen.
- Davor v296: **Am Wochenende und am Feiertag kein „Im Büro starten"** –
  Tobi am Sonntag: „Heute ist Sonntag. Da brauch ich den „Büro" Button
  nicht". `bueroVorschau()` in `js/app.js` fragt `bueroTag()`.
  `tests/test-buero.mjs` Abschnitt 4. Live seit 20.12., 20:43. Am selben
  Abend trainierte er noch unter v295 und war über den kleinen Knopf im
  Büro-Workout gelandet.
- Davor v295: **Wadenheben mit gebeugtem Knie ohne Hanteln einbeinig**,
  auf der Stufe (im Büro ein Ordner), 10–20 je Bein, 2 s unten in der
  Dehnung; Figur `calfbent1`. Tobi: „ist iwie null anstrengend. Da merk ich
  iwie fast garnichts". Kein Plan ändert sich. README „Ohne Hanteln
  einbeinig, auf der Stufe", Test `tests/test-wade-sitzend.mjs` W5.
  Sonntag 20.12. 07:32 fragte er nach Ruhestörung – Sonntagsruhe, leise
  trainieren geht.
- Davor v294: **Arbeits-PC: Autostart statt geplanter Aufgabe** – die
  Aufgabe „WorkoutHaken" war am 17.12. weg („Das System kann die angegebene
  Datei nicht finden"), vermutlich räumt die Firma sie ab. Jetzt startet
  eine Verknüpfung im Autostart-Ordner `schleife.ps1` (alle 5 Minuten
  `haken.ps1` in eigenem Prozess, Mutex `WorkoutHakenSchleife`). README „Im
  Hintergrund über den Autostart". **Gesehen am 17.12.:** Tobis Block: „3 ok:
  laeuft alle 5 Minuten im Hintergrund …". **Noch nicht gesehen:** ob die
  Schleife einen Neustart übersteht (am nächsten Bürotag morgens steht die
  Aufgabe von selbst da, sonst `haken.log`).
- Davor v293: **Die Büro-Aufgabe im Arbeits-Outlook wandert auf heute**
  (nur `kalender/outlook-haken.ps1`): Mit der Mail von heute zieht eine
  offene „Büro-Workout"-Aufgabe von einem früheren Tag auf heute, statt dass
  eine zweite entsteht; „Workout erledigt" wird jetzt vor den Büro-Mails
  verarbeitet. Tobi (17.12.): „hab gestern zwar keins gemacht aber Datum
  müsste ja eigentlich auf heute springen oder?" Die Büro-Mail für 17.12.
  ging 06:49 hinaus („3 Übungen · 10 Sätze"), um ~8 Uhr stand in Outlook
  noch keine Aufgabe für heute. README „Die Aufgabe im Büro wandert auf
  heute", `kalender/outlook-nachbau.ps1` j. **Gesehen am 17.12.:** Block
  um 08:29 eingefügt: „1 auf heute verschoben, 1 Mail(s) dazu geloescht".
  `haken.log` hatte vorher keine Zeile vom 17.12. – die geplante Aufgabe hat
  die Mail von 06:49 bis 08:29 nicht genommen – die geplante Aufgabe war
  weg (v294). Am 16.12. 17:23 einmal
  `CO_E_SERVER_EXEC_FAILURE` (Outlook ging gerade zu).
- Davor v292: **Abhaken über „An To Do"** (oben „Eine Aufgabe in Tobis To
  Do abhaken"): `EINGANG_HAKEN`, `eingangAbhaken_()` in
  `kalender/workout-kalender.gs`; neuer Code für Apps Script, `FASSUNG`
  bleibt 2. Tobi: „Workout Arbeits to do testen können wir ja abhaken" – „ja
  mach". README „Der Assistent kann Aufgaben in To Do auch abhaken", Test
  Abschnitt 14 h. **Gesehen am 16.12.:** Code eingespielt (`einrichten`
  16:19, lief 280 s), erster echter Haken: „Zuletzt abgehakt: 16.12.2026
  16:27 – „Workout: Arbeits-To-Do testen"" (der Kalender-Auslöser feuerte
  um 16:21 zweimal, beide warteten auf die Sperre von `einrichten`; der Lauf
  `weiter` um 16:27 nahm es mit). **Offen:** In Tobis Ausführungen scheitert
  seit mindestens 15.12. jede Stunde um :40:51 ein `stuendlich` nach unter
  einer Sekunde, neben dem eigenen um :16/:30 – vermutlich ein zweites,
  altes Projekt. Fehlermeldung (16.12.): „TypeError: Cannot read properties
  of null (reading 'setDescription') at stuendlich(Code:18:34)" – Zeile 18
  ist im echten Skript Kommentar, also das alte Projekt der Probe (sein
  Kalender „Workout-Probe" ist weggeräumt, der Auslöser blieb). Tobi soll ihn
  unter script.google.com → Trigger (Fehlerquote 100 %) löschen.
- Davor v291: **Im Kalender „Workout" und in To Do (Handy) steht bei „Büro
  + Zuhause" nur, was zu Hause dran ist** (`zuHause()` in `js/kalender.js`,
  nur `kalenderTermine()`): vor dem Training an einem Bürotag der Heimteil,
  heute ab 16 Uhr ohne Training wieder die ganze Einheit, mitten im Büro der
  Heimteil, nach dem Büro alles außer dem dort Fertigen, „Heute zu Hause"
  zählt dazu, gleich zu Hause angefangen die ganze. Tobi: „aufm handy will
  ich nur die Workouts todos sehen die ich zuhause machen muss … hier
  sollten ja dann jetzt 3 Übungen stehen". Damit gilt „ein Eintrag je Tag
  mit der ganzen Einheit" (v279/v281 unten) nicht mehr. Kein neuer Code für
  Apps Script. README „Im Kalender und in To Do steht nur, was zu Hause
  dran ist", Tests `tests/test-kalender-vorschau.mjs` Abschnitt 8,
  `tests/test-buero.mjs`. **Gesehen am 16.12.:** Nach der Sendung um 16:18
  (v292) stehen im Kalender „Workout" Fr 18.12. „3 Übungen · 9 Sätze" und
  Mo 21.12. „2 Übungen · 6 Sätze" (Heimteil), Sa 19.12. die ganze Einheit,
  heute (nach 16 Uhr, nichts gemacht) die ganze. **Noch nicht gesehen:** ein
  Bürotag morgens im To-Do-Widget.
- Davor v290: **Die Aufgabe im Arbeits-Outlook zieht nach**, wenn sich das
  Büro-Workout von heute ändert (Tobi verlegte Band-Seitheben nach Hause: „Im
  ToDo steht aber noch „Drei Übungen""). Skript: `bueroMail_()` merkt sich
  `hash` und schickt bei anderem Text für heute noch eine Mail (offen, vor
  16 Uhr, nicht durch); Arbeits-PC: `haken.ps1` schreibt die offene Aufgabe
  von heute um, statt eine zweite anzulegen. **Zwei Dinge muss Tobi dafür
  tun:** neuen Code in Apps Script (einfügen, Kennwort und Arbeitsadresse
  übernehmen, `einrichten`, „Neue Version" bereitstellen) und den neuen
  PowerShell-Block am PC. README „Die Aufgabe im Büro zieht nach", Tests
  Abschnitt 15 k und `kalender/outlook-nachbau.ps1` h, i. **Gesehen am
  16.12.:** der PowerShell-Block am PC („1 ok", „Keine Mail vom Workout");
  `einrichten` um 14:48 mit dem Code von v290: „✓ Büro-Mail neu gesendet
  (geändert): „Büro-Workout · 2 Übungen · 7 Sätze"", die Arbeitsadresse „vom
  letzten Einrichten", und der Auslöser „todoEingang" für „An To Do" ließ
  sich diesmal anlegen. Danach hat Tobi „Neue Version" bereitgestellt („okay habs
  gemacht"; vorher lief die Web-App auf „Version 9", dem Code von v286).
  Um 14:51 stand in Outlook („Heute + offen") „Büro-Workout · 2 Übungen ·
  7 Sätze" als Aufgabe, drei Minuten nach der Mail (Bildschirmfoto).
  **Noch nicht gesehen:** dass eine Änderung aus der App sofort ankommt
  (über die Web-App) und dass die Aufgabe sich nach dem Training abhakt.
- Davor v289: **Kein Unterordner im Arbeits-Outlook mehr** – nur
  `kalender/outlook-haken.ps1` (die App und der Code in Google sind
  unverändert): Die beiden Regeln löschen die Mails („Gelöschte Elemente"),
  `haken.ps1` macht aus der Mail von heute eine echte Aufgabe (Ordner
  *Aufgaben*, höchstens eine je Tag), löscht die Mail endgültig und hakt die
  Aufgabe bei „Workout erledigt" ab; alte Mails löscht es nur. Tobi: „Will
  aber nicht wirklich nen Unterordner Workout haben". Was v285/v286 unten
  über Fähnchen und *Posteingang/Workout* sagen, gilt nicht mehr. Geprüft
  mit `kalender/outlook-nachbau.ps1` (Outlook aus Attrappen, PowerShell 7 –
  liegt in der Sitzung nicht vor: von
  github.com/PowerShell/PowerShell/releases laden, unter Linux
  `DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1`), README „Kein Unterordner".
  In Tobis Outlook gibt es seit dem 16.12. die Ansicht „Heute + offen"
  (per PowerShell gebaut: offen und fällig bis heute oder ohne Datum, dazu
  heute Erledigtes; Spalten Kästchen, Betreff, Fälligkeitsdatum).
  **Gesehen am 16.12.:** Tobis Einrichtung lief durch (1, 2, 3 und 5 „ok",
  die Regel „löschen" ließ sich speichern, der Unterordner ist weg; Schritt 4
  „0 Aufgabe(n) angelegt, 1 Mail(s) dazu geloescht" – die Aufgabe hatte der
  Lauf der geplanten Aufgabe kurz davor angelegt). **Noch nicht gesehen:**
  ob am nächsten Bürotag morgens die Aufgabe von selbst kommt und ob sie
  sich nach dem Training abhakt (`haken.log` dort).
- Davor v288: Verlangt das Gerät reduzierte Bewegung (Tobis Arbeits-PC:
  „Die Animationen bewegen sich am PC nicht"), steht die Figur weiter still,
  hat aber den Knopf *▶ Bewegung zeigen* / *⏸ Anhalten*; die Wahl bleibt auf
  dem Gerät (`workout.figur.bewegung`, nicht im Stand). `steht()`,
  `bewegungSetzen()` in `js/figure.js`, Test `tests/test-figur-bewegung.mjs`.
  **Gesehen am 16.12.:** Am Arbeits-PC erschien der Knopf, die Figur läuft
  („Okay hat geklappt, bewegt sich jetzt") – es lag an reduzierter Bewegung.
- Davor v287: **Abgleich zwischen Geräten.** Geräte mit demselben
  Sicherungsschlüssel teilen sich einen Stand (Handy + Browser bei der
  Arbeit). Verbinden: *Mehr → Daten → Zweites Gerät verbinden* gibt den Link
  `#verbinden=<Schlüssel>`, das zweite Gerät fragt mit Prüfzahl
  (`verbindenMit()` in `js/app.js`). Holen beim Start, beim Zurückkommen, bei
  „online" und jede Minute (`abgleichPruefen()`/`abgleichHolen()` in
  `js/sicherung.js`, kleine Frage `sicherung_stand` – am 16.12. über
  Supabase-MCP eingespielt, steht in `tools/sicherung.sql`): hier nichts von
  Hand geändert → Stand von dort ganz, sonst zusammenführen
  (`js/abgleich.js`, drei Stände mit der Basis `workout.abgleich.basis`),
  danach neu laden. „Nichts von Hand" = Fingerabdrücke in `rein` (zuletzt
  gesichert/geholt, plus was die App von selbst daraus macht:
  `abgleichFenster()`/`abgleichFensterZu()` um den Start, `abgleichAuto()` um
  jedes Nachziehen) – **einen solchen Stand schreibt die Sicherung auch
  nicht mehr**. Nie mitten im Training (`steht`). **Wer `DEFAULT_STATE` in
  `js/store.js` ein Feld gibt, zählt `STAND_STUFE` hoch** (sonst wird
  `tests/test-abgleich-kern.mjs` rot) – ein Gerät mit älterer App gleicht
  dann nicht ab, statt das Feld zu verlieren (`zuAlt`). Tests, die den Stand
  über `page.evaluate` ändern, brauchen nichts Besonderes mehr (kein Tipp
  nötig). README „Abgleich zwischen Geräten", Tests
  `tests/test-abgleich-kern.mjs`, `tests/test-abgleich.mjs` (Labor mit
  `lab.offline`, `lab.ohneStand`). **Gesehen am 16.12.:** Tobi hat Handy
  und Arbeits-PC über den Link verbunden („Okay hab verbunden, hat
  geklappt"). **Noch nicht gesehen:** ob Handy (installierte App, tagelang
  im Speicher) und PC sich im echten Betrieb sauber abwechseln.
- Davor v286: **Die Aufgabe im Arbeits-Outlook hakt sich von selbst ab.**
  Die App meldet `buero.durch` (heute trainiert, im Büro nichts mehr offen –
  `bueroDurch()` in `js/kalender-vorschau.js`), das Skript schickt daraufhin
  einmal „Workout erledigt · JJJJ-MM-TT" (`MAIL_ERLEDIGT`, ohne
  „Büro-Workout" im Betreff), und an Tobis Arbeits-PC hakt
  `kalender/outlook-haken.ps1` (geplante Aufgabe „WorkoutHaken", alle 5
  Minuten, nur bei offenem Outlook) alle offenen „Büro-Workout"-Mails bis zu
  diesem Tag ab und löscht die Meldung. Das PowerShell-Skript ist hier nur
  auf Syntax geprüft (kein Windows) – Fehlermeldungen von Tobi wie am 16.12.
  Schritt für Schritt abarbeiten; sein Protokoll liegt dort in
  `%LOCALAPPDATA%\WorkoutHaken\haken.log`. Im Repo steht für die Absender
  nur `<<ABSENDER>>` (eine Liste: Das Skript schickt von der Adresse seines
  Google-Kontos, bei Tobi die alice-dsl-Adresse, nicht sein Gmail – die
  erste echte Mail blieb am 16.12. deshalb ohne Fähnchen im Posteingang;
  Tobis Block dafür lief am 16.12. mit dreimal „ok": beide Regeln und
  `haken.ps1` kennen beide Adressen). README „Die Aufgabe im Arbeits-Outlook hakt sich
  von selbst ab", Tests Abschnitt 15 h–j und Abschnitt 8. Am 16.12. ging der
  Code (Apps Script mit eingetragener Arbeitsadresse, PowerShell mit
  Absender) per Mail an Tobis Arbeitsadresse; das Kennwort (`TOKEN`) muss er
  aus dem alten Code übernehmen – die Vorlage hat nur den Platzhalter.
  **Gesehen am 16.12.:** `einrichten` um 09:50 („✓ Büro-Workout als Mail
  …"; den Kalender-Auslöser für „An To Do" ließ Google nicht zu –
  Serverfehler, Aufgaben kommen mit der Stunde), die erste echte Büro-Mail
  um 09:53 gleich mit der Sendung der App (v286). Am Arbeits-PC läuft die
  geplante Aufgabe (`conhost`), der Probelauf fand nichts. Die Regel „Workout
  erledigt" scheiterte beim ersten Einfügen (Ordner aus der Pipeline) –
  behoben, Tobi hat den Block für die Regel einzeln bekommen. **Noch nicht
  gesehen:** dass sich nach einem Training die Aufgabe wirklich abhakt
  (`haken.log` dort; in der Kalender-Beschreibung „Erledigt gemeldet …").
  Eine Sendung an alten Skript-Code verliert das Feld `buero`, und die App
  schickt dieselbe Vorschau nicht noch einmal – nach einem Code-Tausch in
  der App die Kalender-Uhrzeit einmal verstellen und zurück.
- Davor v285: **Büro-Workout als Mail ins Arbeits-Outlook.** Die App
  schickt je Tag der Vorschau das Büro-Workout mit (Feld `buero`,
  `bueroText()` in `js/kalender-vorschau.js`, nur mit *Büro + Zuhause*), das
  Skript schickt es an Bürotagen mit dem ersten Lauf ab 6 Uhr an die
  Arbeitsadresse (`bueroMail_()`, `MailApp`; eine je Tag, nicht ab 16 Uhr,
  nicht wenn heute schon trainiert ist). In Tobis klassischem Outlook bei der
  Arbeit legt die Regel „Büro-Workout" (Absender sein Gmail + „Büro-Workout"
  im Betreff) sie in *Posteingang/Workout* und setzt ein Fähnchen für heute –
  so steht sie in seinem Arbeits-To-Do (am 16.12. mit einer Testmail
  gesehen). **Der Betreff muss mit „Büro-Workout" anfangen** (`BUERO_TITEL`,
  `MAIL_BETREFF`). Die Arbeitsadresse steht nur im Code in seinem
  Google-Konto (`const BUERO_MAIL = '';`, von `einrichten` in die
  Skript-Eigenschaften übernommen) – **nie ins Repo oder in Notizen**.
  Direkt ins Arbeits-To-Do geht nicht: Die Firma verlangt eine
  Administratorgenehmigung (am 16.12. mit Gerätecode gegen `/organizations`
  gesehen; die Microsoft-App nimmt seitdem auch Arbeitskonten,
  `signInAudience` `AzureADandPersonalMicrosoftAccount`). Nachsehen: Die
  Beschreibung des Kalenders „Workout" hat die Zeile „Büro-Mail: zuletzt
  gesendet …"; fehlt sie, ist die Adresse nicht eingerichtet oder es läuft
  älterer Code. `FASSUNG` bleibt 2. README „Das Büro-Workout als Mail ins
  Arbeits-Outlook", Tests `tests/test-kalender-gas.mjs` Abschnitt 15,
  `tests/test-kalender-vorschau.mjs` Abschnitt 8. **Noch nicht gesehen:**
  Tobi muss den Code einspielen, die Adresse eintragen und `einrichten`
  ausführen (neues Recht zum Mail-Senden); ob die echte Mail morgens kommt
  und die Regel greift, zeigt der erste Bürotag danach.
- Davor v284: **Posteingang „An To Do"** im Skript
  (`kalender/workout-kalender.gs`, `todoEingang()`): ein zweiter eigener
  Kalender; ein Termin dort wird zur Aufgabe in To Do (Standardliste
  „Aufgaben") und dann gelöscht – über einen Kalender-Auslöser und in jedem
  stündlichen Lauf. So legt der Assistent Aufgaben an (oben „Eine Aufgabe in
  Tobis To Do anlegen"). Tobi: „Wieso kannst du nichts anlegen? Dann lass
  dafür sorgen dass du das kannst". Nur an der App: die Vorlage für „Code
  kopieren"; `FASSUNG` bleibt 2. README „Aufgaben über den Kalender „An To
  Do"", Test `tests/test-kalender-gas.mjs` Abschnitt 14. **Noch nicht
  gesehen:** Tobi muss den Code einspielen und `einrichten` ausführen; ob
  der Kalender-Auslöser bei Google auf einem zweiten Kalender feuert, zeigt
  erst die erste echte Aufgabe (sonst kommt sie zur halben Stunde).
- Den Code von v284 (Posteingang „An To Do") hat Tobi am 16.12. nicht
  eingespielt („Ne ist egal") – er kommt mit dem Code von v285 mit.
- Davor v283: **Dead Bug** wieder hinter jedem Training bei „Haltung beim
  Stehen", 2 × 8 je Seite (`careDose`, zurück seit v270; mit einer
  Rückenbeschwerde gilt die volle Dosis 3 × 8), Block „Zum Schluss · Haltung
  beim Stehen". Tobi: „hab dass gefühl eigentlich null körperspannung zu
  haben" – der Plan rollt den Bauch nur ein. Keine 48 h nötig, weil nie bis
  zur Erschöpfung (README „Dead Bug wieder dahinter"). Test:
  `tests/test-injuries.mjs`.
- Davor v282: **Heute zu Hause** – an jeder Übung des Büro-Workouts
  *🏠 Heute zu Hause machen* (Fokusansicht unter den Hinweisen, Liste in der
  aufgeklappten Karte): nur für diese Einheit, abends im Rest mit Hanteln;
  `heimHeute` im Store (`{ n: { tag, ex } }`), gerechnet allein in
  `teilung()` (`verlegt`), `nachVerlegen()`/`verlegtKarte()` in `js/app.js`.
  Tobi hatte das Band vergessen: „Ist doch ultra ineffizient alles immer 1:1
  tauschen zu wollen. Hier würde es doch mehr sinn machen wenn ich die eine
  Übung dann einfach zuhause mach" – im Büro hat er keine Flaschen. Bewusst
  keine Geräteliste fürs Büro. Test: `tests/test-buero.mjs` Abschnitt 13.
- Davor v281: **Büro + Zuhause von selbst** – Montag bis Freitag (kein
  bundesweiter Feiertag) vor 16 Uhr steht eine noch nicht angefangene Einheit
  als Büro-Workout da, sonst ganz mit Hanteln; der andere Weg ist der kleine
  Knopf (`bueroTag()`, `BUERO_BIS` in `js/buero.js`, `bueroVorgabe()` in
  `js/plan.js`, `sicht()` in `js/app.js`). Das ist eine Ansicht: Im Protokoll
  steht nichts, bis gestartet oder in der Liste abgehakt wird. Nach dem Büro
  wechselt die Einheit von selbst auf „zu Hause", und die Startseite zeigt nur
  noch den Rest; jedes Workout zählt für sich (`teilFortschritt()`), der Tag
  über `progressOf()`. Kalender und To Do bleiben ein Eintrag je Tag. Tobi:
  „Find es sollte an Wochentagen schon voreingestellt sein und es sollten
  einfach zwei unabhängige Workouts sein." Tests mit Büro brauchen eine
  gestellte Uhr (`page.clock.setFixedTime`, `tests/test-buero.mjs`).
- v280: In der Fokusansicht stehen die Satz-Knöpfe direkt unter Gewicht und
  Scheibenzeile; Aufwärmen, „Statt …", Anfänger- und Haltungszeile darunter,
  die Figur nimmt nur den Rest (`tests/test-pause-knoepfe.mjs`). Reverse Snow
  Angel: „Daumen zur Decke, Handflächen nach außen" statt „Handrücken nach
  oben". Das Handtuch beim einbeinigen Sliding Leg Curl (rutschte Tobi vom
  Fuß): erledigt ohne Änderung – „Sliding leg curl hat heute gut
  funktioniert" (13.12.).
- Volle Suite am 13.12. (v280, v281): außer den 12 in `test-kalender-sync`
  kippten in `test-tagesabschluss` je Lauf andere einzelne Zeitprüfungen (4,
  5, 10) und einmal eine in `test-mz-einnahme`; allein gestartet waren beide
  grün (218 bzw. 41).
- Davor v279: **Büro + Zuhause** – dritte Wahl unter *Mehr → Womit
  trainierst du* (`teilen` im Store, nur mit Hanteln). Eine Einheit, zwei
  Orte: Startseite mit *▶︎ Im Büro* und *🏠 Alles zu Hause*; im Büro nur die
  Übungen, die ohne Hanteln gut gehen (Liegestütze, Band, Waden, Bauch –
  `js/buero.js`, je Übung verlegbar, `bueroWahl`), in der Bodyweight-Fassung;
  der letzte Satz dort beendet den Büro-Teil, nicht den Tag
  (`bueroTeilEnde()`); zu Hause der Rest mit Hanteln (`heimWeiter()`). Die
  Einheit trägt `teil: true`, ihr Modus sagt den Ort (`bw` Büro, `db`
  Zuhause); angezeigt wird über `einheitSicht()`, gezählt über `teilung()`
  (beide `js/plan.js`) – `workoutByNo()`, `exOf()`, `exBasis()` bleiben die
  ganze Einheit. Tobi: „Kann mans nicht so machen dass ich die Übungen bei
  denen es Sinn macht immer im Büro mach und die anderen zuhause?" Er hat ein
  Einzelbüro mit Teppich, nimmt die Bänder mit, die Stange hängt zu Hause.
  Bewusst ohne Wochentags-Regel (README „Büro + Zuhause"). Test:
  `tests/test-buero.mjs`. Kein neuer Code für Apps Script.
- Davor v278: Im Skript läuft To Do vor dem Kalender (`todoZuerst_()` in
  `kalender/workout-kalender.gs`) – bei jeder Sendung, stündlich, beim
  Abschalten. Tobi: „Hab heute Workout abgeschlossen. Müsste dann nicht nicht
  Instant das todo abgehakt werden?“ (5.12., gesendet 09:31, Kalender 09:32
  fertig, To Do offen). Vorher kam To Do nach dem Kalender, der bei jeder
  Sendung erst das Jahr liest, ohne Uhr. Antwortet Microsoft beim Senden
  nicht, kommt „weiter“ nach Minuten statt der nächsten Stunde. Die Ursache
  vom 5.12. ist nicht bewiesen (README „To Do zuerst“) – die neue Zeile in
  der Kalender-Beschreibung zeigt es beim nächsten Mal. Tobi hat den Code
  am 5.12. eingespielt: Seit dem stündlichen Lauf von 18:30 steht „Microsoft
  To Do: angeglichen …“ in der Beschreibung (der gespeicherte Code ist der
  neue). Abends schrieb er „Hab bereit gestellt“ – **noch nicht gesehen:**
  Die Web-App zeigt sich erst mit der nächsten Sendung der App (die letzte
  war 17:48, vor dem Einspielen); dann muss die To-Do-Zeile die Minute der
  Sendung tragen. Test:
  `tests/test-kalender-gas.mjs` Abschnitt 13 (v278), `FASSUNG` bleibt 2.
- Davor v277: Bei der Scheibe auf Brust oder Hüfte steht unter dem Gewicht,
  welche Scheiben aufeinanderkommen – „Zwei Scheiben aufeinander: 2 + 1,25 kg"
  (`stapel()` in `js/gewichte.js`, `stapelZeile()` in `js/app.js`), in der
  Übersicht und in der Fokusansicht, im Supersatz mit der Belegung der
  Rüstzeile. Tobi: „Ich hab keine 3,25 kg Scheibe" (Gewichtete Crunches).
  Aufeinandergelegt bleibt es (sonst 2,5 → 5 kg). Test:
  `tests/test-scheiben.mjs` Abschnitt 9.
- Davor v276: Im Supersatz sagt die Rüstzeile, warum eine Übung anders
  belegt ist als allein – „… – die 10er stecken an der Kurzhantel (Goblet
  Squat)" (`woSieStecken()` in `js/gewichte.js`). Tobi: „Wieso nicht 10 kg
  plus 2 je Seite?" (Goblet Squat ↔ Langhantelrudern, beide Aufbauten bleiben
  stehen). Sliding Leg Curl: zuerst Socken auf glattem Boden, das Handtuch als
  zweiter Weg, Absatz „Untergrund" (Tobi verlor auf der Matte das Handtuch).
  Die Seitenpause bleibt halb (Tobi: „entscheide du wie es Sinn macht";
  README „Je Bein: zwei Haken, zwei Pausen"). Tests: `test-supersatz.mjs`
  Abschnitt 15, `test-katalog.mjs`.
- Davor v275: In der Fokusansicht stehen die Satz-Knöpfe auch auf dem Handy
  ganz über der Leiste – `.fo` zieht den Rand der Statusleiste
  (`safe-area-inset-top`/`-bottom`) ab, den die App auf dem Startbildschirm
  belegt. Tobi: „Die Sätze zum abhaken sollen direkt zu sehen sein wenn man
  nach ganz oben scrollt“. Nachgestellt in `tests/test-pause-knoepfe.mjs`
  über CDP (`Emulation.setSafeAreaInsetsOverride`) – ohne Rand sieht man den
  Fehler im Test nicht.
- Workout v274: *Meine Apps* unter `apps/` – je App Ampel, 14 Tage und wer
  (Tobi über das Widget, Uwe, Freizeit-Leute, Konten von Frag mal); Body
  Check misst mit Absicht nichts, Boxenstopp ist blind für Amy und Marielle.
  Supabase: `apps_uebersicht`, `apps_tag` mit Triggern auf `nutzung`,
  `sd_geraete`, `freizeit_person`, `freizeit_bock` (eingespielt am 25.11.).
  Gefunden: Die Worker von Frag mal (Amy) und Body Check (Bauchbuch) löschten
  beim Aktivieren alle fremden Vorräte im Ursprung – beide behoben (Body Check
  am 30.12. mit v44), Saga ebenso (Version 9, 31.12.). Meine Apps a2: Tobi hatte das Passwort der Übersichten vergessen –
  am 25.11. neu gesetzt, in `admin_liste()` steht nur noch die Prüfsumme
  (README „Passwort vergessen“). Das Passwort nie ins Repo oder in Notizen.
  Meine Apps a3: bei Body Check das Tagebuch, das Amy nach „Ja, teilen“ teilt
  (`bodycheck_lesen(pass)`, gebaut im Repo Bauchbuch, Fassung 31/32) –
  zugeklappt, nach Tagen (`apps/js/tagebuch.js`); Namen der Kennungen aus
  `node tools/bodycheck-woerter.mjs <Bauchbuch>`. Am 25.11. noch 0 Zeilen.
  Meine Apps a4 (26.11.): „Werte von Uwe“ in der Karte Mahlzeit – Gewicht,
  Blutzucker, HbA1c, Schlaf, Schritte nach Tagen, nicht bewertet
  (`mahlzeit_lesen(pass)`, `apps/js/werte.js`). Meine Apps a5 / Mahlzeit
  v14 (26.11.): auch Uwes Essen – Mahlzeit fragt ihn einmal „Darf Tobi auch
  sehen, was du isst?“ (`stand.essenTeilen`), erst nach „Ja“ →
  `mahlzeit_essen_melden` → `mahlzeit_essen` (`mahlzeit/supabase/essen.sql`);
  „nein“ löscht bei Tobi. Test `tests/test-mz-essen.mjs`.
  Meine Apps a6 (26.11.): umgezogen ins Repo `Finanzdienste/Apps`
  (https://finanzdienste.github.io/Apps/), damit Tobi sie als eigene App
  installieren kann – Tobi: „als App auf mein Handy downloaden aber nicht
  aufm startbildschirm haben“. Weitere Arbeit an der Übersicht dort.
  Meine Apps a7 (26.11.): Boxenstopp ist nicht mehr blind für Amy und
  Marielle – Boxenstopp v100 schickt von Tobis Handy aus dem Dashboard die
  Zahl der Änderungen je Person und Tag (`boxenstopp_aktiv`, README im Repo
  Apps „Boxenstopp: Amy und Marielle“).
- Davor v273: *Was da ist* sagt zuerst, ob jedes Training alle
  Muskelgruppen seiner Hantel-Fassung trifft (`vorratDeckung()`), statt
  „Eins zu eins getauscht“ – Tobi: „Hauptsache jedes Training hat die
  gleichen muskelgruppen wie das Hantel equivalent“. Wache in
  `tests/test-vorrat.mjs`: alle vier Pläne, mit/ohne Bänder und Stange,
  keine Lücke (README „Jedes Training alle Muskelgruppen“).
- Davor v272: Die Knöpfe *Bodyweight*/*Hanteln* in *Mehr → Was da ist*
  stellen das Training um wie *Womit trainierst du* (vorher nur die
  Geräteliste) – Tobi: „Hab auf bodyweight umgestellt aber trotzdem steht das
  heutige Workout auf Hanteln?“. Mit Hanteln stehen Bänder und Stange mit in
  der Liste (README „„Was da ist“ stellt mit um“).
- Davor v271: Die laufende Nummer steht nirgends mehr – Tobi: „Die Workout
  Nummer ist mir in to Do und Kalender und in meiner App übrigens komplett
  egal“. Kopf nur „Heute“, eine Einheit heißt nach ihrem Tag
  (`einheitTag()`: „das Workout von heute“, „vom Samstag“), Kalender/To Do/ICS
  „Workout · 5 Übungen · 15 Sätze“; intern bleibt die Nummer, in der Ansicht
  `data-n` für die Tests (README „Der Tag statt der Nummer“). Kein neuer Code
  für Apps Script.
- Zwei Sitzungen arbeiteten am 19.11. zugleich an Workout (diese und
  „Schmerzen beim Stehen mit Adidas Multi X“, v266–v270): vor dem Push
  `git fetch` und die nächste freie Versionsnummer nehmen.
- Davor v270: Haltung und Plattfuß ohne Zusatzübung – stattdessen eine Zeile
  in den betroffenen Übungen (`formCue`, `formZeile()`); kein Block „Zum
  Schluss“ mehr für die beiden. Tobi: „wir wollens voll integrieren“.
- Davor v269: Die Zusatzübung „Kurzer Fuß“ heißt „Fußgewölbe anheben“ – Tobi
  las den Fachnamen als Diagnose (Schlüssel `kurzerFuss` bleibt).
- Davor v268: Was ein Termin (Padel) herausnimmt, steht nicht mehr unter den
  Beschwerden (Trainingskarte, *Verletzt*, Kostentabelle) – fiel auf, weil
  Haltung und Plattfuß dauerhaft angehakt sind. Auswahl gegen die Studienlage
  geprüft und gelassen (README „Nachgeprüft“).
- Davor v267: Haltung und Plattfuß nur noch mit dem, was der Plan nicht
  abdeckt – Kinn zurückziehen und Kurzer Fuß, je 2 × 10 (`careDose`), rund 4
  Minuten je Training; die Tabelle „Was das pro Woche kostet“ zählt nur noch,
  was die Beschwerden ändern (`weeklyImpact()` aus `injuryNotes()`).
- Davor v266: unter *Verletzt* „Haltung beim Stehen“ und „Plattfuß /
  Fersen beim Stehen“ – sperren nichts, die Pläne bleiben bitgleich, nur die
  Zusatzübungen hängen hinter jedem Training (neu: „Kurzer Fuß“; README
  „Haltung und Plattfuß“). Tobi wollte ausdrücklich keinen eigenen Modus.
- Davor v265: `js/bildschirmzeit.js` in der neuen Fassung der Quelle – sie
  kennt die Bewerbungszentrale als vierte Web-App (Widget-App Release v15);
  für Workout ändert sich nichts.
- Davor v264: `sw.js` lässt `/mahlzeit` in Ruhe; daneben die neue App
  Mahlzeit v1 unter https://finanzdienste.github.io/Workout/mahlzeit/ (README
  „Mahlzeit im Unterordner“). Mahlzeit v2: Anleitung zum Startbildschirm je
  Handy (iPhone nach Safari-Fassung, mit Symbolen) und die Hafer-Frage
  (verteilt oder am Stück) stellt die App dem Kollegen selbst. Mahlzeit v3:
  Strichcode (Open Food Facts) und KI für Rezepte/Fotos über die
  Supabase-Funktion `mahlzeit-ki` (Code in `mahlzeit/supabase/functions/`,
  ausgeliefert per Supabase-MCP; Freischalt-Codes in `mahlzeit_zugang`, der
  Kollege heißt Uwe). Am 17.11. war das Anthropic-Guthaben leer – auch für
  „Frag mal“. Mahlzeit v4: Reiter „Sport“ (Beweglichkeit täglich,
  Kraft 2–3× mit Uwes Hanteln, Schwungstäben, Schwingstab, Wackelkissen,
  Heimtrainer; `js/sport.js`). Mahlzeit v5: Strichfiguren je Übung
  (`js/figuren.js`). Mahlzeit v6: Lebenszeichen (nur Zahlen) in
  `mahlzeit_nutzung` – fragt Tobi, ob Uwe die App nutzt: die Abfrage steht in
  `mahlzeit/README.md` „Lebenszeichen an Tobi“. Mahlzeit v7: Eiweiß mitgezählt,
  Bereich „Rezepte & Meal Prep“ (Uwes Overnight Oats und Gerichte), Studio-Tag
  mit Maschinen. Uwe: Bürojob, Studio 1×/Woche. Mahlzeit v8:
  KI ausgeblendet (`KI_AN = false` in `mahlzeit/js/ki.js`), solange Tobi
  kein Anthropic-Guthaben hat – Uwe testet die App seit dem 19.11. Mahlzeit v9:
  Schlaf und Schritte unter *Werte* zum Abtippen von der Uhr – Uwe hat ein
  iPhone, an Apple Health kommt nur eine echte App (Mac + Entwicklerkonto
  fehlen). Mahlzeit v10: Uwe ist einverstanden, dass Tobi seine Werte sieht –
  Kurzbefehl „Mahlzeit Uhr“ (richtet Tobi auf Uwes iPhone ein, Anleitung in
  der App) → Supabase-Funktion `mahlzeit-uhr` → `mahlzeit_uhr`; Abfrage in
  `mahlzeit/README.md` „Die Uhr schickt Schlaf und Schritte selbst“. Mahlzeit v11: `mahlzeit-ki` fragt Gemini (kostenlos) vor
  Claude, „Im Internet nachsehen“ über Tavily; die App blendet die KI ein,
  sobald die Funktion per GET „ki: true“ meldet. Seit dem 21.11. sind
  `GEMINI_API_KEY` und `TAVILY_API_KEY` in Supabase eingetragen, und beides
  ist live geprüft. Gemini ist oft überlastet, deshalb geht es reihum durch
  die Modelle, mit `thinking_level: "low"`. Mahlzeit v12: Ohne Code steht „Bitte Tobi, dir den
  Freischalt-Code zu schicken“, mit Knöpfen zum Bitten und Einfügen (Uwe soll
  so wenig wie möglich tun). `mahlzeit_ki` hat jetzt `grund`, `versuche` und
  `ms`; die Abfrage steht in `mahlzeit/README.md` (v12). Mahlzeit v13: Uwes Werte
  (Gewicht, Blutzucker, HbA1c, Schlaf, Schritte, 60 Tage) gehen an Tobi, in
  `mahlzeit_werte` über die Datenbankfunktion `mahlzeit_werte_melden`. Welches
  Gerät Uwe ist, steht in der Tabelle `mahlzeit_name`; die Abfrage steht in `mahlzeit/README.md` (v13). Mahlzeit v15:
  Testbrowser melden nichts mehr (`echtesGeraet()`, nur GitHub Pages ohne
  `navigator.webdriver`). Die Geräte o0ty, n4zs, rlo3 und l5yl in
  `mahlzeit_nutzung` waren Testläufe; 37q1 und 9ifv sind vermutlich Tobi. Mahlzeit v16:
  „📋 Ernährungsprotokoll“ (Heute und Mehr): 7/14/30 Tage, Teilen als Text,
  Drucken/PDF – Uwes Wunsch für die Ernährungsberatung (27.11.). Mahlzeit v17:
  „↻ Morgens wie gestern“ auf Heute (eine Tageszeit vom letzten Tag mit einem
  Tipp). Mahlzeit v18: Erinnerung am Abend per Web-Push (`js/erinnerung.js`,
  Edge Function `mahlzeit-erinnerung` mit `webpush.js` als Kopie aus Freizeit,
  `mahlzeit/supabase/erinnerung.sql`, pg_cron alle 15 Minuten). Auf einem
  echten Handy am 27.11. noch nicht gesehen – „Probe schicken“ unter *Mehr*. Mahlzeit v19
  (27.11.): Das Repo ist öffentlich – Uwes Alter, Gewicht, Größe und die
  Kennung seines Handys standen hier und sind heraus (in der alten
  Git-Historie noch lesbar). **Keine Kennung eines echten Handys und keine
  Angaben zu Uwes Körper ins Repo oder in Notizen** (im Chat ja, wenn Tobi
  fragt – 3.12.: „doch das können wir ruhig machen“) –
  `tests/test-mz-kennung.mjs` wacht darüber. Jedes Handy mit alter Kennung
  wechselt beim nächsten Öffnen von selbst auf eine neue
  (`mahlzeit_geraet_wechseln`, `mahlzeit/supabase/geraet.sql`); wer Uwe ist,
  sagt `select geraet from mahlzeit_name where name = 'Uwe'`. In
  `Finanzdienste/Apps` fragen `apps_wer` und `mahlzeit_lesen` in
  `tools/apps-uebersicht.sql` seit dem 27.11. auch dort `mahlzeit_name` –
  Datei und Datenbank stimmen überein, ein Test dort wacht, dass keine
  Kennung zurückkommt. Uwes Handy hat am 27.11. um
  18:55 gewechselt (`mahlzeit_wechsel.fertig`), Werte und Name sind
  mitgezogen; die Datenbank steht so wie in `geraet.sql`. Mahlzeit v20
  (1.12.): Blutdruck unter *Werte* (Art `druck`, `wert`/`dia`/`puls`),
  Medikamente mit Arzt und Vorrat (`stand.medis`, `stand.aerzte`,
  `mediStand` in `js/rechnen.js`): eine Woche vor dem Leerwerden „Neues
  Rezept holen“ auf *Heute*, dazu eine Mitteilung werktags morgens
  (`mahlzeit_rezept`, `supabase/rezept.sql`, `rezeptFaellig` in `lauf.js`) –
  an den Server geht nur ein Datum. Medikamente und Ärzte gehen nicht an
  Tobi. Test `tests/test-mz-medis.mjs`. Mahlzeit v21 / Meine Apps a8
  (1.12.): Der Blutdruck geht wie die anderen Werte an Tobi und steht unter
  „Werte von Uwe“ – `mahlzeit_werte` hat `dia`, `puls` und die Art `druck`
  (`mahlzeit/supabase/werte.sql`). Eine neue Art erst in `TOBI_ARTEN`
  eintragen, wenn die Tabelle sie kennt. Das Repo `Finanzdienste/Apps` lässt
  sich mit `add_repo` (push) in die Sitzung holen – so ist a8 entstanden. Mahlzeit v22:
  In der Uhr-Anleitung heißt die Aktion „Health-Messungen suchen“ (nicht
  „Health-Samples“) – die anderen Namen sind weiter nicht auf einem iPhone
  geprüft. Mahlzeit v23: Die App fragt beim Zurückholen selbst nach einer
  neuen Fassung – das iPhone hielt sie im Speicher, Uwe blieb auf v19. Mahlzeit v24
  (2.12.): Die Uhr ist verbunden – Kurzbefehl „Mahlzeit Uhr“ auf Uwes iPhone,
  Automationen 09:30 und 21:30, erster Lauf um 10:03 mit drei Tagen Schlaf
  und Schritte (`mahlzeit_uhr`). Die Anleitung in der App hat die echten
  Namen von Uwes iPhone (README v24), inkl. „Teilen großer Datenmengen
  erlauben“. Am 2.12. auch ein neuer KI-Freischalt-Code für Uwe
  (`mahlzeit_zugang`, Name „Uwe (2.12.)“; der Code steht nur im Chat). In
  den Schritten zählt der Kurzbefehl iPhone und Uhr doppelt („Gruppieren nach
  Tag“) – Tobi soll den Filter „Quelle ist <Uhr-App>“ setzen. Mahlzeit v25:
  *Werte* mit Reitern (eine Karte statt sieben untereinander), Tests öffnen
  sie mit `werteReiter(page, …)` aus `tests/mz-hilfe.mjs`. Mahlzeit v27:
  *Mehr → Uhr* hat „Jetzt nachsehen“; die Meldung sagt, wenn der letzte Lauf
  keinen Schlaf hatte (Server `letzter`, `mahlzeit-uhr` v4), und dass Uwes
  eigene Einträge stehen bleiben. Am 2.12. ab 10:44 kam vom Kurzbefehl kein
  Schlaf mehr – Tobi hat es behoben („Gut hat geklappt“). Mahlzeit v28:
  Einnahme zur Uhrzeit wie in Uwes Medikamenten-App – Uhrzeiten je
  Medikament (`zeiten`), Blutdruck-Uhrzeit (`druckUhr`), „💊 Heute
  einnehmen“ zum Abhaken (`genommen`), Mitteilung zur Uhrzeit und eine
  Nachfrage nach 60 Minuten (`einnahmeFaellig` in `lauf.js`, Spalten in
  `mahlzeit_rezept`, Anstoß alle 5 Minuten). An den Server nur Uhrzeit und
  Anzahl, keine Namen. Uwes Medikamente nie ins Repo oder in Tests. Die
  erste echte Mitteilung (Probe) kam am 2.12. auf Uwes iPhone an. Mahlzeit v29:
  Zucker als Nährstoff (`zu` je Eintrag, `ZUCKER` in `js/lebensmittel.js`,
  Strichcode `sugars_100g`, KI `gesamt_zucker`/`zucker_100g` – `mahlzeit-ki`
  v11), Tagesziel `stand.zuckerZiel` (ohne Angabe 50 g, 0 = keins). Mahlzeit v30:
  „🍱 Vorkochen“ – die 50 Rezepte aus Boxenstopp (`js/vorkochen-daten.js`
  aus `node mahlzeit/tools/boxenstopp-rezepte.mjs <Boxenstopp-Ordner>`,
  Zucker geschätzt), nach Uwes kcal- und Zuckerziel sortiert, drei Ideen auf
  *Heute*, Bilder von `/Boxenstopp/bilder/rezepte/` im Vorrat
  `mahlzeit-bilder`. 3.12.: Der Kurzbefehl startet beim Öffnen von
  WhatsApp (Zeit-Automationen liefen bei gesperrtem iPhone nicht);
  `mahlzeit-uhr` v5 zählt Schlaf vor Mitternacht zur Nacht (`nachtTag()`); v6: die älteste,
  angeschnittene Nacht eines Laufs senkt keinen gespeicherten Wert mehr. Mahlzeit v31 (5.12.):
  Reiter „🛒 Einkauf“ wie in Boxenstopp (`js/einkauf.js`, `stand.einkauf`) –
  eintippen mit Abteilung, Vorkochen-Rezepte mit einem Tipp drauf (addiert,
  ohne Vorrat), abhaken, verschieben, teilen; nur auf dem Handy. Mahlzeit v32 (7.12.):
  Fenster „🤔 Da fehlt wohl etwas“ beim Öffnen, wenn das Eingetragene nach
  der Waage nicht stimmen kann (`luecke()` in `js/rechnen.js`, vorsichtig
  gerechnet, höchstens alle 14 Tage, „Nicht mehr zeigen“) – Tobis Wunsch,
  Ausnahme von „keine Bewertung“. Test `tests/test-mz-luecke.mjs`.
  Mahlzeit v33 (10.12.): „🍎 5 am Tag“ auf *Heute* (Punkte, ⭐ je Tag,
  Serie, Obst/Gemüse mit einem Tipp) und einmal die Woche „📊 Deine Woche“
  mit Gutem und bis zu drei Tipps (`js/wochenblick.js`) – Tobi wollte ein
  Analyse-Fenster und Belohnung. Test `tests/test-mz-wochenblick.mjs`.
  Mahlzeit v34 (12.12.): „💡 Vorschlag für heute“ – morgens Tobis Bowl aus
  Boxenstopp (`tobi_bowl`, Zutaten für 7 Tage auf die Einkaufsliste),
  mittags zwei Hähnchen-Gemüse-Rezepte aus Vorkochen (`VK.MITTAG`). Test
  `tests/test-mz-vorschlag.mjs`.
  Mahlzeit v35 / Meine Apps a9 (13.12.): „💶 Ein Angebot von Tobi“ – Fenster
  mit Ja/Nein: 200 € Einsatz, 10 € zurück je Tag mit 5 Portionen Obst/Gemüse
  und 10.000 Schritten, 28 Tage ab dem Tag nach „Ja“ (`js/wette.js`). An
  Tobi nur Antwort, Tage und Betrag (`mahlzeit_wette`,
  `mahlzeit/supabase/wette.sql`), in *Meine Apps* die Zeile „💶 Wette mit
  Uwe“. Test `tests/test-mz-wette.mjs`.
  Mahlzeit v36 (14.12.): Fett und Ballaststoffe als Nährstoffe wie Zucker
  (`fe`/`ba` je Eintrag, `FETT`/`BALLAST` in `js/lebensmittel.js`,
  Vorkochen-Ballaststoffe aus `BALLAST100` im Generator, Strichcode
  `fat_100g`/`fiber_100g`, `mahlzeit-ki` v12), ohne Tagesziel. Test
  `tests/test-mz-fett-ballast.mjs`.
  Mahlzeit v37 (14.12.): Vorrat „🏠 Zu Hause“ im Reiter *Einkauf* –
  eintippen, Zutaten antippen, Strichcode (Name von Open Food Facts, ohne
  Netz kommt er nach), „Haltbar bis“, „🏠 Gekauftes in den Vorrat“; dazu
  Rezepte aus Vorkochen nach dem, was da ist und bald abläuft, „Fehlendes
  auf die Einkaufsliste“, auf *Heute* „⏰ Bald aufbrauchen“ (`js/vorrat.js`,
  `stand.vorrat`). Test `tests/test-mz-vorrat.mjs`.
  Mahlzeit v38 (14.12.): „✨ Mit der KI: Rezepte aus allem, was da ist“ im Vorrat – drei
  KI-Rezepte aus dem, was da ist (`mahlzeit-ki` v13, Art `kochen`; ohne Netz
  vorgemerkt), und „📝 Aufgabe der Woche“ auf *Heute*: Uwes Hausaufgaben aus
  der Ernährungsberatung (Mail vom 14.12., je Woche eine, `js/aufgaben.js`).
  Tests `tests/test-mz-vorrat-ki.mjs`, `tests/test-mz-aufgaben.mjs`.
  Mahlzeit v39 (14.12.): „🧭 Neu in deiner App“ beim Öffnen – zuerst die
  Rückfrage der Beratung (Portion des Ingwershots, legt ihn unter „Eigene“
  an, Antwort zum Teilen), dann sechs Schritte durch das Neue mit „Zeig mir
  das“; danach Tobis Angebot (`js/fuehrung.js`). Tests schalten die Führung
  über `oeffne()` aus (`fuehrung: true` an). Test `tests/test-mz-fuehrung.mjs`.
  Mahlzeit v40 (14.12.): Hausaufgaben begleiten – Portion je Mahlzeit
  einschätzen, eigene Baukästen, Uhrzeit je Eintrag (`uhr`, gesetzt in
  `aendern()`) mit Abständen, Notiz je Aufgabe, „📋 Für den nächsten
  Termin“ als Text zum Teilen (`stand.aufgaben`, `js/aufgaben.js`). Uwe isst
  laut Tobi erst auf, was zu Hause ist. Test `tests/test-mz-aufgaben.mjs`.
  Mahlzeit v41 (14.12.): Ernährungsprotokoll als echtes PDF („📄 Als PDF
  schicken“) – Überblick mit Kacheln und Grafiken, dann Tag für Tag als
  Tabelle, unten „erstellt mit der App Mahlzeit“ (nur der Name, keine
  Kontaktdaten). Eigener PDF-Schreiber ohne Bibliothek (`js/pdf.js`,
  `js/bericht.js`, `js/bericht-pdf.js`). Tobi: „so geisteskrank geil
  aufbereiten dass sie von selbst hellhörig wird“ (Uwes Beraterin). Keine
  Werbe-Mails an Fremde (§ 7 UWG). Test `tests/test-mz-bericht.mjs`.
  Mahlzeit v43 (14.12.): Der Name im Protokoll kommt einmal vom Server
  (`mahlzeit_name.voller_name` über `mahlzeit_name_holen`,
  `mahlzeit/supabase/name.sql`) – für Uwe ist er gesetzt. **Uwes Nachname
  nie ins Repo oder in Notizen**, nur in die Datenbank. Test
  `tests/test-mz-name.mjs`.
  Mahlzeit v44 (17.12.): „🥜 Snack für den Nachmittag“ auf *Heute* (14–19
  Uhr, sechs Sachen mit einem Tipp) und eine Mitteilung um 15 Uhr, wenn
  nachmittags nichts eingetragen ist (`snackFaellig` in `lauf.js`, Spalten
  `snack`/`nachm`/`snack_gesendet` in `mahlzeit_erinnerung`,
  `supabase/snack.sql`, Funktion und SQL am 17.12. ausgeliefert). Tobi: „Jo“
  auf den Vorschlag. Test `tests/test-mz-snack.mjs`.
- Davor v263: Bildschirmzeit für Tobis Widget (README „Bildschirmzeit für
  das Widget“). `js/bildschirmzeit.js` ist eine byte-gleiche Kopie aus
  Finanzdienste/Bildschirmzeit (`web/bildschirmzeit.js`) – nur dort ändern,
  dann in Workout, Boxenstopp, Freizeit und Bewerbungszentrale kopieren. Ohne
  Verbinden-Link (`#bildschirmzeit=…` aus der Widget-App) passiert nichts. Die
  Widget-App (Android) liegt in Finanzdienste/Bildschirmzeit.
- CI „Prüfung“, Job Browsertests: Playwright 1.56.1 kennt das Ubuntu 26.04
  der Runner nicht („does not support chromium on ubuntu26.04-x64“) – schon
  seit vor v263 rot, der Job „Pläne und erzeugte Dateien“ ist grün. Freizeit
  hat dafür auf Playwright 1.64.1 gewechselt.
- Davor v262. Im Supersatz aus zwei Teilen derselben Partie sagt
  der Wechselhinweis, welche es sind („Schulter vorn und Schulter seitlich:
  verschiedene Muskeln …“, v262). Knieheben im Liegen nennt den Weg nach oben (zu
  leicht → Oberkörper leicht mit anheben, v261; Tempo, dann das + zur
  hängenden Fassung, v260); Chin-ups und
  Pull-ups sagen, wie man das Schwingen abstellt (v259); das Volumen für
  Anfänger im Cut bleibt, wie es ist (README
  „Anfänger heißt leichter, nicht weniger“, 14.11.). Davor: Das Skript sagt,
  warum To Do nicht durchkommt – der Grund im Protokoll, nach drei Stunden
  „später“ ein Fehler mit Mail und in der App (v258, neuer Code für Apps
  Script, `FASSUNG` bleibt 2); v257 zeigt den To-Do-Stand auf der
  Kalender-Karte und, wo nötig, auf der Startseite.
- To Do kam vom 13.11. 00:03 bis zum 14.11. nicht durch (Grund unbekannt). Am
  14.11. um 21:31 hat Tobi den Code von v258 eingespielt; `einrichten`:
  „✓ Microsoft To Do verbunden … nichts zu tun“. Kommt es wieder, nennt v258
  den Grund (Protokoll, nach drei Stunden Mail und Startseite).
  Apps-Script-Projekt: „Unbenanntes Projekt“, erkennbar am Trigger
  `stuendlich` – im Editor vor *Ausführen* die Funktion wählen und speichern.
- Am 29.11. hat Tobi den Code von v258 auch als „Neue Version“ bereitgestellt
  (script.google.com → „Unbenanntes Projekt“ → Bereitstellen →
  Bereitstellungen verwalten → Stift → Version: Neue Version →
  Bereitstellen): Web-App und stündlicher Abgleich laufen seitdem auf
  demselben Code. Der Code von v278 ist seit dem 5.12. eingespielt (oben);
  die Kalender-Erinnerung steht auf „keine“.

## Cloud-Sitzungen (Claude Code im Browser oder in der Claude-App)
- Chromium für playwright 1.56.1 lädt `npx playwright install chromium` von
  `cdn.playwright.dev` und `playwright.download.prss.microsoft.com`. Beide
  stehen nicht in der Standardliste „Trusted“ – in der Umgebung unter
  Netzwerkzugriff „Custom“ eintragen (mit der Standardliste) oder „Full“.
  Vorinstalliert ist nur Chromium 1243 (für ein neueres Playwright), der
  Download (rund 280 MB) ist also in jeder neuen Sitzung nötig. Die Umgebung
  „Default“ hat volles Netz; dort ging er am 11.11. durch.
- Die Pages-API ist über den GitHub-Proxy gesperrt: den Deploy über
  `gh run list … pages-build-deployment` prüfen. GraphQL über `gh` geht
  nicht, REST (`gh api repos/...`) schon. Gibt die Sitzung `gh` nur für die
  Suche frei: GitHub-MCP `actions_list`, `list_workflow_runs` mit Workflow
  339307472 (`pages-build-deployment`).

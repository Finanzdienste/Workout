# Mahlzeit

Kalorien nachschlagen und mitzählen, Hafertage planen, Gewicht und
Blutzucker festhalten – für einen Arbeitskollegen von Tobi. **Keine Fragen
beim Start, kein Konto, alles bleibt auf dem Handy.**

**Adresse:** <https://finanzdienste.github.io/Workout/mahlzeit/>
(Android: in Chrome öffnen, Menü ⋮ → „Zum Startbildschirm hinzufügen“;
iPhone: in Safari öffnen, Teilen → „Zum Home-Bildschirm“).

Wie die [Schilddrüsen-App](../schilddruese/README.md) liegt sie neben der
Workout-App im selben Repository: kein Bauschritt, keine Abhängigkeiten,
eigener Ordner, eigener Service Worker, eigene Tests (`tests/test-mz-*.mjs`).





## Snack am Nachmittag (v44, 17.12.2026)

Vorschlag an Tobi: eine Erinnerung am Nachmittag, „Snack eingeplant?“,
damit zwischen Mittag und Abend etwas Eingeplantes kommt – Tobi: „Jo“.

- **Auf *Heute*** von 14 bis 19 Uhr, solange heute nachmittags nichts
  eingetragen ist: „🥜 Snack für den Nachmittag“ mit sechs Sachen zum
  Antippen (Skyr, Apfel, Nüsse, Banane, Möhre, Beeren – eingetragen als
  *Nachmittag*, mit Rückgängig) und „Heute nicht“ (`hinweise.snackWeg`,
  am nächsten Tag ist sie wieder da). `snackKarte()` in `js/app.js`. Geht
  ohne Netz.
- **Mitteilung** zur gewählten Uhrzeit (14:30, 15, 15:30, 16 Uhr oder aus;
  ohne Wahl 15 Uhr), höchstens anderthalb Stunden danach, einmal am Tag,
  nur wenn nachmittags noch nichts steht: „Snack-Zeit 🥜 Ein Skyr, Obst
  oder eine Handvoll Nüsse hält gut bis zum Abendessen – in Mahlzeit mit
  einem Tipp eingetragen.“ Kein Urteil, kein Name.
- Sie hängt an der **Erinnerung am Abend** (dieselbe Zeile, dasselbe Abo):
  Die Wahl steht unter *Mehr* bei der Erinnerung, nur wenn die an ist (bei
  Uwe ist sie an). An den Server gehen zusätzlich nur die Uhrzeit und die
  Zahl der Einträge heute nachmittags (`p_snack`, `p_nachm` in
  `js/erinnerung.js`).
- Server: `supabase/snack.sql` (am 17.12. eingespielt) – Spalten `snack`,
  `nachm`, `snack_gesendet` in `mahlzeit_erinnerung`, neue Fassung von
  `mahlzeit_erinnerung_melden` (eine ältere App schickt die beiden Felder
  nicht, dann bleibt, was steht) und der Anstoß alle 5 Minuten;
  `snackFaellig()` in `supabase/functions/mahlzeit-erinnerung/lauf.js`
  (am 17.12. ausgeliefert, Thema `mahlzeit-snack`, ersetzt also nicht die
  Mitteilung am Abend). Bis Uwe die App einmal mit v44 öffnet, steht
  `snack` bei ihm auf leer – dann kommt noch nichts.

Nachsehen: `select snack, nachm, snack_gesendet, tag from mahlzeit_erinnerung;`

Test: `tests/test-mz-snack.mjs`.

## Der Name fürs Protokoll kommt vom Server (v43, 14.12.2026)

Tobi, nachdem das Protokoll als PDF da war: „Er heißt Uwe …“ – mit vollem
Namen. Bis v42 stand im PDF nur ein Name, wenn Uwe ihn selbst ins Feld
tippte. Jetzt fragt die App einmal beim Server, wie dieses Handy heißt, und
trägt den Namen ins Feld ein (`stand.protokollName`). Uwe muss nichts tun;
ändern oder löschen kann er ihn im Feld wie vorher.

- **Der volle Name steht nur in der Datenbank**, Spalte `voller_name` in
  `mahlzeit_name` (wie die Zeile für Uwe selbst, v19) – nie in diesem
  öffentlichen Repo, auch nicht in Tests oder Kommentaren. Gesetzt am 14.12.
  im SQL Editor (`update mahlzeit_name set voller_name = … where name =
  'Uwe'`). Für ein anderes Handy genauso.
- Die App ruft `mahlzeit_name_holen(p_geraet)` (`mahlzeit/supabase/name.sql`,
  `nameHolen()` in `js/lebenszeichen.js`) mit der Kennung des Handys; die
  Funktion gibt nur den Namen dieses Geräts zurück, sonst `null`. Die Tabelle
  selbst bleibt für die App gesperrt.
- Gefragt wird nur, solange im Feld nichts steht und noch keine Antwort kam
  (`hinweise.nameGeholt`) – ein selbst eingetragener Name wird nie
  überschrieben, ein gelöschter nicht wieder geholt. Ohne Netz beim nächsten
  Start oder `online`; mit abgeschaltetem Lebenszeichen und im Testbrowser
  gar nicht.

Test: `tests/test-mz-name.mjs` (mit erfundenem Namen; prüft auch, dass in
`name.sql` kein echter Name steht).


## Ernährungsprotokoll als PDF (v41, 14.12.2026)

Tobi: „wir können das was Uwe ihr gibt ja so geisteskrank geil aufbereiten
dass sie von selbst hellhörig wird“ – „ihr“ ist Uwes Ernährungsberaterin.
Davor hatte er gefragt, ob sich seine Apps verkaufen lassen; Werbe-Mails an
Beraterinnen sind ohne deren Zustimmung verboten (§ 7 UWG), Uwe als Bote
wollte er nicht. Also soll das Protokoll selbst überzeugen.

Bis v40 gab es das Protokoll (v16) als Text zum Teilen und als Druckansicht
des Browsers. Jetzt baut die App eine **echte PDF-Datei**, ohne Netz und ohne
Bibliothek (`js/pdf.js`: PDF 1.4 mit den Standardschriften Helvetica,
Breiten aus den Adobe-AFM-Tabellen; `js/bericht.js` rechnet,
`js/bericht-pdf.js` setzt):

- **Seite 1–2, Überblick:** grüner Kopf mit Name und Zeitraum, sechs Kacheln
  (Energie, Eiweiß, Kohlenhydrate mit KE, Fett, Zucker, Ballaststoffe – je
  Tag im Schnitt), Anteile an der Energie, Kalorien je Tag als Balken
  (Hafertage in Haferfarbe, Ø daneben), Verteilung über den Tag, Obst und
  Gemüse, selbst eingeschätzte Portionen, Messwerte (Gewicht von–bis,
  Blutzucker, Blutdruck, HbA1c, Schlaf, Schritte, Bewegung), „Wann gegessen
  wurde“ als Zeitleiste mit Blutzucker-Rauten und den häufigsten
  Lebensmitteln.
- **Dann Tag für Tag:** je Tag eine Tabelle Uhrzeit / Was und wie viel /
  kcal / KH / Eiweiß / Fett, nach Tageszeit, mit den Messungen und der
  Bewegung des Tages.
- **Zu den Hausaufgaben:** der Text von „📋 Für den nächsten Termin“ (v40),
  abschaltbar mit dem Haken über den Knöpfen.
- **Unten auf jeder Seite** klein „erstellt mit der App Mahlzeit“ – mit
  Absicht nur der Name der App, keine Adresse, kein Telefon. Fragt die
  Beraterin, erzählt Uwe von selbst.

Wie die App bewertet auch das PDF nichts: keine Zielwerte, keine Ampeln.
Fehlt ein Nährwert bei mehr als 20 % der Kalorien (Einträge vor v29/v36),
steht „–“ mit Fußnote statt einer zu kleinen Zahl.

In der App: *Heute* oder *Mehr* → „📋 Ernährungsprotokoll“ → Zeitraum →
Name (wird gemerkt, `stand.protokollName`) → **📄 Als PDF schicken**. Auf dem
Handy geht das Teilen-Fenster mit der Datei auf (WhatsApp, Mail); wo das
nicht geht, wird sie heruntergeladen. Das PDF entsteht ohne `await` vor
`navigator.share` – das iPhone lässt Teilen nur direkt nach dem Tipp zu.
Über dem Protokoll steht derselbe Überblick in klein (Kacheln, Balken).
„📤 Als Text“ und „🖨️ Drucken“ bleiben.

Test: `tests/test-mz-bericht.mjs` (Rechnung, Aufbau der Datei samt
Querverweistabelle, Text, Teilen, Download, Name, ohne Netz; mit
erfundenen Daten aus `tests/mz-bericht-stand.mjs`).

v42: Die Ø-Linie in „Kalorien je Tag“ strich die Zahl eines Balkens durch,
der knapp unter dem Schnitt lag – jetzt liegt sie hinter Balken und Zahlen,
die Zahlen haben einen weißen Grund.


## Bei den Hausaufgaben begleiten (v40, 14.12.2026)

Tobi: „Uwe meinte er muss noch all die Sachen aufessen die er eh zuhause
hatte deshalb isst er jetzt noch so ungesund und dass sich das bald ändert.
Können wir ihn bei seinen "Hausaufgaben" vom Arzt so gut wie möglich
unterstützen?“

Bis v39 zeigte „📝 Aufgabe der Woche“ nur, was in den Einträgen steht.
Jetzt gibt es zu jeder Aufgabe etwas zum Tun:

- **Portionsgrößen:** je Hauptmahlzeit „👍 passte / 😮‍💨 zu viel /
  🤏 zu wenig“ antippen (`stand.aufgaben.portion`, 60 Tage), die Woche
  gezählt; dazu weiter die größten Portionen.
- **Teller:** abhaken wie in v38.
- **Eiweiß:** in „Mehr dazu“ je Mahlzeit der Wochenschnitt und woher
  (`eiweissWoche()`).
- **Baukästen:** eigene Varianten je Mahlzeit anlegen und löschen, mit
  Rückgängig (`stand.aufgaben.baukasten`, je höchstens 8).
- **Regelmäßig essen:** Einträge bekommen beim Eintragen die Uhrzeit
  (`uhr: 'HH:MM'`, gesetzt in `aendern()` in `js/speicher.js`, nur für neue
  Einträge von heute). Die App zeigt je Tag, wann gegessen wurde, und den
  Abstand im Schnitt (4 bis 5½ Stunden gelten als im Rahmen). Was außerhalb
  des Zeitfensters der Mahlzeit eingetragen wurde (abends das Frühstück
  nachgetragen), zählt nicht als Uhrzeit.
- **Notiz** je Aufgabe in „Mehr dazu“ (`stand.aufgaben.notizen`, sichert
  sich beim Tippen).
- **„📋 Für den nächsten Termin“** (in „Mehr dazu“ und unter *Mehr*): alle
  Aufgaben bis zur laufenden Woche mit den Zahlen aus der App und den
  Notizen als Text zum Teilen (`terminText()`), dazu das
  Ernährungsprotokoll.

Alles bleibt auf dem Handy, nichts geht an Tobi oder ins Netz. Die Führung
(v39) erwähnt Einschätzen, Notiz und Termin. Test:
`tests/test-mz-aufgaben.mjs` (48 Prüfungen, mit Netz abgebrochen).

## Führung durch das Neue, mit der Frage zum Ingwershot (v39, 14.12.2026)

Tobi, 14.12.2026: „Gut mach ihm n Pop up was in das fragt und wo er das
eintragen soll und was ihn durch die ganzen neuen Funktionen durchführt“.
Die Ernährungsberatung hatte nachgefragt, wie groß eine Portion von Uwes
Ingwershot (mit Kurkuma, 7,5 g Zucker je 100 ml) ist.

Beim Öffnen kommt „🧭 Neu in deiner App“ (`js/fuehrung.js`, Ebene
`fuehrung`), sieben Schritte:

1. **Die Frage:** 30, 50, 60 oder 100 ml antippen oder selbst eintragen
   (`mlLesen()`: „60“, „60 ml“, „5 cl“, „0,1 l“; 10–500 ml). Die App legt
   „Ingwershot mit Kurkuma“ unter „⭐ Eigene“ an (`shotSache()`, Id
   `eigen-ingwershot`, Zucker laut Flasche, Kalorien geschätzt), sagt, wo er
   ihn künftig einträgt (Suche „Ingwer“ oder „Eigene“, oder gleich „＋ Heute
   einen eintragen“), und schreibt die Antwort zum Teilen (`shotAntwort()`).
   Die Menge steht in `stand.hinweise.ingwerMl`.
2.–7. Aufgabe der Woche, Vorrat „Zu Hause“, KI-Rezepte aus dem Vorrat,
   „5 am Tag“ mit den Vorschlägen, Fett und Ballaststoffe,
   Ernährungsprotokoll – je mit „👉 Zeig mir das“: Das Fenster geht zu, die
   Stelle wird markiert, auf „Heute“ steht „🧭 Führung … Schritt n von 7“ zum
   Weitermachen (`hinweise.fuehrungSchritt`).

✕ heißt „später“ (`fuehrungSpaeter`, am nächsten Tag wieder), „Fertig“ oder
„Führung beenden“ setzt `fuehrungFertig`. Nach „Fertig“ kommt gleich Tobis
Angebot (v35), solange Uwe noch nicht geantwortet hat – beim Öffnen hat die
Führung Vorrang vor der Wette. Unter *Mehr → 🧭 Neu in der App* lässt sie
sich jederzeit neu starten. Alles ohne Netz.

Tests: `tests/test-mz-fuehrung.mjs`. Die übrigen Tests schalten die Führung
über `oeffne()` aus (`fuehrung: true` schaltet sie ein, wie `wette: true`).

## KI-Rezepte aus dem Vorrat und „Aufgabe der Woche“ (v38, 14.12.2026)

Tobi, 14.12.2026: „Ja bau die KI-Rezepte für beliebige Vorräte ein“ – und:
„Schau mal in meine Mails, hab grad ne Mail von Uwe weitergeleitet“. In der
Mail standen Uwes Hausaufgaben aus der Ernährungsberatung, eine je Woche.

**KI-Rezepte.** Unter *Einkauf → 🏠 Zu Hause*, unter den Rezepten aus
Vorkochen: „✨ Mit der KI: Rezepte aus allem, was da ist“ mit einem freien Wunsch („Abendessen,
schnell“). Die App schickt nur Namen, Mengen und „läuft bald ab“ (höchstens
80 Sachen, nichts Abgelaufenes, keine Strichcodes ohne Namen –
`fuerKi()` in `js/vorrat.js`) an `mahlzeit-ki` (v13, Art `kochen`,
`SYSTEM_KOCHEN`/`SCHEMA_KOCHEN`/`kochenOrdnen` in `handler.ts`). Zurück
kommen drei Rezepte nach dem Tellerprinzip mit Zutaten (✓ = aus dem Vorrat),
„Fehlt“, Schritten und Nährwerten je Portion. „＋ Gegessen“ trägt eine
Portion als eigenes Gericht ein, „🛒 Fehlendes auf die Liste“ setzt das
Fehlende auf die Einkaufsliste. Die Rezepte bleiben bis zur nächsten Frage
gespeichert (`stand.kochenKi`, `kiRezepteOrdnen()`), also auch ohne Netz
lesbar. Ohne Netz wird die Frage vorgemerkt (`stand.kochenWartet`): „wartet
auf Netz“ mit „Nicht senden“, beim Ereignis `online` und beim nächsten
Start geht sie von selbst los – mit dem Vorrat von dann, und nur einmal.
Braucht den Freischalt-Code wie die übrige KI.

**Aufgabe der Woche.** Auf *Heute* die Karte „📝 Aufgabe der Woche“ ab dem
14.12., jede Woche die nächste (`js/aufgaben.js`): Portionsgrößen,
Tellerprinzip, Eiweiß je Mahlzeit, Baukästen für Frühstück/Mittag/Abend,
Bewegung, regelmäßige Hauptmahlzeiten (4–5 Stunden Abstand). Zu jeder
Aufgabe, was die App schon weiß – die größten Portionen der Woche, das
Eiweiß je Hauptmahlzeit mit den Quellen, wann Uwe diese Woche gegessen
hat, an wie vielen Tagen Sport war; beim Teller zum Abhaken „Mittag nach
dem Teller“ / „Abend nach dem Teller“ (`stand.aufgaben.teller`). „Mehr
dazu“ blättert durch alle sechs; „Ausblenden“ blendet die Karte aus,
*Mehr → 📝 Aufgaben aus der Ernährungsberatung* holt sie wieder. Nach sechs Wochen
verschwindet sie von selbst, unter *Mehr* bleibt sie. Die Texte nennen
weder Beratung noch Praxis, und wie bisher wird nichts bewertet.

Test: `tests/test-mz-vorrat-ki.mjs` (Frage, Antwort, Gegessen, Fehlendes,
ohne Netz vorgemerkt, nicht doppelt) und `tests/test-mz-aufgaben.mjs`
(Woche nach Datum, die Helfer, Teller, Karte, Blättern, Aus- und
Einblenden).

## Zu Hause: Vorrat mit Haltbarkeit und Rezepten daraus (v37, 14.12.2026)

Tobi, 14.12.2026: „Uwe will noch ne Funktion dass man eingeben kann was man
zuhause hat und darauf dann Rezeptvorschläge gemacht werden. Am besten mit
Barcode scan und ablaufdatum“.

**Wo:** Reiter *Einkauf*, oben umschalten zwischen „🛒 Einkaufsliste“ und
„🏠 Zu Hause (n)“ (`zustand.ekSicht`). Kein siebter Reiter – die Leiste ist
voll, und Vorrat und Einkauf gehören zusammen.

**Eintragen** (`stand.vorrat`, Logik ohne DOM in `js/vorrat.js`):
- eintippen, auch mit Menge („2 Dosen Kidneybohnen“), dazu freiwillig
  „Haltbar bis“ (Datumsfeld);
- die Zutaten der 50 Vorkochen-Rezepte zum Antippen (`ZUTATEN`, nach
  Häufigkeit, die ersten 30 sofort, der Rest aufklappbar; noch mal tippen
  nimmt sie wieder heraus);
- **Strichcode** (`ebene.fuer = 'vorrat'`, derselbe Scanner wie beim
  Essen): Der Name kommt aus den eigenen Sachen oder von Open Food Facts,
  danach fragt die App nach dem Datum. Unbekannte Nummer: Name eintippen.
  Gescanntes kommt nicht unter „⭐ Eigene“ zum Essen;
- **„🏠 Gekauftes in den Vorrat“** unter „Im Wagen“ auf der Einkaufsliste:
  Abgehaktes wandert in den Vorrat und von der Liste.

**Zutat erkennen** (`schluesselRaten()`): Der Name wird einer Zutat der
Rezepte zugeordnet – „Hähnchenbrustfilet“, „Ja! Kidney Bohnen rot“,
„Vollkornreis“; Gewürze, Brühe, Brot, Butter nicht (die stehen nur in der
Liste). Austauschbares zählt gemeinsam (`GRUPPEN`: Hähnchenbrust/-keule,
Hack mager/normal, die Nudelsorten, Zwiebeln, Tomaten, Dosentomaten/Passata,
Kokosmilch).

**Liste:** zuerst, was zuerst abläuft (`sortiert()`), mit „läuft morgen ab“,
„noch 6 Tage“, „seit 2 Tagen abgelaufen“ (`haltbar()`), ⏰ und rot bis zwei
Tage. Antippen: Name, Datum, Menge ändern, „Verbraucht“. „✓ Weg“ direkt in
der Zeile, mit Rückgängig. Bei Abgelaufenem ein Satz zu „mindestens haltbar
bis“ (oft noch gut) und „zu verbrauchen bis“ (Hack, Geflügel: nicht mehr) –
das ist eine Auskunft zum Lebensmittel, keine Bewertung von Uwe.

**Rezepte daraus** (`rezepte()`): die Vorkochen-Rezepte nach dem Anteil der
Zutaten zum Einkaufen, die da sind (Öl, Gewürze, Brühe stehen bei Boxenstopp
unter „Vorrat“ und zählen als da); was in 0–3 Tagen abläuft, zieht nach
vorn („verbraucht Brokkoli“). Abgelaufenes zählt als da, aber nicht als
„aufbrauchen“ – die App schlägt nicht vor, es zu essen. Erst ab zwei
Zutaten, darunter mehr als Zwiebeln, Knoblauch, Zitrone, Ingwer. Je Rezept
„Fehlt: …“ und „🛒 Fehlendes auf die Einkaufsliste“ – nur das Fehlende
(`fehlendesDrauf()`), mit dem Rezept als Herkunft.

**Auf *Heute*:** „⏰ Bald aufbrauchen“, wenn etwas in zwei Tagen abläuft
(oder bis zu einer Woche drüber ist), mit einem Rezept, das es verbraucht,
und „🏠 Zum Vorrat“.

**Ohne Netz:** alles außer dem Namen zum Strichcode. Ohne Netz gescannt
steht „Strichcode 4000…“ mit „der Name kommt, sobald Netz da ist“
(`nachsehen`); `vorratNachsehen()` holt ihn beim Start und beim Ereignis
`online`, je Nummer einmal. Der Vorrat bleibt auf dem Handy, geht nicht an
Tobi und ist in der Sicherung (`vorratOrdnen()` in `ordnen()`).

Nicht gebaut: Rezepte über die KI aus beliebigen Vorräten (Brot, Käse …) –
die 50 Rezepte reichen für den Anfang, und ohne Netz ginge es nicht.

Test: `tests/test-mz-vorrat.mjs` (Zuordnen, Haltbarkeit, Reihenfolge,
Rezepte, Fehlendes, Wagen → Vorrat, Sicherung; in der App: Heute-Karte,
eintippen, antippen, ändern, Weg mit Rückgängig, Rezept → Liste, Strichcode;
ohne Netz: eintippen, scannen, Name kommt nach).

## Fett und Ballaststoffe (v36, 14.12.2026)

Tobi, 14.12.2026: „Ballaststoffe und fette noch ergänzen“. Wie der Zucker
(v29) – je Eintrag `fe` und `ba` in g, mitgezählt mit der Menge (`feVon`,
`baVon`, `summe()` in `js/rechnen.js`); alte Einträge ohne die Werte zählen 0.

- **Lebensmittel:** `FETT` und `BALLAST` in `js/lebensmittel.js`, je
  Portion, Richtwerte aus Nährwerttabellen. Das Fett passt zu kcal,
  Kohlenhydraten und Eiweiß (4·KH + 4·Eiweiß + 9·Fett höchstens ein Viertel
  über den kcal); Alkohol zählt nicht als Fett, Bier und Wein haben 0 g.
- **Vorkochen:** Das Fett je Box kommt aus Boxenstopp (`topf.f`), die
  Ballaststoffe schätzt `tools/boxenstopp-rezepte.mjs` aus den Zutaten
  (`BALLAST100`, wie `ZUCKER100`; fehlt eine Zutat, bricht es ab).
- **Strichcode:** Open Food Facts `fat_100g` und `fiber_100g`.
- **KI:** `fett_100g`, `gesamt_fett`, `ballast_100g`, `gesamt_ballast` in
  Schema und Anweisung (`mahlzeit-ki` v12, am 14.12. ausgeliefert).
- **Selbst eintragen:** zwei Felder „Fett“ und „Ballaststoffe (wenn
  bekannt)“, auch bei den gemerkten Sachen (`fe100`/`ba100` bei „pro 100 g“).
- **Anzeige:** auf *Heute* unter den Kalorien („davon etwa … · 70 g Fett ·
  25 g Ballaststoffe“), beim Lebensmittel, bei den Vorkochen-Rezepten, im
  Ernährungsprotokoll (Ansicht und Text). Kein Tagesziel und kein Balken –
  Tobi hat keins verlangt; die Werte werden nicht bewertet.

Nicht an Tobi: `mahlzeit_essen` hat weiter nur kcal, KH und Eiweiß.

Test: `tests/test-mz-fett-ballast.mjs` (Werte, Vorkochen, Summe, Protokoll,
Strichcode, KI, in der App ohne Netz: eintragen, Menge, selbst eintragen).

## Die Wette mit Tobi (v35, 13.12.2026)

Tobi, 12.12.2026: „Kann man nicht iwie machen Uwe überweist mir 200€ und für
jeden Tag an dem er gewisse Ziele erreicht hat überweis Ich ihm 10€ zurück
oder so?“ – und: „Kannst ihm den Vorschlag ja als Pop up einspielen und er
klickt ja oder nein“.

**Das Fenster** „💶 Ein Angebot von Tobi“ kommt beim Öffnen (nach dem
Willkommen, nach „Da fehlt wohl etwas“, vor dem Wochenblick), bis Uwe „Ja“
oder „Nein“ tippt. ✕ heißt „später“: am nächsten Tag wieder
(`hinweise.wetteGefragt`). Die Antwort bleibt; ein zweites Fenster gibt es
nicht.

**Die Regeln** (`WETTE` in `js/wette.js`): Uwe überweist Tobi 200 €. Für
jeden Tag, an dem er **5 Portionen Obst/Gemüse** (dieselbe Zählung wie „5 am
Tag“) **und 10.000 Schritte** (der höchste Schrittwert des Tages unter
*Werte*, meist vom Kurzbefehl der Uhr) schafft, gibt Tobi 10 € zurück –
höchstens 200 €. Es geht am Tag nach „Ja“ los und dauert 28 Tage. Gezählt
werden nur fertige Tage (bis gestern), heute steht als Stand auf der Karte.
- **Kein Kalorienziel:** Uwe trägt schon jetzt zu wenig ein (v32) – Geld
  für „unter dem Ziel“ hieße, noch mehr wegzulassen. Bei 5 am Tag hilft
  Mehr-Eintragen, Schritte kommen von der Uhr.
- **10.000 statt 7.000 Schritte:** Uwe hatte in den Wochen davor die meisten
  Tage über 10.000; 7.000 wären geschenkt. Die eigentliche Hürde ist Obst und
  Gemüse.
- **Überweisen tut die App nichts** – sie zählt nur mit.

**Auf *Heute*** steht nach „Ja“ die Karte `#wette-karte`: „Geht morgen los“,
dann „Tag N von 28 · X € zurück, noch Y € bei Tobi“ und „Heute: 🍎 a von 5 ·
👟 x von 10.000“; am Ende „Fertig: n von 28 Tagen geschafft – X € zurück“
(eine Woche lang).

**An Tobi** geht nur die Antwort, Start, Ende, die geschafften Tage und der
Betrag (`fuerTobi()`), keine Mengen oder Schritte – über
`mahlzeit_wette_melden` in die Tabelle `mahlzeit_wette`
(`supabase/wette.sql`). Mit Fingerabdruck in `mahlzeit.wettegemeldet.v1`:
ohne Netz wird es beim nächsten Start, beim Ereignis `online` oder beim
Verlassen nachgeschickt, nie doppelt. Es geht auch, wenn das Lebenszeichen
aus ist – Uwe hat ja ausdrücklich „Ja“ zu Tobi gesagt. Tobi sieht es in
*Meine Apps* (a9) in der Karte Mahlzeit: „💶 Wette mit Uwe: Tag N von 28 ·
k Tage geschafft – bisher X € an ihn zurück.“

Abfrage für Tobi:

```sql
select n.name, w.antwort, w.am, w.start, w.ende, w.zurueck, cardinality(w.ok_tage) as tage
from mahlzeit_wette w left join mahlzeit_name n using (geraet);
```

Tests: `tests/test-mz-wette.mjs` (Regeln, Fenster Ja/Nein/✕, Karte vor,
während und nach der Wette, ohne Netz: kommt nach `online` genau einmal an).
Andere Mahlzeit-Tests sehen das Fenster nicht: `oeffne()` in
`tests/mz-hilfe.mjs` setzt `wetteGefragt`, außer mit `wette: true`.

## Vorschlag: Tobis Bowl zum Frühstück, Hähnchen mit Gemüse mittags (v34, 12.12.2026)

Tobi, 12.12.2026: „Er soll mal zb zum Frühstück einfach Sone bowl essen wie
ich sie ess und zum Mittag einfach chicken mit Gemüse, oder?“ – und: „Du
weißt was in meiner bowl ist. Das hab ich in der Boxenstopp app besprochen“.

**Die Bowl** ist Boxenstopps „Frühstück für 7 Tage“ (`daten/rezepte.json`,
`extras.fruehstueck`): 141 g Skyr, 27 g Haferflocken, 25 g Erdnussbutter
crunchy, 1 kleiner Apfel (125 g), 9 g Whey Vanille – mit Boxenstopps
Nährwerten rund 440 kcal, 32 g Eiweiß, 40 g KH, etwa 19 g Zucker (fast nur
aus Apfel und Skyr). In der Liste als `tobi_bowl` unter „Rezepte & Meal
Prep“; der Apfel im Namen zählt sie als Portion für „5 am Tag“.

**Die Karte „💡 Vorschlag für heute“** auf *Heute* (nach „5 am Tag“, nicht
neben dem ersten Hallo):
- bis 11 Uhr, solange kein Frühstück eingetragen ist: „🥣 Frühstück wie
  Tobi“ mit „＋ Gegessen“ (trägt als Frühstück ein, Rückgängig) und „🛒
  Zutaten für 7 Tage“ – auf die Einkaufsliste mit den Mengen aus Boxenstopp
  (`VK.FRUEHSTUECK`), danach „✓ Auf der Einkaufsliste“ (führt hin);
- bis 14 Uhr, solange kein Mittagessen eingetragen ist: „🍗 Mittag: Hähnchen
  mit Gemüse“ – zwei Rezepte aus „Vorkochen“, jeden Tag zwei andere
  (`VK.MITTAG`: Zitronen-Kräuter-Hähnchen mit Ofengemüse,
  Süßkartoffel-Hähnchen-Blech, Hähnchen-Kartoffel-Eintopf,
  Schaschlik-Pfanne – viel Gemüse, wenig Zucker; Honig-Senf bewusst nicht).
  Uwe isst mittags im Büro, darum „Am Wochenende vorkochen“.
- „Keine Vorschläge mehr“ (`hinweise.vorschlagAus`, mit Rückgängig).

Test: `tests/test-mz-vorschlag.mjs` (ohne Netz über Port 8118).

## 5 am Tag und der Wochenblick (v33, 10.12.2026)

Tobi, 10.12.2026: „Dann mach ihm doch mal ein analyse Pop up mit Tipps oder
so. Oder können wir irgendwas in der app ergänzen um ihn zu motivieren? Ein
belohnungssystem oder so?“ – davor hatte er gefragt, ob Uwe sich ungesund
ernährt: viel Brot, Butter und Süßes, wenig Obst und Gemüse.

**Belohnung: „🍎 5 am Tag“** auf *Heute* (unter den Karten oben, damit „Heute
einnehmen“ oben bleibt): fünf Punkte für fünf Portionen Obst und Gemüse, bei
fünf „⭐ Geschafft!“ und eine Meldung „⭐ 5 am Tag geschafft!“. Darunter die
Sterne der letzten 7 Tage und ab zwei Tagen „… Tage in Folge 🔥“ (die Serie
zählt bis gestern weiter, solange heute noch nicht geschafft ist). Acht
Knöpfe (Apfel, Mandarine, Banane, Paprika, Gurke, Möhre, Tomate, Rohkost)
tragen mit einem Tipp ein – zur Tageszeit, mit Rückgängig. Gewählt, weil
Obst und Gemüse bei Uwe am meisten fehlen und weil man ein Ziel zum
Erreichen besser durchhält als eins zum Vermeiden; Punkte abziehen gibt es
nicht.

**Analyse: „📊 Deine Woche“** – einmal die Woche beim Öffnen (nicht am Tag
des Fensters „Da fehlt wohl etwas“, nicht neben dem ersten Hallo), jederzeit
über „📊 Wochenblick mit Tipps“ auf *Heute*. Die letzten 7 fertigen Tage,
mindestens 4 mit Einträgen: Portionen Obst und Gemüse im Schnitt, Sterne,
Tage mit Süßem, Eiweiß; dann „Was gut lief“ (zuerst das Gute: Sterne, jeden
Tag eingetragen, viel Eiweiß, Haferflocken, Vollkorn) und höchstens drei
Tipps nach Regeln – „Zu jedem Brot etwas Rohes“ (unter 3 Portionen),
„Feste Tage für Süßes“ (an 4 oder mehr Tagen), „Butter nur, wo sie
schmeckt“ (4× oder öfter), „Obst fürs Büro“; sonst „Weiter so“.
„Nicht mehr von selbst zeigen“ (`hinweise.wochenblickAus`), der Knopf bleibt.

**Was zählt** (`js/wochenblick.js`): an der Kennung aus der Liste, sonst am
Namen – Uwe tippt vieles selbst („Letscho“, „bayrisch Kraut“, „Saure
Gurken“). Eiersalat, Kartoffelsalat und Saft zählen nicht als Gemüse;
„Reis“ und „Eiweiß“ sind kein Eis. Eine Portion je Eintrag nach Menge,
mindestens 1, höchstens 3. Alles wird auf dem Handy gerechnet, nichts geht
dafür ins Netz.

Wie das Fenster von v32 eine bewusste Ausnahme von „Bewusst keine Bewertung
der Werte“: Tobis Wunsch, und es geht ums Essen, nicht um Gewicht,
Blutzucker oder Blutdruck. Der Ton bleibt freundlich, nichts heißt
„ungesund“.

Test: `tests/test-mz-wochenblick.mjs` (erfundene Woche; Erkennen, Sterne,
Serie, Tipps, Fenster einmal die Woche, Karte mit Tipp-Knöpfen, Rückgängig,
ohne Netz über eigenen Server auf Port 8117).

## Passt das Eingetragene zur Waage? (v32, 7.12.2026)

Tobi, 7.12.2026: „Mach im n entsprechenden Hinweis also Pop up in die App
dass iwas mit seinen Gerichten nicht sein kann“ – das Gewicht stand über
zwei Wochen still, obwohl das Eingetragene zum Abnehmen gereicht hätte.

**Was Uwe sieht:** Beim Öffnen ein Fenster „🤔 Da fehlt wohl etwas“: Seit
dem Tag X trägt er im Schnitt so viele kcal ein, damit hätte er mindestens
so viele kg abnehmen müssen – die Waage zeigt das nicht. Darunter die
üblichen Lücken (Getränke, Fett beim Kochen und aufs Brot – 1 EL Öl ≈ 90
kcal –, Soßen, Kleinigkeiten, Portionen) und die Bitte, ein paar Tage
wirklich alles einzutragen. Knöpfe „Verstanden“ (14 Tage Ruhe, dann wieder,
wenn es immer noch nicht aufgeht) und „Nicht mehr zeigen“
(`hinweise.lueckeAus`). Nicht neben dem ersten Hallo (`hinweise.willkommen`
muss gesetzt sein). Gerechnet wird auf dem Handy, es geht nichts ins Netz.

**Die Rechnung** (`luecke()` in `js/rechnen.js`, Zahlen in `LUECKE`) ist mit
Absicht vorsichtig, damit der Hinweis nur kommt, wenn es wirklich nicht
aufgeht:
- Daten: die letzten 21 Tage ohne heute; mindestens 4 Gewichte über
  mindestens 14 Tage; an mindestens 10 Tagen und 70 % der Tage dazwischen
  drei oder mehr Einträge (sonst sind die Lücken offensichtlich).
- Bedarf als Untergrenze: 20 kcal je kg + 0,3 kcal je kg und 1.000 Schritte
  (im Schnitt aus *Werte*, ohne Schritte nur der Grundteil).
- Erwartet: (Bedarf − Eingetragenes) × Tage / 7.700 kcal je kg; die Waage
  über eine Ausgleichsgerade, damit ein einzelner Ausreißer nichts kippt.
- Hinweis, wenn mindestens 1 kg zu erwarten war und weniger als ein Drittel
  davon angekommen ist.

**Eine Ausnahme von „Bewusst keine Bewertung“:** Bewertet wird nicht ein
Wert (Gewicht, Blutzucker), sondern ob die Einträge vollständig sein
können – Tobis ausdrücklicher Wunsch. Das Fenster sagt nicht „zu viel“ oder
„zu wenig“, nur dass etwas fehlt.

Test: `tests/test-mz-luecke.mjs` (erfundene Werte: Rechnung, Fenster,
„Verstanden“, 14 Tage, „Nicht mehr zeigen“, ohne Netz).

## Einkaufsliste wie in Boxenstopp (v31, 5.12.2026)

Tobi: „Lass noch ne einkaufslisten Funktion ergänzen so wie in der app von
Amy und mir“.

**Was vorher war:** Beim Vorkochen-Rezept stand nur „🛒 Einkaufen (für 8
Boxen)“ zum Lesen – nichts zum Abhaken, nichts für eigene Sachen.

**Jetzt:** ein eigener Reiter **🛒 Einkauf** (`js/einkauf.js`, Daten in
`stand.einkauf`), gebaut nach der Liste in Boxenstopp (`js/liste.js`,
`js/bereiche.js`, `js/format.js` dort):

- Eintippen, was man braucht – „2 kg Kartoffeln“ wird zu Kartoffeln mit der
  Menge 2 kg. Die Abteilung rät die App aus dem Namen, mit Boxenstopps
  Stichwörtern (Kokosmilch zu den Konserven, Zahnpasta zum Haushalt).
  Doppelt eingetippt: „steht schon drauf“.
- In Einkaufsreihenfolge wie bei Boxenstopp: Frisches → Tierisches (erst
  Fleisch, dann Milchprodukte) → Trockenes (auch Konserven und TK) →
  Gewürze → Extras (Haushalt) → Sonstiges.
- **„🛒 Zutaten auf die Einkaufsliste“** bei jedem Vorkochen-Rezept (auch
  über „🍱 Ein Rezept zum Vorkochen aussuchen“ auf der Liste). Gleiche
  Zutaten aus mehreren Rezepten stehen in einer Zeile und werden addiert
  (Zwiebeln 300 g + 300 g = 600 g, ≈ 6 Stück), mit Herkunft und
  Packungshinweis. Was Boxenstopp als Vorrat führt (Öl, Butter, Brühe),
  kommt nicht drauf – das Rezept sagt, was aus dem Vorrat kommt. „Für diese
  Rezepte“ oben, mit „Runter“ (Abgehaktes und Eigenes bleiben). Die
  Zutaten kommen aus Boxenstopp (`einkauf`/`vorrat` in
  `js/vorkochen-daten.js`, erzeugt von `tools/boxenstopp-rezepte.mjs`).
- Abhaken (unten „Im Wagen“, antippen holt es zurück), „Erledigtes von der
  Liste nehmen“, „Liste leeren“ und Löschen mit Rückgängig.
- Eine Zeile antippen: Menge (bei Rezept-Zutaten „Noch dazu“), **Gehört
  zu** – gemerkt nach Name, gilt auch beim nächsten Mal – und Löschen.
- **📤 Liste teilen** gibt das Offene als Text, Bereich für Bereich (Teilen
  des Handys, sonst Zwischenablage) – etwa für WhatsApp.

Nicht übernommen, weil es ein Handy ist und nicht zwei: gemeinsame Liste und
Push. Ebenso Angebote, Preise vom Bon und der gelernte Weg durch den Laden.
Die Liste bleibt auf dem Handy, geht ohne Netz und nicht an Tobi.

Geprüft in `tests/test-mz-einkauf.mjs` (auch ohne Netz, mit eigenem Server,
der ausgeht).

## Die älteste Nacht eines Laufs senkt nichts (mahlzeit-uhr v6, 3.12.2026)

Gefunden beim Nachsehen auf Tobis Frage „dachte das haben wir rückwirkend
korrigiert?“ (gemeint waren die Schritte vom 23. bis 25.11. – die waren
nie doppelt: Uwe hat sie selbst eingetragen, von der Uhr kommt erst seit dem
28.11. etwas).

**Ursache:** Der Kurzbefehl holt ab Mitternacht vor zwei Tagen. Von der
ältesten Nacht hat er dann nur den Teil nach Mitternacht – und dieser Rest
überschrieb den vollständigen Wert vom Lauf davor. Eine Nacht stand so mit
gut der Hälfte auf dem Server.

**Jetzt:** Bringt ein Lauf mehr als eine Nacht mit, darf die älteste einen
gespeicherten Wert nur erhöhen, nie senken (`erstelleHandler`). Die neueren
Nächte zählen wie geschickt. Die betroffene Nacht ist von Hand aus dem
vollständigen Lauf davor nachgerechnet; die App übernimmt sie beim nächsten
Öffnen, Uwes eigene Einträge bleiben stehen.

Geprüft in `tests/test-mz-uhr.mjs` („angeschnittene älteste Nacht senkt den
gespeicherten Wert nicht“, rot gegen v5).

## Schlaf vor Mitternacht gehört zur Nacht (mahlzeit-uhr v5, 3.12.2026)

Tobi: „In der health App steht iwas von 6 Stunden und in der Mahlzeit app 5
Stunden iwas“.

**Ursache:** Jedes Stück Schlaf zählte zu dem Tag, an dem *es* endete. War
Uwe nach dem Einschlafen kurz wach (Wach-Stücke zählen nicht, dazwischen
entsteht eine Lücke), endete das erste Stück noch vor Mitternacht und
landete beim Vortag – in der Nacht zum 3.12. rund 45 Minuten.

**Jetzt:** `nachtTag()` in `supabase/functions/mahlzeit-uhr/handler.ts` –
was ab 18 Uhr endet, gehört zur nächsten Nacht; ein Mittagsschlaf bleibt
am selben Tag. Die App selbst ändert sich nicht; der nächste Lauf des
Kurzbefehls (WhatsApp öffnen) rechnet die letzten drei Tage neu.

**Auslöser jetzt WhatsApp:** Die Automationen um 09:30 und 21:30 schickten
nichts – iOS sperrt die Health-Daten, solange das iPhone gesperrt ist. Seit
dem 3.12. startet „Mahlzeit Uhr“ beim Öffnen von WhatsApp (Automation →
App → WhatsApp → Wird geöffnet → Sofort ausführen); erster Lauf 10:12.

Geprüft in `tests/test-mz-uhr.mjs` („vor Mitternacht eingeschlafen, kurz
wach“).

## Vorkochen: die Rezepte aus Boxenstopp (v30, 2.12.2026)

Tobi: „Können ja auch unsere ganzen Rezepte aus der Boxenstopp app bei ihm
als Vorschläge machen, natürlich mit seinen Zielen usw“.

**Was vorher war:** Unter „Rezepte & Meal Prep“ standen nur Uwes eigene
Gerichte als feste Portionen, ohne Anleitung.

**Was jetzt gilt:**
- **Alle 50 Rezepte aus Boxenstopp** (ein Topf für 8 Boxen, wie dort):
  Bild, Beschreibung, Einkaufen (Zutaten und Gewürze für 8 Boxen), So
  geht’s (Vorbereiten, Kochen, Portionieren, Tipps), Zeit und Haltbarkeit.
  Eintragen wie jede andere Sache: 1 Box, oder ½, 1½ … (Werte je Box =
  Topf ÷ 8).
- **Nach seinen Zielen sortiert** (`js/vorkochen.js`, `vorschlaege()`):
  zuerst, was heute noch in sein Kalorienziel und sein Zuckerziel passt,
  dann wenig Zucker, dann viel Eiweiß. Ohne kcal-Ziel zählen nur Zucker und
  Eiweiß. Im Rezept steht, was danach heute noch frei ist („Heute: danach
  noch 954 kcal frei, 33 g Zucker frei.“) – nur Zahlen, kein Urteil. Bei
  den Boxen von Boxenstopp (rund 445 kcal, 39 g KH, 33 g Eiweiß) entscheidet
  vor allem der Zucker.
- **Auf „Heute“: „🍱 Ideen zum Vorkochen“** – drei passende Rezepte, jeden
  Tag andere (`ideen()`), ein Tipp öffnet das Rezept. „Ausblenden“ merkt
  sich `hinweise.vorkochenAus`; die Rezepte bleiben unter ＋ Essen →
  „🍱 Vorkochen (Boxenstopp)“ mit Filter Hähnchen/Rind/Pute, und die Suche
  findet sie („Chili“).
- **Die Daten** kommen fertig aus `js/vorkochen-daten.js`, erzeugt mit
  `node mahlzeit/tools/boxenstopp-rezepte.mjs <Ordner von Boxenstopp>` aus
  dessen `daten/rezepte.json` – Mengen in den Schritten mit Boxenstopps
  eigenem `platzhalter()`. Boxenstopps Rechner (Topf wiegen, „Mit Essen“)
  hat Mahlzeit nicht: Diese Schritte fallen weg, das Verteilen heißt
  „Gleichmäßig auf 8 Boxen verteilen“. Ändern sich die Rezepte in
  Boxenstopp, das Skript neu laufen lassen.
- **Zucker ist geschätzt:** Boxenstopp kennt keinen Zucker, also Gramm je
  Zutat × Zucker je 100 g (`ZUCKER100` im Skript, Richtwerte; Chili ≈ 14 g
  je Box aus Tomaten, Paprika, Süßkartoffel, Mais). Kommt in Boxenstopp
  eine Zutat mit Kohlenhydraten dazu, die dort fehlt, bricht das Skript ab.
- **Bilder** liegen bei Boxenstopp im selben Ursprung
  (`/Boxenstopp/bilder/rezepte/`), nicht kopiert. Der Worker legt gesehene
  Bilder in einen eigenen Vorrat `mahlzeit-bilder`, den eine neue Fassung
  nicht wegräumt – ohne Netz sind sie da; ein Bild, das noch nie geladen
  wurde, verschwindet statt kaputt dazustehen. Die Rezepte selbst sind Teil
  der App-Hülle (offline immer da).

Geprüft in `tests/test-mz-vorkochen.mjs` (Daten, Sortierung nach Zielen,
Karte auf „Heute“, Rezept, Eintragen, Bereich, Suche, ohne Netz mit eigenem
Server, der ausgeht).

## Zucker als Nährstoff, mit Tagesziel (v29, 2.12.2026)

Tobi: „Lass noch Zucker in der app als Nährstoff bei den Rezepten und so
ergänzen mit tagesziel und so“.

**Was vorher war:** Die App zählte kcal, Kohlenhydrate und (seit v7) Eiweiß.

**Was jetzt gilt:**
- **Zucker je Portion** für alle rund 200 Sachen (`ZUCKER` in
  `js/lebensmittel.js`) – aller Zucker, wie unter „davon Zucker“ auf der
  Packung, auch der aus Obst und Milch; Richtwerte wie die kcal, nie mehr
  als die Kohlenhydrate (der Test prüft es).
- **Überall mitgezählt:** auf „Heute“ unter den Kalorien („… · 12 g
  Zucker“), beim Lebensmittel (auch in Gramm und mit Menge), im
  Ernährungsprotokoll, bei Hafertagen, „Wie gestern“.
- **Selbst eintragen:** Feld „davon Zucker (wenn bekannt)“, auch bei den
  eigenen Sachen.
- **Strichcode:** Open Food Facts liefert `sugars_100g` – wird übernommen.
- **KI (Rezepte, Fotos, Suche):** `gesamt_zucker` und `zucker_100g` im
  Schema und in der Anweisung; `ergebnisOrdnen` lässt nie mehr Zucker zu als
  Kohlenhydrate. Ausgeliefert am 2.12. (`mahlzeit-ki` v11), live geprüft
  (Pfannkuchen-Rezept: 35 g Zucker).
- **Tagesziel:** auf „Heute“ ein schmaler Balken „🍬 Zucker 32 g von 50 g ·
  noch 18 g“ (drüber: „… g drüber“), wie bei den kcal ohne Urteil. Ohne
  Einstellung 50 g – WHO und DGE nennen höchstens 50 g *zugesetzten* Zucker
  am Tag, besser 25 g; die App zählt allen Zucker, darum steht das unter
  *Mehr → Tagesziel → Zucker am Tag* (kein Ziel · 25 · 50 · 75 g)
  ausdrücklich dabei (`stand.zuckerZiel`, 0 = kein Ziel).
- **Alte Einträge** ohne Zucker zählen 0 – nur was ab jetzt eingetragen
  wird, hat ihn.
- **An Tobi** geht der Zucker noch nicht mit (das Essen in
  `mahlzeit_essen` hat kcal, KH, Eiweiß) – das wäre eine Spalte mehr dort
  und in Meine Apps.

Geprüft in `tests/test-mz-zucker.mjs` (29): jedes Lebensmittel, Summe,
Ziel, Protokoll, Strichcode, KI (auch die Grenze), in der App eintragen,
Menge, drüber ohne Urteil, selbst eintragen, Ziel umstellen und abschalten,
ohne Netz.

## Einnahme zur Uhrzeit, zum Abhaken – mit Mitteilung (v28, 2.12.2026)

Tobi schickte ein Bild aus Uwes Medikamenten-App (um 19:00 drei Tabletten
zum Abhaken, „Alle bestätigen“, darunter „Blutdruck“) und schrieb: „In ner
anderen app kriegt er hier die Benachrichtigungen so. Das soll in unsere app
übertragen werden.“ Dazu: „Hab btw grad push benachrichtung Probe gemacht und
hat funktioniert“ – die erste Mitteilung von Mahlzeit auf einem echten Handy.

**Was vorher war:** Mahlzeit kannte Medikamente nur mit Vorrat und
„Neues Rezept holen“; wann sie genommen werden, wusste es nicht.

**Was jetzt gilt:**
- **Uhrzeit beim Medikament** (*Werte → 💊 Medizin*, „Um wie viel Uhr?“, bis
  zu vier Zeiten). Je Uhrzeit nimmt man den Tagesbedarf geteilt durch die
  Zahl der Zeiten: 1 am Tag um 19:00 = 1 Tablette um 19:00; 2 am Tag um 8 und
  20 Uhr = je 1. „Bei Bedarf“ (0 am Tag) hat keine Uhrzeit.
- **Blutdruck messen** bekommt eine eigene Uhrzeit (*Werte → ❤️ Blutdruck →
  „Täglich messen um“*, `stand.druckUhr`).
- **Auf „Heute“ oben „💊 Heute einnehmen“**: nach Uhrzeit, je Medikament
  Name, Stärke und „1 Tablette“, ein Kreis zum Abhaken (noch einmal tippen
  nimmt es zurück), bei mehreren „Alle bestätigen“. „Blutdruck messen“
  führt zu *Werte → Blutdruck*; ist an dem Tag ein Wert eingetragen, ist er
  erledigt. Abgehakt wird in `stand.genommen` (60 Tage, in der Sicherung).
- **Mitteilung zur Uhrzeit** (derselbe Schalter wie „Bescheid, bevor es leer
  ist“, jetzt „🔔 Mitteilungen zu Medikamenten und Blutdruck“): zur Uhrzeit
  „19:00 Uhr: Zeit für deine 3 Tabletten – und Blutdruck messen. Abhaken in
  Mahlzeit.“, eine Stunde später „Noch nicht abgehakt: …“, wenn die Uhrzeit
  dann noch offen ist – mehr nicht. Hat sich die App 30 Tage nicht gemeldet,
  hört es auf.
- **Was an den Server geht:** je Uhrzeit nur, wie viele Medikamente und ob
  Blutdruck (`planFuerServer`), dazu welche Uhrzeiten heute ganz abgehakt
  sind – **keine Namen**. Darum sagt die Mitteilung „deine 3 Tabletten“ und
  nicht, welche. Die Datenbank nimmt aus dem Plan nur `uhr`, `n`, `druck`.
- **Ohne Netz** geht Abhaken wie immer; gemeldet wird beim nächsten Netz
  (Öffnen, Weglegen, `online`). Bis dahin kann die Nachfrage kommen, obwohl
  schon abgehakt ist.
- **Der Vorrat** rechnet weiter „wie verschrieben“; das Abhaken ist für Uwe.
- Der Anstoß der Datenbank läuft jetzt **alle 5 Minuten** (vorher 15), damit
  die Mitteilung pünktlich kommt; die Function wird nur geweckt, wenn etwas
  dran ist.

**Server:** `supabase/rezept.sql` (Teil v28: Spalten `plan`, `erledigt_tag`,
`erledigt`, `einnahme_gesendet`, `mahlzeit_rezept_melden` mit `p_plan`,
`p_erledigt_tag`, `p_erledigt` – die alten Aufrufe mit fünf Angaben gehen
weiter), `lauf.js` (`einnahmeFaellig`, `einnahmeText`). Eingespielt am 2.12.,
live mit einer Testzeile geprüft (ein Name im Plan wird verworfen).

**Einrichten bei Uwe** (einmal): *Werte → 💊 Medizin* → jedes Medikament
antippen → bei „Um wie viel Uhr?“ die Zeit → Speichern; *Werte → ❤️
Blutdruck* → „Täglich messen um“ → Erinnern; die Mitteilungen sind an, wenn
„Bescheid, bevor es leer ist“ schon an war.

**Geprüft** in `tests/test-mz-einnahme.mjs` (41): Plan, was an den Server
geht, wann die Mitteilung kommt (zur Uhrzeit, Nachfrage, still nach
Abhaken, neuer Tag, 30 Tage), ein Durchlauf mit nachgebautem Push-Dienst,
in der App Uhrzeiten, Heute, „Alle bestätigen“, Blutdruck, Zurücknehmen,
ohne Netz.

## „Jetzt nachsehen“ und was beim letzten Lauf fehlte (v27, 2.12.2026)

Tobi, mit Uwes iPhone: „Hier ist kein ist etwas angekommen?“ (unter *Mehr →
Uhr*) – auf das Angebot, den Knopf dorthin zu legen: „Ja mach, außerdem
stand da jetzt was von schlaf ist nicht angekommen“.

**Ursache beim Schlaf, zwei Dinge:**
- Die Läufe ab 10:44 (nach dem Umbau der Schritte, Filter „Quelle“) hatten
  **keine einzige Schlaf-Zeile** – im Kurzbefehl ist beim Schlaf etwas
  verstellt (vermutlich der Filter „Quelle“ beim Schlaf statt bei den
  Schritten, oder das Feld „schlaf“ zeigt nicht mehr auf das erste „Text
  kombinieren“). Die Werte vom ersten Lauf (10:03) liegen weiter beim Server.
- Uwe hat Schlaf jeden Tag selbst eingetragen. **Selbst Eingetragenes bleibt
  stehen** (v10), der Wert der Uhr wird für diesen Tag nicht übernommen. Die
  Meldung rechnete nur mit übernommenen Uhr-Werten und sagte darum „Noch kein
  Schlaf“, auch als der Server Schlaf hatte.

**Was jetzt gilt:**
- Die Karte *Mehr → Uhr* hat **„Jetzt nachsehen“**; die Antwort steht in der
  Karte, die Anleitung muss nicht aufgehen.
- Die Meldung rechnet mit dem, was beim Server liegt, und sagt bei einem
  eigenen Eintrag „(hier steht dein eigener Eintrag, der bleibt)“.
- Der Server sagt beim Abholen, wie viele Zeilen der **letzte** Lauf je Art
  hatte (`letzter` aus `zeilenJeArt` in `supabase/functions/mahlzeit-uhr`,
  ausgeliefert am 2.12.). Fehlt der Schlaf, heißt es: „Beim letzten Mal kam
  kein Schlaf mit – im Kurzbefehl beim Schlaf prüfen: Typ „Schlaf“, kein
  Filter „Quelle“, und beim Feld „schlaf“ das erste „Kombinierter Text“.“

Geprüft in `tests/test-mz-uhr.mjs`: „Jetzt nachsehen“ in der Karte, kein
Schlaf im letzten Lauf, eigener Eintrag bleibt und wird genannt, `zeilenJeArt`.

## Werte mit Reitern (v25, 2.12.2026)

Tobi: „Außerdem ist das User interface noch immer ziemlich unübersichtlich.
Vllt oben Reiter "Schlaf", "Schritte" usw?“

**Was vorher war:** Unter *Werte* standen sieben Karten untereinander –
Gewicht, Blutzucker, Blutdruck, Medikamente, Schlaf, Schritte, HbA1c. Wer
die Schritte sehen wollte, musste weit scrollen.

**Was jetzt gilt:**
- Oben sieben Reiter, vier je Zeile, Zeichen über dem Wort: ⚖️ Gewicht ·
  🩸 Zucker · ❤️ Blutdruck · 💊 Medizin · 😴 Schlaf · 👟 Schritte · 🧪 HbA1c.
  Darunter steht immer nur die eine Karte, so wie bisher.
- „Medizin“ statt „Medikamente“, weil das Wort auf dem Handy umbrach.
- Welcher Reiter zuletzt offen war, merkt sich das Handy
  (`mahlzeit.wertereiter.v1`, nicht im Stand), beim ersten Mal Gewicht.
- Ist für ein Medikament ein Rezept fällig, steht bei „Medizin“ ein roter
  Punkt; der Hinweis auf *Heute* hat dazu „Alle Medikamente“.

Geprüft in `tests/test-mz-werte-reiter.mjs`: sieben Reiter, je einer zeigt
nur seine Karte, Eintragen im Reiter, gemerkt nach Neuladen (nicht im Stand),
der Punkt, „Alle Medikamente“, ohne Netz. `tests/test-mz-bedienung.mjs`:
340 px breit, jeder Reiter ohne Überlauf.

## Die Uhr ist verbunden – Anleitung mit den echten Namen (v24, 2.12.2026)

Am 2.12. um 10:03 hat Tobi den Kurzbefehl „Mahlzeit Uhr“ auf Uwes iPhone
gebaut, Schritt für Schritt mit Bildern im Chat. Tobi: „Ich will bei Uwe
nicht immer zwischen den Apps zur Anleitung wechseln“ – die Anleitung kam
darum dort, die Korrekturen stehen jetzt auch hier in der App. Danach die
beiden Automationen um 09:30 und 21:30 („Okay hab beides gemacht“). Der
erste Lauf brachte drei Tage Schlaf und Schritte.

**Was in der Anleitung anders heißt als gedacht** (v10, ohne iPhone geschrieben):
- Typ **„Schlaf“**, nicht „Schlafanalyse“; Filter „ist innerhalb der letzten“.
- **„Wiederholen mit jedem“** – Tobi erwischte zuerst „4-mal wiederholen“.
  Es muss „Mit jedem Objekt aus Health-Messungen wiederholen“ heißen; wird
  die Aktion nicht direkt unter „Health-Messungen suchen“ eingefügt, nimmt
  sie etwas anderes (bei Tobi „Wiederholungsergebnisse“).
- Die Variable heißt im Text **„Objekt wiederholen“**, „Wert“ ist schon gewählt.
- Das Ende heißt **„Wiederholung beenden“**, das Trennzeichen **„Neue Zeilen“**.
- Die Adresse kommt in die Aktion **„URL“**, darunter **„Inhalte von URL
  abrufen“**; dort heißt der Anfragetext **„Haupttext anfordern“**.
- **„Variable auswählen“** liegt in der Leiste über der Tastatur, erst nach
  Wischen zu sehen.
- **Neu:** iOS blockt das Senden („Diese Aktion versucht, 118 Health-Objekte
  zu teilen. Dies ist nicht erlaubt.“), bis unter *Einstellungen → Apps →
  Kurzbefehle → Erweitert* **„Teilen großer Datenmengen erlauben“** an ist.
- **Automation** (neueres iOS): kein „Weiter“ – die Automation ist selbst ein
  Kurzbefehl, darin **„Kurzbefehl ausführen“ → „Mahlzeit Uhr“**, „‹“ speichert.

Ein fertiger Kurzbefehl zum Verschicken ging nicht: iOS nimmt nur signierte
an (iCloud-Link von einem iPhone oder ein Mac), und jede Adresse ist Uwes
eigener Schlüssel.

Geprüft in `tests/test-mz-uhr.mjs`: die Anleitung nennt die echten Namen,
die falschen von vorher nicht mehr.

v26: Auch der Satz nach „Ist etwas angekommen?“ sagt jetzt Typ „Schlaf“
statt „Schlafanalyse“.

## Neue Fassung auch ohne Neustart (v23, 1.12.2026)

Tobi, am Nachmittag mit Uwes iPhone in der Hand: „Iwie ist bei Uwe noch
v19“ – obwohl v22 seit Stunden ausgeliefert war.

**Ursache:** Das iPhone hält eine App vom Home-Bildschirm im Speicher. Holt
man sie nur wieder nach vorn, wird nichts neu geladen, und der Browser sieht
nur bei einem echten Neuladen nach, ob es einen neuen Service Worker gibt.
Uwe öffnet Mahlzeit mehrmals am Tag, aber fast nie neu – so blieb v19 stehen.
(Dass die Datenbank v19 zeigte, kam dazu: Das Lebenszeichen geht höchstens
alle drei Stunden.)

**Was jetzt gilt:** Kommt die App nach vorn (`visibilitychange`) oder das
Netz zurück (`online`), fragt sie selbst nach einer neuen Fassung
(`registration.update()`), höchstens alle zehn Minuten. Gibt es eine,
übernimmt sie wie bisher sofort und lädt einmal neu – nicht mitten in einer
offenen Ebene, sondern wenn die zu ist.

**Einmal noch von Hand:** Uwes iPhone läuft mit v19, das diese Abfrage noch
nicht kennt. Einmal ganz schließen (vom unteren Rand nach oben wischen,
halten, Mahlzeit nach oben wegwischen) und neu öffnen – ab dann kommt jede
Fassung von selbst.

Geprüft in `tests/test-mz-neue-fassung.mjs` (gegen v22 rot): nach vorn
geholt fragt sie, gleich danach nicht noch einmal, zehn Minuten später
wieder; eine neue Fassung mitten im Eintragen lädt erst beim Schließen.

## Die Aktion heißt „Health-Messungen suchen“ (v22, 1.12.2026)

Tobi, beim Einrichten der Uhr auf Uwes iPhone: „Ich finde bei kurzbefehlen
kein "health Samples"“.

**Was vorher war:** In der Anleitung *Für Tobi: Uhr verbinden* stand
„Health-Samples suchen“ – so heißt die Aktion in der deutschen
Kurzbefehle-App nicht (geschrieben ohne iPhone zum Nachsehen, v10).

**Was jetzt gilt:** „Im Suchfeld `Health` tippen und `Health-Messungen
suchen` antippen (nicht „Health-Messung protokollieren“)“. Die übrigen
Namen der Anleitung sind weiter nicht auf einem echten iPhone geprüft – was
Tobi beim Einrichten meldet, wird hier nachgezogen.

Geprüft in `tests/test-mz-uhr.mjs` (die Namen der Aktionen in der Anleitung).

## Der Blutdruck geht an Tobi (v21, 1.12.2026)

Auf die Frage, ob der Blutdruck auch in „Meine Apps“ auftauchen soll, sagte
Tobi: „Ja, Blutdruck auch in Meine Apps“.

**Was vorher war (v20, ein paar Stunden):** Der Blutdruck blieb auf dem
Handy, und so stand es in der App. `mahlzeit_werte` nahm nur fünf Arten an.

**Was jetzt gilt:**
- **Mahlzeit schickt den Blutdruck mit** wie die anderen Werte: Art `druck`,
  `wert` oben, `dia` unten, `puls` nach Wunsch (`TOBI_ARTEN`,
  `werteFuerTobi` in `js/lebenszeichen.js`). Uwe ist einverstanden, dass
  Tobi seine Gesundheitswerte sieht (21.11., v10/v13).
- **In der App steht es:** bei der Karte Blutdruck („Geht wie deine anderen
  Werte an Tobi“) und unter *Mehr → Lebenszeichen* („Gewicht, Blutzucker,
  Blutdruck, HbA1c, Schlaf und Schritte“). Derselbe Schalter stellt es ab.
  Uwes Handy meldete sich am 1.12. noch mit v19 – den Satz von v20 („bleibt
  auf deinem Handy“) hat er also vermutlich nie gesehen.
- **Medikamente und Ärzte bleiben auf dem Handy.** Die würde Tobi nur mit
  Uwes ausdrücklichem Ja bekommen (wie das Essen in v14).
- **Der Server** (`supabase/werte.sql`, eingespielt am 1.12., live mit
  Testwerten geprüft): zwei Spalten `dia` und `puls`, die Art `druck`. Neu
  außerdem: Eine Art, die die Tabelle nicht kennt, wird ausgelassen, statt
  die ganze Sendung scheitern zu lassen.
- **Meine Apps a8** zeigt ihn unter „Werte von Uwe“ (Repo
  `Finanzdienste/Apps`, README „Uwes Blutdruck“).

**Geprüft** in `tests/test-mz-medis.mjs`:
- an Tobi gehen Gewicht und Blutdruck (oben, unten, Puls), eine unbekannte
  Art nicht
- `werte.sql` kennt jede Art, die die App schickt
- kein Medikament, kein Arzt, keine Telefonnummer in der Sendung
- die Texte in der App; Lebenszeichen aus: kein Satz zu Tobi beim Blutdruck

## Blutdruck, Medikamente mit Arzt, Bescheid vor dem Leerwerden (v20, 1.12.2026)

Tobi: „Blutdruck, welcher arzt, medikamente und benachrichtung, wann die
pillen wieder abgeholt werden müssen also fast leer sind. Bei jedem
Medikament Arzt“.

**Was vorher war:** Unter *Werte* gab es Gewicht, Blutzucker, Schlaf,
Schritte und HbA1c. Medikamente und Ärzte kannte die App nicht.

**Was jetzt gilt:**
- **Blutdruck** (*Werte → ❤️ Blutdruck*): oben, unten, Puls nach Wunsch –
  auch „135/85“ in einem Feld. Mehrere Messungen am Tag, mit Uhrzeit; ab
  drei Messungen steht der Schnitt der letzten sieben da. Wie alle Werte:
  gezeigt, nicht bewertet. Im Ernährungsprotokoll steht er beim Tag mit.
  Ein Wert der Art `druck`: `wert` oben, `dia` unten, `puls`
  (`leseDruck`, `druckSchnitt` in `js/rechnen.js`).
- **Medikamente** (*Werte → 💊 Medikamente*): Name, Stärke, wie viele am
  Tag (auch 0,5; 0 heißt „bei Bedarf“), wie viele noch da sind, wie viele in
  einer Packung – und **bei jedem der Arzt**, der es verschreibt. Die App
  rechnet, wie lange der Vorrat reicht („noch 24 Stück · reicht noch 12 Tage
  (bis Sa, 13.12.)“). Sie fragt nicht täglich, ob genommen wurde: Sie nimmt
  an, dass es läuft wie verschrieben; wer nachzählt, tippt das Medikament an
  und trägt die Zahl neu ein (`mediStand` in `js/rechnen.js`,
  `stand.medis`).
- **Ärzte** (`stand.aerzte`): Name, Fach, Telefon der Praxis. Ein neuer
  Arzt lässt sich gleich beim Medikament mit anlegen; ist erst einer da,
  ist er beim nächsten Medikament schon gewählt. Löscht man einen Arzt,
  bleiben seine Medikamente (ohne Arzt).
- **„Neues Rezept holen“:** Eine Woche, bevor ein Medikament leer ist
  (`MEDI_VORLAUF = 7` – genug für Anruf, Rezept und Apotheke, auch über ein
  Wochenende), steht es oben auf *Heute*: welches, wie lange es noch
  reicht, wer es verschreibt, mit „📞 Praxis anrufen“ und „Neue Packung
  geholt“. „Später“ blendet es für den Tag aus; weg ist es erst mit der
  neuen Packung. Das geht ganz ohne Netz und ohne Erlaubnis.
- **„＋ Neue Packung“:** Kennt die App die Packungsgröße, reicht ein Tipp
  (mit Rückgängig); sonst fragt sie einmal und merkt es sich.
- **Die Mitteilung** (*Werte → Medikamente → 🔔 Bescheid, bevor es leer
  ist*, von selbst aus): werktags zwischen 9 und 12 Uhr – dann hat die
  Praxis offen –, höchstens alle drei Tage, längstens 30 Tage; ein Stichtag
  am Samstag meldet sich am Montag. Sie sagt nur „Ein Medikament geht zur
  Neige … in Mahlzeit steht, welches“. Dasselbe Abo und dieselbe Kennung
  wie die Erinnerung am Abend (v18); jede lässt sich für sich ausschalten,
  das Abo wird erst aufgegeben, wenn beide aus sind.
- **Was das Handy verlässt:** Für die Mitteilung nur **ein Datum** – ab
  wann erinnert werden soll (`rezeptAb`: das früheste Medikament) – nach
  `mahlzeit_rezept` über `mahlzeit_rezept_melden`. Keine Namen, keine
  Mengen, keine Ärzte. Medikamente und Ärzte gehen **nicht** an Tobi; das
  steht in der Karte und unter *Mehr → Lebenszeichen*. In v20 blieb auch der
  Blutdruck auf dem Handy – seit v21 geht er mit (Abschnitt oben).
  `werteFuerTobi` lässt nur durch, was die Tabelle `mahlzeit_werte` annimmt
  (`TOBI_ARTEN`).
- **Ohne Netz:** Eintragen, Rechnen und der Hinweis auf *Heute* brauchen
  kein Netz. Einschalten der Mitteilung braucht einmal Netz; ein geänderter
  Stichtag (neue Packung, neu gezählt) wird nachgeschickt – beim Öffnen,
  beim Weglegen, bei `online`.
- **Sicherung:** Medikamente, Ärzte und Blutdruck sind in der Sicherung
  (`ordnen` räumt beim Einlesen auf).

**Server:** `supabase/rezept.sql` (Tabelle `mahlzeit_rezept`,
`mahlzeit_rezept_melden`, der Anstoß alle 15 Minuten weckt jetzt auch für
Medikamente), `supabase/functions/mahlzeit-erinnerung/lauf.js`
(`rezeptFaellig`). Beides am 1.12. eingespielt und live mit einer Testzeile
geprüft (anmelden, Durchlauf, abmelden). Auf einem echten Handy ist die
Mitteilung noch nicht gesehen – wie die von v18.

**Für Tobi nachsehen** (Supabase, SQL):

```sql
-- Hat Uwe die Mitteilung an, und ab wann ist ein Rezept fällig?
select ab, gesendet, at from public.mahlzeit_rezept;
```

**Geprüft** in `tests/test-mz-medis.mjs` (82) und `tests/test-mz-erinnerung.mjs`:
- Blutdruck lesen (auch vertauscht, in einem Feld), Schnitt, Liste, löschen
- Vorrat: 30 Stück bei 2 am Tag reichen 15 Tage, fällig am 9.12., nicht am
  8.; halbe Tabletten; „bei Bedarf“ ohne Rechnung; neue Packung
- Medikament mit neuem Arzt anlegen, ändern, löschen, Rückgängig; Ärzte
- der Hinweis auf *Heute*, „Später“, am nächsten Tag wieder da
- an Tobi geht kein Blutdruck, kein Medikament, kein Arzt
- Mitteilung: an den Server nur ein Datum; neuer Stichtag nach neuer
  Packung; ohne Netz geändert und nachgeschickt; beide Mitteilungen
  nebeneinander; iPhone im Browser
- Server: wer wann dran ist (Werktag, Uhrzeit des Handys, drei Tage
  Abstand, 30 Tage), was beim Push-Dienst ankommt, tote Abos; fehlt die
  Tabelle, läuft die Erinnerung am Abend trotzdem
- ganz ohne Netz: eintragen, speichern, Hinweis

## Nichts Persönliches im öffentlichen Repo, neue Kennung (v19, 27.11.2026)

Dieses Repository ist öffentlich. In den Notizen standen Uwes Alter, Gewicht
und Größe (aus dem Plan von v7) und seit v13 die Kennung seines Handys. Die
Kennung ist der einzige Ausweis eines Handys beim Server: Wer sie kennt,
kann über `mahlzeit_werte_melden` überschreiben, was bei Tobi ankommt. Auf
die Frage „Soll ich die Angaben aus den Notizen nehmen und Uwes App eine neue
Kennung geben?“ sagte Tobi: „Jo“.

**Was vorher war:** `README.md` und `CLAUDE.md` nannten die Kennung im
Klartext (Liste der Geräte von v15, SQL-Abfrage von v13) und die
Körperangaben; `tests/test-mz-protokoll.mjs` und `tests/test-mz-essen.mjs`
rechneten mit Uwes echten Werten aus einem Screenshot.

**Was jetzt gilt:**
- **In Notizen, Code und Tests steht keine Kennung eines echten Handys und
  nichts über Uwes Körper.** Wer Uwe ist, sagt nur die Datenbank:
  `select geraet from mahlzeit_name where name = 'Uwe'`. Die Tests rechnen
  mit erfundenen Werten. In der alten Git-Historie bleibt das Entfernte
  lesbar – ganz weg bekäme man es nur mit umgeschriebener Historie; darum
  die neue Kennung.
- **Jedes Handy mit alter Kennung wechselt von selbst** (`geraetBereit()` in
  `js/lebenszeichen.js`): Beim nächsten Öffnen würfelt es eine neue Kennung
  (16 Zeichen, `mahlzeit.geraet.v2`) und meldet dem Server den Wechsel –
  mit den Kennungen seiner eigenen Werte als Beweis, die kennt außer dem
  Handy nur die Datenbank. Die Datenbankfunktion `mahlzeit_geraet_wechseln`
  zieht dann Werte, Essen, Lebenszeichen und den Namen um; danach ist die
  alte Kennung auf dem Handy gelöscht und beim Server leer. Uwe merkt davon
  nichts und muss nichts tun.
- **Als Beweis zählt nur, was vor der Umstellung da war**
  (`mahlzeit_wechsel_beweis`): Was jemand mit der alten Kennung nachträglich
  hinlegt, zählt nicht. Mindestens drei Treffer (oder alle, wenn es weniger
  sind), nach 20 Fehlversuchen ist die alte Kennung gesperrt.
- **Nach dem Wechsel gehen die Werte einmal ganz** unter der neuen Kennung
  hinaus – dann steht bei Tobi sicher, was auf dem Handy steht. Kennt der
  Server die alte Kennung nicht (ein Handy ohne Werte), fängt es unter der
  neuen einfach von vorn an.
- **Ohne Netz** geht nichts hinaus und nichts verloren: Die alte Kennung
  bleibt, bis der Server geantwortet hat; der nächste Versuch kommt beim
  Öffnen, beim Weglegen und beim Ereignis `online`. Die App selbst läuft
  dabei weiter wie immer.
- **Neue Handys** haben gleich eine Kennung der neuen Art und fragen den
  Server gar nicht. Ist „Lebenszeichen an Tobi“ abgeschaltet, passiert auch
  der Wechsel nicht – erst, wenn es wieder an ist.
- **„Meine Apps“** erkennt Uwe über `mahlzeit_name` statt über eine feste
  Kennung (`apps_wer`, `mahlzeit_lesen`).

SQL: `supabase/geraet.sql` (ohne die Zeile mit Uwes Kennung).

**Für Tobi nachsehen** (Supabase, SQL):

```sql
-- Ist Uwes Handy schon gewechselt?
select fertig, fehlversuche from public.mahlzeit_wechsel;
```

**Geprüft** in `tests/test-mz-kennung.mjs`:
- neues Handy: kein Wechsel, 16 Zeichen Zufall
- alte Kennung: genau ein Wechsel vor allem anderen, mit alter und neuer
  Kennung und den Kennungen der Werte, ohne Werte und Essen; danach alles
  unter der neuen, die alte ist vom Handy gelöscht
- ohne Netz und bei einem Fehler des Servers: nichts geht hinaus, die alte
  Kennung bleibt; mit `online` kommt der Wechsel von selbst
- umgezogen oder nicht: die Werte gehen einmal ganz unter der neuen Kennung
- abgeschaltet und im Testbrowser (v15): gar keine Frage
- **Wache:** In `mahlzeit/`, `CLAUDE.md`, `README.md` und den Tests steht
  keine feste Kennung (`geraet = '…'`) und kein Gewicht mit Größe.

## Erinnerung am Abend (v18, 27.11.2026)

Tobi fragte: „Und wie können wir die app noch weiter optimieren?“ Der zweite
von drei Vorschlägen war „eine sanfte Erinnerung am Abend“, weil Uwe jeden
Tag einträgt, aber von Tag zu Tag weniger. Tobi: „Alle drei“.

**Vorher:** Die App meldete sich nie von selbst.

**Jetzt:** Ist zur gewählten Uhrzeit (19, 20 oder 21 Uhr, vorgewählt 20)
noch nichts fürs Abendessen eingetragen, kommt eine Mitteilung. Ist schon
eingetragen, bleibt es still.

- **Zwei Texte, ohne Urteil:**
  - „Abendessen schon gehabt? Kurz eintragen, dann ist der Tag komplett.“
  - „Heute ist noch nichts eingetragen. Magst du es kurz nachtragen?“ (wenn
    der Tag leer ist oder die App heute nicht offen war)
- **Höchstens eine am Tag,** bis zwei Stunden nach der Uhrzeit, danach nicht
  mehr.
- **Sie hört von selbst auf,** wenn die App sich sieben Tage nicht gemeldet
  hat. Niemand wird ewig angetippt.

**In der App:**
- Auf „Heute“ fragt eine Karte einmal „🔔 Soll ich dich abends erinnern?“
  mit „Ja, erinnern“ und „Nein danke“. Sie kommt erst nach zwei Tagen mit
  Einträgen und nur, wenn das Handy Mitteilungen kann.
- Unter *Mehr → Erinnerung am Abend* stehen aus / 19 / 20 / 21 Uhr und
  „Probe schicken“.
- Geht es nicht, steht dort warum: iPhone im Browser statt vom
  Home-Bildschirm, oder Mitteilungen blockiert.

**Wie es läuft:**
1. `js/erinnerung.js` holt beim Push-Dienst des Browsers ein Abo. Auf dem
   iPhone geht das nur in der App vom Home-Bildschirm, ab iOS 16.4.
2. Die App legt das Abo mit Uhrzeit, Zeitzone und zwei Zahlen (Einträge
   heute, davon abends) in `mahlzeit_erinnerung` ab, über
   `mahlzeit_erinnerung_melden` (`supabase/erinnerung.sql`). Was gegessen
   wurde, geht dafür nicht mit.
3. Die Zahlen meldet sie nach, wenn sie sich ändern: beim Öffnen, beim
   Weglegen und bei `online`. Ohne Netz gilt nichts als gemeldet.
4. pg_cron ruft alle 15 Minuten `mahlzeit_erinnerung_anstossen()`. Die weckt
   die Edge Function `mahlzeit-erinnerung` nur, wenn jemand dran sein könnte.
5. Die Funktion entscheidet (`faellig` in `lauf.js`) und verschickt
   verschlüsselt. `webpush.js` ist eine unveränderte Kopie aus
   Finanzdienste/Freizeit. Der Ausweis (VAPID) ist derselbe und liegt in der
   Datenbank (`freizeit_push_schluessel`).
6. `sw.js` zeigt die Mitteilung. Ein Tipp darauf holt die App nach vorn.

**Schutz:**
- Die Kennung ist zufällig (24 Zeichen) und liegt nur auf dem Handy, in
  `mahlzeit.erinnerung.v1`. Sie steht nicht im Stand und zieht nicht mit der
  Sicherung um. Es ist nicht die Gerätekennung des Lebenszeichens.
- Verschickt wird nur an echte Push-Dienste (Google, Apple, Mozilla,
  Microsoft).
- Höchstens fünf Proben am Tag.
- Ein Abo, das der Push-Dienst nicht mehr kennt (404, 410), wird gelöscht.
  Die App legt beim nächsten Öffnen ein neues ab.
- Testbrowser melden nichts (`echtesGeraet()`).

**Live geprüft am 27.11.** mit einem erfundenen Abo:
- Anmelden und Abmelden gehen, ein kaputtes Abo wird abgelehnt.
- Mit dem öffentlichen Schlüssel ist die Tabelle nicht lesbar.
- Die Probe kam bis zu Googles Push-Dienst. Der antwortete 410, weil es das
  Abo nicht gibt, und die Zeile war danach weg.
- Dabei gefunden: Postgres erlaubt in einem Muster höchstens 255
  Wiederholungen, `{10,1000}` ließ jeden Aufruf scheitern. Behoben.
- **Nicht geprüft:** dass die Mitteilung auf einem echten Handy erscheint.
  Das zeigt „Probe schicken“.

**Für Tobi nachsehen** (Supabase, SQL):

```sql
-- Wer hat die Erinnerung an, wann zuletzt erinnert, wann war die App zuletzt da?
select left(kennung, 4) as handy, uhr, tag, gesamt, abends, gesendet, at
from public.mahlzeit_erinnerung order by at desc;
```

Was die Funktion getan hat, steht in Supabase unter *Edge Functions →
mahlzeit-erinnerung → Logs* (eine Zeile je Durchlauf, in dem jemand dran
war).

Geprüft in `tests/test-mz-erinnerung.mjs`:
- wer wann dran ist
- was beim Push-Dienst ankommt (entschlüsselt nachgelesen)
- tote Abos und die Probe mit Grenze
- der Service Worker
- in der App: Frage, Einschalten, Nachmelden auch nach einer Zeit ohne
  Netz, Uhrzeit, Probe, Aus, Erlaubnis verweigert, Server weg, iPhone im
  Browser, Testbrowser

## „Wie gestern“ mit einem Tipp (v17, 27.11.2026)

Tobi fragte: „Und wie können wir die app noch weiter optimieren?“ Uwe trug
jeden Tag ein, aber immer weniger: 13 → 7 → 9 → 5 → 5 → 4 Einträge. Sein
Frühstück ist meist dasselbe. Unter den drei Vorschlägen war dieser der
erste. Tobi: „Alle drei“.

**Jetzt:** Auf „Heute“ steht über den Einträgen je Tageszeit ein Knopf
„↻ Morgens wie gestern · 405 kcal“. Angeboten werden die Tageszeiten, die am
letzten Tag mit Einträgen etwas hatten und am angezeigten Tag noch nichts.
Gesucht wird bis zu sieben Tage zurück; liegt ein Tag dazwischen, heißt es
„wie am Mittwoch“. Ein Tipp trägt alles dieser Tageszeit ein, mit neuen
Kennungen und ohne Hafer-Platz. Die Meldung hat „Rückgängig“. Der Code
dafür steht in `wieVorher` und `wiederholen` in `js/rechnen.js`.

**Die anderen beiden Vorschläge:**
- „Seine eigenen Sachen fest in die Liste“: Uwe hat das Teilen seines Essens
  nicht erlaubt (`mahlzeit_essen` leer). Seine 13 eigenen Sachen stehen
  ohnehin in seiner Suche und unter „Oft bei dir“. Kein Bau.
- Die Abend-Erinnerung als Mitteilung kam mit v18 (Abschnitt oben).

Geprüft in `tests/test-mz-wie-gestern.mjs`.

## Ernährungsprotokoll zum Teilen und Drucken (v16, 27.11.2026)

Uwe an Tobi: „Gibt es eine Möglichkeit das ich die eingetragenen Lebensmittel
pro Tag irgendwie auslesen kann? Dann bräuchte ich sie nicht doppelt für
meine Ernährungsprotokoll für die Ernährungsberatung aufzuschreiben.“

**Vorher:** Was eingetragen war, sah man nur Tag für Tag auf „Heute“.

**Jetzt:** „📋 Ernährungsprotokoll“ ist der Knopf unten auf „Heute“, sobald
etwas eingetragen ist. Dieselbe Funktion steht als Karte unter *Mehr*. Sie
öffnet eine Ebene:
- **Zeitraum** zum Wählen: letzte 7 Tage (vorgewählt), 14 oder 30 Tage.
- **Nur Tage mit Einträgen**, der älteste zuerst. Je Tag stehen die
  Einträge nach Tageszeit da, als Menge × Name mit Portion und kcal. Darunter
  die Summe aus kcal, Kohlenhydraten und Eiweiß und die Werte des Tages
  (Gewicht, Blutzucker mit „wann“ und Uhrzeit). Ein Hafertag ist
  gekennzeichnet.
- **„📤 Teilen“** gibt das Protokoll als Text weiter, per WhatsApp oder Mail
  (`navigator.share`). Wo das nicht geht, kopiert die App den Text.
- **„🖨️ Drucken / PDF“** öffnet das Druckfenster. Gedruckt wird nur das
  Protokoll mit Überschrift (`@media print`). Auf dem iPhone wird es im
  Druckfenster über das Teilen-Symbol zum PDF.

Alles geht ohne Netz. Die Berechnung steckt in `protokollTage` und
`protokollText` in `js/rechnen.js`.

Geprüft in `tests/test-mz-protokoll.mjs`:
- Tage, Tageszeiten, Mengen, Summen und Werte
- der Text
- die Ebene mit Zeitraum, Teilen und Drucken
- die Druckansicht ohne Knöpfe
- ganz ohne Netz

## Nur echte Handys melden (v15, 26.11.2026)

Tobi zeigte „Meine Apps“ (Karte Mahlzeit: „Weitere: Gerät l5yl, Gerät n4zs,
Gerät o0ty und 2 mehr“) und fragte: „Was sind das eigentlich für weitere
Geräte?“

**Was in `mahlzeit_nutzung` stand:**
- Uwes Handy: die App vom Startbildschirm, seit dem 18.11. (welche Kennung
  das ist, steht seit v19 nur noch in der Datenbank, `mahlzeit_name`).
- `37q1…` (19. und 26.11., v8) und `9ifv…` (18.11., v6): im
  Browser ohne einen einzigen Eintrag – vermutlich Tobi beim Ansehen.
- `o0ty…`, `n4zs…`, `rlo3…` (25.11., v13) und `l5yl…` (26.11., v14): je
  einmal, im Browser, mit genau einem Tag voller Einträge, kurz nach dem
  Ausliefern einer neuen Fassung – Testläufe von Claude-Sitzungen. Sie
  haben die App mit Testdaten geöffnet, und deren Lebenszeichen ist bis zu
  Tobi durchgekommen.
- `testclaude01`: mein Test vom 18.11.

**Jetzt gilt:** `echtesGeraet()` in `js/lebenszeichen.js`. Das Lebenszeichen,
die Werte und das Essen gehen nur noch raus, wenn der Browser nicht
ferngesteuert ist (`navigator.webdriver`) und die App von GitHub Pages
kommt. Die Tests schalten das Melden über `__mz_lz_test` bewusst ein, das
setzt `oeffne()` in `tests/mz-hilfe.mjs`. Mit `oeffne({ wieEcht: true })` ist
es wie im Testbrowser draußen: Dann geht nichts raus. Geprüft in
`tests/test-mz-lebenszeichen.mjs`.

## Warum es sie gibt (v1, 17.11.2026)

> Tobi: „Mein Arbeitskollege hat Probleme mit Blutzucker, Gewicht usw. Er
> soll drei mal im Monat nur Hafer essen oder so. Er weiß nicht wieviel
> Kalorien seine Sachen haben. Er hat mal ne Kalorien app runter geladen
> aber da kamen 30 Fragen am Anfang, da hatte er kein bock mehr. Können wir
> für ihn nicht aus unserer Erfahrung aus der Boxenstopp und der
> gesundheitsapp [eine] app bauen“

Daraus drei Regeln, nach denen die App gebaut ist:

1. **Nichts vorher.** Beim ersten Öffnen steht „Heute“ da: 0 kcal und der
   große Knopf „Essen eintragen“. Kein Alter, kein Gewicht, kein Ziel – auf
   der Startseite gibt es kein einziges Eingabefeld (geprüft in
   `test-mz-bedienung.mjs`). Ein kurzes „Hallo“ sagt, wie es geht, und
   verschwindet mit „Alles klar“. Alles Weitere (Tagesziel, Hafertage,
   Werte) ist freiwillig und wartet unter seinem Reiter.
2. **Portionen statt Gramm.** Wer seine Kalorien nicht kennt, wiegt auch
   nicht ab. Die Liste (`js/lebensmittel.js`, rund 200 Sachen) kennt
   „1 Brötchen“, „1 Döner“, „Currywurst mit Pommes“, „1 Flasche Cola“ – in
   acht Bereichen, mit Menge ½ bis 3. Die Suche versteht „Semmel“,
   „Schrippe“, „doner“ ohne Umlaut und Markennamen als Suchwort („Nutella“).
   Was fehlt, trägt man selbst ein – auch von der Packung („120 kcal pro
   100 g, 400 g gegessen“ rechnet die App aus) – und die App merkt es sich.
3. **Was oft gegessen wird, steht vorn.** „Oft bei dir“ über den Bereichen,
   in der Suche weiter oben. Nach dem Eintragen bleibt die Suche offen
   („… eingetragen – noch etwas?“), denn ein Frühstück sind meist drei
   Sachen.

Aus Boxenstopp übernommen: Nährwerte je Portion statt je 100 g, die Idee
„besser tauschen“ (bei rund 20 Sachen ein Tipp: „Cola Zero oder light: spart
210 kcal und 53 g Zucker“). Aus der Schilddrüsen-App: der Service Worker mit
ihren Lehren (Vorrat nur bei der Installation, ganz oder gar nicht), eine
Kalenderdatei statt Erinnerungen, die ohne Server nicht gehen, die Sicherung
als Datei, und dass im selben Ursprung andere Apps wohnen (siehe unten).

## In der App statt von Tobi (v2, 17.11.2026)

> Tobi, zur Anleitung, die er dem Kollegen schicken sollte (Startbildschirm,
> und die Frage, ob der Arzt 3 Hafertage im Monat oder 3 am Stück meint):
> „Das können wir ihm ja alles in die app packen“ – und gleich danach: „Wie
> genau kann man bei nem iphone teilen?“

Vorher (v1) stand die Anleitung zum Startbildschirm als eine Zeile im Hallo
(„iPhone Safari → Teilen → Zum Home-Bildschirm“), und *Wie oft* stand fest
auf 3 im Monat – die Frage, wie es gemeint ist, hätte Tobi stellen müssen.

**Auf den Startbildschirm** – eine eigene Karte auf „Heute“ und dieselbe
Anleitung unter *Mehr*, passend zum Handy (`installierenHtml()`):

- **iPhone, Safari 26 und neuer** (nach Apples iPhone-Handbuch): unten
  rechts „⋯“ → „Teilen“ (wer die Leiste anders eingestellt hat, sieht Teilen
  gleich) → in der Liste nach unten bis „Zum Home-Bildschirm“ (fehlt es:
  „Aktionen bearbeiten“) → Schalter „Als Web-App öffnen“ anlassen →
  „Hinzufügen“. **Älteres Safari:** Teilen unten in der Mitte, ohne den
  Schalter. Die Symbole (Teilen, ⋯, Zum Home-Bildschirm, ⋮, der Kompass)
  stehen als kleine Bilder im Text – „Teilen“ allein sagt niemandem, wo er
  tippen soll. Die Fassung kommt aus „Version/26“, nicht aus „iPhone OS
  18_6“: Seit iOS 26 meldet Safari dort mit Absicht eine eingefrorene Zahl
  (`safariFassung()`).
- **Chrome oder Firefox auf dem iPhone:** am sichersten über Safari – Knopf
  „Link kopieren“, dann in Safari einfügen; der eigene Weg des Browsers steht
  klein darunter.
- **Android:** Bietet Chrome das Installieren selbst an
  (`beforeinstallprompt`), genügt ein Knopf „Jetzt installieren“; sonst die
  Schritte über ⋮. Nach `appinstalled` ist die Karte für immer weg.
- **Aus WhatsApp geöffnet:** erst in Safari bzw. Chrome öffnen (Kompass bzw.
  ⋮ → „In Chrome öffnen“) – in dessen Fenster fehlt „Zum Home-Bildschirm“.
- Als App gestartet: keine Karte, unter *Mehr* „Läuft schon als App“.
  „Später“ hält eine Woche; auf dem Rechner (weder iPhone noch Android, kein
  Angebot von Chrome) keine Karte.

**Wie oft Hafertage** fragt die App den Kollegen selbst – aber nicht beim
Start, sondern unter *Hafer* (auf „Heute“ steht bis dahin „Wie oft hat dein
Arzt gesagt? … Hafertage einrichten“). Vier Antworten, die zwei Wege aus dem
Infoblatt und zwei Auswege:

- **Ein paar Tage im Monat** (verteilt): wie viele, 1 bis 4, vorgewählt 3
  (Tobi: „drei mal im Monat“). „Heute“ zählt mit („1 von 3“).
- **Mehrere Tage am Stück:** 2 oder 3 Tage, jeden Monat oder alle 2, 3, 4
  Monate (vorgewählt 3 Tage, jeden Monat – die andere Lesart von „drei mal
  im Monat“). Ein Tipp in den Kalender trägt die ganze Runde ein, ein Tipp
  auf einen ihrer Tage nimmt sie ganz heraus, beides mit „Rückgängig“. Ist
  keine Runde geplant, meldet sich „Heute“ eine Woche bevor die nächste dran
  ist (Beginn der letzten plus „alle … Monate“, `naechsteRunde()`).
- **Weiß ich nicht genau:** drei Fragen für den nächsten Arzttermin (verteilt
  oder am Stück und wie oft; Tabletten oder Insulin an Hafertagen; Kalorien am
  Tag). Die Startseite drängelt dann nicht.
- **Ich mache keine Hafertage:** keine Erinnerung; „doch einrichten“ holt die
  Frage zurück.

Ein Stand aus v1 bekommt die Frage; wer dort „aus“ gewählt hatte
(`proMonat: 0`), bleibt aus.

Geprüft in `tests/test-mz-einrichten.mjs` (gegen v1 rot) und
`tests/test-mz-rechnen.mjs` (Läufe, Monate, Safari-Fassung).

## Rezepte, Kochbuchseiten, Strichcodes – mit KI (v3, 17.11.2026)

> Tobi: „ihm fehlen viele rezepte und zutaten. Lass doch per Api ne ki
> einbauen in der er seine eigenen rezepte in textform reinschreiben kann
> oder ne seite ausm kochbuch fotografieren aknn. Dann kann man ja kalorien
> je 100g sagen“ – und gleich danach: „und barcode scanner“.

Vorher (v1, v2) kannte die App ihre rund 200 Sachen, und was fehlte, trug man
von Hand ein. Jetzt gibt es unter der Suche zwei Knöpfe:

- **Strichcode.** Android (Chrome) liest ihn live mit der Kamera
  (`BarcodeDetector`, nur EAN/UPC), das iPhone kann das in Webseiten nicht –
  dort fotografiert man ihn, und die KI liest die Ziffern ab (wie Boxenstopp).
  Eintippen geht immer, die Prüfziffer wird geprüft. Nachgeschlagen wird bei
  **Open Food Facts** (frei, ohne Schlüssel; nur die Nummer geht hinaus). Das
  Produkt wird eine eigene Sache mit kcal je 100 g und der Portion der
  Packung; beim zweiten Scan kommt es ohne Netz aus den eigenen Sachen. Kennt
  Open Food Facts die Nummer nicht (oder ohne Kalorien): „Nährwerttabelle
  fotografieren“ (KI) oder „Selbst eintragen“.
- **Rezept oder Foto.** Rezept als Text oder Foto der Kochbuchseite (bis zu
  drei Fotos), dazu auf Wunsch die Zahl der Portionen; oder „Packung,
  Nährwerte“ mit dem Foto der Nährwerttabelle. Die KI liefert kcal und
  Kohlenhydrate je 100 g, das ganze Rezept, das Gewicht des fertigen Gerichts
  und „So hat die KI gerechnet“ (je Zutat). Die Portionen stellt man im
  Ergebnis um (1 bis 8), dann „Speichern und eintragen“ oder „Nur speichern“.
- **In Gramm eintragen:** Jede Sache mit kcal je 100 g (Strichcode, KI, und
  „Selbst eintragen“ mit „pro 100 g“) hat im Eintragen ein Feld „oder genau
  … g“, das sofort rechnet.

**Wo die KI läuft.** In der Supabase-Funktion `mahlzeit-ki`
(`supabase/functions/mahlzeit-ki/`, Projekt „Finanzdienste's Project“, neben
`amy-chat`) mit dem Anthropic-Schlüssel, der dort schon für „Frag mal“ liegt –
auf dem Handy liegt kein Schlüssel. Modell Claude Opus 5.5, Aufwand mittel,
festes JSON-Schema, bei einer Ablehnung springt ein anderes Modell ein
(`fallbacks: "default"`). Die Funktion kappt unmögliche Zahlen (mehr als
950 kcal je 100 g) und rechnet beim Rezept je 100 g aus Summe und Gewicht.
Kosten: rund 2 bis 5 Cent je Auswertung; sie stehen in `mahlzeit_ki` und, für
die Übersicht in „Frag mal“, in `fragmal_kosten` (App „mahlzeit“).

**Freischalt-Code.** Die Funktion antwortet nur mit einem Code (Kopf
`x-zugang`); gespeichert ist nur seine Prüfsumme in `mahlzeit_zugang`. Uwe
bekommt ihn im Link: `…/mahlzeit/#ki=ABCDE-FGHJK` – die App merkt ihn sich
(eigener Schlüssel `mahlzeit.ki.v1`, nicht in der Sicherung) und nimmt ihn aus
der Adresse. Unter *Mehr → KI und Strichcode* lässt er sich eintippen oder
entfernen. **iPhone:** Die App vom Home-Bildschirm hat einen eigenen Speicher,
deshalb zeigt die Startbildschirm-Karte in Safari den Code mit „kopieren“.
Grenzen: 30 Auswertungen je Code und Tag, 100 für alle zusammen.

- Code sperren: `update mahlzeit_zugang set aktiv = false where name = 'Uwe';`
- Neuer Code: zehn Zeichen aus `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, die
  SHA-256 der Zeichen (ohne Bindestrich, groß) als `hash` eintragen.

**Am 17.11. war das Anthropic-Guthaben leer** („Your credit balance is too
low“) – die Funktion lief, die KI nicht, „Frag mal“ genauso. Für so einen
Fehler (400/401/403/404 von Anthropic) sagt die App „Die KI ist gerade nicht
verfügbar. Sag Tobi Bescheid“ statt „gleich noch einmal versuchen“.

Geprüft in `tests/test-mz-ki.mjs` (die Funktion in Node, mit nachgebauter
Datenbank und KI), `tests/test-mz-scan.mjs` (die App, mit nachgebautem Open
Food Facts, nachgebauter Funktion und nachgebauter Kamera) und
`tests/test-mz-rechnen.mjs` (Prüfziffer, Open Food Facts lesen, Portionen).

## Sport (v4, 17.11.2026)

> Tobi: „Lass noch nen Sportmodus einbauen. Uwe brauch auch bewerglichkeit
> und so. Können wir ja basierend auf meiner workout app machen. Er soll auch
> eintragen können was er für Hanteln und Gewichte hat und so“ – dazu Fotos
> von Schwungstäben (seillose Battle Ropes) und einem Schwingstab, „und n
> wackelkissen“, „Hometrainer Fahrrad hat er auch“, „er meint er ist sehr
> steif“.

Ein fünfter Reiter **Sport**. Beim ersten Öffnen dort (nicht beim Start der
App) drei Fragen: was er zu Hause hat (Kurzhanteln mit den Gewichten je
Hantel, Heimtrainer, Schwungstäbe, Schwingstab, Wackelkissen, Matte), ob
etwas zwickt (Rücken, Knie, Schulter, Nacken, Hüfte), und ob Kraft zwei- oder
dreimal die Woche. „Ändern“ holt die Fragen zurück.

- **Beweglichkeit jeden Tag**, rund zehn Minuten, zehn Übungen von oben nach
  unten (Schultern, Nacken, Brust, Rumpf drehen, Katze–Kuh, Hüftbeuger,
  Beinbeuger, Wade, Gesäß, Schwingstab). Weil er sehr steif ist: sanfte
  Dauer (30–60 s), alles im Stehen oder Sitzen möglich; ohne Matte die
  Katze–Kuh im Stehen. Die Texte stammen aus der Workout-App (`CARE` in
  `js/injuries.js`), kopiert, nicht verlinkt – eine Änderung an Tobis Plan
  verschiebt Uwes App nicht.
- **Kraft & Ausdauer** zwei- oder dreimal die Woche, nie zwei Tage
  hintereinander: Rad zum Aufwärmen (sonst auf der Stelle gehen), Kniebeuge
  zum Stuhl (mit Hantel als Goblet), Liegestütz an der Wand, Rudern,
  Schulterdrücken im Sitzen, Beckenheben, Bird Dog, Bizeps, Einbeinstand auf
  dem Wackelkissen, Schwingstab, Schwungstäbe (3 × 30 s), Rad-Intervalle.
  Fehlt ein Gerät, kommt der Ersatz ohne; verträgt eine Beschwerde eine Übung
  nicht, fällt sie weg oder wird sanfter (Rücken: Schulterblätter statt
  vorgebeugtem Rudern; Schulter: kein Drücken, keine Schwungstäbe; Knie:
  keine Kniebeuge).
- **Die Hanteln:** Startgewicht ist die schwerste Hantel bis zum Zielwert der
  Übung (Goblet 8, Rudern 6, Bizeps 5, Schulterdrücken 4 kg). Nach jeder
  Hantelübung „zu leicht / passt / zu schwer“ – beim nächsten Mal die
  nächste bzw. leichtere Hantel, die er hat.
- **Die Einheit** läuft Schritt für Schritt: Name, Dosis, Gewicht,
  Anleitung, bei Zeitübungen eine Uhr (je Seite in zwei Hälften, Runden mit
  Pausen, Ton und Vibration beim Wechsel; der Bildschirm bleibt an).
  „Geschafft – weiter“ oder „Auslassen“; am Ende festgehalten.
- **Heimtrainer** lässt sich auch einzeln eintragen (Minuten, locker /
  mittel / zügig); mit einem Gewicht unter „Werte“ steht dabei, wie viele kcal
  ungefähr verbraucht wurden. Die verbrauchten kcal zählen nicht gegen das
  Essen – das bleibt eine eigene, ehrliche Zahl.
- **Auf „Heute“:** ist die Beweglichkeit noch nicht gemacht, eine Karte mit
  „Los geht’s“ (und, wenn dran, „Kraft & Ausdauer“). Am Hafertag rät die
  Sportseite zu Beweglichkeit oder lockerem Rad.
- Fest auf der Sportseite: Sport senkt den Blutzucker – mit Insulin oder
  solchen Tabletten Traubenzucker in Reichweite; stechender Schmerz heißt
  auslassen.

**Zeichnungen (v5).** Tobi: „Mach Zeichnungen für die Sportübungen.“ Jede
Übung hat eine Strichfigur in der Seitenansicht (`js/figuren.js`), mit Stuhl,
Wand, Türrahmen, Stufe, Matte, Hantel, Schwungstäben, Schwingstab,
Wackelkissen oder Rad. Die Figur pendelt langsam zwischen Ausgangs- und
Endstellung (SVG-Animation, 4 s); mit „Bewegung reduzieren“ steht sie still in
der Ausgangsstellung. Nicht die drehbaren 3D-Figuren der Workout-App
(`js/figure.js`): Die kennen weder Schwungstäbe noch Schwingstab, Wackelkissen
oder Heimtrainer. Geprüft in `tests/test-mz-sport.mjs` (jede Übung hat eine,
alle Punkte im Bild, Geräte mitgezeichnet, still bei reduzierter Bewegung).

Geprüft in `tests/test-mz-sport.mjs` (Auswahl je Gerät und Beschwerde,
Hanteln, was dran ist, die Einheit mit Uhr im Browser, Gewicht anpassen,
Heimtrainer, 340 px).

## Lebenszeichen an Tobi (v6, 18.11.2026)

> Tobi: „Und hat er die app schon genutzt?“ – Rückwirkend ging das nicht:
> Bis v5 verließ nichts das Handy. Dann: „ich hab die app ja selbst nicht und
> brauch sie nicht aber wenn ich dich hier frage sollst dus mir sagen können“.

Die App meldet höchstens alle drei Stunden (beim Öffnen und beim Weglegen)
**nur Zahlen des Tages** an die Tabelle `mahlzeit_nutzung` in Tobis
Supabase-Projekt (`js/lebenszeichen.js`): Einträge, Hafer-Mahlzeiten,
Sporteinheiten, Werte, eigene Sachen, Tage mit Einträgen insgesamt, Fassung,
ob sie vom Startbildschirm läuft, und eine Zufallskennung des Geräts. Nie ein
Name, eine Kalorie, ein Gewicht oder ein Blutzucker. Die App darf nur
einfügen (öffentlicher Schlüssel, RLS), lesen kann nur der geheime Schlüssel
– also Claude über den Supabase-Zugang, wenn Tobi fragt:

    select tag, max(essen) essen, max(hafer) hafer, max(sport) sport, max(werte) werte,
           max(tage) tage_gesamt, bool_or(als_app) als_app, max(at) zuletzt
    from mahlzeit_nutzung where geraet <> 'testclaude01' group by tag order by tag desc;

Steht offen im Hallo und unter *Mehr → Lebenszeichen an Tobi*, dort
abschaltbar (`stand.meldung`). Ohne Netz kein Fehler; es wird beim nächsten
Öffnen noch einmal versucht. Geprüft in `tests/test-mz-lebenszeichen.mjs`.

## Was Uwe isst, geht an Tobi – nach seinem Ja (v14, 26.11.2026)

Tobi: „Ja ich will das essen auch sehen. In meiner Master übersicht“. Bis
v13 ging das Essen nicht mit („Mach Variante 2“), und in der App stand das
auch so: „Was du isst, geht nicht mit.“ Deshalb schickt die App das Essen
nicht einfach mit, sondern **fragt Uwe einmal**.

**Jetzt gilt:**
- **Die Frage:** auf „Heute“, oben: „🍽 Darf Tobi auch sehen, was du isst?“,
  dazu was dann geht (was, wie viel, die Kalorien, die letzten 60 Tage) und
  dass es unter „Mehr“ wieder abzustellen ist. Knöpfe „Ja, darf er“ und
  „Lieber nicht“.
- **Wann die Frage kommt:** einmal, nur wenn schon etwas eingetragen ist und
  nicht gleich neben dem „Hallo“. Nach einer Antwort nie wieder.
  Gespeichert in `stand.essenTeilen` (true/false; fehlt = noch nicht
  gefragt).
- **Was geht:** nach „Ja“ die Einträge der letzten 60 Tage, mit Tag,
  Tageszeit, Name, Portion, Menge, Kalorien, Kohlenhydraten und Eiweiß für den
  ganzen Eintrag (kcal × Menge) und ob es Hafer war (`essenFuerTobi()` in
  `js/lebenszeichen.js`).
- **Wohin:** an die Datenbankfunktion `mahlzeit_essen_melden`
  (`supabase/essen.sql`), die die 60 Tage je Gerät in `mahlzeit_essen`
  ersetzt. Die Tabelle hat RLS ohne Regeln; lesen kann nur Tobi, über
  `mahlzeit_lesen(pass)` (Meine Apps).
- **Wann:** sofort nach „Ja“, sonst wie die Werte beim Öffnen, beim Weglegen
  und bei `online`, und nur, wenn sich etwas geändert hat. Über 60 KiB geht
  es ohne `keepalive`, das Chrome sonst ablehnt.
- **Abstellen:** unter *Mehr → Lebenszeichen an Tobi* „Was du isst, an Tobi:
  ja / nein“. „nein“ (oder das Lebenszeichen ganz aus) schickt einmal eine
  leere Liste, dann ist bei Tobi auch nichts mehr davon.
- **Ohne Netz:** nichts als geschickt gemerkt; es kommt von selbst nach.
- **Texte in der App:** Die Karte unter *Mehr*, das „Hallo“ und „Über die
  App“ sagen, ob das Essen mitgeht.

Geprüft in `tests/test-mz-essen.mjs`:
- vor der Antwort nichts
- nach „Ja“ die 60 Tage mit Kalorien für den ganzen Eintrag
- Unverändertes nicht doppelt
- „nein“ löscht bei Tobi
- „Lieber nicht“ schickt nie etwas, und die Frage kommt nicht wieder
- ohne Netz nichts verloren
- Lebenszeichen aus heißt kein Essen (und einmal löschen, wenn vorher
  geschickt)
- ohne Einträge und neben dem „Hallo“ keine Frage
- die Texte

## Uwes Werte gehen an Tobi (v13, 25.11.2026)

Tobi fragte: „Kannst du sehen welche werte er einträgt?“ Bis dahin nicht, das
Lebenszeichen (v6) schickte nur Anzahlen. Zur Wahl standen nur die Art oder
die Werte selbst. Tobi: „Mach Variante 2“. Uwe ist einverstanden („Uwe
meinte ich kann all seine gesundheitsdaten haben“, 21.11.).

**Jetzt gilt:**
- **Was die App schickt:** Gewicht, Blutzucker (mit Uhrzeit und „wann“),
  HbA1c, Schlaf und Schritte der letzten 60 Tage, mit Datum und Herkunft (⌚
  von der Uhr). Was Uwe isst, geht nicht mit.
- **Wann:** an die Datenbankfunktion `mahlzeit_werte_melden`, beim Öffnen,
  beim Weglegen und beim Ereignis `online`, aber nur, wenn sich seit dem
  letzten Mal etwas geändert hat.
- **Wohin:** Die Funktion ersetzt die 60 Tage je Gerät in `mahlzeit_werte`,
  so kommen auch Löschungen an. Sie läuft als security definer, mit dem
  öffentlichen Schlüssel aufrufbar. Die Tabelle hat RLS ohne Regeln, lesen
  geht nur mit dem geheimen Schlüssel.
- **Ohne Netz:** Die App merkt sich nichts als „geschickt“ und schickt beim
  nächsten Mal nach.
- **Abschalten:** Derselbe Schalter wie beim Lebenszeichen (*Mehr →
  Lebenszeichen an Tobi*) stellt beides ab.
- **Texte in der App:** Die Karte unter *Mehr*, das „Hallo“ und „Über die
  App“ sagen jetzt, dass die Werte an Tobi gehen.

**Für Tobi nachsehen** (Supabase, SQL):

```sql
-- Uwes Werte (welches Gerät Uwe ist, steht seit v19 in mahlzeit_name)
select tag, art, wert, uhr, wann, quelle from public.mahlzeit_werte
where geraet = (select geraet from public.mahlzeit_name where name = 'Uwe')
order by tag desc, art;
-- Gewicht im Verlauf
select tag, wert as kg from public.mahlzeit_werte where art = 'gewicht' order by tag;
```

Einheiten: Gewicht in kg, Blutzucker in mg/dl, HbA1c in %, Schlaf in Minuten,
Schritte als Anzahl.

Geprüft in `tests/test-mz-lebenszeichen.mjs`:
- nur Werte, kein Essen, 60 Tage
- beim Öffnen geschickt, ohne Änderung kein zweites Mal
- ein neues Gewicht ersetzt das alte
- abgeschaltet geht nichts
- ohne Netz nichts verloren, bei `online` kommt es nach

## Uwe muss nichts eintippen, Tobi sieht, warum die KI nicht konnte (v12, 21.11.2026)

Tobi: „Statt ihn nach einem freischalt Code zu fragen soll in solchen
Situationen dort stehen dass er tobi bitten soll den freischalt Code zu
schicken. Er selbst soll generell so wenig wie möglich machen. Aber können
wir nicht auch mit loggen ob die ais zb alle überlastet waren?“

**Vorher:** Ohne Code stand dort „Die KI ist noch nicht freigeschaltet. Dafür
brauchst du den Code aus dem Link …“ mit einem Eingabefeld. In
`mahlzeit_ki` stand je Anfrage nur ok oder nicht ok.

**Freischalten, jetzt:**
- Der Kasten sagt **„Bitte Tobi, dir den Freischalt-Code zu schicken.“**
- **„📨 Tobi um den Code bitten“** öffnet das Teilen-Menü mit einer fertigen
  Nachricht an Tobi (sonst WhatsApp).
- **„📋 Code von Tobi einfügen“** holt den Code aus der Zwischenablage. Es
  reicht, Tobis Nachricht zu kopieren, ob Link oder Code (`codeAusText` in
  `js/ki.js`).
- Eintippen geht nur noch unter „Code eintippen“, zugeklappt.
- Ein Link allein hilft auf dem iPhone nicht: Er öffnet Safari, nicht die
  App vom Home-Bildschirm, und die hat ihren eigenen Speicher.
- Wird ein Code mitten im Gebrauch abgelehnt (401), vergisst die App ihn und
  sagt „Der Freischalt-Code gilt nicht mehr – bitte Tobi um einen neuen“.

**Protokoll, jetzt:** `mahlzeit_ki` hat drei neue Spalten:
- `grund`: ok, ueberlastet, kontingent, zeit, guthaben, schluessel,
  unlesbar oder fehler. Bei einem Fehlschlag zählt der Grund von Gemini,
  nicht der vom Claude-Ersatz ohne Guthaben.
- `versuche`: je versuchtes Modell `{modell, grund, ms}`.
- `ms`: wie lange die Anfrage gedauert hat.

Die Funktion ist dafür als Version 10 ausgeliefert.

**Für Tobi nachsehen** (Supabase, SQL):

```sql
-- Die letzten Anfragen: was, ob es ging, warum nicht, wie lange
select at, art, ok, grund, modell, round(ms / 1000.0) as sekunden,
       jsonb_path_query_array(versuche, '$[*].grund') as versuche
from public.mahlzeit_ki order by at desc limit 20;
-- Wie oft war alles überlastet (je Tag)?
select date(at) as tag, count(*) filter (where grund = 'ueberlastet') as ueberlastet, count(*) as alle
from public.mahlzeit_ki group by 1 order by 1 desc;
```

Geprüft:
- `tests/test-mz-ki.mjs`: Grund und Versuche bei Erfolg nach zwei
  Überlastungen und wenn alles überlastet ist, dazu `grundVon`.
- `tests/test-mz-scan.mjs`: Kasten, Teilen, Einfügen ohne und mit Code, der
  Code aus Tobis ganzer Nachricht, 401 im Gebrauch.
- `tests/test-mz-rechnen.mjs`: `codeAusText`.

## Gemini und Tavily statt Claude (v11, 21.11.2026)

Tobi: „Wir benutzen in der anderen app ja gemini und tavily. Können wir doch
hier auch machen“.

**Vorher:** Seit v3 rechnete Claude (Opus 5.5) Rezepte, Kochbuchseiten und
Packungen aus. Der Anthropic-Schlüssel ist der von amy-chat. Weil auf ihm
seit dem 17.11. kein Guthaben ist, hat v8 die KI mit einem festen Schalter
ausgeblendet.

**Jetzt:**
- **Gemini zuerst.** Die Funktion `mahlzeit-ki` (Version 4) fragt zuerst
  Gemini (`gemini-3.8-flash`, Interactions-API, `store: false`). Das ist
  gebaut wie in Boxenstopp (`js/ki.js`), mit dem Secret `GEMINI_API_KEY`.
  Gemini ist kostenlos, dafür darf Google die Anfragen zum Verbessern nutzen.
  Hin geht nur das Rezept, das Foto oder das Suchwort, nichts über Uwe. Das
  steht so auch unter *Mehr → KI und Strichcode*.
- **Claude nur noch als Ersatz,** wenn Gemini hakt und der Anthropic-Schlüssel
  Guthaben hat.
- **Neu: „🔎 Im Internet nachsehen“.** Der Knopf steht unter den Treffern der
  Suche („Nicht dabei?“). Tavily sucht nach „… Kalorien Nährwerte pro 100 g“
  (Secret `TAVILY_API_KEY`, wie bei rezept-web in Boxenstopp). Gemini liest
  aus den fünf Ergebnissen kcal, Kohlenhydrate und Eiweiß je 100 g und eine
  übliche Portion ab, mit Quelle („Laut fddb.info“). Gilt nur eine Adresse
  aus den Ergebnissen, keine ausgedachte.
- **Eiweiß** liefert die KI jetzt mit, bei Rezepten, Packungen und der Suche.
- **Kein fester Schalter mehr.** Die App fragt die Funktion per GET, was
  eingerichtet ist (`{ ki, gemini, claude, suche }`, nur ja/nein). Ist die
  KI an, fragt sie alle zwölf Stunden, sonst jede halbe Stunde. Maßgeblich
  ist Gemini: Der Anthropic-Schlüssel ohne Guthaben schaltet nichts ein.
  Sobald Tobi den Gemini-Schlüssel einträgt, erscheinen „Rezept oder Foto“
  und die Suche bei Uwe von selbst, ohne neue Fassung.

**Live geprüft am 21.11., nachdem Tobi die Schlüssel eingetragen hatte:**
- „Leberkäsbrötchen“: 264 kcal und 10,6 g Eiweiß je 100 g, 1 Brötchen mit
  190 g, Quelle arise-app.com, nach 29 s.
- Linseneintopf (Rezept): nach 45 s.

Davor sind zwei Dinge aufgefallen:
- **Gemini war überlastet** (503 „high demand“). Jetzt geht es reihum weiter
  mit 3.8 → 3.7 → 3.6 → 3.5 → 3.5-lite (`GEMINI_MODELLE`, dieselbe Liste wie
  in Boxenstopp). Das Modell, das zuletzt geantwortet hat, kommt zuerst dran.
  Ist alles überlastet, sagt die App „gerade überlastet, in ein paar Minuten
  noch einmal“ und nicht „Sag Tobi Bescheid“. Das kam vorher vom Claude-Ersatz
  ohne Guthaben.
- **Gemini dachte ohne Vorgabe über 40 s nach** und schickte bis dahin nur
  „keep-alive“. Jetzt gilt `thinking_level: "low"` (wie die Angebote in
  Boxenstopp). Kennt ein Modell die Vorgabe nicht, fragt die Funktion einmal
  ohne sie.

Dazu kommen Zeitgrenzen: 30 s je Modell, nach 75 s kein neuer Versuch. Den
Datenstrom liest die Funktion Stück für Stück und hört beim Ende-Ereignis
auf. Der Test-Code dafür („Claude-Test 21.11.“ in `mahlzeit_zugang`) ist
wieder abgeschaltet.

**Stand beim ersten Ausliefern (vorher):** GET gab `{"ki":false,"gemini":false,"claude":true,"suche":false}`
zurück. In Supabase fehlen also beide Secrets, Tobi muss sie eintragen:

1. https://aistudio.google.com/apikey → „API-Schlüssel erstellen“ → kopieren.
2. Supabase → Projekt „Finanzdienste's Project“ → *Edge Functions* →
   *Secrets* → *Add new secret* → Name `GEMINI_API_KEY`, Wert einfügen →
   *Save*.
3. Genauso `TAVILY_API_KEY` mit dem Schlüssel von https://app.tavily.com
   (Boxenstopp hat dafür einen).

Geprüft in `tests/test-mz-ki.mjs`:
- der Datenstrom von Gemini
- der Gemini-Rumpf
- die Reihenfolge Gemini vor Claude, das Gratis-Kontingent
- die Suche: Begriff, Ergebnisse, Quelle, nichts gefunden, Tavily-Kontingent,
  ohne Schlüssel
- GET, auch nur mit Anthropic-Schlüssel

In `tests/test-mz-scan.mjs`, Abschnitt 8:
- der Knopf „Im Internet nachsehen“
- das Ergebnis mit Quelle und Eiweiß
- KI an, Suche aus
- die KI erscheint, sobald die Funktion „eingerichtet“ meldet

## Die Uhr schickt Schlaf und Schritte selbst (v10, 21.11.2026)

Tobi: „Doch Uwe meinte ich kann all seine gesundheitsdaten haben“, und auf
die Wahl zwischen der Bezahl-App „Health Auto Export“ und einem eigenen
Kurzbefehl: „Ne lass weg 2 machen. Ich kann das ja auch auf Uwes Handy
einrichten. Er kann ja n Pop up bekommen ‚an dieser Stelle muss Tobi was an
deinem Handy einrichten‘“.

**Was vorher galt (v9):** Schlaf und Schritte tippte Uwe von der Uhr ab. Der
Weg über einen Server war ausgeschlossen, weil seine Gesundheitswerte nicht
bei Tobi liegen sollten. Uwe ist jetzt einverstanden.

**Jetzt gilt:**
1. Die Uhr gibt ihre Werte an Apple Health. Ein Kurzbefehl „Mahlzeit Uhr“
   liest daraus Schlaf und Schritte der letzten zwei Tage.
2. Er schickt sie an die Supabase-Funktion `mahlzeit-uhr`
   (`supabase/functions/mahlzeit-uhr/`, `verify_jwt` false), zweimal am Tag
   über Automationen um 09:30 und 21:30.
3. Sie stehen dann in `mahlzeit_uhr`: ein Wert je Schlüssel, Art und Tag; ein
   späterer Lauf ersetzt den Wert. Das Rohe kommt 14 Tage lang in
   `mahlzeit_uhr_eingang`. Beide Tabellen haben RLS ohne Regeln, nur die
   Funktion kommt heran.
4. Die App holt die Werte beim Öffnen und beim Zurückkommen ab, höchstens
   alle zehn Minuten (`js/uhr.js`). Unter *Werte* stehen sie mit ⌚. Was Uwe
   selbst eingetragen hat, bleibt stehen.

**Der Schlüssel** entsteht in der App: 20 zufällige Zeichen in `stand.uhr.k`.
Er zieht mit der Sicherung um, und die Adresse des Kurzbefehls enthält ihn.
Ohne Schlüssel gibt die Funktion nichts heraus, und eine fremde Seite
bekommt auch mit ihm nichts (CORS, 403).

**Der Hinweis an Uwe:** Auf dem iPhone steht auf der Startseite: „⌚ Schlaf
und Schritte von deiner Uhr … muss Tobi einmal einrichten – Tobi richtet
ein / Später“. „Später“ blendet ihn aus; unter *Mehr → Uhr* geht es
jederzeit. Die Ebene „Für Tobi: Uhr verbinden“ zeigt die Adresse mit dem
Knopf „Adresse kopieren“ und die Anleitung, Schritt für Schritt mit den
deutschen Namen der Kurzbefehle-App. Dazu kommt „Ist etwas angekommen?“, das
sofort nachsieht und sagt, was fehlt.

**Was der Kurzbefehl schickt:** JSON `{ schlaf, schritte }`, je eine Zeile
pro Health-Sample:
- Schlaf: `Wert|Startdatum|Enddatum`
- Schritte, nach Tag gruppiert: `Startdatum|Wert`

Am iPhone hat das hier niemand nachgeprüft. Deshalb liest die Funktion
großzügig:
- Die Felder dürfen in beliebiger Reihenfolge kommen.
- Datumsangaben gehen als ISO 8601 oder deutsch.
- Zahlen dürfen eine Einheit oder einen Tausenderpunkt haben.
- „Im Bett“ und „Wach“ zählen nicht mit.
- Wenn iPhone und Uhr dieselbe Nacht melden, wird sie nur einmal gezählt.
- Eine Nacht gehört zu dem Tag, an dem Uwe aufwacht.
- Fehlt die Uhrzeit, sagt die Antwort „Zeit einschließen anschalten“.

**Grenzen:**
- Ist das Handy zur Automationszeit gesperrt, gibt iOS Health nicht heraus.
  Dann holt der nächste Lauf nach, weil er immer zwei Tage schickt. Kommt
  trotzdem tagelang nichts: als Auslöser „App wird geöffnet“ nehmen (steht
  in der Anleitung).
- Ruhepuls, Gewicht und Blutzucker kommen noch nicht mit. Das wäre je ein
  weiterer Block im Kurzbefehl.

**Für Tobi nachsehen** (Supabase, SQL):

```sql
select art, tag, wert, at from public.mahlzeit_uhr
where geraet <> 'testclaudeuhr0000001' order by tag desc, art;
-- was zuletzt roh ankam, wenn etwas nicht stimmt:
select at, werte, left(roh, 400) from public.mahlzeit_uhr_eingang order by at desc limit 5;
```

Schlaf steht in Minuten (435 = 7 Std 15 Min). Die Zeile
`testclaudeuhr0000001` ist vom Test beim Ausliefern am 21.11.

Geprüft in `tests/test-mz-uhr.mjs`: Lesen in allen Formen, die Funktion mit
nachgebauter Datenbank, das Übernehmen in den Stand, und in der App der
Hinweis, die Anleitung, das Nachsehen, das Abholen beim Öffnen und das
Trennen.

## Schlaf und Schritte von der Uhr (v9, 21.11.2026)

Tobi: „Er hat Sone smart watch. Kann man deren Werte nicht mit unserer App
connecten? Zb schlaf“, dann „Dann lass doch ne richtige app aus unserer
machen“ – und: „Er hat ein iphone“.

**Warum nicht automatisch:** Die Werte der Uhr liegen auf dem iPhone in
Apple Health. Darauf kommt nur eine echte iPhone-App. Für die braucht man
einen Mac mit Xcode und ein Apple-Entwicklerkonto (99 € im Jahr), und
verteilt wird sie über TestFlight. Davon ist nichts da (Tobi hat Android).

Der Umweg über einen Kurzbefehl hilft auch nicht: Ein Link aus Kurzbefehle
öffnet Safari, nicht die App vom Home-Bildschirm. Die hat auf dem iPhone
einen eigenen Speicher (siehe v3, der Code zum Mitnehmen), die Werte kämen
also nicht bei Uwes Einträgen an. Bliebe nur ein Weg über einen Server –
dann lägen Uwes Gesundheitswerte bei Tobi, und das soll nicht sein
(„Alles bleibt auf deinem Handy“).

**Jetzt gilt:** Unter *Werte* gibt es zwei neue Karten:
- **„😴 Schlaf“:** morgens die Zahl von der Uhr eintragen. Die App liest
  „7:30“, „7,5“, „7 30“, „7h30“ und „7 Std 30 Min“ und speichert Minuten,
  ein Wert je Nacht.
- **„👟 Schritte“:** abends eintragen, „8.432“ mit Tausenderpunkt geht.

Ab drei Einträgen steht der Schnitt der letzten sieben da. Die App bewertet
nichts, wie bei allen Werten.

Bekommt Tobi einmal Zugang zu einem Mac und einem Entwicklerkonto, ist die
echte App der nächste Schritt (HealthKit, Schlafanalyse). Bis dahin ist das
hier der Weg.

Geprüft in `tests/test-mz-rechnen.mjs` (Lesen, Schnitt, `ordnen`) und
`tests/test-mz-bedienung.mjs` (Eintragen, Ersetzen, Unsinn abgelehnt).

## KI aus, solange kein Guthaben da ist (v8, 19.11.2026)

Tobi: „Der Kollege testet die app jetzt. Es muss also alles außer die ki
optimal sein. Lass den ki Teil rausnehmen solange ich kein api hab“.

Vorher (v3–v7) zeigte die App die KI überall: „✨ Rezept oder Foto“ unter
der Suche, die Karte „KI und Strichcode“ mit Freischalten unter *Mehr*, auf
dem iPhone „Strichcode fotografieren“ und bei einem unbekannten Strichcode
„Nährwerttabelle fotografieren“. Ohne Anthropic-Guthaben endete jedes davon
mit „Sag Tobi Bescheid“.

Jetzt gilt der Schalter `KI_AN = false` in `js/ki.js`: An der Stelle von
„Rezept oder Foto“ steht „✎ Selbst eintragen“. *Mehr* hat keine KI-Karte
mehr, der Text „Über die App“ nennt nur noch Open Food Facts. Auf dem iPhone
tippt man die Nummer unter dem Strichcode ein, und die Startbildschirm-Karte
nennt keinen Code. Ein Link mit `#ki=…` merkt den Code trotzdem still, damit
es später ohne neuen Link geht. Der Code der KI bleibt in der App, die
Supabase-Funktion bleibt ausgeliefert.

**Wieder einschalten**, wenn Guthaben da ist: `KI_AN = true`, `VERSION` und
`FASSUNG` hochzählen, einmal echt testen.

Die Tests der KI-Oberfläche laufen weiter mit `oeffne({ ki: true })` aus
`tests/mz-hilfe.mjs`, das `KI_AN` beim Ausliefern umschreibt. Geprüft in
`tests/test-mz-scan.mjs`, Abschnitt 7: KI aus, nichts davon sichtbar.

## Uwes Plan: Eiweiß, Rezepte, Studio (v7, 19.11.2026)

Tobi hat den Verlauf eines anderen KI-Chats geschickt, in dem Uwe sein
Frühstück (Overnight Oats) hat ausrechnen lassen und einen Plan bekam:
Bürojob, einmal die Woche Fitnessstudio an den Maschinen, einmal zu Hause mit Hanteln, dazwischen Heimtrainer; Eiweiß
150–165 g am Tag; vier Meal-Prep-Gerichte. Auf die Frage, was davon in die
App soll: „Alles“.

- **Eiweiß wird mitgezählt:** jede der rund 210 Sachen hat Eiweiß je
  Portion (`EIWEISS` in `js/lebensmittel.js`, Richtwerte wie die kcal);
  „Heute“ zeigt „davon etwa … g Kohlenhydrate · … g Eiweiß“, das Eintragen
  ebenso. Selbst eintragen hat ein Feld für Eiweiß, der Strichcode liest es
  aus Open Food Facts (`proteins_100g`). Die KI liefert es noch nicht (das
  Schema der Funktion kennt es nicht – beim nächsten Ausliefern nachziehen).
  **Kein Eiweißziel:** Unter *Mehr → Tagesziel* steht, viel Eiweiß vorher mit
  dem Arzt zu besprechen – bei Blutzuckerproblemen sollten die Nieren einmal
  angeschaut sein. Wie bei den Hafertagen: keine Zahl, die die App vorgibt.
- **Neuer Bereich „Rezepte & Meal Prep“:** Overnight Oats (385 kcal),
  mit Skyr (455) und mit Eiweißpulver (450), Hähnchen-Kartoffel-Blech (590),
  Rinder-Chili (620), Thunfisch-Nudel-Pfanne (580), Puten-Reis-Pfanne (560),
  Magerquark mit Beeren (230) – je Portion, mit den Werten aus seinem Plan.
- **Studio im Sport:** Gerät „Fitnessstudio“; dann eine eigene Einheit mit
  Ergometer, Beinpresse, Brustpresse, Latzug (bei Schulter/Nacken der
  Ruderzug), Ruderzug, Beinbeuger sitzend, Schulterdrücken an der Maschine –
  mit Zeichnungen. Die App schlägt einmal die Woche das Studio vor, die
  übrigen Male zu Hause; beides zählt als Kraft (nie zwei Tage
  hintereinander). An jeder Maschine ein Feld fürs Gewicht, das beim nächsten
  Mal schon dasteht.

Geprüft in `tests/test-mz-rechnen.mjs` und `tests/test-mz-sport.mjs`.

## Heute

Tagessumme groß, darunter die Kohlenhydrate (für den Blutzucker zählen die
mehr als die Kalorien). Mit Tagesziel ein Balken: „von 2.000 · noch 760“,
darüber „… drüber“ in Orange, nicht in Rot. Die Einträge nach Tageszeit
(morgens, mittags, nachmittags, abends; vorgewählt nach der Uhrzeit, der
Döner um eins zählt zum Abend). Antippen: Menge und Tageszeit ändern oder
löschen, mit „Rückgängig“. Mit ‹ zu gestern und weiter zurück, zum
Nachtragen; in die Zukunft nicht. Unten die letzten sieben Tage als Säulen
(Hafertage mit 🌾) und der Schnitt der Tage mit Einträgen, ohne heute.

**Tagesziel** (*Mehr*): kein Ziel, 1.800, 2.000, 2.200, 2.500 oder eine
eigene Zahl. Dazu der Satz: Hat der Arzt eine Zahl genannt, die nehmen; sonst
sind 1.800–2.200 kcal für die meisten Männer, die abnehmen wollen, ein guter
Anfang. Gerechnet wird kein Bedarf – dafür bräuchte es die 30 Fragen.

## Hafertage

Grundlage ist das Infoblatt **„Intensive Hafertage“ der Deutschen
Diabetes-Hilfe** (diabetesDE, Juni 2017,
[PDF](https://www.diabetesde.org/system/files/documents/intensive_hafertage_patienten-infoblatt_begleitend_zum_beratungsgespraech_juni_2017.pdf)):

- je Hafertag drei Mahlzeiten aus je 75 g Haferflocken in rund 500 ml
  Wasser (süß) oder Gemüsebrühe (herzhaft), zusammen 225 g, 828 kcal,
  132 g Kohlenhydrate; dazu nur wenig Gemüse (50 g) oder Obst (25 g),
  Kräuter, Zitrone, nicht salzen;
- mindestens 4 Stunden Abstand, keine Zwischenmahlzeiten, rund 2 Liter
  Wasser oder ungesüßter Tee;
- zwei Wege: 2–3 Hafertage am Stück (oder 2 in einer Woche) und das alle
  3–4 Monate, oder regelmäßig 1, 2 oder 4 Hafertage im Monat;
- mit Insulin: vorher die Dosis mit der Praxis besprechen, an Hafertagen
  mindestens 7-mal messen; bei Unwohlsein oder Unterzucker die Praxis
  anrufen.

Wie oft, fragt die App den Kollegen seit v2 selbst (siehe unten „In der App
statt von Tobi“). Die Tage plant er im Monatskalender; drei Tage am Stück
zeigt „Heute“ als „Tag 2 von 3“.

**Auf der Startseite:** an einem Hafertag oben die Hafer-Karte mit Frühstück,
Mittag und Abend zum Abhaken (jeder Haken trägt den Haferbrei mit
275 bzw. 285 kcal ein, ein zweiter Tipp nimmt ihn wieder heraus), nach der
dritten „Geschafft“. Am Tag davor „Morgen ist Hafertag – Haferflocken (225 g)
und Gemüsebrühe im Haus?“, sonst der nächste geplante Tag oder, wenn im Monat
noch weniger geplant sind als gewünscht, „Hafertage im November: noch keiner
geplant“.

**Auf der Hafer-Seite:** zuerst der Hinweis zum Arzt (Insulin oder
Tabletten gegen Zucker → vorher besprechen; zittrig, schwummrig, kalter
Schweiß → Traubenzucker und die Praxis anrufen), dann Planen, eine
Einkaufsliste für die nächsten Hafertage, die Regeln und die Rezepte aus dem
Infoblatt. **Kalenderdatei:** je Hafertag ein ganztägiger Termin mit
Erinnerung um 18 Uhr am Abend davor – ohne Server ist das der einzige Weg,
dass das Handy erinnert, auch wenn die App zu ist.

## Werte

Gewicht (ein Wert je Tag, ein zweiter ersetzt den ersten; Verlauf als Linie
und „Seit … −2,4 kg“), Blutzucker in mg/dl mit Zeitpunkt (nüchtern, vor dem
Essen, nach dem Essen, sonst; Hafertage mit 🌾) und der Langzeitwert HbA1c
aus dem Befund. Ein Blutzucker unter 35 ist in mg/dl kaum möglich, in mmol/l
üblich: Bei „6,5“ fragt die App „sieht nach mmol/l aus – als 117 mg/dl
speichern?“, statt eine falsche Zahl abzulegen.

**Bewusst keine Bewertung der Werte.** Die App sagt nicht „zu hoch“ oder
„gut“, sie färbt nichts ein. Daneben steht fest derselbe Satz: Was die Werte
heißen, sagt der Arzt; Unterzucker merkt man an Zittern, Schwitzen,
Heißhunger, Schwindel – dann Traubenzucker. Grund: Die App geht an einen
Dritten. Mit Einordnung einzelner Werte wäre sie, anders als ein Tagebuch
mit Kalorienliste und Infoblatt, auf dem Weg zum Medizinprodukt – genau die
Grenze, die `schilddruese/README.md` („Keine Weitergabe an Dritte“) zieht.
Ausnahmen, beide auf Tobis Wunsch und beide übers Essen, nicht über Werte:
seit v32 der Hinweis, wenn das Eingetragene nicht zur Waage passen kann
(oben „Passt das Eingetragene zur Waage?“), seit v33 „5 am Tag“ und der
Wochenblick mit Tipps (oben „5 am Tag und der Wochenblick“).

## Daten

Alles in einem Schlüssel im localStorage des Handys, `mahlzeit.stand.v1`
(der KI-Code daneben in `mahlzeit.ki.v1`). Von sich aus geht nichts nach
draußen – kein Rückkanal, keine Zählung. Nur auf Tipp: die Nummer eines
Strichcodes an Open Food Facts, Rezepttext und Fotos an die KI (v3).

- **Im selben Ursprung** (`finanzdienste.github.io`) wohnen Workout,
  Schilddrüse, Boxenstopp und Body Check, und der localStorage gehört allen
  zusammen. Die App fasst nur Schlüssel mit `mahlzeit.` an; „Alles löschen“
  löscht nur diese, nie `localStorage.clear()` (geprüft: die Schlüssel der
  anderen bleiben).
- Jede Änderung liest den Stand frisch und schreibt ihn zurück – ein zweiter
  Tab überschreibt nichts. Beim ersten Speichern bittet die App den Browser,
  die Daten nicht von selbst wegzuräumen (`navigator.storage.persist`).
- Ein kaputter Speicher startet die App trotzdem (leer statt weiß);
  unbrauchbare Einträge fliegen beim Lesen raus (`ordnen()`).
- **Sicherung** (*Mehr*): als Datei `mahlzeit-sicherung-JJJJ-MM-TT.json`;
  Einlesen fragt vorher und lehnt fremde Dateien mit Grund ab. Ab sieben
  Tagen mit Einträgen erinnert „Heute“ daran, wenn die letzte Sicherung
  älter als 30 Tage ist („Später“ = 14 Tage Ruhe).
- **iPhone:** Safari löscht die Daten einer Seite, die ein paar Wochen nicht
  geöffnet wurde – vom Home-Bildschirm aus nicht. Das steht im Hallo und
  unter *Mehr*.

## Offline und Aktualisierung

`sw.js` wie in der Schilddrüsen-App: Seite und Module nur aus dem Vorrat; der
Vorrat entsteht nur bei der Installation und nur vollständig. `VERSION` in
`sw.js`, `FASSUNG` in `js/app.js` und die Fassung oben in `index.html`
zusammen hochzählen (`test-mz-offline.mjs` vergleicht sie). Kommt eine neue
Fassung, lädt die App einmal neu – aber nicht, während „Essen eintragen“
offen ist; dann danach.

### Seite und Code aus einer Fassung (v45, 30.12.2026)

Bis v44 kam die Seite zuerst vom Netz und nur der Code aus dem Vorrat: Beim
ersten Öffnen nach einem Update lief die neue Seite mit dem alten Code. Fehlte
dem ein Element, brach er ab; nachgestellt mit einem umbenannten `#ansicht`
gab es Fehler, bis die App nach gut einer Sekunde neu lud. Jetzt kommt beides
immer aus derselben Fassung, und die App geht auch bei schlechtem Netz sofort
auf. Wie es gebaut ist und warum das Skript ganz oben in `index.html` stehen
bleiben muss, steht in der `README.md` der Workout-App unter derselben
Überschrift. Auch mit WebKit durchgespielt, der Technik hinter Safari (Uwe hat
ein iPhone). Test: `tests/test-mz-update.mjs`.

Der Worker der Workout-App (`../sw.js`) gilt formal für den ganzen Ordner
`/Workout/` und lässt `/mahlzeit` seit v264 ausdrücklich in Ruhe – vorher
lieferte er dort offline die Workout-App aus (der Test war gegen v263 rot).

**Bekannte Grenze wie bei Freizeit:** Auf einem Android-Handy, auf dem die
Workout-App installiert ist, rechnet Chrome diesen Ordner der Workout-App zu
und bietet „Mahlzeit“ womöglich nicht als eigene App an. Für den Kollegen
spielt das keine Rolle (er hat Workout nicht). Soll Mahlzeit ein eigenes
Repository bekommen, bleiben seine Einträge trotzdem: Der localStorage hängt
am Ursprung `finanzdienste.github.io`, nicht am Pfad – nur das Symbol auf dem
Startbildschirm müsste er neu anlegen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Gerüst: Kopf, Leiste unten, Platz für Ansicht, Ebene und Meldung |
| `js/app.js` | Oberfläche – Heute, Hafer, Werte, Mehr, die Ebene „Essen eintragen“ |
| `js/rechnen.js` | alles Rechnen ohne Seite: Suche, Summen, Tage, Hafertage, Kalenderdatei, Sicherung |
| `js/lebensmittel.js` | die Liste: Kennung, Name, Portion, kcal, Kohlenhydrate, Eiweiß, Bereich, Suchwörter, Tipp |
| `js/speicher.js` | localStorage, nur Schlüssel mit `mahlzeit.` |
| `js/strichcode.js` | Prüfziffer, Open Food Facts, Kamera (`BarcodeDetector`) |
| `js/vorrat.js` | Vorrat (v37): Zutat erkennen, Haltbarkeit, Rezepte aus dem, was da ist; KI-Rezepte (v38) |
| `js/fuehrung.js` | Führung durch das Neue (v39): Frage zum Ingwershot, sieben Schritte |
| `js/aufgaben.js` | Aufgabe der Woche (v38): sechs Aufgaben, Helfer aus den Einträgen, Teller abhaken; v40: Portion einschätzen, Baukästen, Uhrzeiten, Notizen, Termin-Text |
| `js/figuren.js` | Strichfiguren der Sportübungen, Start- und Endstellung |
| `js/sport.js` | Sport: Übungen, Auswahl nach Geräten und Beschwerden, Hanteln, was heute dran ist |
| `js/ki.js` | Freischalt-Code, Anfrage an `mahlzeit-ki`, Fotos verkleinern |
| `supabase/functions/mahlzeit-ki/` | die Funktion: `handler.ts` (ohne Deno und SDK, in Node geprüft), `index.ts` (SDK und Datenbank) |
| `sw.js` | Service Worker, Vorrat `mahlzeit-…` |
| `icon.svg` | Symbol; PNGs mit `node tools/mahlzeit-icons.mjs` |

Die Kennungen in `js/lebensmittel.js` ändern sich nie – alte Einträge und
„Oft bei dir“ hängen daran. Neue Sachen einfach anhängen.

## Tests

- `tests/test-mz-rechnen.mjs` (ohne Browser): die Liste (keine doppelten
  Kennungen, keine Sache mit mehr Kohlenhydraten, als ihre Kalorien
  hergeben, Haferbrei dreimal ≈ 828 kcal), die Suche, Mengen, Tage über die
  Zeitumstellung, Hafertage, Kalenderdatei (CRLF, 75 Oktette, das Emoji
  bleibt ganz), mmol/l, Sicherung.
- `tests/test-mz-bedienung.mjs`: der ganze Weg des Kollegen im Browser, vom
  ersten Öffnen ohne Fragen bis Sicherung, Alles löschen und Einlesen, dazu
  der Hafertag selbst und 340 px Breite.
- `tests/test-mz-offline.mjs`: SHELL vollständig, ohne Server öffnen, neben
  der Workout-App.
- `tests/test-mz-einrichten.mjs`: Startbildschirm je Handy, die Hafer-Frage,
  Runden am Stück.
- `tests/test-mz-ki.mjs`, `tests/test-mz-scan.mjs`: KI und Strichcode (v3).
  Kein Test geht ins echte Netz – `mz-hilfe.mjs` sperrt Supabase und Open
  Food Facts, jeder Test baut sie nach.

`node tests/lauf.mjs test-mz-`

## Offen

- Die erste echte Auswertung, sobald das Anthropic-Guthaben aufgeladen ist.

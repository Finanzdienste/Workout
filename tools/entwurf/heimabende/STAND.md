# Heim-Abende bei „Büro + Zuhause" – Zwischenstand (20.12.2026, nicht ausgeliefert)

> „Kann man nicht den ganzen Plan generell so umstellen dass möglichst viele
> Übungen im Büro machen Kann und die Übungen die nicht im Büro gehen möglichst
> aufs Wochenende schieben?" – Tobi, Dezember 2026; „ja bau das so" am 20.12.

Dieser Ordner ist ein Entwurf. An der App und an den vier ausgelieferten Plänen
ist nichts geändert. Er wird aufgelöst, sobald entschieden ist, wie es
weitergeht (unten „Offen").

## Was fertig ist

**Im Generator** (`tools/build-plan.py`, im Hauptzweig der Datei, mit Kommentar
bei `HEIMABENDE`):

* `zu_hause()` – was bei „Büro + Zuhause" zu Hause bleibt: `zuhause` in
  `tools/exercise-meta.json` (neu, neun Übungen: Last oder Boden) und alles,
  dessen Fassung ohne Hanteln die Klimmzugstange braucht.
* Zwei Kriterien in jeder Rangfolge von `split_exakt()`, direkt vor `laengste`
  und damit hinter gleich, selten, luecke (und ausreisser): `heimabende`
  (Werktage mit wenigstens einer Übung für zu Hause) und `heimuebungen`
  (Auftritte solcher Übungen an Werktagen). **Ohne Schalter sind sie aus** –
  die ausgelieferten Pläne kommen dann Byte für Byte wieder heraus;
  `WK_HEIM=1` schaltet sie ein.
* Hart, nur mit `WK_NUR_TAGE`: kein Tag gibt einer Gruppe mehr als ihr
  stärkster im Vergleichsplan (mit Hanteln; ohne Hanteln und in der Mischung
  „Büro + Zuhause" als Dichte mit drei Sätzen je Auftritt, die echten Sätze
  hält danach `bw_verteilen()` als erstes Ziel).
* **Vorsorge**: Muss eine Woche den Abstand lockern, geht der Lauf eine Woche
  zurück und verlangt dort, dass jede Gruppe spät genug zuletzt drankommt
  (Cut, Woche 20). Danach lockert kein Plan mehr etwas.
* Zum Messen: `WK_STOPP=tage` (nur die Tage, 9 s je Plan), `WK_TERMINE_MIN=2`.

**Gerechnet** (`plaene/`, je Plan die Datei und der Kopf des Berichts), nur die
Tage neu, Wochenmengen je Übung unverändert:

| | Heim-Abende je Woche | Heimübungen werktags → samstags (21 Wochen) | Umbau je Einheit, alles zu Hause |
| --- | --- | --- | --- |
| Aufbau | 3,00 → 1,76 | 147/37 → 80/104 | 3,452 → 3,595 |
| Bauch, Beine, Po | 3,00 → 2,10 | 219/36 → 133/122 | 3,095 → 3,226 |
| Cut (Tobis Plan) | 3,00 → 2,05 | 166/15 → 90/91 | 2,845 → 2,952 |
| Oberkörper | 3,00 → 2,05 | 169/20 → 93/96 | 3,036 → 3,190 |

Gegen die ausgelieferten Pläne gemessen (`messen/vergleich.py`): Wochensätze je
Übung gleich; je Gruppe in jeder Woche mindestens so viele Termine; kein
größerer Abstand; kein stärkerer Tag mit Hanteln; 48 Stunden in allen drei
Trainingsarten; Bewegungspaare und Einheitenlängen gleich; 84 von 84 Einheiten
verschieden. Ohne Hanteln und in der Mischung hält der stärkste Tag im Aufbau
und im Cut, im Oberkörper liegt er zusammen 0,2 Sätze darüber, im
Bauch-Beine-Po-Plan 2,7. Feinere Zahlen schwanken um ein, zwei Fälle in beide
Richtungen (Abstände über fünf Tage, Tage über sechs Sätze).

Für „Büro + Zuhause" sinkt auch der Umbau (nur was zu Hause gemacht wird:
Aufbau 7,2 → 5,2 je Woche, Cut 7,4 → 5,1); wer alles zu Hause macht, baut je
Einheit etwas öfter um (Tabelle). Der Samstag wird länger (Aufbau rund 43 →
52 Minuten nach der Formel der App).

**Ein Abend statt zwei geht nicht ohne Abstriche.** Mit `WK_TERMINE_MIN=2` (eine
Gruppe darf von drei auf zwei Termine fallen): Aufbau 1,33 (Gesäß 2,71 → 2,19,
Rücken 2,57 → 2,33 Termine je Woche), Cut 1,90, Bauch-Beine-Po 2,00,
Oberkörper 2,14.

## Der Haken: die Wochentage wandern

Der Plan ist für Montag, Mittwoch, Freitag, Samstag gerechnet. Fällt ein
Trainingstag aus, schiebt `catchUpPlan()` den ganzen Rest um so viele Tage –
die Abstände bleiben, die Wochentage nicht. Tobi lag am 16.12. im Takt
(Einheiten 23, 24, 25 auf Fr, Sa, Mo), verpasste Mittwoch und Donnerstag und
trainiert seit dem 18.12. Mi/Fr/So/Mo: Die „Samstags-Einheit" (vierte der
Woche) liegt auf dem Montag.

Mit dem neu verteilten Plan, je nachdem wie verschoben – Cut, Heim-Abende je
Woche und Minuten Training zu Hause an Werktagen (Formel der App), alt → neu:

| Verschoben um | Tage | Heim-Abende | Minuten abends | Abende mit vier oder mehr Heimübungen |
| --- | --- | --- | --- | --- |
| 0 | Mo Mi Fr Sa | 3,00 → 2,05 | 66 → 35 | 0,33 → 0,10 |
| 1 | Di Do Sa So | 2,00 → 2,00 | 42 → 34 | 0,14 → 0,10 |
| 2 | Mi Fr So Mo | 2,62 → 3,00 | 47 → 72 | 0,14 → 1,10 |
| 3, 4 | Do Sa Mo Di · Fr So Di Mi | 2,62 → 2,05 | 53 → 58 | 0,33 → 1,10 |
| 5, 6 | Sa Mo Mi Do · So Di Do Fr | 2,62 → 2,05 | 48 → 53 | 0,19 → 1,00 |

Im Aufbau dasselbe Bild (im Takt 3,00 → 1,76 und 59 → 34 Minuten, verschoben
um 2: 3,00 → 2,76 und 56 → 78). Fest verteilt bringt es also nur im Takt
etwas; verschoben um 2 – Tobis Lage am 20.12. – ist es schlechter als heute,
und sonst steht die lange Heim-Einheit an einem Werktag.

## Offen (wartet auf Tobi)

Damit es bei wandernden Wochentagen hält, müsste die App die Verteilung jeder
neuen Woche nach den echten Wochentagen wählen: je Plan fünf Verteilungen
(Wochenende auf der 4., der 3. und 4., der 3., der 2., der 1. Einheit), nur
für „Büro + Zuhause", die normalen Pläne blieben für alle anderen unverändert.
Angefangene Wochen behalten ihre Verteilung (am Protokoll gemerkt). Beim
Wechsel der Lage kann eine Gruppe, die nur einmal die Woche drankommt, einmal
länger pausieren als sonst (Beinbeuger: bis 12–14 statt 7–9 Tage) – die App
müsste dann für eine Woche bei der alten Verteilung bleiben. Das ist ein
Umbau am Kern (js/plan.js, js/store.js, js/data.js, Kalender-Vorschau).

## Was hier liegt

* `plaene/` – die vier neu verteilten Pläne (Lage 0) samt Berichtskopf.
* `test-heimabende.mjs` – der Test für die fest verteilte Fassung (gehört nach
  `tests/`, braucht `tests/heimabende-stand.json` und die Pläne unter
  `tools/`; Stand der Pläne davor: standard 5d06c61de5e8, bbp f689fd6497f1,
  cut 345241a49404, oberkoerper 49ced3ea3450).
* `app-eine-quelle.patch` – `js/buero.js` liest `zuhause` aus den Übungsdaten
  statt aus einer eigenen Tabelle, `tools/build-data.py` reicht es durch.
* `plan-frisch.patch` – `zuhause` und die Stange als Eingaben des Plans.
* `messen/` – die Messskripte dieses Tages (Pfade zeigen auf den Notizordner
  der Sitzung; `uebungen.json` ist die Einordnung jeder Übung).

Nachrechnen (scipy nötig, `pip install scipy`):

    WK_HEIM=1 WK_STOPP=tage WK_OUT=/tmp/t.json WK_NUR_TAGE=1 WK_REIHUNG=einheiten python3 tools/build-plan.py cut
    WK_STOPP=tage WK_OUT=/tmp/t0.json WK_NUR_TAGE=1 WK_REIHUNG=einheiten python3 tools/build-plan.py cut

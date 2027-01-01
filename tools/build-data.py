#!/usr/bin/env python3
"""Erzeugt js/data.js aus der Excel-Quelle.

    python3 tools/build-data.py

Liest data/Workoutplan_mit_Bodyweight_Equivalent.xlsx (Spalte A Datum,
Spalte B Hantel-Workout, Spalte C Bodyweight-Aequivalent), verbindet die
Uebungen zeilenweise mit den Hinweisen aus tools/exercise-meta.json und
schreibt js/data.js. Keine Abhaengigkeiten ausser der Standardbibliothek.
"""

import datetime
import hashlib
import json
import pathlib
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
XLSX = ROOT / 'data' / 'Workoutplan_mit_Bodyweight_Equivalent.xlsx'
META = ROOT / 'tools' / 'exercise-meta.json'
OUT = ROOT / 'js' / 'data.js'
PLAN_OVERRIDE = ROOT / 'tools' / 'plan.json'
# Weitere Trainingsfokusse: tools/plan-<name>.json, erzeugt mit
# `python3 tools/build-plan.py <name>`. Alle wandern zusammen nach js/data.js;
# welcher gilt, entscheidet die App.
VARIANT_GLOB = 'plan-*.json'
# Büro + Zuhause: die Lagen des Wochenendes, in der Reihenfolge, in der die App
# sie bei Gleichstand nimmt (js/lage.js) – siehe LAGEN in tools/build-plan.py.
LAGEN = ('4', '34', '3', '2', '1')
WOCHE = 4                 # Einheiten je Woche

# Abgeschaffte Fokusse und wohin sie führen.
#
# Ein Fokus steht im Browser des Nutzers, nicht in der App. Wird eine Variante
# gestrichen, findet der Browser beim nächsten Laden einen Schlüssel, den es
# nicht mehr gibt – und fiel bisher stillschweigend auf den Standardplan
# zurück. Still ist hier das Problem: `state.focus` blieb auf 'kurz' stehen,
# während der ausgewogene Plan lief. Zwei Werte, die dasselbe meinen sollen,
# gingen dauerhaft auseinander, und `restorable()` in js/store.js hätte danach
# ein Protokoll aus dem alten Plan in den neuen zurückgeholt.
#
# Deshalb hier ein benannter Nachfolger statt eines Fallbacks. Die Zuordnung
# ist nicht beliebig: „Kurz und knapp" wollte weniger Volumen bei gleicher
# Abdeckung – das ist „Cut". „Beine ernst gemeint" wollte Beine mit eigenem
# Ziel – das ist „Bauch, Beine, Po". `name` steht dabei, weil die App dem
# Nutzer sagen soll, *woher* er kommt, und der Name sonst mit der Variante
# verschwunden wäre.
# `uebungen` ist die Zahl der Übungen je Einheit des *alten* Plans, und sie steht
# hier, weil sie sonst nirgends mehr steht: Die Plandateien sind gelöscht.
#
# Ohne sie geht beim Umzug die Trainingsgeschichte verloren. Gemessen: Ein Gerät
# mit einer vollständigen „Kurz und knapp"-Runde – 96 Einheiten, 1230 Sätze –
# schrieb beim automatischen Umzug eine Bilanz von {0, 0, 0} in die Ablage. Denn
# js/data.js hat zu diesem Zeitpunkt längst den Nachfolgeplan geladen, während
# das Protokoll noch nach den Einheiten des alten abgelegt ist; gezählt wurde
# damit ein Cut-Plan gegen ein Kurz-Protokoll.
#
# Mehr als diese Zahl braucht es nicht: Ob eine Einheit fertig war, hängt daran,
# ob zu *jeder* geplanten Übung ein Satz abgehakt ist – die Übungen selbst
# stehen mit ihrer ID im Protokoll. Rund 400 Byte gegen ein halbes Jahr
# Trainingsgeschichte.
FOKUS_ERSATZ = {
    'kurz': {
        'nach': 'cut', 'name': 'Kurz und knapp',
        'uebungen': [4, 5, 4, 4, 5, 4, 4, 4, 5, 5, 4, 4, 5, 4, 4, 4, 5, 5, 4, 4, 5, 5, 3, 4,
                     4, 5, 4, 4, 5, 5, 3, 4, 5, 4, 4, 4, 4, 5, 4, 4, 4, 5, 4, 4, 4, 5, 4, 4,
                     4, 5, 4, 4, 4, 5, 4, 4, 5, 5, 3, 4, 5, 4, 4, 4, 5, 5, 4, 4, 5, 5, 4, 4,
                     4, 5, 4, 4, 5, 4, 3, 4, 5, 4, 4, 4, 4, 5, 4, 4, 5, 4, 4, 4, 5, 4, 3, 4],
    },
    'beine': {
        'nach': 'bbp', 'name': 'Beine ernst gemeint',
        'uebungen': [7, 6, 7, 6, 6, 6, 6, 6, 7, 7, 6, 6, 7, 6, 6, 6, 6, 7, 6, 6, 7, 7, 6, 6,
                     7, 7, 6, 6, 6, 6, 6, 7, 7, 6, 6, 6, 6, 6, 6, 7, 7, 6, 6, 6, 7, 6, 7, 6,
                     6, 7, 6, 6, 6, 7, 6, 6, 7, 6, 5, 7, 7, 6, 6, 6, 6, 6, 6, 6, 7, 6, 6, 6,
                     7, 7, 6, 7, 6, 7, 7, 6, 6, 6, 6, 7],
    },
}

DEFAULT_TARGET = 10   # Sätze je Muskelgruppe und Woche, wenn plan.json fehlt
DEFAULT_CAP = 10      # Obergrenze je Gruppe, wenn plan.json fehlt
DEFAULT_REST = {'days': 2, 'direct': 0.5}   # Erholung, wenn plan.json fehlt
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
LINE_RE = re.compile(r'^(\d+)×\s*(.+?)\s*\(([^()]*)\)\s*$')
EXCEL_EPOCH = datetime.date(1899, 12, 30)


def read_rows(path):
    """Zeilen des ersten Blattes als {Spaltenbuchstabe: Text}."""
    with zipfile.ZipFile(path) as z:
        shared = [
            ''.join(t.text or '' for t in si.iter(NS + 't'))
            for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(NS + 'si')
        ]
        sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))

    for row in sheet.iter(NS + 'row'):
        cells = {}
        for c in row.iter(NS + 'c'):
            col = ''.join(ch for ch in c.get('r') if ch.isalpha())
            v = c.find(NS + 'v')
            if v is None:
                continue
            cells[col] = shared[int(v.text)] if c.get('t') == 's' else v.text
        yield cells


def parse_block(text, has_title):
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    if has_title:
        lines.pop(0)
    out = []
    for line in lines:
        m = LINE_RE.match(line)
        if not m:
            sys.exit(f'Zeile nicht lesbar: {line!r}')
        out.append({'sets': int(m.group(1)), 'name': m.group(2), 'reps': m.group(3)})
    return out


# --- Aus dem Geraetetext wird eine pruefbare Angabe ---------------------
#
# `dbEquip`/`bwEquip` sind Fliesstext fuer den Menschen: "Kurzhanteln",
# "Klimmzugstange tief + Rucksack". Die App kann daran nicht entscheiden, ob
# eine Uebung gerade moeglich ist - dafuer braucht sie Schluessel.
#
# WARUM EINE TABELLE UND KEINE MUSTERSUCHE: Ein /band/i faende auch
# "Handtuch"-Faelle nicht. Vor allem aber schwiege es bei einem neuen Text.
# Eine Tabelle mit Volltreffer bricht den Bau ab, sobald in exercise-meta.json
# ein Geraet auftaucht, das hier nicht steht - und das ist genau der Moment, in
# dem jemand entscheiden muss, ob man es abwaehlen koennen soll.
#
# Ein Eintrag ist eine Liste von Alternativgruppen (UND ueber ODER):
# ["band", "stange"] heisst "Band und Klimmzugstange", [] heisst "braucht
# nichts, was fehlen koennte". Die ODER-Seite ("kurzhantel|sz") ist seit dem
# 25.09. unbenutzt: Jeder Geraetetext nennt genau ein Geraet, kein "oder" -
# siehe tools/pruefung/geraete.py.
#
# NICHT AUFGEFUEHRT SIND MOEBEL: Stuhl, Sofa, Treppenstufe, Handtuch, Buch,
# Polster, Rucksack. Wer keinen Stuhl hat, hat andere Sorgen; und ein Rucksack
# ist ueberall. Was hier fehlt, gilt als immer vorhanden.
GERAET_AUS_TEXT = {
    'Kurzhantel': ['kurzhantel'],
    'Kurzhanteln': ['kurzhantel'],
    'Kurzhantel + Hantelscheiben': ['kurzhantel'],
    # Die Scheibe kommt vom Kurzhantelsatz.
    'Scheibe': ['kurzhantel'],
    'SZ-Stange': ['sz'],
    'Langhantel': ['langhantel'],
    'Langhantel + Polster': ['langhantel'],
    'Loop-Band': ['band'],
    'Loop-Band + Stuhl': ['band'],
    'Loop-Band + Klimmzugstange': ['band', 'stange'],
    'Klimmzugstange': ['stange'],
    'Klimmzugstange (+ Stuhl)': ['stange'],
    'Klimmzugstange + Rucksack': ['stange'],
    'Klimmzugstange tief': ['stange'],
    'Klimmzugstange tief + Rucksack': ['stange'],
    'Tischkante': [],
    'Handtuch, glatter Boden': [],
    'Sofakante': [],
    'Stuhl': [],
    'Treppenstufe': [],
    'festes Buch': [],
    'Rucksack': [],
    # Zwei gefuellte Flaschen sind kein Geraet, sondern der Kuehlschrank. Sie
    # stehen hier, weil die seitliche Schulter sonst als einzige Gruppe ganz
    # leer ausgeht - gemessen: 1,8 statt 10 Saetzen je Woche ohne Band und
    # Hanteln. Siehe flaschen-seitheben.
    'zwei volle Flaschen': [],
    # Eine Schreibweise. Es standen einmal vier da („Ohne Gerät", „ohne Gerät",
    # „ohne" …), und die Übungskarte zeigt den Text roh – dieselbe Angabe sah
    # je Übung anders aus. Eine abweichende bricht jetzt den Bau ab.
    'Ohne Gerät': [],
    'Ohne Gerät (optional zwei Bücherstapel)': [],
}


# Die Gründe, aus denen eine Übung von sich aus zu Hause bleibt – dieselben
# Schlüssel wie BUERO_GRUND in js/buero.js ('stange' kommt aus dem Gerät).
ZUHAUSE_GRUENDE = {'last', 'boden', 'sitz'}


def braucht(text, wo):
    if text not in GERAET_AUS_TEXT:
        sys.exit(f'{wo}: unbekanntes Geraet {text!r}. Eintragen in GERAET_AUS_TEXT '
                 f'(tools/build-data.py) - und dabei entscheiden, ob man es in den '
                 f'Einstellungen abwaehlen koennen soll.')
    # Die Alternativgruppe bleibt ein String mit Strich statt einer
    # verschachtelten Liste: So steht in js/data.js eine Zeile je Uebung und
    # nicht vier. Getrennt wird beim Pruefen, siehe erfuellt() in js/vorrat.js.
    return list(GERAET_AUS_TEXT[text])


# Geraete, die man hochnehmen und ablegen muss. Wo eine Uebung eines davon
# zeichnet, verlangt tools/pruefung/geraete.py den Text dazu (dbHeben):
#
#     "Sag am besten bei jeder Uebung auch immer wie man das Gewicht am
#      besten zuhause hochnimmt und ablegt wenn man alleine ist und so"
#
# Band und Klimmzugstange stehen nicht hier: Da wird nichts gehoben, das Anlegen
# steht im Hinweis. Ohne Hanteln gibt es keine Last, also auch kein bwHeben.
MIT_LAST = {'dumbbells', 'onehand', 'goblet', 'barbell', 'szbar', 'hipbar', 'plate', 'backpack'}


def kurz(m, feld='kurz'):
    """Der kurze Name fuer die Leiste oben im Training (v307).

    `kurz`, fuer die Fassung ohne Hanteln `bwKurz`, wo sie anders heisst. Ein
    senkrechter Strich ist eine Trennstelle („Waden|heben") und wird zum
    weichen Trennstrich - in der JSON-Datei waere der unsichtbar.
    """
    return (m.get(feld) or m['kurz']).replace('|', '\u00ad')


def heben(m, modus):
    text = m.get(f'{modus}Heben')
    return {'heben': text} if text else {}


def muscles(shares):
    """Muskeln nach Anteil, der größte zuerst.

    Die Körperkarte hebt den ersten voll hervor und den Rest gedämpft; damit
    ergibt sich das direkt aus den Anteilen und kann nicht auseinanderlaufen.
    """
    return [m for m, _ in sorted(shares.items(), key=lambda x: -x[1])]


def slug(s):
    s = s.replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', s.lower())).strip('-')


def main():
    meta = json.loads(META.read_text(encoding='utf-8'))
    catalog = {}
    plan = []

    for cells in read_rows(XLSX):
        raw_date = cells.get('A', '')
        if not re.fullmatch(r'\d+(\.\d+)?', raw_date or ''):
            continue  # Kopf- und Fusszeilen ueberspringen
        date = (EXCEL_EPOCH + datetime.timedelta(days=int(float(raw_date)))).isoformat()

        dumbbell = parse_block(cells.get('B', ''), has_title=True)
        bodyweight = parse_block(cells.get('C', ''), has_title=False)
        if len(dumbbell) != len(bodyweight):
            sys.exit(f'{date}: {len(dumbbell)} Hantel- vs. {len(bodyweight)} Bodyweight-Uebungen')

        items = []
        for db, bw in zip(dumbbell, bodyweight):
            key = slug(db['name'])
            if key not in meta:
                sys.exit(f'Kein Eintrag in exercise-meta.json fuer {key!r} ({db["name"]})')
            entry = catalog.get(key)
            if entry is None:
                m = meta[key]
                catalog[key] = {
                    'id': key,
                    'group': m['group'],
                    'weight': m['dbWeight'],       # Startgewicht in kg, null = ohne Zusatzlast
                    'step': m['dbStep'],           # sinnvolle Steigerung in kg
                    'weightNote': m['weightNote'],
                    'equip': m['equip'],      # Geraet in der Hantel-Variante
                    # Stufe der Uebung: 1 schwere Grunduebung ... 4 kleine
                    # Isolation. Der Generator sortiert die Einheit danach; die
                    # App braucht sie, damit ihre Ruest-Sortierung eine
                    # Isolation nicht vor eine Grunduebung am selben Muskel
                    # zieht (siehe ruestOrder in js/app.js).
                    'tier': m['tier'],
                    # Ausführliche Erklärung, aufklappbar in der App. Ein
                    # Abschnitt mit drittem Feld 'db' oder 'bw' gilt nur in
                    # diesem Modus (js/plan.js, resolve); ohne in beiden.
                    'detail': m.get('detail', []),
                    # Was tun, wenn bei dieser Uebung etwas weh tut. Je Eintrag
                    # eine Koerperstelle, der Text dazu und - wo es eine gibt -
                    # die Beschwerde, unter der es hingehoert, wenn es dabei
                    # bleibt. Nur ausgeben, wo es welche gibt.
                    **({'schmerz': m['schmerz']} if m.get('schmerz') else {}),
                    # Die leichtere Ausfuehrung fuer − und + (v304, siehe unten).
                    **({'leichter': m['leichter']} if m.get('leichter') else {}),
            **({'handscheibe': True} if m.get('handscheibe') else {}),
                    # Name und Wiederholungen kommen aus der Excel – es sei
                    # denn, exercise-meta.json setzt eigene. Nötig geworden, als
                    # aus dem liegenden ein Überkopf-Trizepsstrecker wurde: Der
                    # Schlüssel einer Übung ist der Slug ihres Excel-Namens und
                    # trägt die eingetragenen Gewichte, also bleibt er, wenn die
                    # Übung selbst sich ändert. Dieselbe Mechanik wie bwName.
                    'db': {'name': m.get('name') or db['name'],
                           'reps': m.get('reps') or db['reps'], 'equip': m['dbEquip'],
                           'kurz': kurz(m), 'cue': m['dbCue'], 'rest': m['dbRest'], 'pattern': m['dbPattern'],
                           # Wie man die Last allein zu Hause hochnimmt und
                           # ablegt – nur wo es eine gibt (heben() unten).
                           **heben(m, 'db'),
                           'shares': m['dbShares'], 'muscles': muscles(m['dbShares']),
                           # Eigene Wiederholungen und Pause je Erfahrungsstufe –
                           # nur dort nötig, wo sich die Last nicht herunterdrehen
                           # lässt. Siehe stufen() in js/app.js.
                           'stufen': m.get('dbStufen', {})},
                    # Das Bodyweight-Äquivalent kommt aus der Excel – es sei
                    # denn, in exercise-meta.json steht ein eigenes. Nötig
                    # geworden, als vordere und seitliche Schulter getrennt
                    # gezählt wurden: Die Excel macht aus dem Seitheben Pike
                    # Push-ups, und das ist ein Überkopfdrücken. Anatomisch
                    # passte die Zuordnung damit nicht mehr.
                    'bw': {'name': m.get('bwName') or bw['name'],
                           'reps': m.get('bwReps') or bw['reps'], 'equip': m['bwEquip'],
                           'kurz': kurz(m, 'bwKurz'), 'cue': m['bwCue'], 'rest': m['bwRest'], 'pattern': m['bwPattern'],
                           'shares': m['bwShares'], 'muscles': muscles(m['bwShares']),
                           'stufen': m.get('bwStufen', {})},
                }
            elif (entry['db']['reps'], entry['bw']['name'], entry['bw']['reps']) != (
                    meta[key].get('reps') or db['reps'],
                    meta[key].get('bwName') or bw['name'],
                    meta[key].get('bwReps') or bw['reps']):
                sys.exit(f'{date}: widerspruechliche Angaben fuer {key!r}')
            items.append({'id': key, 'sets': db['sets']})

        plan.append({'n': len(plan) + 1, 'date': date, 'ex': items})

    # Übungen, die nicht in der Excel stehen. Die Excel ist die Quelle für den
    # ursprünglichen Plan; was später dazukommt, um eine Lücke im Bewegungs-
    # repertoire zu schließen, braucht keine Tabellenzeile – es braucht Name,
    # Wiederholungen und ein Bodyweight-Äquivalent, und die stehen dann
    # vollständig in exercise-meta.json.
    for key, m in meta.items():
        if key in catalog or 'name' not in m:
            continue
        catalog[key] = {
            'id': key,
            'group': m['group'],
            'weight': m['dbWeight'],
            'step': m['dbStep'],
            'weightNote': m['weightNote'],
            'equip': m['equip'],
            'tier': m['tier'],
            # Womit diese Uebung auf der Anfaengerstufe ersetzt wird, falls
            # ueberhaupt. Die Erfahrungsstufe hat bisher nur Startgewichte
            # skaliert und Satzzahlen gesetzt; wo die Uebung selbst das
            # Nadeloehr ist, hilft beides nicht. Siehe anfaengerFassung() in
            # js/plan.js. Nur ausgeben, wo es eins gibt - ein Feld, das ueberall
            # null ist, blaeht js/data.js um 30 Zeilen und sagt nichts.
            **({'anfaenger': m['anfaenger']} if m.get('anfaenger') else {}),
            # Die leichtere Ausfuehrung, zu der − fuehrt und von der + hierher
            # fuehrt – ohne dass die Anfaengerstufe von selbst tauscht (v304,
            # leichterVon() in js/plan.js).
            **({'leichter': m['leichter']} if m.get('leichter') else {}),
            **({'handscheibe': True} if m.get('handscheibe') else {}),
            'detail': m.get('detail', []),
            **({'schmerz': m['schmerz']} if m.get('schmerz') else {}),
            'db': {'name': m['name'], 'reps': m['reps'], 'equip': m['dbEquip'],
                   'kurz': kurz(m), 'cue': m['dbCue'], 'rest': m['dbRest'], 'pattern': m['dbPattern'],
                   **heben(m, 'db'),
                   'shares': m['dbShares'], 'muscles': muscles(m['dbShares']),
                   'stufen': m.get('dbStufen', {})},
            'bw': {'name': m['bwName'], 'reps': m['bwReps'], 'equip': m['bwEquip'],
                   'kurz': kurz(m, 'bwKurz'), 'cue': m['bwCue'], 'rest': m['bwRest'], 'pattern': m['bwPattern'],
                   'shares': m['bwShares'], 'muscles': muscles(m['bwShares']),
                   'stufen': m.get('bwStufen', {})},
        }
        print(f'{key}: nicht in der Excel, aus exercise-meta.json übernommen')

    # Was eine Variante an Geraet braucht - in beiden Schleifen oben zugleich,
    # und deshalb hier einmal fuer alle. Ein drittes `'braucht': ...` in einem
    # der beiden Katalogliterale waere die Stelle, an der eine spaeter
    # hinzugefuegte Uebung das Feld still nicht haette.
    for key, e in catalog.items():
        for variante in ('db', 'bw'):
            e[variante]['braucht'] = braucht(e[variante]['equip'],
                                             f'{key}.{variante}Equip')

    # Warum eine Übung bei „Büro + Zuhause" von sich aus zu Hause bleibt
    # (js/buero.js) – nur ausgeben, wo es einen Grund gibt. Die Klimmzugstange
    # steht nicht hier: Die ergibt sich aus `braucht`. Bis v296 lag diese
    # Tabelle in js/buero.js; seit die Wochen bei „Büro + Zuhause" nach ihr
    # verteilt werden (HEIMABENDE in tools/build-plan.py), steht sie an der
    # einen Stelle, die beide lesen, und tools/pruefung/plan-buero.py merkt,
    # wenn sie sich ändert.
    for key, e in catalog.items():
        grund = meta[key].get('zuhause')
        if grund is None:
            continue
        if grund not in ZUHAUSE_GRUENDE:
            sys.exit(f'{key}.zuhause: unbekannter Grund {grund!r} – bekannt: '
                     f'{", ".join(sorted(ZUHAUSE_GRUENDE))} (BUERO_GRUND in js/buero.js)')
        e['zuhause'] = grund

    # Der Trainingsplan darf komplett aus tools/plan.json kommen: Termine,
    # Auswahl und Satzzahlen. Die Excel bleibt Quelle für die Übungen selbst –
    # Namen, Wiederholungen, Hinweise und das Bodyweight-Äquivalent. Datei
    # löschen und neu generieren stellt den Originalplan wieder her.
    # Ohne plan.json gilt das alte, gleichmäßige Ziel für jede Gruppe.
    def lies_plan(pfad, still=False):
        """Eine Plandatei prüfen und in die Form bringen, die die App erwartet."""
        roh = json.loads(pfad.read_text(encoding='utf-8'))
        # Der Suchbegriff ist tools/plan-*.json, und da geraet leicht etwas
        # hinein, das kein Plan ist – eine Notiz, ein Zwischenstand, eine Datei
        # neben dem Generator. Ohne diese Zeile stirbt der Lauf an einem
        # KeyError mitten in der Ausgabe, und man sucht den Fehler im Plan
        # statt im Dateinamen. Genau so ist es passiert.
        if 'plan' not in roh:
            sys.exit(f'{pfad.name}: kein "plan" darin. Der Suchbegriff '
                     f'{VARIANT_GLOB} meint Planvarianten – andere Dateien '
                     f'gehoeren nicht nach tools/ oder brauchen einen Namen, '
                     f'der nicht darauf passt.')
        fresh, prev = [], None
        for o in roh['plan']:
            date = datetime.date.fromisoformat(o['date'])
            if prev is not None and date <= prev:
                sys.exit(f'{pfad.name}: Termin {o["date"]} folgt nicht auf {prev}')
            prev = date
            unknown = [i['id'] for i in o['ex'] if i['id'] not in catalog]
            if unknown:
                sys.exit(f'{pfad.name}: unbekannte Übung {unknown}')
            # Der Bodyweight-Modus hat seine eigene Satzzahl (siehe bw_saetze()
            # in build-plan.py). Fehlt sie, gilt die der Hantel-Fassung – aber
            # eine unsinnige darf nicht durchrutschen.
            for i in o['ex']:
                i.setdefault('bwSets', i['sets'])
                if not 1 <= i['bwSets'] <= 6:
                    sys.exit(f'{pfad.name}: {i["id"]} am {o["date"]} hat '
                             f'{i["bwSets"]} Bodyweight-Sätze')
            fresh.append({'n': len(fresh) + 1, 'date': o['date'], 'ex': o['ex']})
        if not still:
            print(f'{pfad.relative_to(ROOT)}: {len(fresh)} Einheiten '
                  f'({fresh[0]["date"]} bis {fresh[-1]["date"]}), '
                  f'Fokus "{roh.get("name", "Ausgewogen")}"')
        # Fingerabdruck der Inhalte: Welche Uebung an welcher Nummer steht.
        #
        # Ein Protokoll ist nach Workout-Nummer abgelegt. Aendert sich, was
        # hinter einer Nummer steckt – weil eine Uebung dazugekommen ist und der
        # Generator neu verteilt hat –, dann zeigt ein alter Eintrag auf etwas
        # anderes, als damals gemacht wurde. Genau das soll die App merken
        # koennen, ohne den ganzen Plan zu vergleichen (siehe planStand in
        # js/app.js). Termine gehen bewusst nicht ein: Die verschieben sich im
        # Betrieb staendig und aendern nichts an dem, was zu tun ist.
        inhalt = ';'.join(f'{o["n"]}:' + ','.join(i['id'] for i in o['ex'])
                          for o in fresh)
        # Und ein zweiter nur fuer die Satzzahlen. `stand` sieht nur die
        # Uebungen; ein Neulauf, der allein die Saetze ohne Hanteln verteilt
        # (bw_verteilen am 05.10.), liess ihn gleich – und eine angefangene
        # Einheit bekam still eine andere Satzzahl. Getrennt, weil die Kette
        # frueherer Plaene (tools/plan-vorher/) nach `stand` geht und eine
        # reine Satzaenderung dort kein neues Glied braucht: Was an dem Tag
        # galt, steht im Protokoll (`soll`), siehe satzWechsel() in js/app.js.
        saetze = ';'.join(f'{o["n"]}:' + ','.join(
            f'{i["id"]}/{i.get("sets", "")}/{i.get("bwSets", "")}' for i in o['ex']) for o in fresh)
        return {
            'name': roh.get('name', 'Aufbau'),
            'stand': hashlib.sha256(inhalt.encode()).hexdigest()[:12],
            'saetze': hashlib.sha256(saetze.encode()).hexdigest()[:12],
            'target': roh['target'],
            'derived': roh.get('derived', []),
            'cap': roh.get('cap', DEFAULT_CAP),
            'rest': roh.get('rest', dict(DEFAULT_REST)),
            'plan': fresh,
        }

    target, derived, rest, cap = {}, [], dict(DEFAULT_REST), DEFAULT_CAP
    varianten = {}
    if PLAN_OVERRIDE.exists():
        standard = lies_plan(PLAN_OVERRIDE)
        varianten['standard'] = standard
        target, derived = standard['target'], standard['derived']
        rest, cap = standard['rest'], standard['cap']
        plan = standard['plan']
        for pfad in sorted((ROOT / 'tools').glob(VARIANT_GLOB)):
            key = pfad.stem[len('plan-'):]
            varianten[key] = lies_plan(pfad)

    unused = set(meta) - set(catalog)
    if unused:
        sys.exit(f'Unbenutzte Eintraege in exercise-meta.json: {sorted(unused)}')

    groups = sorted({m for e in catalog.values() for m in e['db']['shares']})
    target = {m: target.get(m, DEFAULT_TARGET) for m in groups}
    if not varianten:
        varianten['standard'] = {'name': 'Aufbau', 'stand': '',
                                 'target': target, 'derived': derived,
                                 'cap': cap, 'rest': rest, 'plan': plan}
    for v in varianten.values():
        v['target'] = {m: v['target'].get(m, DEFAULT_TARGET) for m in groups}

    # Der Plan davor, je Variante, wenn er unter tools/plan-vorher/ liegt.
    #
    # Wechselt der Plan, schreibt die App angefangene Einheiten auf das fest,
    # was im Protokoll steht (planWechsel() in js/app.js). Die Fokusansicht
    # legte aber nur Einträge für die Übungen an, die schon angezeigt waren –
    # und am 29.09. stand eine angefangene Cut-Einheit danach mit zwei statt
    # vier Übungen da:
    #
    #     „Heute nur zwei Übungen?"
    #
    # Mit dem alten Plan weiß die App, was hinter der Nummer stand, und schreibt
    # die ganze Einheit fest. Wer einen Plan neu einspielt, legt den bisherigen
    # vorher hierher (siehe README, „Einen Plan neu einspielen").
    #
    # **Eine Kette, nicht ein Plan davor.** Bis hierher lag je Variante genau
    # eine Datei (tools/plan-vorher/<variante>.json), und jeder neue Plan
    # überschrieb sie. Die App nimmt einen Vorgänger aber nur, wenn sein Stand
    # genau der ist, unter dem das Gerät zuletzt lief – wer eine Fassung
    # übersprungen hatte, fand seinen nicht mehr. Am 03.10. ersetzte der Cut
    # a51fd2 den e06a62, und eine Cut-Einheit, die unter e06a62 angefangen und
    # seitdem nicht geöffnet war, stand danach wieder mit dem ersten Paar da:
    # derselbe Fehler wie am 29.09. Deshalb liegt jetzt jeder ausgelieferte
    # Stand in tools/plan-vorher/<variante>/<stand>.json und bleibt dort; die
    # App sucht sich den passenden heraus (vorherPlan() in js/app.js).
    #
    # Der Dateiname ist der Stand. So steht kein Stand zweimal da, und wer eine
    # Datei unter falschem Namen ablegt, merkt es hier und nicht erst auf dem
    # Handy eines Nutzers, dessen Einheit wieder kurz ist.
    for key, v in varianten.items():
        einzeln = ROOT / 'tools' / 'plan-vorher' / f'{key}.json'
        if einzeln.exists():
            sys.exit(f'{einzeln.relative_to(ROOT)}: Die Ablage ist eine Kette – '
                     f'je Stand eine Datei unter tools/plan-vorher/{key}/<stand>.json '
                     f'(siehe README, „Einen Plan neu einspielen").')
        ordner = ROOT / 'tools' / 'plan-vorher' / key
        kette = []
        for datei in sorted(ordner.glob('*.json')) if ordner.is_dir() else []:
            alt = lies_plan(datei, still=True)
            if datei.stem != alt['stand']:
                sys.exit(f'{datei.relative_to(ROOT)}: Der Plan darin hat den Stand '
                         f'{alt["stand"]} – die Datei muss {alt["stand"]}.json heißen.')
            if alt['stand'] == v['stand']:
                continue   # der laufende Plan ist kein Vorgänger
            kette.append({'stand': alt['stand'],
                          'ex': [[[i['id'], i['sets'], i['bwSets']] for i in o['ex']]
                                 for o in alt['plan']]})
        if kette:
            v['vorher'] = kette

    # Büro + Zuhause: die Lagen je Plan (v297).
    #
    #     „Kann man nicht den ganzen Plan generell so umstellen dass möglichst
    #      viele Übungen im Büro machen Kann und die Übungen die nicht im Büro
    #      gehen möglichst aufs Wochenende schieben?"
    #
    # Der Plan selbst bleibt, wie er ist. Daneben liegt je Plan eine zweite
    # Verteilung derselben Wochen auf ihre vier Einheiten, und zwar je Lage
    # des Wochenendes (tools/plan-buero/<variante>/<lage>.json, gerechnet mit
    # WK_LAGE in tools/build-plan.py). Die App misst sie für jede noch nicht
    # angefangene Woche an den echten Terminen und nimmt die beste
    # (js/lage.js).
    #
    # Eingebettet wird knapp – fünf Lagen je Plan wären ausgeschrieben fünfmal
    # der Plan. Je Lage eine Zeichenkette: Einheiten durch `;`, Übungen durch
    # `,`, eine Übung als Nummer in `ids` (zur Basis 36) und, wo sie von drei
    # und drei abweicht, `:` mit Sätzen und Sätzen ohne Hanteln („7:34").
    #
    # Geprüft wird hier nur, was die App voraussetzt: dieselben Termine, und
    # in jeder Woche dieselben Übungen mit denselben Sätzen wie im Plan. Alles
    # andere (48 Stunden, Termine je Gruppe, Abstände, stärkster Tag, und ob
    # die Lage aus diesem Plan gerechnet ist) hält tools/pruefung/plan-buero.py.
    def zu36(n):
        ziffern = '0123456789abcdefghijklmnopqrstuvwxyz'
        return ziffern[n] if n < 36 else zu36(n // 36) + ziffern[n % 36]

    for key, v in varianten.items():
        ordner = ROOT / 'tools' / 'plan-buero' / key
        dateien = [ordner / f'{lage}.json' for lage in LAGEN] if ordner.is_dir() else []
        dateien = [d for d in dateien if d.exists()]
        if not dateien:
            continue
        basis = v['plan']
        gelesen = {}
        for datei in dateien:
            roh = json.loads(datei.read_text(encoding='utf-8'))
            lage = roh.get('plan') or []
            wo = datei.relative_to(ROOT)
            if len(lage) != len(basis) or any(o['date'] != b['date'] for o, b in zip(lage, basis)):
                sys.exit(f'{wo}: andere Termine als der Plan – neu rechnen (WK_LAGE={datei.stem} '
                         f'python3 tools/build-plan.py {key}).')
            for o in lage:
                fremd = [i['id'] for i in o['ex'] if i['id'] not in catalog]
                if fremd:
                    sys.exit(f'{wo}: unbekannte Übung {fremd}')
                for i in o['ex']:
                    i.setdefault('bwSets', i['sets'])
                    if not (1 <= i['sets'] <= 9 and 1 <= i['bwSets'] <= 9):
                        sys.exit(f'{wo}: {i["id"]} am {o["date"]} mit {i["sets"]}/{i["bwSets"]} Sätzen')
            for w in range(0, len(basis), WOCHE):
                inhalt = lambda p: sorted((i['id'], i['sets']) for o in p[w:w + WOCHE] for i in o['ex'])  # noqa: E731
                if inhalt(lage) != inhalt(basis):
                    sys.exit(f'{wo}: Woche {w // WOCHE + 1} hat andere Übungen oder Sätze als der Plan – '
                             f'eine Lage verteilt nur neu.')
            gelesen[datei.stem] = lage
        ids = sorted({i['id'] for lage in gelesen.values() for o in lage for i in o['ex']})
        nummer = {i: zu36(k) for k, i in enumerate(ids)}
        v['lagen'] = {'ids': ids}
        for name, lage in gelesen.items():
            v['lagen'][name] = ';'.join(
                ','.join(nummer[i['id']] + ('' if (i['sets'], i['bwSets']) == (3, 3) else f':{i["sets"]}{i["bwSets"]}')
                         for i in o['ex'])
                for o in lage)
        # Frühere Fassungen der Lagen (seit v300), schon gepackt abgelegt: Eine
        # Woche, die unter ihnen angefangen wurde, läuft unter ihnen zu Ende
        # (lageFassung() in js/lage.js).
        alt = ROOT / 'tools' / 'plan-buero-vorher' / f'{key}.json'
        if alt.exists():
            v['lagenVorher'] = [{'stand': a['stand'], 'lagen': a['lagen']}
                                for a in json.loads(alt.read_text(encoding='utf-8')) if a['lagen'] != v['lagen']]

    # Und der größte Abstand zwischen zwei Terminen je Gruppe, mit Hanteln, im
    # Plan selbst – das Maß, an dem die App eine Lage misst, bevor sie sie
    # nimmt: Keine Gruppe soll deshalb länger pausieren als im Plan.
    for key, v in varianten.items():
        schwelle = v['rest'].get('direct', DEFAULT_REST['direct'])
        tage = {}
        for o in v['plan']:
            for g in {g for i in o['ex'] for g, a in meta[i['id']]['dbShares'].items() if a >= schwelle}:
                tage.setdefault(g, []).append(datetime.date.fromisoformat(o['date']))
        v['abstand'] = {g: max((b - a).days for a, b in zip(t, t[1:])) for g, t in sorted(tage.items()) if len(t) > 1}
        # Und der stärkste Tag je Gruppe im Plan – Sätze mal Anteil, an einem
        # Tag, mit oder ohne Hanteln. Mehr als das soll keine Gruppe an einem
        # Tag bekommen, nur weil die Heimübungen zusammenrücken.
        staerkster = {}
        for o in v['plan']:
            for modus in ('db', 'bw'):
                heute = {}
                for i in o['ex']:
                    saetze = i.get('bwSets', i['sets']) if modus == 'bw' else i['sets']
                    for g, a in meta[i['id']][f'{modus}Shares'].items():
                        heute[g] = heute.get(g, 0) + saetze * a
                for g, x in heute.items():
                    staerkster[g] = max(staerkster.get(g, 0), x)
        v['spitze'] = {g: round(x, 2) for g, x in sorted(staerkster.items())}

    # Eine Umleitung ins Leere wäre schlimmer als gar keine: Sie sieht im Code
    # nach Sorgfalt aus und landet doch wieder beim stillen Rückfall.
    for alt, ziel in FOKUS_ERSATZ.items():
        if alt in varianten:
            sys.exit(f'{alt!r} steht in FOKUS_ERSATZ, existiert aber noch als Variante')
        if ziel['nach'] not in varianten:
            sys.exit(f'FOKUS_ERSATZ leitet {alt!r} auf {ziel["nach"]!r} – die Variante gibt es nicht')

    OUT.write_text(
        "// Auto-generiert von tools/build-data.py aus data/Workoutplan_mit_Bodyweight_Equivalent.xlsx.\n"
        "// Nicht von Hand bearbeiten - Plan in der Excel aendern und neu generieren.\n"
        "export const EXERCISES = " + json.dumps(list(catalog.values()), ensure_ascii=False, indent=2) + ";\n\n"
        "// Ein Eintrag je Trainingsfokus. Alle kommen aus derselben Rechnung in\n"
        "// tools/build-plan.py und unterscheiden sich nur in den Wochenzielen:\n"
        "//   name     wie der Fokus in der App heisst\n"
        "//   target   Saetze je Muskelgruppe und Woche, auf die der Plan gerechnet ist\n"
        "//   derived  Gruppen ohne eigenes Ziel - ihr Wert faellt aus den Gleichungen\n"
        "//   cap      Obergrenze: keine Gruppe darueber, indirekte Anteile eingerechnet\n"
        "//   rest     Mindestabstand in Tagen, bis eine Gruppe wieder direkt drankommt,\n"
        "//            und ab welchem Anteil eine Uebung als direkt fuer sie gilt\n"
        "//   plan     die Einheiten selbst\n"
        "//   saetze   Fingerabdruck der Satzzahlen (je Nummer Uebung/sets/bwSets)\n"
        "//   abstand  groesster Abstand in Tagen zwischen zwei Terminen je Gruppe\n"
        "//   spitze   der staerkste Tag je Gruppe: Saetze mal Anteil, mit oder ohne Hanteln\n"
        "//   lagen    Buero + Zuhause: dieselben Wochen anders auf ihre Einheiten\n"
        "//            verteilt, je Lage des Wochenendes (js/lage.js liest das)\n"
        "//   lagenVorher  fruehere Fassungen davon - nur fuer Wochen, die unter\n"
        "//            ihnen angefangen wurden (tools/plan-buero-vorher/)\n"
        "//   vorher   jeder fruehere ausgelieferte Plan als { stand, ex } (nur die\n"
        "//            Uebungen je Nummer), damit ein Planwechsel angefangene\n"
        "//            Einheiten vollstaendig festschreibt - auch nach einem Sprung\n"
        "//            ueber mehrere Fassungen\n"
        "export const PLANS = {\n"
        + "".join(
            f"  {json.dumps(key)}: {{\n"
            f"    name: {json.dumps(v['name'], ensure_ascii=False)},\n"
            f"    stand: {json.dumps(v.get('stand', ''))},\n"
            f"    saetze: {json.dumps(v.get('saetze', ''))},\n"
            f"    target: {json.dumps(v['target'], ensure_ascii=False)},\n"
            f"    derived: {json.dumps(v['derived'], ensure_ascii=False)},\n"
            f"    cap: {json.dumps(v['cap'])},\n"
            f"    rest: {json.dumps(v['rest'], ensure_ascii=False)},\n"
            f"    plan: {json.dumps(v['plan'], ensure_ascii=False, separators=(',', ':'))},\n"
            f"    abstand: {json.dumps(v.get('abstand', {}), ensure_ascii=False, separators=(',', ':'))},\n"
            f"    spitze: {json.dumps(v.get('spitze', {}), ensure_ascii=False, separators=(',', ':'))},\n"
            + (f"    lagen: {json.dumps(v['lagen'], ensure_ascii=False, separators=(',', ':'))},\n"
               if v.get('lagen') else '')
            + (f"    lagenVorher: {json.dumps(v['lagenVorher'], ensure_ascii=False, separators=(',', ':'))},\n"
               if v.get('lagenVorher') else '')
            + ("    vorher: [\n"
               + "".join(f"      {json.dumps(k, ensure_ascii=False, separators=(',', ':'))},\n"
                         for k in v['vorher'])
               + "    ],\n"
               if v.get('vorher') else '')
            + f"  }},\n"
            for key, v in varianten.items())
        + "};\n\n"
        "// Abgeschaffte Fokusse und ihr Nachfolger. Ein Fokus steht im Browser des\n"
        "// Nutzers; wird eine Variante gestrichen, findet der Browser beim naechsten\n"
        "// Laden einen Schluessel, den es nicht mehr gibt. Ohne diese Tabelle fiele er\n"
        "// still auf den Standardplan zurueck - und state.focus bliebe auf dem alten\n"
        "// Wert stehen, waehrend ein anderer Plan laeuft. js/app.js schreibt den Wert\n"
        "// beim Start um und sagt es dem Nutzer; `name` ist dafuer da, damit die App\n"
        "// den alten Plan noch benennen kann, obwohl es ihn nicht mehr gibt.\n"
        "export const FOKUS_ERSATZ = " + json.dumps(FOKUS_ERSATZ, ensure_ascii=False, indent=2) + ";\n\n"
        "// Welcher Fokus gilt, steht im Speicher des Browsers - unter demselben\n"
        "// Schluessel wie der uebrige Zustand. Hier gelesen und nicht in der App\n"
        "// gewaehlt, damit PLAN, TARGET und REST ueberall dasselbe meinen. Ein\n"
        "// Wechsel laedt die Seite neu; der Plan steckt in Hunderten von Zeilen,\n"
        "// und ein Tausch mitten im Betrieb hiesse, dass die halbe App noch mit\n"
        "// dem alten rechnet.\n"
        "const AKTIV = (() => {\n"
        "  try {\n"
        "    const key = JSON.parse(localStorage.getItem('workout.state.v1') || '{}').focus;\n"
        "    if (PLANS[key]) return PLANS[key];\n"
        "    // Abgeschaffter Fokus: zum benannten Nachfolger, nicht irgendwohin.\n"
        "    const ersatz = FOKUS_ERSATZ[key];\n"
        "    return (ersatz && PLANS[ersatz.nach]) || PLANS.standard;\n"
        "  } catch {\n"
        "    return PLANS.standard;   // privater Modus: kein Speicher, kein Fokus\n"
        "  }\n"
        "})();\n\n"
        "export const FOCUS = AKTIV;\n"
        "// Saetze je Muskelgruppe und Woche, auf die der Plan gerechnet ist.\n"
        "export const TARGET = AKTIV.target;\n"
        "// Obergrenze: keine Gruppe kommt darueber, indirekte Anteile eingerechnet.\n"
        "export const CAP = AKTIV.cap;\n"
        "// Gruppen ohne eigenes Ziel: ihr Wert faellt aus den uebrigen Gleichungen.\n"
        "export const DERIVED = AKTIV.derived;\n"
        "// Erholung: Mindestabstand in Tagen und ab welchem Anteil eine Uebung\n"
        "// als direkt fuer die Gruppe gilt.\n"
        "export const REST = AKTIV.rest;\n"
        "export const PLAN = AKTIV.plan;\n",
        encoding='utf-8',
    )
    print(f'{OUT.relative_to(ROOT)}: {len(catalog)} Uebungen, '
          f'{len(varianten)} Fokus-Varianten, {len(plan)} Einheiten je Variante, '
          f'Ziele {min(target.values())}–{max(target.values())} Sätze je Gruppe')


if __name__ == '__main__':
    main()

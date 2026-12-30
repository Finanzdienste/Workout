#!/usr/bin/env python3
"""Baut dist/workout.html – die komplette App in einer einzigen Datei.

    python3 tools/build-single.py

CSS und alle Module werden eingebettet, sodass die Datei ohne Server und ohne
Netz laeuft: per Doppelklick, aus einer Cloud, als Mail-Anhang. Die modulare
Fassung unter index.html bleibt die Arbeitsgrundlage; diese Datei ist nur das
Ergebnis zum Weitergeben.

Die ES-Module werden dabei in Abhaengigkeitsreihenfolge aneinandergehaengt und
ihre import/export-Zeilen entfernt. Fuer den Namensraum 'store', den app.js
benutzt, wird ein Objekt aus den exportierten Namen von store.js gebaut.
"""

import pathlib
import json
import base64
import re
import sys
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'workout.html'

# Reihenfolge = Abhaengigkeitsreihenfolge
MODULES = ['js/dates.js',
           # diagnose.js importiert nichts; audio.js, sicherung.js und app.js
           # benutzen es (notieren) - es muss vor ihnen stehen.
           'js/diagnose.js',
           # bildschirmzeit.js importiert nichts und tut beim Auswerten nichts;
           # app.js schliesst es als Erstes an (v263). Es steht in
           # EIGENER_BEREICH, siehe dort.
           'js/bildschirmzeit.js',
           'js/data.js', 'js/figure.js', 'js/body.js', 'js/chart.js',
           'js/injuries.js', 'js/audio.js', 'js/config.js', 'js/telemetry.js',
           # sicherung.js nach telemetry.js: Es nimmt denselben Weg zum Server
           # (rpcAufruf, grund, fehltFunktion).
           # abgleich.js importiert nichts (nur Rechnung); sicherung.js führt
           # damit die Stände zweier Geräte zusammen.
           'js/abgleich.js',
           'js/sicherung.js',
           'js/store.js',
           # Die Rechenschicht, in Abhaengigkeitsreihenfolge: jedes Modul
           # benutzt nur die vor ihm. Wer das aendert, merkt es hier zuerst –
           # im Buendel gibt es keine Importe, die eine Reihenfolge erzwingen.
           'js/text.js', 'js/uebung.js',
           # Fehlte hier jahrelang: js/app.js importiert buildICS, im Buendel
           # war die Funktion nie definiert. Der Kalenderexport der Ein-Datei-
           # Fassung endete deshalb in einem ReferenceError, waehrend er unter
           # index.html lief. Gefunden von tools/pruefung/schichten.py. Seit
           # v255 hinter uebung.js: Die Dauer eines Termins fragt dort, ob
           # eine Uebung einseitig ist.
           'js/ics.js',
           'js/stufen.js', 'js/scheiben.js', 'js/gewichte.js',
           'js/supersatz.js',
           # vorrat.js vor plan.js: exBasis() filtert damit, was gerade an
           # Geraet fehlt.
           'js/vorrat.js',
           # buero.js vor plan.js: teilung() fragt dort, welche Uebung ins Buero
           # gehoert (v279).
           'js/buero.js',
           # lage.js nach buero.js und vor plan.js (v297): Es fragt bueroTag()
           # und bueroTauglich(), und es macht aus `ex` jeder Einheit eine
           # berechnete Eigenschaft – das muss stehen, bevor plan.js rechnet.
           'js/lage.js',
           # aktivitaeten.js vor termine.js: Der Katalog sagt, welche Gruppen
           # eine Aktivitaet an welchem Tag trifft; termine.js fragt ihn.
           'js/aktivitaeten.js',
           # termine.js vor plan.js: adjustedPlan() fragt dort nach, was an
           # einem Datum geschont wird.
           'js/termine.js',
           # muster.js nach plan.js: Es liest exOf() und resolve() von dort.
           'js/plan.js', 'js/muster.js', 'js/bilanz.js',
           # tagstart.js nach bilanz.js: Die Folge des Tages (Tagesabschluss,
           # Runde weiter, Aufstieg, Zusatztag) rechnet mit allem davor.
           # kalender.js danach: Es fragt naechsteEinheit() von dort.
           'js/tagstart.js', 'js/kalender.js',
           # kalender-sync.js danach: Es fragt abschlussWartetAm() von dort und
           # den Store. In der Einzeldatei schaltet es sich selbst ab (kein
           # Modul-Worker aus einer Datei) - die Karte sagt das dort.
           'js/kalender-sync.js',
           # Ansichten zuletzt: Sie haengen an der Rechenschicht, nie umgekehrt.
           'js/anzeige.js', 'js/ansicht-scheiben.js', 'js/ansicht-kalender.js',
           'js/ansicht-vorrat.js', 'js/ansicht-statistik.js',
           'js/app.js']

# DOTALL, weil eine Importzeile ueber mehrere Zeilen gehen darf:
#   import {
#     a, b, c,
#   } from './x.js';
# Ohne DOTALL blieb so ein Import stehen, landete unveraendert im Buendel und
# erklaerte dieselben Namen ein zweites Mal - "Identifier already declared",
# und die Einzeldatei war leer. Die Namenskollisionspruefung weiter unten sah
# das nicht: Sie sucht nach const/let/var/function/class, nicht nach Importen.
IMPORT_RE = re.compile(r'^\s*import\s.+?;\s*$', re.MULTILINE | re.DOTALL)
# 'async function' gehoert mit in die Aufzaehlung. Ohne es blieben sieben
# Funktionen (melden, pushStand, liesMerkzettel, ...) mit ihrem export-Wort im
# Buendel stehen - erlaubt in einem Modulskript, aber an der
# Namenskollisionspruefung vorbei: Zwei gleichnamige asynchrone Funktionen aus
# verschiedenen Modulen waeren durchgerutscht.
DEKL = r'(?:const|let|var|class|function|async\s+function)'
EXPORT_RE = re.compile(rf'^(\s*)export\s+(?={DEKL}\b)', re.MULTILINE)
TOPLEVEL_RE = re.compile(
    rf'^(?:export\s+)?{DEKL}\s+([A-Za-z_$][\w$]*)', re.MULTILINE)
EXPORTED_NAME_RE = re.compile(
    rf'^\s*export\s+{DEKL}\s+([A-Za-z_$][\w$]*)', re.MULTILINE)


# Ein umbenannter Import ("import { A as B }") laesst sich hier nicht
# aufloesen: Die Importzeile faellt weg, und der neue Name B entsteht nie.
# Gefunden, nachdem genau das passiert war - die Einzeldatei startete, brach
# beim Rendern der Mehr-Seite mit "TERMIN_ARTEN is not defined" ab, und zwei
# Pruefungen schlugen an Stellen fehl, die nichts damit zu tun hatten. Lieber
# hier abbrechen und den Namen im Modul gerade ziehen.
ALIAS_RE = re.compile(r'^\s*import\s*\{[^}]*\bas\b[^}]*\}\s*from', re.MULTILINE | re.DOTALL)

# Module mit eigenem Gueltigkeitsbereich. js/bildschirmzeit.js ist eine
# wortgleiche Kopie aus dem Repo Finanzdienste/Bildschirmzeit (dieselbe Datei
# liegt in Boxenstopp und Freizeit) und wird hier nicht angepasst - ihre
# inneren Namen stiessen im Buendel aber mit denen der App zusammen
# (`anhalten` in sicherung.js, `KENNUNG` in kalender.js). Deshalb kommt sie in
# eine eigene Funktion, und nach aussen gibt es genau die Namen, die ein
# anderes Modul von ihr importiert:
#
#     const { a, b } = (() => { ...Modul ohne export... return { a, b }; })();
#
# Die Namenskollisionspruefung sieht dann auch nur diese Namen.
EIGENER_BEREICH = {'js/bildschirmzeit.js'}


def importiert_aus(rel):
    """Die Namen, die die anderen Module aus `rel` importieren."""
    datei = rel.split('/')[-1]
    muster = re.compile(r"^\s*import\s*(\{[^}]*\}|\*\s+as\s+\w+)\s*from\s*'\./"
                        + re.escape(datei) + r"';", re.MULTILINE)
    namen = set()
    for anderes in MODULES:
        if anderes == rel:
            continue
        for teil in muster.findall((ROOT / anderes).read_text(encoding='utf-8')):
            if not teil.startswith('{'):
                sys.exit(f'{anderes}: importiert {rel} als Namensraum - fuer ein Modul '
                         f'mit eigenem Gueltigkeitsbereich gibt es nur benannte Importe')
            namen.update(n.strip() for n in teil[1:-1].split(',') if n.strip())
    if not namen:
        sys.exit(f'{rel}: niemand importiert etwas daraus - dann gehoert es nicht in MODULES')
    return sorted(namen)


KOPF_START = '<script>\n/*\n * Seite und Code immer aus derselben Fassung'
FUSS_START = '<script>\n/* Erst loslegen, wenn feststeht'


def eigener_bereich(rumpf, rel):
    namen = importiert_aus(rel)
    liste = ', '.join(namen)
    return f'const {{ {liste} }} = (() => {{\n{rumpf}\nreturn {{ {liste} }};\n}})();'


def strip_module_syntax(src, path):
    if 'export {' in src or 'export default' in src or 'export *' in src:
        sys.exit(f'{path}: nur benannte Inline-Exporte werden unterstuetzt')
    treffer = ALIAS_RE.search(src)
    if treffer:
        zeile = src[:treffer.start()].count('\n') + 1
        sys.exit(f'{path}:{zeile}: umbenannter Import (\'as\') - im Buendel gibt es '
                 f'den neuen Namen nicht. Das Modul soll den Namen tragen, den es braucht.')
    return EXPORT_RE.sub(r'\1', IMPORT_RE.sub('', src)).strip()


def main():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    css = (ROOT / 'css' / 'styles.css').read_text(encoding='utf-8')

    chunks = []
    for rel in MODULES:
        path = ROOT / rel
        src = path.read_text(encoding='utf-8')
        rumpf = strip_module_syntax(src, rel)
        if rel in EIGENER_BEREICH:
            rumpf = eigener_bereich(rumpf, rel)
        chunks.append(f'/* ===== {rel} ===== */\n{rumpf}')
        if rel == 'js/store.js':
            names = EXPORTED_NAME_RE.findall(src)
            if not names:
                sys.exit('js/store.js: keine Exporte gefunden')
            # app.js spricht den Store als Namensraum an
            chunks.append('const store = { ' + ', '.join(sorted(names)) + ' };')

    # Alle Module landen in EINEM Gueltigkeitsbereich - gleiche Namen auf
    # oberster Ebene wuerden das ganze Skript zum Absturz bringen, waehrend die
    # modulare Fassung weiterlaeuft. Deshalb hier hart pruefen.
    seen = {}
    for rel in MODULES:
        namen = (importiert_aus(rel) if rel in EIGENER_BEREICH
                 else TOPLEVEL_RE.findall((ROOT / rel).read_text(encoding='utf-8')))
        for name in namen:
            if name in seen:
                sys.exit(f'Namenskollision {name!r}: {seen[name]} und {rel} '
                         f'- im Buendel teilen sich alle Module einen Gueltigkeitsbereich')
            seen[name] = rel

    script = '\n\n'.join(chunks)
    # Der eigentliche Wachposten: Im Buendel darf kein import und kein export
    # mehr stehen. Beides waere in einem normalen <script type="module"> zwar
    # syntaktisch erlaubt, aber ein stehengebliebener Import erklaert Namen ein
    # zweites Mal - und die Datei laedt dann gar nicht mehr. Lieber hier hart
    # abbrechen als eine leere Seite ausliefern.
    uebrig = re.search(r'^\s*(?:import|export)\s', script, re.MULTILINE)
    if uebrig:
        zeile = script[:uebrig.start()].count('\n') + 1
        text = script.split('\n')[zeile - 1].strip()
        sys.exit(f'Modulsyntax nicht entfernt (Zeile {zeile}): {text!r}')
    if '</script' in script:
        sys.exit('Skriptinhalt enthaelt "</script" und wuerde das Dokument zerreissen')

    # Externe Verweise durch die eingebetteten Fassungen ersetzen
    html = html.replace(
        '<link rel="stylesheet" href="css/styles.css">',
        f'<style>\n{css}\n</style>')
    # Die Einzeldatei hat keinen Service Worker und nichts nachzuladen: Das
    # Nachsehen im Vorrat (oben in index.html, v306) fällt weg, und statt des
    # Nachladens unten steht das Skript selbst da.
    for start, ersatz in ((KOPF_START, ''), (FUSS_START, f'<script type="module">\n{script}\n</script>\n')):
        if html.count(start) != 1:
            sys.exit(f'index.html: erwartet genau ein Skript, das so beginnt: {start!r}')
        a = html.index(start)
        html = html[:a] + ersatz + html[html.index('</script>\n', a) + len('</script>\n'):]
    html = re.sub(r'^\s*<link rel="manifest".*\n', '', html, flags=re.MULTILINE)

    # Symbole als data:-URI einbetten, sonst zeigte die Einzeldatei ins Leere.
    # Das SVG bleibt lesbar eingebettet, das PNG fürs Startbildschirm-Symbol
    # muss als base64 mit – Android-Launcher nehmen kein SVG.
    icon = (ROOT / 'icon.svg').read_text(encoding='utf-8')
    icon_uri = 'data:image/svg+xml,' + quote(icon, safe='')
    html = html.replace('href="icon.svg"', f'href="{icon_uri}"')
    png = base64.b64encode((ROOT / 'icon-192.png').read_bytes()).decode()
    html = html.replace('href="icon-192.png"', f'href="data:image/png;base64,{png}"')

    for leftover in ('href="css/', 'src="js/', 'href="manifest', 'href="icon'):
        if leftover in html:
            sys.exit(f'Externer Verweis nicht ersetzt: {leftover}')

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(html) / 1024:.0f} KB, alles eingebettet')


if __name__ == '__main__':
    main()

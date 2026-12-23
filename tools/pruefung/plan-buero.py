#!/usr/bin/env python3
"""Hält jede Lage für „Büro + Zuhause" gegen ihren Plan – als Tor.

    python3 tools/pruefung/plan-buero.py              # prüfen, Rückgabewert 0 oder 1
    python3 tools/pruefung/plan-buero.py --bericht    # dazu die Zahlen je Lage

    „Kann man nicht den ganzen Plan generell so umstellen dass möglichst
     viele Übungen im Büro machen Kann und die Übungen die nicht im Büro
     gehen möglichst aufs Wochenende schieben?"

Seit v297 liegt neben jedem Plan je Lage des Wochenendes eine zweite Verteilung
derselben Wochen (tools/plan-buero/<plan>/<lage>.json, gerechnet mit WK_LAGE in
tools/build-plan.py, gewählt von js/lage.js). Sie soll Abende zu Hause sparen –
und nichts kosten:

    „Über allem steht möglichst großer Muskelaufbau."

Der Generator hält das beim Rechnen ein. Hier wird es an den fertigen Dateien
nachgemessen, nicht dem Verfahren geglaubt – dieselbe Trennung wie zwischen
tools/build-plan.py und tools/pruefung/plan-pruefen.py:

  **Dieselbe Woche.** In jeder Woche dieselben Übungen mit denselben Sätzen wie
  im Plan, an denselben Terminen. Eine Lage verteilt nur neu.

  **48 Stunden.** Keine Gruppe an zwei Tagen hintereinander direkt – mit
  Hanteln, ohne, und in der Mischung, in der „Büro + Zuhause" trainiert wird
  (an einem Tag im Büro die Übungen fürs Büro ohne Hanteln, der Rest mit).

  **Nicht seltener, nicht länger Pause, kein stärkerer Tag.** Je Gruppe in
  jeder Woche mindestens so viele Termine wie im Plan, über den ganzen Plan
  kein größerer Abstand, und mit Hanteln gibt kein Tag einer Gruppe mehr als
  ihr stärkster im Plan. Dieselbe Bewegung steht in keiner Woche öfter zweimal
  in einer Einheit, und keine Einheit ist länger oder kürzer als die längste
  und kürzeste ihrer Woche im Plan.

  **Ohne Hanteln dieselben Ziele.** Der Schnitt je Gruppe trifft das Ziel wie
  im Plan (plan-pruefen.py lässt 0,05 Sätze zu), keine Einheit liegt über der
  Wochenobergrenze, und keine Woche ist stärker als die stärkste im Plan.

  **Es lohnt sich.** In ihrer eigenen Lage hat die Verteilung nicht mehr
  Abende zu Hause als der Plan selbst.

  **Frisch.** Jede Datei nennt den Stand des Plans und der Eingaben, aus denen
  sie gerechnet ist. Ändert sich der Plan oder was zu Hause bleibt, schlägt das
  hier an, bis die Lagen neu gerechnet sind (sh tools/plan-buero.sh).

  **Fehlt eine Lage, dann mit Grund.** Findet der Generator für eine Lage keine
  Verteilung, die alles oben hält, gibt es sie nicht – lieber keine als eine,
  die etwas kostet. Dann liegt an ihrer Stelle <lage>.fehlt mit dem Grund und
  denselben Fingerabdrücken (sh tools/plan-buero.sh schreibt sie). Die App
  wählt in so einer Woche unter den übrigen Lagen und dem Plan selbst
  (js/lage.js misst jede an den echten Terminen). Hier zählt: Zu jeder Lage
  gibt es genau eins von beiden, und ein „fehlt" aus einem älteren Plan gilt
  nicht weiter.
"""
import collections
import datetime
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
META = json.loads((ROOT / 'tools' / 'exercise-meta.json').read_text(encoding='utf-8'))
PLAENE = {'standard': 'plan.json', 'bbp': 'plan-bbp.json', 'cut': 'plan-cut.json',
          'oberkoerper': 'plan-oberkoerper.json'}
WOCHE = 4
REST_TAGE = 2
DIREKT = 0.5
NAMEN = {
    'chest': 'Brust', 'lats': 'Rücken', 'sideDelts': 'Schulter seitlich',
    'rearDelts': 'Schulter hinten', 'frontDelts': 'Schulter vorn', 'traps': 'Nacken',
    'biceps': 'Bizeps', 'triceps': 'Trizeps', 'abs': 'Bauch', 'glutes': 'Gesäß',
    'quads': 'Oberschenkel vorn', 'hamstringsHip': 'Beinbeuger (Hüfte)',
    'hamstringsKnee': 'Beinbeuger (Knie)', 'calves': 'Waden',
}


def generator():
    """tools/build-plan.py als Modul – für die Fingerabdrücke und die Lagen selbst."""
    spec = importlib.util.spec_from_file_location('bp', ROOT / 'tools' / 'build-plan.py')
    bp = importlib.util.module_from_spec(spec)
    argv, sys.argv = sys.argv, ['build-plan.py']
    try:
        spec.loader.exec_module(bp)
    finally:
        sys.argv = argv
    return bp


BP = generator()
HEIM = {k for k, v in META.items() if BP.zu_hause(v)}


def bewegung(i, modus):
    b = META[i].get('bewegung')
    if not b:
        return None
    return b if isinstance(b, str) else b.get(modus)


def messen(plan, modus, versatz):
    """Was an einem Plan in einem Modus zählt. `teil` ist die Mischung „Büro + Zuhause"."""
    def im_buero(e):
        return (datetime.date.fromisoformat(e['date']).weekday() + versatz) % 7 < 5

    def fassung(e, it):
        if modus != 'teil':
            return modus
        return 'bw' if im_buero(e) and it['id'] not in HEIM else 'db'

    wochen = len(plan) // WOCHE
    termine = collections.defaultdict(list)
    je_woche = collections.defaultdict(lambda: [0] * wochen)
    spitze = collections.Counter()
    volumen = collections.defaultdict(lambda: [0.0] * wochen)
    paare = [0] * wochen
    eng = 0
    vorher = None
    for k, e in enumerate(plan):
        tag = datetime.date.fromisoformat(e['date'])
        heute = collections.Counter()
        direkt = set()
        for it in e['ex']:
            f = fassung(e, it)
            saetze = it.get('bwSets', it['sets']) if f == 'bw' else it['sets']
            for g, a in META[it['id']][f'{f}Shares'].items():
                heute[g] += saetze * a
                volumen[g][k // WOCHE] += saetze * a
                if a >= DIREKT:
                    direkt.add(g)
        for g in direkt:
            termine[g].append(tag)
            je_woche[g][k // WOCHE] += 1
        for g, x in heute.items():
            spitze[g] = max(spitze[g], x)
        if vorher and (tag - vorher[0]).days < REST_TAGE:
            eng += len(direkt & vorher[1])
        vorher = (tag, direkt)
        if modus != 'teil':
            ids = [it['id'] for it in e['ex']]
            paare[k // WOCHE] += sum(1 for a in range(len(ids)) for b in range(a + 1, len(ids))
                                     if bewegung(ids[a], modus) and bewegung(ids[a], modus) == bewegung(ids[b], modus))
    abstand = {g: max((b - a).days for a, b in zip(t, t[1:])) for g, t in termine.items() if len(t) > 1}
    return {'je_woche': je_woche, 'abstand': abstand, 'spitze': spitze, 'volumen': volumen,
            'paare': paare, 'eng': eng}


def heim_abende(plan, versatz):
    abende = werktags = 0
    for e in plan:
        n = sum(1 for it in e['ex'] if it['id'] in HEIM)
        if (datetime.date.fromisoformat(e['date']).weekday() + versatz) % 7 < 5:
            abende += 1 if n else 0
            werktags += n
    return abende, werktags


def pruefe(variante, lage, basis, datei, zeigen):
    fehler = []
    wo = f'{variante}/{lage}'
    roh = json.loads(datei.read_text(encoding='utf-8'))
    plan = roh.get('plan') or []
    alt = basis['plan']
    versatz = BP.LAGEN[lage]

    if roh.get('lage') != lage:
        fehler.append(f'{wo}: die Datei nennt die Lage {roh.get("lage")!r}')
    if roh.get('basis') != BP.plan_stand(alt):
        fehler.append(f'{wo}: aus einem anderen Plan gerechnet ({roh.get("basis")} statt {BP.plan_stand(alt)}) – '
                      f'sh tools/plan-buero.sh {variante}')
    if roh.get('eingaben') != BP.lage_eingaben(META):
        fehler.append(f'{wo}: die Eingaben haben sich geändert (Anteile, Gerät, Bewegung oder was zu Hause bleibt) – '
                      f'sh tools/plan-buero.sh {variante}')
    if len(plan) != len(alt) or any(a['date'] != b['date'] for a, b in zip(plan, alt)):
        return fehler + [f'{wo}: andere Termine als der Plan']

    wochen = len(alt) // WOCHE
    for w in range(wochen):
        block = slice(w * WOCHE, (w + 1) * WOCHE)
        inhalt = lambda p: sorted((it['id'], it['sets']) for e in p[block] for it in e['ex'])  # noqa: E731
        if inhalt(plan) != inhalt(alt):
            fehler.append(f'{wo}: Woche {w + 1} hat andere Übungen oder Sätze als der Plan')
        laenge = lambda p: [sum(it['sets'] for it in e['ex']) for e in p[block]]  # noqa: E731
        if max(laenge(plan)) > max(laenge(alt)) or min(laenge(plan)) < min(laenge(alt)):
            fehler.append(f'{wo}: Woche {w + 1} hat eine Einheit außerhalb der Spanne des Plans '
                          f'({min(laenge(plan))}–{max(laenge(plan))} statt {min(laenge(alt))}–{max(laenge(alt))} Sätze)')
        if any(len({it['id'] for it in e['ex']}) != len(e['ex']) for e in plan[block]):
            fehler.append(f'{wo}: Woche {w + 1} hat eine Übung zweimal in derselben Einheit')

    worte = {'db': 'mit Hanteln', 'bw': 'ohne Hanteln', 'teil': 'Büro + Zuhause'}
    for modus in ('db', 'bw', 'teil'):
        a, n = messen(alt, modus, versatz), messen(plan, modus, versatz)
        if n['eng']:
            fehler.append(f'{wo}, {worte[modus]}: {n["eng"]}-mal dieselbe Gruppe an zwei Tagen hintereinander direkt')
        for g in sorted(a['je_woche']):
            seltener = [w + 1 for w in range(wochen) if n['je_woche'][g][w] < a['je_woche'][g][w]]
            if seltener:
                fehler.append(f'{wo}, {worte[modus]}: {NAMEN.get(g, g)} in Woche {seltener[0]} seltener dran als im Plan'
                              + (f' (und {len(seltener) - 1} weiteren)' if len(seltener) > 1 else ''))
            if n['abstand'].get(g, 0) > a['abstand'].get(g, 0):
                fehler.append(f'{wo}, {worte[modus]}: {NAMEN.get(g, g)} pausiert länger '
                              f'({a["abstand"].get(g)} → {n["abstand"].get(g)} Tage)')
        if modus == 'db':
            for g in sorted(n['spitze']):
                if n['spitze'][g] > a['spitze'][g] + 0.005:
                    fehler.append(f'{wo}, mit Hanteln: {NAMEN.get(g, g)} bekommt an einem Tag mehr als im Plan '
                                  f'({a["spitze"][g]:.2f} → {n["spitze"][g]:.2f} Sätze)')
        if modus == 'bw':
            ziele = {g: (None if g in basis.get('derived', []) else t) for g, t in basis['target'].items()}
            for g in sorted(n['volumen']):
                schnitt = sum(n['volumen'][g]) / wochen
                if ziele.get(g) is not None and abs(schnitt - ziele[g]) > 0.05:
                    fehler.append(f'{wo}, ohne Hanteln: {NAMEN.get(g, g)} verfehlt das Ziel {ziele[g]} im Schnitt ({schnitt:.2f})')
                if n['spitze'][g] > basis['cap'] + 0.05:
                    fehler.append(f'{wo}, ohne Hanteln: {NAMEN.get(g, g)} bekommt an einem Tag {n["spitze"][g]:.2f} – '
                                  f'mehr als die Wochenobergrenze {basis["cap"]}')
                if max(n['volumen'][g]) > max(a['volumen'][g]) + 0.05:
                    fehler.append(f'{wo}, ohne Hanteln: {NAMEN.get(g, g)} hat eine stärkere Woche als im Plan '
                                  f'({max(a["volumen"][g]):.2f} → {max(n["volumen"][g]):.2f})')
        if modus != 'teil':
            mehr = [w + 1 for w in range(wochen) if n['paare'][w] > a['paare'][w]]
            if mehr:
                fehler.append(f'{wo}, {worte[modus]}: Woche {mehr[0]} hat öfter dieselbe Bewegung zweimal in einer Einheit')

    vorher, jetzt = heim_abende(alt, versatz), heim_abende(plan, versatz)
    if jetzt[0] > vorher[0]:
        fehler.append(f'{wo}: mehr Abende zu Hause als der Plan selbst in dieser Lage ({vorher[0]} → {jetzt[0]})')
    if zeigen:
        print(f'{wo:16s} Heim-Abende je Woche {vorher[0] / wochen:.2f} → {jetzt[0] / wochen:.2f}, '
              f'Übungen für zu Hause an Tagen im Büro {vorher[1]} → {jetzt[1]}')
    return fehler


def fehlt_schreiben(variante, lage, grund):
    """<lage>.fehlt anlegen – aus tools/plan-buero.sh, wenn der Generator nichts findet."""
    basis = json.loads((ROOT / 'tools' / PLAENE[variante]).read_text(encoding='utf-8'))
    ziel = ROOT / 'tools' / 'plan-buero' / variante / f'{lage}.fehlt'
    ziel.write_text(json.dumps({'lage': lage, 'basis': BP.plan_stand(basis['plan']),
                                'eingaben': BP.lage_eingaben(META), 'grund': grund.strip()},
                               ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    return 0


def uebernehmen(variante, lage, quelle):
    """Eine frühere Verteilung behalten, wenn der Generator keine neue findet (v300).

        git show <commit>:tools/plan-buero/<plan>/<lage>.json > /tmp/alt.json
        python3 tools/pruefung/plan-buero.py --uebernehmen <plan> <lage> /tmp/alt.json

    Ändert sich nur, was zu Hause bleibt, hält die alte Verteilung oft weiter
    alles, was den Muskelaufbau trägt – sie ist bloß nicht mehr die mit den
    wenigsten Abenden. Nachgemessen wird wie jede andere: Mit einem einzigen
    Befund wird sie nicht geschrieben. `uebernommen` nennt, woraus sie stammt.
    """
    basis = json.loads((ROOT / 'tools' / PLAENE[variante]).read_text(encoding='utf-8'))
    roh = json.loads(pathlib.Path(quelle).read_text(encoding='utf-8'))
    roh['uebernommen'] = roh.get('uebernommen') or roh.get('eingaben')
    roh['eingaben'] = BP.lage_eingaben(META)
    probe = pathlib.Path(quelle).with_suffix('.probe.json')
    probe.write_text(json.dumps(roh, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    fehler = pruefe(variante, lage, basis, probe, True)
    text = probe.read_text(encoding='utf-8')
    probe.unlink()
    if fehler:
        print('nicht übernommen:', *fehler, sep='\n  ')
        return 1
    ordner = ROOT / 'tools' / 'plan-buero' / variante
    (ordner / f'{lage}.json').write_text(text, encoding='utf-8')
    (ordner / f'{lage}.fehlt').unlink(missing_ok=True)
    print(f'{variante}/{lage}: übernommen')
    return 0


def main():
    if '--uebernehmen' in sys.argv:
        k = sys.argv.index('--uebernehmen')
        return uebernehmen(*sys.argv[k + 1:k + 4])
    if '--fehlt' in sys.argv:
        k = sys.argv.index('--fehlt')
        return fehlt_schreiben(*sys.argv[k + 1:k + 4])
    zeigen = '--bericht' in sys.argv
    fehler = []
    fehlt = []
    geprueft = 0
    for variante, name in PLAENE.items():
        basis = json.loads((ROOT / 'tools' / name).read_text(encoding='utf-8'))
        ordner = ROOT / 'tools' / 'plan-buero' / variante
        da = 0
        for lage in BP.LAGEN:
            datei = ordner / f'{lage}.json'
            ohne = ordner / f'{lage}.fehlt'
            if datei.exists() and ohne.exists():
                fehler.append(f'{variante}/{lage}: Es gibt die Lage und daneben {ohne.name} – eins von beiden löschen')
            if ohne.exists() and not datei.exists():
                vermerk = json.loads(ohne.read_text(encoding='utf-8'))
                if vermerk.get('basis') != BP.plan_stand(basis['plan']) or vermerk.get('eingaben') != BP.lage_eingaben(META):
                    fehler.append(f'{variante}/{lage}: {ohne.name} stammt aus einem anderen Plan oder anderen Eingaben – '
                                  f'sh tools/plan-buero.sh {variante} {lage}')
                elif not str(vermerk.get('grund') or '').strip():
                    fehler.append(f'{variante}/{lage}: {ohne.name} nennt keinen Grund')
                else:
                    fehlt.append(f'{variante}/{lage}')
                    if zeigen:
                        print(f'{variante + "/" + lage:16s} fehlt: {vermerk["grund"]}')
                continue
            if not datei.exists():
                fehler.append(f'{variante}/{lage}: fehlt – WK_LAGE={lage} python3 tools/build-plan.py {variante} '
                              f'(oder sh tools/plan-buero.sh {variante} {lage})')
                continue
            fehler += pruefe(variante, lage, basis, datei, zeigen)
            geprueft += 1
            da += 1
        if da < 3:
            fehler.append(f'{variante}: nur {da} von {len(BP.LAGEN)} Lagen – zu wenig, um jede Lage des Wochenendes zu decken')
    if fehler:
        print(f'\n{len(fehler)} Befund(e):')
        for f in fehler:
            print(f'  {f}')
        return 1
    print(f'{geprueft} Lagen für „Büro + Zuhause": dieselben Wochen wie im Plan, 48 Stunden eingehalten, '
          f'keine Gruppe seltener, mit längerer Pause oder stärkerem Tag, und nicht mehr Abende zu Hause.'
          + (f' Ohne Verteilung, mit Grund: {", ".join(fehlt)}.' if fehlt else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())

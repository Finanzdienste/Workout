#!/usr/bin/env python3
"""Wie lange Büro-Teil, Heim-Abend und Samstag dauern: python3 dauer.py <plan.json> [...]"""
import json, sys, datetime, statistics, pathlib
META = json.load(open('/home/user/Workout/tools/exercise-meta.json', encoding='utf-8'))
U = json.load(open('/tmp/claude-0/s/472913246213/scratchpad/heim/uebungen.json', encoding='utf-8'))
HEIM = {i for i, v in U.items() if v['grund']}
def sek(items, modus):
    """Wie dauerLautFormel() in js/app.js, ohne den Zuschlag für einseitige Übungen."""
    if not items: return 0
    feld = 'bwSets' if modus == 'bw' else 'sets'
    p = lambda i: META[i].get(modus + 'Rest') or 120
    return sum(it.get(feld, it['sets']) * (40 + p(it['id'])) for it in items) - p(items[-1]['id'])
for pfad in sys.argv[1:]:
    plan = json.load(open(pfad, encoding='utf-8'))['plan']
    wochen = len(plan) // 4
    buero, abend, sa, ganz = [], [], [], []
    abend_je_woche = [0] * wochen
    for k, s in enumerate(plan):
        wt = datetime.date.fromisoformat(s['date']).weekday()
        ganz.append(sek(s['ex'], 'db') / 60)
        if wt < 5:
            b = [it for it in s['ex'] if it['id'] not in HEIM]
            h = [it for it in s['ex'] if it['id'] in HEIM]
            buero.append(sek(b, 'bw') / 60)
            if h:
                abend.append(sek(h, 'db') / 60); abend_je_woche[k // 4] += sek(h, 'db') / 60
        else:
            sa.append(sek(s['ex'], 'db') / 60)
    m = statistics.mean
    print(f"{pathlib.Path(pfad).parent.name}/{pathlib.Path(pfad).name:22s} Einheit ganz mit Hanteln {m(ganz):.0f} min ({min(ganz):.0f}–{max(ganz):.0f}) | "
          f"Büro-Teil {m(buero):.0f} min ({min(buero):.0f}–{max(buero):.0f}) | Heim-Abend {m(abend):.0f} min ({min(abend):.0f}–{max(abend):.0f}), {len(abend)/wochen:.2f}/Woche, "
          f"{m(abend_je_woche):.0f} min abends je Woche | Samstag {m(sa):.0f} min ({min(sa):.0f}–{max(sa):.0f})")

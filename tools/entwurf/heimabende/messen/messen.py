#!/usr/bin/env python3
"""Heim-Abende je Plan messen: python3 messen.py <plan.json> [...]"""
import json, sys, datetime, collections, pathlib
U = json.load(open('/tmp/claude-0/s/472913246213/scratchpad/heim/uebungen.json', encoding='utf-8'))
HEIM = {i for i, v in U.items() if v['grund']}
WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

def messen(pfad, zeigen=False):
    plan = json.load(open(pfad, encoding='utf-8'))['plan']
    wochen = len(plan) // 4
    abende = collections.Counter()      # Heim-Abende je Woche -> Zahl der Wochen
    je_tag = collections.Counter()      # Wochentag -> Einheiten mit Heimübung
    heim_wt, heim_sa, alle = 0, 0, 0
    ganz_buero = collections.Counter()
    heim_je_einheit = collections.defaultdict(list)
    for k in range(wochen):
        n = 0
        zeile = []
        for s in plan[k * 4:(k + 1) * 4]:
            wt = datetime.date.fromisoformat(s['date']).weekday()
            h = [e['id'] for e in s['ex'] if e['id'] in HEIM]
            alle += len(s['ex'])
            heim_je_einheit[WT[wt]].append(len(h))
            if h:
                je_tag[WT[wt]] += 1
            if wt < 5:
                heim_wt += len(h)
                n += 1 if h else 0
                if not h:
                    ganz_buero[WT[wt]] += 1
            else:
                heim_sa += len(h)
            zeile.append(f"{WT[wt]} {len(h)}/{len(s['ex'])}")
        abende[n] += 1
        if zeigen:
            print('   Woche', k + 1, ' · '.join(zeile), '→', n, 'Heim-Abende')
    schnitt = sum(a * n for a, n in abende.items()) / wochen
    print(f"{pathlib.Path(pfad).name:22s} Heim-Abende/Woche {schnitt:.2f}  Verteilung {dict(sorted(abende.items()))}  "
          f"Heimübungen werktags {heim_wt}, samstags {heim_sa} (von {alle} Auftritten)  "
          f"Einheiten mit Heimübung {dict(je_tag)}  ganz Büro {dict(ganz_buero)}")
    for t, l in heim_je_einheit.items():
        print(f"      {t}: Heimübungen je Einheit {dict(sorted(collections.Counter(l).items()))}")

if __name__ == '__main__':
    zeigen = '--wochen' in sys.argv
    for p in [a for a in sys.argv[1:] if not a.startswith('--')]:
        messen(p, zeigen)

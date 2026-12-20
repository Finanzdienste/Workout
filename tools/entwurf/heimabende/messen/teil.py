#!/usr/bin/env python3
"""Wochenschnitt je Gruppe in den drei Trainingsarten: python3 teil.py <alt> <neu>"""
import json, sys, datetime, collections
META = json.load(open('/home/user/Workout/tools/exercise-meta.json', encoding='utf-8'))
U = json.load(open('/tmp/claude-0/s/472913246213/scratchpad/heim/uebungen.json', encoding='utf-8'))
HEIM = {i for i, v in U.items() if v['grund']}
def schnitt(p, modus):
    plan = p['plan']; wochen = len(plan) // 4
    v = collections.Counter(); wo = collections.defaultdict(collections.Counter)
    for k, s in enumerate(plan):
        d = datetime.date.fromisoformat(s['date'])
        for it in s['ex']:
            f = modus
            if modus == 'teil': f = 'bw' if (d.weekday() < 5 and it['id'] not in HEIM) else 'db'
            n = it.get('bwSets', it['sets']) if f == 'bw' else it['sets']
            for g, a in META[it['id']][f + 'Shares'].items():
                v[g] += n * a; wo[k // 4][g] += n * a
    return {g: x / wochen for g, x in v.items()}, {g: (min(wo[w][g] for w in range(wochen)), max(wo[w][g] for w in range(wochen))) for g in v}
alt = json.load(open(sys.argv[1], encoding='utf-8')); neu = json.load(open(sys.argv[2], encoding='utf-8'))
ziel = alt['target']; abg = set(alt.get('derived', []))
print(f"{'Gruppe':16s} {'Ziel':>6s} | db alt→neu | bw alt→neu | Büro+Zuhause alt→neu (stärkste Woche alt→neu)")
for g in sorted(ziel):
    z = [schnitt(p, m) for m in ('db', 'bw', 'teil') for p in (alt, neu)]
    (da, _), (dn, _), (ba, _), (bn, _), (ta, wa), (tn, wn) = z
    print(f"{g:16s} {('–' if g in abg else str(ziel[g])):>6s} | {da.get(g,0):5.2f}→{dn.get(g,0):5.2f} | {ba.get(g,0):5.2f}→{bn.get(g,0):5.2f} | {ta.get(g,0):5.2f}→{tn.get(g,0):5.2f}  ({wa[g][1]:.2f}→{wn[g][1]:.2f}, schwächste {wa[g][0]:.2f}→{wn[g][0]:.2f})")

#!/usr/bin/env python3
"""Umbau je Woche: alles zu Hause gegen „Büro + Zuhause": python3 umbau.py <variante> <plan.json> [...]"""
import importlib.util, sys, json, datetime
variante = sys.argv[1]; pfade = sys.argv[2:]
sys.argv = ['build-plan.py', variante]
spec = importlib.util.spec_from_file_location('bp', '/home/user/Workout/tools/build-plan.py')
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)
meta = json.loads(bp.META.read_text(encoding='utf-8'))
info = bp.ruest_info_aus(meta)
heim = {k for k, v in meta.items() if bp.zu_hause(v)}
for pf in pfade:
    plan = json.load(open(pf, encoding='utf-8'))['plan']
    wochen = len(plan) // 4
    alles = sum(bp.ruest_zaehlen([e['id'] for e in s['ex']], info) for s in plan)
    teil = 0
    for s in plan:
        werktag = datetime.date.fromisoformat(s['date']).weekday() < 5
        ids = [e['id'] for e in s['ex'] if (e['id'] in heim or not werktag)]
        teil += bp.ruest_zaehlen(ids, info)
    print(f'{pf.split("/")[-1]:24s} alles zu Hause: {alles/len(plan):.3f} je Einheit ({alles/wochen:.2f} je Woche) | Büro + Zuhause: {teil/wochen:.2f} je Woche')

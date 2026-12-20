#!/usr/bin/env python3
"""build-plan.py laufen lassen und je Woche zeigen, was gelockert wurde: python3 spur.py <variante>"""
import importlib.util, sys, os
variante = sys.argv[1]
sys.argv = ['build-plan.py', variante]
spec = importlib.util.spec_from_file_location('bp', '/home/user/Workout/tools/build-plan.py')
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)
vor = os.environ.get('SPUR_HEIM_VOR')
if vor:
    def um(reihe):
        r = tuple(x for x in reihe if x not in ('heimabende', 'heimuebungen'))
        k = len(r) if vor == 'ende' else r.index(vor)
        return r[:k] + ('heimabende', 'heimuebungen') + r[k:]
    bp.RANGFOLGE = {n: um(r) for n, r in bp.RANGFOLGE.items()}
    bp.RANGFOLGE_SONST = um(bp.RANGFOLGE_SONST)
echt = bp.split_exakt
woche = [0]
def spur(*a, **k):
    out = echt(*a, **k)
    woche[0] += 1
    if out[4]:
        termine = a[7]
        print(f'   Woche {woche[0]} ({termine[0]}): gelockert {out[4]}')
    return out
bp.split_exakt = spur
bp.main()

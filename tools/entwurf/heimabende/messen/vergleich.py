#!/usr/bin/env python3
"""Alt gegen neu, alles was den Muskelaufbau trägt: python3 vergleich.py <alt.json> <neu.json>"""
import json, sys, datetime, collections, statistics
ROOT = '/home/user/Workout/'
META = json.load(open(ROOT + 'tools/exercise-meta.json', encoding='utf-8'))
U = json.load(open('/tmp/claude-0/s/472913246213/scratchpad/heim/uebungen.json', encoding='utf-8'))
HEIM = {i for i, v in U.items() if v['grund']}
NAMEN = {'chest': 'Brust', 'lats': 'Rücken', 'sideDelts': 'Schulter seitl.', 'rearDelts': 'Schulter hinten',
         'frontDelts': 'Schulter vorn', 'traps': 'Nacken', 'biceps': 'Bizeps', 'triceps': 'Trizeps', 'abs': 'Bauch',
         'glutes': 'Gesäß', 'quads': 'Oberschenkel', 'hamstringsHip': 'Beinb. Hüfte', 'hamstringsKnee': 'Beinb. Knie',
         'calves': 'Waden'}

def bew(i):
    b = META[i].get('bewegung')
    if not b: return set()
    if isinstance(b, str): return {('db', b), ('bw', b)}
    return {(m, b[m]) for m in ('db', 'bw') if b.get(m)}

def messen(plan, modus):
    """modus: db, bw oder teil (Büro + Zuhause: werktags bürotaugliche Übungen ohne Hanteln)."""
    def fass(it, datum):
        if modus == 'teil':
            buero = datum.weekday() < 5 and it['id'] not in HEIM
            return ('bw' if buero else 'db')
        return modus
    def anteile(it, datum):
        f = fass(it, datum)
        return META[it['id']][f + 'Shares'], it.get('bwSets', it['sets']) if f == 'bw' else it['sets']
    gruppen = sorted({g for v in META.values() for g in v['dbShares']} | {g for v in META.values() for g in v['bwShares']})
    wochen = len(plan) // 4
    termine = {g: [] for g in gruppen}
    tage = {g: [] for g in gruppen}
    proTermin = {g: [] for g in gruppen}
    wvol = {g: [0.0] * wochen for g in gruppen}
    for k, s in enumerate(plan):
        d = datetime.date.fromisoformat(s['date'])
        v = collections.Counter(); direkt = set()
        for it in s['ex']:
            sh, n = anteile(it, d)
            for g, a in sh.items():
                v[g] += n * a
                if a >= 0.5: direkt.add(g)
        for g in gruppen:
            wvol[g][k // 4] += v[g]
            if g in direkt:
                tage[g].append(d); proTermin[g].append(v[g])
    out = {}
    for g in gruppen:
        je_woche = collections.Counter()
        for d in tage[g]:
            je_woche[(d - datetime.date.fromisoformat(plan[0]['date'])).days // 7] += 1
        fw = [je_woche[w] for w in range(wochen)]
        ab = [(b - a).days for a, b in zip(tage[g], tage[g][1:])]
        out[g] = {
            'freq': statistics.mean(fw) if fw else 0, 'freq_min': min(fw) if fw else 0,
            'ab_max': max(ab) if ab else None, 'ab_min': min(ab) if ab else None,
            'ab_mittel': statistics.mean(ab) if ab else None,
            'ab_ueber5': sum(1 for x in ab if x > 5), 'ab_ueber7': sum(1 for x in ab if x > 7),
            'ab_streu': statistics.pstdev(ab) if ab else None,
            'spitze': max(proTermin[g]) if proTermin[g] else 0,
            'pro_termin': statistics.mean(proTermin[g]) if proTermin[g] else 0,
            'ueber6': sum(1 for x in proTermin[g] if x > 6 + 1e-9),
            'ueber8': sum(1 for x in proTermin[g] if x > 8 + 1e-9),
            'wvol': [round(x, 2) for x in wvol[g]],
        }
    return out

def allgemein(plan):
    wochen = len(plan) // 4
    je_woche = []
    for k in range(wochen):
        z = collections.Counter()
        for s in plan[k * 4:(k + 1) * 4]:
            for it in s['ex']: z[it['id']] += it['sets']
        je_woche.append(dict(z))
    laengen = [sum(it['sets'] for it in s['ex']) for s in plan]
    laengen_bw = [sum(it.get('bwSets', it['sets']) for it in s['ex']) for s in plan]
    anz = [len(s['ex']) for s in plan]
    dop = {m: sum(1 for s in plan for a in range(len(s['ex'])) for b in range(a + 1, len(s['ex']))
                  if {x for x in bew(s['ex'][a]['id']) if x[0] == m} & {x for x in bew(s['ex'][b]['id']) if x[0] == m})
           for m in ('db', 'bw')}
    versch = len({frozenset(it['id'] for it in s['ex']) for s in plan})
    abende = collections.Counter()
    heim_wt = heim_we = 0
    for k in range(wochen):
        n = 0
        for s in plan[k * 4:(k + 1) * 4]:
            h = sum(1 for it in s['ex'] if it['id'] in HEIM)
            if datetime.date.fromisoformat(s['date']).weekday() < 5:
                n += 1 if h else 0; heim_wt += h
            else: heim_we += h
        abende[n] += 1
    return {'je_woche': je_woche, 'laengen': sorted(collections.Counter(laengen).items()),
            'laengen_bw': sorted(collections.Counter(laengen_bw).items()),
            'anz': sorted(collections.Counter(anz).items()), 'doppelt': dop, 'verschieden': versch,
            'abende': dict(sorted(abende.items())), 'abende_schnitt': sum(a * n for a, n in abende.items()) / wochen,
            'heim_wt': heim_wt, 'heim_we': heim_we}

def konflikte(plan, modus):
    """Engen Übergänge (< 2 Tage) mit einer Gruppe zweimal direkt."""
    n = 0
    def direkt(s):
        d = datetime.date.fromisoformat(s['date']); out = set()
        for it in s['ex']:
            f = modus
            if modus == 'teil': f = 'bw' if (d.weekday() < 5 and it['id'] not in HEIM) else 'db'
            out |= {g for g, a in META[it['id']][f + 'Shares'].items() if a >= 0.5}
        return out
    for a, b in zip(plan, plan[1:]):
        if (datetime.date.fromisoformat(b['date']) - datetime.date.fromisoformat(a['date'])).days < 2:
            n += len(direkt(a) & direkt(b))
    return n

def main():
    alt = json.load(open(sys.argv[1], encoding='utf-8'))['plan']
    neu = json.load(open(sys.argv[2], encoding='utf-8'))['plan']
    A, N = allgemein(alt), allgemein(neu)
    print('Wochensätze je Übung und Woche gleich:', A['je_woche'] == N['je_woche'])
    for k in ('abende', 'abende_schnitt', 'heim_wt', 'heim_we', 'laengen', 'laengen_bw', 'anz', 'doppelt', 'verschieden'):
        print(f'  {k:15s} {A[k]}  →  {N[k]}')
    for modus in ('db', 'bw', 'teil'):
        print(f'  48h-Konflikte {modus}: {konflikte(alt, modus)} → {konflikte(neu, modus)}')
    schlechter = []
    for modus in ('db', 'bw', 'teil'):
        a, n = messen(alt, modus), messen(neu, modus)
        print(f'--- {modus} ---  Termine/Wo (min) | Abstand max, Mittel, >5, >7, Streuung | Spitzentag, je Termin, >6, >8')
        for g in a:
            x, y = a[g], n[g]
            if not x['freq'] and not y['freq']: continue
            def f(v): return '–' if v is None else (f'{v:.2f}' if isinstance(v, float) else str(v))
            print(f"  {NAMEN.get(g, g):16s} {x['freq']:.2f}→{y['freq']:.2f} ({x['freq_min']}→{y['freq_min']}) | "
                  f"{f(x['ab_max'])}→{f(y['ab_max'])}, {f(x['ab_mittel'])}→{f(y['ab_mittel'])}, {x['ab_ueber5']}→{y['ab_ueber5']}, {x['ab_ueber7']}→{y['ab_ueber7']}, {f(x['ab_streu'])}→{f(y['ab_streu'])} | "
                  f"{x['spitze']:.2f}→{y['spitze']:.2f}, {x['pro_termin']:.2f}→{y['pro_termin']:.2f}, {x['ueber6']}→{y['ueber6']}, {x['ueber8']}→{y['ueber8']}")
            if y['freq'] < x['freq'] - 1e-9: schlechter.append(f'{modus} {g}: Termine {x["freq"]:.2f}→{y["freq"]:.2f}')
            if y['freq_min'] < x['freq_min']: schlechter.append(f'{modus} {g}: schwächste Woche {x["freq_min"]}→{y["freq_min"]} Termine')
            if (y['ab_max'] or 0) > (x['ab_max'] or 0): schlechter.append(f'{modus} {g}: größter Abstand {x["ab_max"]}→{y["ab_max"]}')
            if y['ab_ueber7'] > x['ab_ueber7']: schlechter.append(f'{modus} {g}: Abstände über 7 Tage {x["ab_ueber7"]}→{y["ab_ueber7"]}')
            if y['ab_ueber5'] > x['ab_ueber5']: schlechter.append(f'{modus} {g}: Abstände über 5 Tage {x["ab_ueber5"]}→{y["ab_ueber5"]}')
            if y['spitze'] > x['spitze'] + 1e-9: schlechter.append(f'{modus} {g}: Spitzentag {x["spitze"]:.2f}→{y["spitze"]:.2f}')
            if y['ueber8'] > x['ueber8']: schlechter.append(f'{modus} {g}: Tage über 8 Sätzen {x["ueber8"]}→{y["ueber8"]}')
            if y['ueber6'] > x['ueber6']: schlechter.append(f'{modus} {g}: Tage über 6 Sätzen {x["ueber6"]}→{y["ueber6"]}')
            if modus != 'teil' and x['wvol'] != y['wvol']: schlechter.append(f'{modus} {g}: Wochenvolumen anders')
    print('\nSCHLECHTER:' if schlechter else '\nNichts schlechter.')
    for z in schlechter: print('  ', z)

if __name__ == '__main__':
    main()

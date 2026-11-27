"""Erzeugt app/data/sky.js aus den d3-celestial-Daten (BSD-Lizenz, Olaf Frohn)."""
import json, math, sys, os
D = sys.argv[1]; OUT = sys.argv[2]
L = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
stars = L('stars.6.json')['features']; names = L('starnames.json')
lines = L('constellations.lines.json')['features']; cons = L('constellations.json')['features']
mw = L('mw.json')['features']
ra = lambda x: round(x % 360, 3)

S = []
for f in stars:
    m = f['properties']['mag']
    if m > 5.6: continue
    lo, la = f['geometry']['coordinates']
    try: bv = float(f['properties']['bv'])
    except: bv = 0.6
    n = names.get(str(f['id']), {})
    S.append([ra(lo), round(la, 3), m, round(bv, 2), f['id'], n.get('name', ''), n.get('bayer', '') or n.get('flam', ''), n.get('c', '')])
S.sort(key=lambda s: s[2])

C = {}
for f in cons:
    p = f['properties']; lo, la = f['geometry']['coordinates']
    C[f['id']] = {'de': p['de'], 'la': p['name'], 'rank': int(p['rank']), 'ra': ra(lo), 'dec': round(la, 2), 'lines': []}
for f in lines:
    C[f['id']]['lines'] = [[[ra(a), round(b, 3)] for a, b in seg] for seg in f['geometry']['coordinates']]

# Milchstraße: Rasterpunkte mit Helligkeitsstufe (Anzahl umschließender Konturen)
rings = []
for f in mw:
    for poly in f['geometry']['coordinates']:
        rings.append((int(f['id'][2]), poly[0]))
def inside(lo, la, ring):
    c = False; n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]; x2, y2 = ring[i - 1]
        if (y1 > la) != (y2 > la):
            dx = x2 - x1
            if abs(dx) > 180: continue  # Sprung über ±180 überspringen
            if lo < x1 + (la - y1) * dx / (y2 - y1): c = not c
    return c
MW = []
step = 2.0
la = -89.0
while la < 90:
    dlo = step / max(math.cos(math.radians(la)), 0.05)
    lo = -180.0
    while lo < 180:
        lvl = 0
        for l, r in rings:
            if inside(lo, la, r): lvl = max(lvl, l)
        if lvl: MW.append([ra(lo), round(la, 2), lvl])
        lo += dlo
    la += step

with open(OUT, 'w', encoding='utf-8') as o:
    o.write('// Erzeugt von build/make_data.py, Daten: d3-celestial (c) Olaf Frohn, BSD-Lizenz\n')
    o.write('const SKY_STARS=' + json.dumps(S, ensure_ascii=False, separators=(',', ':')) + ';\n')
    o.write('const SKY_CONS=' + json.dumps(C, ensure_ascii=False, separators=(',', ':')) + ';\n')
    o.write('const SKY_MW=' + json.dumps(MW, separators=(',', ':')) + ';\n')
print(len(S), 'Sterne,', len(C), 'Sternbilder,', len(MW), 'MW-Punkte', os.path.getsize(OUT) // 1024, 'KB')

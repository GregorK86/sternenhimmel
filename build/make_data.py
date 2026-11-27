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

# Milchstraße: Modell in galaktischen Koordinaten (Band entlang b = 0, hell zum Zentrum und im Schwan,
# dunkle Spalte im Schwan). Ergebnis: Rasterpunkte mit Helligkeitsstufe 1 bis 5.
R = math.pi / 180
RA_P, DE_P, L_NCP = 192.85948 * R, 27.12825 * R, 122.93192
def galaktisch(ra, de):
    ra *= R; de *= R
    sb = math.sin(de) * math.sin(DE_P) + math.cos(de) * math.cos(DE_P) * math.cos(ra - RA_P)
    b = math.asin(sb)
    y = math.cos(de) * math.sin(ra - RA_P)
    x = math.sin(de) * math.cos(DE_P) - math.cos(de) * math.sin(DE_P) * math.cos(ra - RA_P)
    l = (L_NCP - math.degrees(math.atan2(y, x))) % 360
    return l, math.degrees(b)
def hell(l, b):
    dl = min(l, 360 - l)                       # Abstand zum Zentrum
    breite = 6.5 + 5 * math.exp(-(dl / 45) ** 2)
    i = math.exp(-(b / breite) ** 2)
    i *= 0.42 + 0.58 * math.exp(-(dl / 70) ** 2) + 0.3 * math.exp(-((l - 78) / 22) ** 2)
    if 15 < l < 90:                            # Große Spalte (Cygnus Rift)
        i *= 1 - 0.55 * math.exp(-((b - 2.5) / 2.8) ** 2)
    return i
MW = []
step = 2.0
de = -89.0
while de < 90:
    dra = step / max(math.cos(math.radians(de)), 0.05)
    ra_ = 0.0
    while ra_ < 360:
        l, b = galaktisch(ra_, de)
        if abs(b) < 30:
            lvl = round(hell(l, b) * 5)
            if lvl >= 1: MW.append([round(ra_, 2), round(de, 2), min(5, lvl)])
        ra_ += dra
    de += step

with open(OUT, 'w', encoding='utf-8') as o:
    o.write('// Erzeugt von build/make_data.py, Daten: d3-celestial (c) Olaf Frohn, BSD-Lizenz\n')
    o.write('const SKY_STARS=' + json.dumps(S, ensure_ascii=False, separators=(',', ':')) + ';\n')
    o.write('const SKY_CONS=' + json.dumps(C, ensure_ascii=False, separators=(',', ':')) + ';\n')
    o.write('const SKY_MW=' + json.dumps(MW, separators=(',', ':')) + ';\n')
print(len(S), 'Sterne,', len(C), 'Sternbilder,', len(MW), 'MW-Punkte', os.path.getsize(OUT) // 1024, 'KB')

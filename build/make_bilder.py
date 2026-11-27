"""Verkleinert die ausgewählten NASA-Bilder und schreibt docs/js/bilder.js mit Quellenangaben."""
import json, sys, os, urllib.request
from PIL import Image
SRC, OUT, JS = sys.argv[1], sys.argv[2], sys.argv[3]
# name: (Bildunterschrift, Zeichnung?) ; Zuschnitt optional
AUSWAHL = {
  'sonne2': ('Die Sonne, fotografiert vom Satelliten SDO', False, None),
  'erde': ('Unsere Erde aus dem Weltall', False, None),
  'erdaufgang': ('Die Erde geht über dem Mond auf. Astronauten von Apollo 8 haben das 1968 fotografiert.', False, None),
  'mond': ('Der Mond, fotografiert von der Raumsonde Galileo', False, None),
  'fussspur': ('Ein echter Fußabdruck auf dem Mond, Apollo 11, 1969', False, None),
  'merkur': ('Krater auf dem Merkur, Raumsonde MESSENGER', False, None),
  'venus': ('Die Venus mit ihren dicken Wolken, Raumsonde Mariner 10', False, (0, 0, 0.5, 1)),
  'mars': ('Der Mars, fotografiert vom Hubble-Teleskop', False, None),
  'rover': ('Der Roboter Perseverance macht ein Selfie auf dem Mars', False, None),
  'jupiter': ('Jupiter mit dem großen roten Sturm, Raumsonde Juno', False, None),
  'saturn': ('Saturn mit seinen Ringen, Raumsonde Cassini', False, None),
  'uranus': ('Uranus, Raumsonde Voyager 2', False, None),
  'neptun': ('Neptun, Raumsonde Voyager 2', False, None),
  'orion': ('Der Orionnebel, Computerbild aus Fotos der Teleskope Hubble und Spitzer', False, None),
  'plejaden': ('Das Siebengestirn, aufgenommen mit Wärmelicht vom Teleskop Spitzer', False, None),
  'andromeda2': ('Die Andromedagalaxie, Satellit GALEX', False, None),
  'saeulen': ('Die Säulen der Schöpfung: Hier werden Sterne geboren. Hubble-Teleskop', False, None),
  'carina': ('Die Kosmischen Klippen, eine Sternen-Kinderstube. James-Webb-Teleskop', False, None),
  'krebsnebel': ('Der Krebsnebel: Hier ist vor fast tausend Jahren ein Stern explodiert. Hubble-Teleskop', False, None),
  'milchstrasse': ('So sieht unsere Milchstraße von außen aus', True, None),
  'deepfield2': ('Fast jeder Punkt auf diesem Bild ist eine ganze Galaxie. Hubble-Teleskop', False, None),
  'strudel': ('Die Strudelgalaxie, eine Spirale wie unsere Milchstraße. Hubble-Teleskop', False, None),
  'cmb': ('Das älteste Licht im Weltall, aus der Zeit kurz nach dem Urknall. Satellit Planck', False, None),
  'sternschnuppe': ('Eine Sternschnuppe vor der Milchstraße', False, None),
  'iss': ('Die Raumstation ISS über der Erde', False, None),
  'schlafsack': ('Ein Astronaut schwebt in seinem Schlafsack', False, None),
  'schwarzesloch': ('So stellen sich Forscher ein Schwarzes Loch vor', True, None),
  'voyager': ('Die Raumsonde Voyager fliegt seit 1977 durchs All', True, None),
}
ids = dict(l.split() for l in open(os.path.join(SRC, 'ids.txt')) if l.strip())
daten = {}
for name, (text, zeichnung, crop) in AUSWAHL.items():
    f = next(os.path.join(SRC, name + e) for e in ('.jpg', '.png') if os.path.exists(os.path.join(SRC, name + e)))
    im = Image.open(f).convert('RGB')
    if crop:
        w, h = im.size; im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    im.thumbnail((960, 960), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.jpg'), quality=78, optimize=True, progressive=True)
    nid = ids[name]
    meta = json.load(urllib.request.urlopen(f'https://images-api.nasa.gov/search?nasa_id={nid}'))['collection']['items'][0]['data'][0]
    quelle = (meta.get('secondary_creator') or '').strip().replace('NNASA', 'NASA') or ('NASA/' + meta.get('center', '')).strip('/')
    daten[name] = {'datei': f'bilder/{name}.jpg', 'text': text, 'zeichnung': zeichnung, 'quelle': quelle, 'id': nid,
                   'link': f'https://images.nasa.gov/details/{nid}'}
with open(JS, 'w', encoding='utf-8') as o:
    o.write('// Erzeugt von build/make_bilder.py. Bilder aus dem NASA-Bildarchiv images.nasa.gov\n')
    o.write('const BILDER = ' + json.dumps(daten, ensure_ascii=False, indent=1) + ';\n')
print(len(daten), 'Bilder,', sum(os.path.getsize(os.path.join(OUT, n + '.jpg')) for n in daten) // 1024, 'KB')
for n, d in daten.items(): print(n, '|', d['quelle'])

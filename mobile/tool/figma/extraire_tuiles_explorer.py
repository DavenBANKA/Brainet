#!/usr/bin/env python3
"""Découpe, dans les références 03B, les médias des tuiles non masquées
(« Média » rempli d'une image) : test/figma/fixtures/03B/<image>_<thème>.png.
Les badges de format sont opaques : les redessiner par-dessus ne change rien.
Usage : extraire_tuiles_explorer.py <figma-exports/03B-explorer>"""
import gzip, json, os, sys
from PIL import Image
src = sys.argv[1]
dst = os.path.join(os.path.dirname(__file__), '..', '..', 'test', 'figma', 'fixtures', '03B')
os.makedirs(dst, exist_ok=True)
for e in json.load(open(f'{src}/index.json'))['ecrans']:
    k = e['id'].replace(':', '-')
    theme = 'clair' if 'Clair' in e['nom'] else 'sombre'
    d = json.load(gzip.open(f'{src}/json/{k}.json.gz'))
    racine = d.get('document', d)
    o = racine['absoluteBoundingBox']
    ref = Image.open(f'{src}/ref/{k}.png').convert('RGB')
    def visite(n, parent=None):
        b = n.get('absoluteBoundingBox') or {}
        for f in n.get('fills') or []:
            if f.get('type') == 'IMAGE' and n.get('name') == 'Média' and b.get('width') == 128:
                x, y = b['x'] - o['x'], b['y'] - o['y']
                if y >= 44 and y + b['height'] <= 758:
                    nom = f"{dst}/{f['imageRef'][:10]}_{int(b['height'])}_{theme}.png"
                    if not os.path.exists(nom):
                        ref.crop((round(x), round(y), round(x) + 128, round(y + b['height']))).save(nom)
        for c in n.get('children') or []: visite(c, n)
    visite(racine)
print(len(os.listdir(dst)), 'fichiers')

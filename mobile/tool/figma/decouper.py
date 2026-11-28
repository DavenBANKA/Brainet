"""Découpe une zone d'une référence Figma (sombre et clair) en fixture de test.
Usage : decouper.py <dossier export> <page> <nom> <id sombre> x y l h [--voile 0.4]
Le jumeau clair est trouvé dans index.json (même nom, « Clair » au lieu de « Sombre »)."""
import json, sys
from PIL import Image
src, page, nom, ident = sys.argv[1:5]
x, y, w, h = (float(v) for v in sys.argv[5:9])
voile = float(sys.argv[sys.argv.index('--voile') + 1]) if '--voile' in sys.argv else None
ecrans = json.load(open(f'{src}/index.json'))['ecrans']
noms = {e['id']: e['nom'] for e in ecrans}
ids = {e['nom']: e['id'] for e in ecrans}
clair = ids[noms[ident].replace('— Sombre', '— Clair')]
for theme, i in (('sombre', ident), ('clair', clair)):
    im = Image.open(f"{src}/ref/{i.replace(':', '-')}.png").convert('RGB').crop((round(x), round(y), round(x + w), round(y + h)))
    if voile:
        im = im.point(lambda v: min(255, round(v / voile)))
    im.save(f'test/figma/fixtures/{page}/{nom}_{theme}.png')

#!/usr/bin/env python3
"""Compare les captures Flutter (test/figma/goldens/<page>/<id>.png) aux
références Figma (test/figma/ref/<page>/<id>.png).

Écart = part des pixels dont une composante diffère de plus de SEUIL (sur 255).
Usage : figma_diff.py [page] [--diffs dossier]  → tableau Markdown sur stdout.
"""
import json, os, sys
from PIL import Image, ImageChops

SEUIL = 40
OBJECTIF = 1.0
page = next((a for a in sys.argv[1:] if not a.startswith('--')), '02')
racine = os.path.join(os.path.dirname(__file__), '..', 'test', 'figma')
diffs = sys.argv[sys.argv.index('--diffs') + 1] if '--diffs' in sys.argv else None
if diffs: os.makedirs(diffs, exist_ok=True)
lignes, total = [], []
noms = {}
ref_dir = os.path.join(racine, 'ref', page)
for f in sorted(os.listdir(ref_dir)):
    if not f.endswith('.png'): continue
    ref = Image.open(os.path.join(ref_dir, f)).convert('RGB')
    cap_p = os.path.join(racine, 'goldens', page, f)
    if not os.path.exists(cap_p):
        lignes.append((f[:-4], None)); continue
    cap = Image.open(cap_p).convert('RGB')
    if cap.size != ref.size: cap = cap.resize(ref.size)
    d = ImageChops.difference(ref, cap)
    masque = d.convert('L').point(lambda v: 255 if v > SEUIL else 0)
    n = sum(1 for v in masque.getdata() if v)
    pct = 100 * n / (ref.size[0] * ref.size[1])
    total.append(pct); lignes.append((f[:-4], pct))
    if diffs:
        rouge = Image.new('RGB', ref.size, (255, 0, 64))
        Image.composite(rouge, Image.blend(ref, cap, 0.5), masque).save(os.path.join(diffs, f))
ok = sum(1 for _, p in lignes if p is not None and p < OBJECTIF)
print(f'### Figma {page} — {ok}/{len(lignes)} écrans sous {OBJECTIF} % d’écart (moyenne {sum(total)/max(1,len(total)):.2f} %)\n')
print('| Écran | Écart |\n|---|---|')
for k, p in lignes:
    print(f'| {k} | {"absent" if p is None else f"{p:.2f} %"}{" ✅" if p is not None and p < OBJECTIF else ""} |')
json.dump({k: p for k, p in lignes}, open(os.path.join(racine, f'ecarts-{page}.json'), 'w'), indent=1)

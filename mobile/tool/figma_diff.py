#!/usr/bin/env python3
"""Compare les captures Flutter (test/figma/goldens/<page>/<id>.png) aux
références Figma (test/figma/ref/<page>/<id>.png).

Deux mesures, part des pixels dont une composante diffère de plus de SEUIL :
- stricte : pixel à pixel ;
- tolérance 1 px (objectif) : un pixel est conforme si l'un de ses voisins à
  1 px correspond. Elle neutralise l'anticrénelage du texte, qui diffère
  forcément entre Figma et Skia, et garde visibles les vrais écarts de mise en page.
Usage : figma_diff.py [page] [--diffs dossier]  → tableau Markdown sur stdout.
"""
import json, os, sys
import numpy as np
from PIL import Image

SEUIL = 40
OBJECTIF = 1.0
page = next((a for a in sys.argv[1:] if not a.startswith('--') and not os.sep in a), '02')
racine = os.path.join(os.path.dirname(__file__), '..', 'test', 'figma')
diffs = sys.argv[sys.argv.index('--diffs') + 1] if '--diffs' in sys.argv else None
if diffs: os.makedirs(diffs, exist_ok=True)
lignes = []
ref_dir = os.path.join(racine, 'ref', page)
# Zones exclues (défauts du Figma documentés dans figma-exports/<page>/ref/LISEZMOI-masques.md).
masques_p = os.path.join(ref_dir, 'masques.json')
masques = json.load(open(masques_p)) if os.path.exists(masques_p) else {}
# Cadres entièrement faux dans le Figma (ex. cadre « Clair » dessiné en sombre) : mesurés mais hors décompte.
exclus = masques.pop('_exclus', {})
for f in sorted(os.listdir(ref_dir)):
    if not f.endswith('.png'): continue
    ref = np.asarray(Image.open(os.path.join(ref_dir, f)).convert('RGB')).astype(int)
    cap_p = os.path.join(racine, 'goldens', page, f)
    if not os.path.exists(cap_p):
        lignes.append((f[:-4], None, None)); continue
    img = Image.open(cap_p).convert('RGB')
    if img.size != (ref.shape[1], ref.shape[0]): img = img.resize((ref.shape[1], ref.shape[0]))
    cap = np.asarray(img).astype(int)
    for x, y, w, h in masques.get(f[:-4], []):
        x0, y0 = max(0, int(x)), max(0, int(y))
        x1, y1 = min(ref.shape[1], int(np.ceil(x + w))), min(ref.shape[0], int(np.ceil(y + h)))
        cap[y0:y1, x0:x1] = ref[y0:y1, x0:x1]
    strict = np.abs(ref - cap).max(2) > SEUIL
    best = np.full(ref.shape[:2], 999)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            best = np.minimum(best, np.abs(ref - np.roll(np.roll(cap, dy, 0), dx, 1)).max(2))
    tol = best > SEUIL
    lignes.append((f[:-4], 100 * strict.mean(), 100 * tol.mean()))
    if diffs:
        fond = ((ref + cap) // 2).astype('uint8')
        fond[strict] = (fond[strict] * 0.5 + np.array([60, 60, 0])).astype('uint8')
        fond[tol] = [255, 0, 64]
        Image.fromarray(fond).save(os.path.join(diffs, f))
compte = [l for l in lignes if l[0] not in exclus]
ok = [l for l in compte if l[2] is not None and l[2] < OBJECTIF]
moy = lambda i: sum(l[i] for l in compte if l[i] is not None) / max(1, len(compte))
note = f' ; {len(lignes) - len(compte)} cadres exclus, défaut Figma' if exclus else ''
print(f'### Figma {page} — {len(ok)}/{len(compte)} écrans sous {OBJECTIF} % (tolérance 1 px, moyenne {moy(2):.2f} % ; strict {moy(1):.2f} %{note})\n')
print('| Écran | Tolérance 1 px | Strict |\n|---|---|---|')
for k, s, t in lignes:
    marque = f' (exclu : {exclus[k]})' if k in exclus else ''
    print(f'| {k} | ' + ('absent | — |' if t is None else f'{t:.2f} %{" ✅" if t < OBJECTIF else ""}{marque} | {s:.2f} % |'))
json.dump({k: {'tolerance': t, 'strict': s} for k, s, t in lignes}, open(os.path.join(racine, f'ecarts-{page}.json'), 'w'), indent=1)

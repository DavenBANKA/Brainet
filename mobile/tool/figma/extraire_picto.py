#!/usr/bin/env python3
"""Extrait la géométrie exacte d'un pictogramme depuis un SVG de composant Figma
(branche figma-exports, 01-design-system/composants/<id>.svg).

  python3 tool/figma/extraire_picto.py <fichier.svg> <x> <y> <largeur> <hauteur> <nomDart>

Prend tous les <path>/<rect>/<circle> dont la boîte est dans la zone, les ramène à
l'origine de la zone et produit un `BrainetVector` (formes pleines et/ou traits,
épaisseurs exactes). Les couleurs blanc/#A3A3A3/noir deviennent des rôles (texte,
texteSecondaire, fond) remplacés à l'affichage selon le thème.
"""
import re, sys
from svgpathtools import parse_path  # pip install svgpathtools

f, x0, y0, w, h, nom = sys.argv[1], *map(float, sys.argv[2:6]), sys.argv[6]
s = open(f).read()
roles = {'white': 'texte', '#FFFFFF': 'texte', '#A3A3A3': 'secondaire', 'black': 'fond', '#000000': 'fond', '#111111': 'surface'}

def num(v): return f'{v:.4f}'.rstrip('0').rstrip('.')

def translate_d(d):
    segs = re.split(r'(?=[Mm])', d.strip())
    res = []
    for sg in segs:
        if not sg.strip(): continue
        p = parse_path(sg).translated(complex(-x0, -y0))
        t = p.d()
        t = re.sub(r'-?\d+\.\d+', lambda m: num(float(m.group(0))), t)
        if sg.strip()[-1] in 'Zz': t += ' Z'
        res.append(t)
    return ' '.join(res)

out = []
for m in re.finditer(r'<(path|rect|circle)\s([^>]*)/?>', s):
    t, a = m.groups(); at = dict(re.findall(r'([\w-]+)="([^"]*)"', a))
    if 'transform' in at: continue
    if t == 'rect':
        x, y, rw, rh = (float(at.get(k, 0)) for k in ('x', 'y', 'width', 'height')); rx = float(at.get('rx', 0))
        rx = min(rx, rw / 2, rh / 2)
        d = (f'M{x+rx} {y}H{x+rw-rx}A{rx} {rx} 0 0 1 {x+rw} {y+rx}V{y+rh-rx}A{rx} {rx} 0 0 1 {x+rw-rx} {y+rh}'
             f'H{x+rx}A{rx} {rx} 0 0 1 {x} {y+rh-rx}V{y+rx}A{rx} {rx} 0 0 1 {x+rx} {y}Z') if rx else f'M{x} {y}H{x+rw}V{y+rh}H{x}Z'
    elif t == 'circle':
        cx, cy, r = (float(at[k]) for k in ('cx', 'cy', 'r'))
        d = f'M{cx-r} {cy}A{r} {r} 0 1 0 {cx+r} {cy}A{r} {r} 0 1 0 {cx-r} {cy}Z'
    else:
        d = at.get('d')
    if not d: continue
    try:
        bx0, bx1, by0, by1 = parse_path(d).bbox()
    except Exception:
        continue
    if bx0 < x0 - 0.6 or by0 < y0 - 0.6 or bx1 > x0 + w + 0.6 or by1 > y0 + h + 0.6: continue
    fill = at.get('fill'); stroke = at.get('stroke')
    if (not fill or fill == 'none') and not stroke: continue
    def role(c):
        if c in roles: return f"BrainetRole.{roles[c]}"
        return f"BrainetRole.fixe(Color(0xFF{c[1:].upper()}))"
    args = []
    if fill and fill != 'none' and not fill.startswith('url'): args.append(f'remplissage: {role(fill)}')
    if stroke:
        args.append(f'trait: {role(stroke)}')
        args.append(f"epaisseur: {num(float(at.get('stroke-width', 1)))}")
        if 'mask' in at: args.append('interieur: true')
    if at.get('fill-rule') == 'evenodd': args.append('evenOdd: true')
    out.append(f"    BrainetForme('{translate_d(d)}', {', '.join(args)}),")
print(f"const {nom} = BrainetPictogramme(Size({num(w)}, {num(h)}), [\n" + '\n'.join(out) + "\n]);")

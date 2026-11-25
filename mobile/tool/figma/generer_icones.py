#!/usr/bin/env python3
"""Génère les entrées Dart `BrainetIcons` (lib/ui/icons.dart) depuis lucide-static.

  mkdir -p /tmp/luc && cd /tmp/luc && npm pack lucide-static && tar xzf lucide-static-*.tgz
  python3 tool/figma/generer_icones.py /tmp/luc/package/icons arrow-left:retour eye:oeil …

Chaque argument = <nom du cadre dans Figma>:<nom Dart>. Colle la sortie dans la
classe BrainetIcons. Les cercles/rectangles/lignes sont convertis en chemins.
"""
import re, sys

def cercle(cx, cy, r):
    cx, cy, r = map(float, (cx, cy, r))
    return f'M{cx-r} {cy}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0'

def rect(x, y, w, h, rx=0):
    x, y, w, h, rx = map(float, (x, y, w, h, rx))
    if not rx: return f'M{x} {y}h{w}v{h}h{-w}z'
    return (f'M{x+rx} {y}h{w-2*rx}a{rx} {rx} 0 0 1 {rx} {rx}v{h-2*rx}a{rx} {rx} 0 0 1 {-rx} {rx}'
            f'h{-(w-2*rx)}a{rx} {rx} 0 0 1 {-rx} {-rx}v{-(h-2*rx)}a{rx} {rx} 0 0 1 {rx} {-rx}z')

dossier = sys.argv[1]
for arg in sys.argv[2:]:
    fichier, nom = arg.split(':')
    s = open(f'{dossier}/{fichier}.svg').read()
    ds = []
    for m in re.finditer(r'<(path|circle|rect|line|polyline)\s([^>]*)/?>', s):
        t, a = m.groups(); at = dict(re.findall(r'([\w-]+)="([^"]*)"', a))
        if t == 'path': ds.append(at['d'])
        elif t == 'circle': ds.append(cercle(at['cx'], at['cy'], at['r']))
        elif t == 'rect': ds.append(rect(at['x'], at['y'], at['width'], at['height'], at.get('rx', 0)))
        elif t == 'line': ds.append(f"M{at['x1']} {at['y1']}L{at['x2']} {at['y2']}")
        elif t == 'polyline': ds.append('M' + ' L'.join(at['points'].split()))
    print(f"  /// lucide « {fichier} »\n  static const {nom} = BrainetIconData([\n" + ''.join(f"    '{d}',\n" for d in ds) + "  ]);")

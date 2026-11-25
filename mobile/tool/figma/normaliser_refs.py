import json,glob,os,sys
from PIL import Image
src=sys.argv[1]; dst=sys.argv[2]; os.makedirs(dst,exist_ok=True)
for p in glob.glob(f'{src}/ecrans/*.png'):
    j=json.load(open(p[:-4]+'.json')); d=j.get('document',j)
    bb=d['absoluteBoundingBox']; rb=d.get('absoluteRenderBounds') or bb
    ox=round(bb['x']-rb['x']); oy=round(bb['y']-rb['y'])
    im=Image.open(p).convert('RGB').crop((ox,oy,ox+round(bb['width']),oy+round(bb['height'])))
    im.save(f"{dst}/{os.path.basename(p)}")
print('ok', len(glob.glob(dst+'/*.png')))

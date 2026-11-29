# usage: crop_assets.py ref.png out_dir name:x,y,w,h ...
import sys,os
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); out=sys.argv[2]
for spec in sys.argv[3:]:
    name,box=spec.split(':'); x,y,w,h=map(int,box.split(','))
    p=os.path.join(out,name+'.png'); os.makedirs(os.path.dirname(p),exist_ok=True)
    im.crop((x,y,x+w,y+h)).save(p,optimize=True); print(p,w,h)

# Reconstitue la couverture vidéo du Reel (sans interface ni dégradés) à partir d'une référence Figma.
import json,gzip,sys
import numpy as np, cv2
from PIL import Image
ID=sys.argv[1]; OUT=sys.argv[2]
d=json.load(gzip.open(f'/tmp/fx/04-reels/json/{ID}.json.gz'))['document']
ox,oy=d['absoluteBoundingBox']['x'],d['absoluteBoundingBox']['y']
img=np.array(Image.open(f'/tmp/fx/04-reels/ref/{ID}.png').convert('RGB')).astype(np.float32)
H,W=img.shape[:2]
mask=np.zeros((H,W),np.uint8)
def walk(n,inside=False):
    nom=n.get('name','')
    ins=inside or nom in ('Auteur et légende','Actions')
    if ins and (n.get('type') in ('TEXT','VECTOR','ELLIPSE','BOOLEAN_OPERATION','RECTANGLE') or nom=='Avatar'):
        b=n['absoluteBoundingBox'];x=int(b['x']-ox);y=int(b['y']-oy)
        cv2.rectangle(mask,(x-3,y-3),(x+int(b['width'])+3,y+int(b['height'])+3),255,-1)
    for c in n.get('children',[]): walk(c,ins)
walk(d)
lisse=cv2.inpaint(img.clip(0,255).astype(np.uint8),mask,7,cv2.INPAINT_TELEA).astype(np.float32)
# alpha des dégradés
A=np.zeros((H,W),np.float32)
xs=np.arange(W);ys=np.arange(H)
a1=np.clip((xs-290)/20.0,0,1)*0.52; a1[xs<290]=0
a1=np.tile(a1,(H,1)); a1[:144]=0
t=(ys-490)/268.0
a2=np.where(t<0,0,np.where(t<0.35,t/0.35*0.66,0.66+(t-0.35)/0.65*0.34)).astype(np.float32)
a2=np.tile(a2[:,None],(1,W))
A=1-(1-a1)*(1-a2)
k=np.clip(1-A,0.04,1)[...,None]
fond=np.clip(lisse/k,0,255)
fond=fond[144:758]
Image.fromarray(fond.astype(np.uint8)).save(OUT)
print('ok',fond.shape)

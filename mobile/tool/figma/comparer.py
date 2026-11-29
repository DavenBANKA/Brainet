import sys
from PIL import Image
ids=sys.argv[1].split(','); out=sys.argv[2]
import os
page=os.environ.get('PAGE','02'); caps=os.environ.get('CAPTURES','/tmp/caps/figma')
R=f'test/figma/ref/{page}/'; C=f'{caps}/goldens/{page}/'; D=f'{caps}/diffs/{page}/'
W=390*3+20
canvas=Image.new('RGB',(W*len(ids)+30*(len(ids)-1),844),(255,0,0))
for k,i in enumerate(ids):
    x=k*(W+30)
    for j,src in enumerate([R,C,D]):
        canvas.paste(Image.open(src+i+'.png').convert('RGB'),(x+j*400,0))
canvas.save(out)

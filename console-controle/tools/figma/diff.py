import sys
from PIL import Image, ImageChops
fig, mine, out = sys.argv[1:4]
a=Image.open(fig).convert('RGB'); b=Image.open(mine).convert('RGB').resize(a.size, Image.LANCZOS)
d=ImageChops.difference(a,b).convert('L')
bad=sum(1 for p in d.getdata() if p>40)/ (a.size[0]*a.size[1])
# overlay: figma red channel, mine green channel
ov=Image.merge('RGB',(a.convert('L'), b.convert('L'), Image.new('L',a.size,0)))
s=Image.new('RGB',(a.size[0]*2,a.size[1])); s.paste(a,(0,0)); s.paste(ov,(a.size[0],0)); s.save(out)
print(f"{out.split('/')[-1]} diff>40: {bad*100:.2f}%")

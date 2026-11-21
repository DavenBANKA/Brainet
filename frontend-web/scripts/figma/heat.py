import sys
from PIL import Image
d=Image.open(sys.argv[1]).convert('RGB'); W,H=d.size; T=64
for ty in range(0,H,T):
  line=''
  for tx in range(0,W,T):
    c=n=0
    for y in range(ty,min(H,ty+T),2):
      for x in range(tx,min(W,tx+T),2):
        p=d.getpixel((x,y)); n+=1
        if p[0]>200 and p[1]<100: c+=1
    v=c/n; line+=' ' if v<0.01 else '.' if v<0.05 else 'o' if v<0.15 else '#'
  print(f'{ty:4d} |{line}|')

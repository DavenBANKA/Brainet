# usage: figboxes.py <metadata-file> <frame-node-id> [name-regex]
import json,re,sys,xml.etree.ElementTree as ET
f,frame=sys.argv[1],sys.argv[2]; pat=re.compile(sys.argv[3] if len(sys.argv)>3 else '.')
t=''.join(x['text'] for x in json.load(open(f)))
t=t[t.index('<'):]
root=ET.fromstring('<r>'+t+'</r>')
def walk(n,ox,oy,inside):
    x=ox+float(n.get('x',0)); y=oy+float(n.get('y',0))
    if n.get('id')==frame: inside=True; x=y=0.0
    if inside and n.get('id')!=frame and pat.search(n.get('name','')):
        print(f"{n.get('id')}\t{n.tag}\t{n.get('name')}\t{x:.0f}\t{y:.0f}\t{float(n.get('width',0)):.0f}\t{float(n.get('height',0)):.0f}")
    for c in n: walk(c,x if inside else ox+float(n.get('x',0)) ,y if inside else oy+float(n.get('y',0)),inside)
for p in root: walk(p,0,0,False)

import re,json,os,unicodedata,xml.etree.ElementTree as ET
RED=json.load(open('/tmp/meta/red.json')) if os.path.exists('/tmp/meta/red.json') else {}
def slug(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
data={}; refs=[]
for fn in ['aide.xml','compte.xml','badge.xml']:
    root=ET.fromstring('<r>'+open(fn).read()+'</r>')
    parent={c:p for p in root.iter() for c in p}
    for f in root.iter('frame'):
        nm=f.get('name','')
        if not(f.get('width')=='1440' and f.get('height')=='1024'): continue
        m=re.match(r'W-(\d+)([CDEG])(\d*) — (.+?) · (Sombre|Clair) — 1440',nm)
        if not m: continue
        scr,L,num,label,theme=m.groups(); scr=int(scr)
        sl={'C':'chargement','D':'vide','E':'erreur'}.get(L) or slug(label)
        refs.append(dict(screen=scr,slug=sl,theme=theme,node=f.get('id')))
        if theme!='Sombre': continue
        def find(n):
            for c in n:
                if c.get('name','').startswith('État · '): return c
                r=find(c)
                if r is not None: return r
        b=find(f)
        if b is None: continue
        par=parent[b]; by=float(b.get('y')); bh=float(b.get('height'))
        only=not any(float(s.get('y',0))>=by+bh-1 for s in par if s is not b)
        items=[]; box=False
        for c in b:
            h=round(float(c.get('height',0))); x=round(float(c.get('x',0)))
            if x>=20: box=True
            if c.tag=='text':
                k={35:'t',29:'h',26:'h18',20:'s',19:'s'}.get(h,'p')
                txt=c.get('name'); w=float(c.get('width',900))
                if k=='p' and h>=44:
                    n=round(h/22); cap=w/6.6
                    pats=[r' (?=[A-ZÀ-Ý][\w’\' éèàçêû-]{1,32} : )', r' (?=\d\. )', r' (?=[A-ZÀ-Ý][\w’\' éèàçêû-]{1,32} : )|(?<=\]) (?=[A-ZÀ-Ý])', r'(?<=\.) (?=[A-ZÀ-Ý])', r' · (?=[A-ZÀ-Ý])']
                    for pt in pats:
                        parts=re.split(pt,txt)
                        if len(parts)==n and all(len(x)<cap for x in parts): txt='\n'.join(parts); break
                items.append([k,txt])
            elif c.tag=='rounded-rectangle' or (c.get('name')=='Rectangle'): items.append(['bar',''])
            elif c.tag in('frame','instance'):
                kids=[k for k in c if k.tag=='text']
                if h in(44,46) and kids: items.append(['a' if h==44 else 'o',kids[0].get('name')])
                elif kids and any(k.tag=='frame' for k in c):
                    val=[t.get('name') for fr in c if fr.tag=='frame' for t in fr.iter('text')]
                    items.append(['f',kids[0].get('name'),val[0] if val else ''])
                else: items.append(['?',c.get('name')])
        e={'i':items}
        if RED.get(f'{scr}|{sl}', L=='E'): e['err']=True
        if only: e['only']=True
        if box: e['box']=True
        data.setdefault(scr,{})[sl]=e
json.dump(data,open('states.json','w'),ensure_ascii=False,indent=1)
json.dump(refs,open('refs.json','w'),ensure_ascii=False)
print(sum(len(v) for v in data.values()),'états sombres ;',len(refs),'frames')
for s in sorted(data): print(s, list(data[s]))

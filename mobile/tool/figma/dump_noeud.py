import json,sys
def col(p):
    if not p or not p.get('visible',True): return None
    if p['type']=='SOLID':
        c=p['color'];a=p.get('opacity',1)*c.get('a',1)
        h='#%02X%02X%02X'%(round(c['r']*255),round(c['g']*255),round(c['b']*255))
        return h+('' if a>=0.999 else '@%.2f'%a)
    return p['type']
def walk(n,ox,oy,d,out):
    if n.get('visible',True) is False: return
    bb=n.get('absoluteBoundingBox') or {}
    x=round(bb.get('x',0)-ox,1);y=round(bb.get('y',0)-oy,1)
    s=f"{'  '*d}{n['type'][:4]} '{n.get('name','')[:40]}' {x},{y} {round(bb.get('width',0),1)}x{round(bb.get('height',0),1)}"
    f=[col(p) for p in n.get('fills',[]) if col(p)]
    if f: s+=' fill='+','.join(f)
    st=[col(p) for p in n.get('strokes',[]) if col(p)]
    if st: s+=f" stroke={','.join(st)}/{n.get('strokeWeight')}"+(f" dash={n.get('strokeDashes')}" if n.get('strokeDashes') else '')
    if n.get('cornerRadius'): s+=f" r={n['cornerRadius']}"
    if n.get('opacity',1)<1: s+=f" op={n['opacity']:.2f}"
    for k in ('paddingLeft','paddingTop','itemSpacing'):
        if n.get(k): s+=f" {k[:4]}{k[-3:]}={n[k]}"
    if n.get('effects'): s+=' fx='+','.join(e['type'] for e in n['effects'] if e.get('visible',True))
    if n['type']=='TEXT':
        t=n.get('style',{})
        s+=f" «{n.get('characters','')[:90]}» {t.get('fontFamily')} {t.get('fontWeight')} {t.get('fontSize')}/{round(t.get('lineHeightPx',0),1)} ls={round(t.get('letterSpacing',0),2)} al={t.get('textAlignHorizontal','')[:1]}"
    out.append(s)
    if n['type'] in ('VECTOR','BOOLEAN_OPERATION','INSTANCE') and d>1 and n['type']!='INSTANCE': return
    for c in n.get('children',[]): walk(c,ox,oy,d+1,out)
j=json.load(open(sys.argv[1]));r=j.get('document',j);bb=r['absoluteBoundingBox']
out=[];walk(r,bb['x'],bb['y'],0,out);print('\n'.join(out))

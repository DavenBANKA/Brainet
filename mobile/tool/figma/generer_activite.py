# Génère les données Dart des captures 96 (Activité) depuis les dumps de nœuds.
import json,re,sys
from PIL import Image
N='/tmp/fx/08A-profil/noeuds/';R='/tmp/fx/08A-profil/ref/';O='/home/claude/mob/mobile/test/figma/fixtures/08A/'
d=json.load(open('/tmp/fx/08A-profil/index.json'))
l=[x for x in d['ecrans'] if x['section'].startswith('96')]
ids=[x['id'].replace(':','-') for x in l]
pairs=list(zip(ids[::2],ids[1::2]))
ICONES={'users':'personnes','pin':'epingle','circle-check':'cercleCoche','badge-check':'badgeCoche','gift':'cadeau','shield-check':'bouclier','key-round':'cle'}
def parse(f):
    t=[s for s in open(N+f+'.txt').read().split('\n') if s.strip()]
    nodes=[]
    for s in t:
        ind=(len(s)-len(s.lstrip()))//2
        m=re.match(r"\s*(\w+) '([^']*)' (-?[\d.]+),(-?[\d.]+) ([\d.]+)x([\d.]+)(.*)",s)
        if not m: continue
        typ,name,x,y,w,h,rest=m.groups()
        txt=re.search('«(.*?)»',rest); font=re.search(r'Inter (\d+) ([\d.]+)/',rest); fill=re.search(r'fill=(\S+)',rest)
        nodes.append(dict(ind=ind,typ=typ,name=name,x=float(x),y=float(y),w=float(w),h=float(h),txt=txt and txt.group(1),font=font and (int(font.group(1)),float(font.group(2))),fill=fill and fill.group(1)))
    return nodes
def enfants(nodes,i):
    out=[];base=nodes[i]['ind'];j=i+1
    while j<len(nodes) and nodes[j]['ind']>base:
        out.append(j); j+=1
    return out
def esc(s): return s.replace("\\","\\\\").replace("'","\\'")
def notif(nodes,i,f,clair,k):
    sub=[nodes[j] for j in enfants(nodes,i)]
    ini=next((n['txt'] for n in sub if n['name']=='Information' and n['font'] and n['font'][1]==13 and n['typ']=='TEXT'),None)
    icone=None
    for n in sub:
        if n['typ']=='FRAM' and n['name'] in ICONES and n['w']==22: icone=ICONES[n['name']]
    if icone: ini=None
    texts=[n for n in sub if n['typ']=='TEXT' and n['name']!='Information' and n['name']!='Libellé']
    desc=texts[0]['txt'] if texts else ''
    rest=[n['txt'] for n in texts[1:]]
    badge=next((n['txt'] for n in texts if n['name']=='Badge'),None)
    temps=next((n['txt'] for n in texts if n['name'] in ('Temps','Il y a 2 min')),None)
    etat=next((n['txt'] for n in texts if n['name']=='Non lue'),None)
    nonlu=any(n['typ']=='ELLI' for n in sub)
    acts=[]
    for j in enfants(nodes,i):
        n=nodes[j]
        if n['typ']=='INST' and n['name'] in ('Action','Accepter','Refuser'):
            lab=next(nodes[q]['txt'] for q in enfants(nodes,j) if nodes[q]['typ']=='TEXT')
            acts.append((lab, n['fill']=='#FFFFFF' or n['fill']=='#111111' and clair and False))
    vign=None
    for n in sub:
        if n['name']=='Aperçu du contenu':
            nom=f'act_{pairs_idx[f]}_{k}'
            for src,suf in zip(pairs[pairs_idx[f]],('sombre','clair')):
                Image.open(R+src+'.png').convert('RGB').crop((int(n['x']),int(n['y']),int(n['x']+n['w']),int(n['y']+n['h']))).save(O+f'{nom}_{suf}.png')
            vign=nom
    parts=[f"texte: '{esc(desc)}'"]
    if ini: parts.append(f"initiales: '{ini}'")
    if icone: parts.append(f"icone: BrainetIcons.{icone}")
    if badge: parts.append(f"badge: '{esc(badge)}'")
    if temps: parts.append(f"temps: '{esc(temps)}'")
    if etat: parts.append(f"etat: '{esc(etat)}'")
    if nonlu: parts.append("nonLu: true")
    if acts: parts.append("actions: ["+', '.join(f"('{esc(a)}', {'true' if p else 'false'})" for a,p in acts)+"]")
    if vign: parts.append(f"vignette: _act('{vign}', c)")
    return 'NotifVue('+', '.join(parts)+')'
pairs_idx={}
for k,(a,b) in enumerate(pairs): pairs_idx[a]=k
out=[]
for k,(a,b) in enumerate(pairs):
    nodes=parse(a)
    variante='A' if any(n['name']=='Actions d’activité' and n['h']==44 for n in nodes) else 'B'
    blocs=[];filtres=[];actif=None
    for i,n in enumerate(nodes):
        if n['name'].startswith('Filtre') and n['typ']=='FRAM' and n['name']!='Filtres d’activité' and n['name']!='Filtres accessibles':
            lab=next((nodes[q]['txt'] for q in enfants(nodes,i) if nodes[q]['typ']=='TEXT'),None)
            if lab: filtres.append(lab); actif = lab if n['fill']=='#FFFFFF' else actif
    cont=next(i for i,n in enumerate(nodes) if n['name']=='Contenu')
    cind=nodes[cont]['ind']
    def walk(i,lvl):
        for j in enfants(nodes,i):
            n=nodes[j]
            if n['ind']!=lvl: continue
            nm=n['name']
            if nm in ('Actions d’activité','Filtres d’activité','Filtres accessibles'): continue
            if nm=='Groupe de notifications': walk(j,lvl+1); continue
            if nm=='Période':
                blocs.append(f"BlocActivite.periode('{esc(next(nodes[q]['txt'] for q in enfants(nodes,j) if nodes[q]['typ']=='TEXT'))}')")
            elif nm in ('Notification','Brainet/Profil/Notification'):
                blocs.append(f"BlocActivite.notif({notif(nodes,j,a,False,len(blocs))})")
            elif nm=='Actions rapides':
                acts=[]
                for q in enfants(nodes,j):
                    m=nodes[q]
                    if m['typ']=='INST':
                        lab=next(nodes[r]['txt'] for r in enfants(nodes,q) if nodes[r]['typ']=='TEXT')
                        acts.append(f"('{esc(lab)}', {'true' if m['fill']=='#FFFFFF' else 'false'})")
                blocs.append("BlocActivite.actions(["+', '.join(acts)+"])")
            elif nm=='Brainet/Profil/Bouton action':
                lab=next(nodes[r]['txt'] for r in enfants(nodes,j) if nodes[r]['typ']=='TEXT')
                blocs.append(f"BlocActivite.actions([('{esc(lab)}', {'true' if n['fill']=='#FFFFFF' else 'false'})])")
            elif nm=='Brainet/Profil/État vide':
                tx=[nodes[q]['txt'] for q in enfants(nodes,j) if nodes[q]['typ']=='TEXT']
                blocs.append(f"BlocActivite.vide('{esc(tx[0])}', '{esc(tx[1])}')")
            elif nm.startswith('Squelette'):
                blocs.append("const BlocActivite.squelette()")
            elif n['typ']=='TEXT':
                titre=n['font'] and n['font'][0]==600
                blocs.append(f"BlocActivite.texte('{esc(n['txt'])}', titre: {'true' if titre else 'false'})")
    walk(cont,cind+1)
    out.append(f"  ('{a}', '{b}'): (c) => ActiviteScreen(variante: VarianteActivite.{'liste' if variante=='A' else 'cartes'}, filtres: const {json.dumps(filtres, ensure_ascii=False)}, filtre: '{actif}', blocs: [\n      "+",\n      ".join(blocs)+",\n    ]),")
open('/home/claude/gen/activite.dart','w').write('\n'.join(out))
print(len(out))

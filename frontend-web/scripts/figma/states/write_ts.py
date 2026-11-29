import json
d=json.load(open('/tmp/meta/states.json'))
L=['/** États des écrans W-111 → W-125 (chargement, vide, erreur, variantes G), générés depuis le Figma (structure des blocs « État · … ») par /tmp/meta/gen2.py.',
   ' *  i = éléments du bloc : t titre 24/35 · h sous-titre 20/29 · h18 titre 18/26 · p paragraphe 15/22 · s note 13/20 · bar barre 220 × 3',
   ' *  · a action pleine 44 · o option à contour 46 · f champ (libellé, valeur). only = le bloc remplace le corps ; box = encadré ; err = titre en rouge. */',
   "export type FigItem = ['t' | 'h' | 'h18' | 'p' | 's' | 'bar' | 'a' | 'o' | '?', string] | ['f', string, string]",
   'export type FigState = { i: FigItem[]; only?: boolean; box?: boolean; err?: boolean }','',
   'export const figStates: Record<number, Record<string, FigState>> = {']
for scr in sorted(d,key=int):
    L.append(f'  {scr}: {{')
    for sl,e in d[scr].items(): L.append(f"    '{sl}': {json.dumps(e,ensure_ascii=False)},")
    L.append('  },')
L.append('}')
t='\n'.join(L)+'\n'
t=t.replace('"Dans cet article 1. Inviter un proche 2. Valider un filleul 3. Utiliser une remise"','"Dans cet article\\n1. Inviter un proche\\n2. Valider un filleul\\n3. Utiliser une remise"')
open('/home/claude/brainet/frontend-web/src/data/figStates.ts','w').write(t)

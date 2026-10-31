import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root=resolve(import.meta.dirname,'..')
const missing=[]
for(let id=1;id<=125;id++){
  const file=resolve(root,'src/pages/screens',`W${String(id).padStart(3,'0')}.tsx`)
  if(!existsSync(file)||!readFileSync(file,'utf8').trim())missing.push(id)
}
if(missing.length)throw new Error(`Écrans absents ou vides : ${missing.join(', ')}`)
const titles=readFileSync(resolve(root,'src/data/screens.ts'),'utf8')
for(let id=13;id<=125;id++)if(!new RegExp(`(?:^|[,\\s])${id}:`).test(titles))throw new Error(`Titre absent pour W${String(id).padStart(3,'0')}`)
console.log('125 écrans présents ; titres W013–W125 vérifiés.')

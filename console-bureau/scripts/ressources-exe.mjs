// Icône et informations de version de l'exécutable Windows, en JavaScript pur
// (pas besoin de Wine pour construire depuis Linux ou macOS).
import fs from 'node:fs'
import * as ResEdit from 'resedit'

const [exe, ico, version] = process.argv.slice(2)
const data = fs.readFileSync(exe)
const pe = ResEdit.NtExecutable.from(data, { ignoreCert: true })
const res = ResEdit.NtExecutableResource.from(pe)
const icone = ResEdit.Data.IconFile.from(fs.readFileSync(ico))
const groupes = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)
const id = groupes.length ? groupes[0].id : 1
const lang = groupes.length ? groupes[0].lang : 1033
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, icone.icons.map((i) => i.data))
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty()
const [a, b, c] = version.split('.').map(Number)
vi.setFileVersion(a, b, c, 0, lang)
vi.setProductVersion(a, b, c, 0, lang)
for (const l of vi.getAllLanguagesForStringValues()) {
  vi.setStringValues(l, {
    CompanyName: 'Horyzons Group',
    FileDescription: 'Yann Console',
    ProductName: 'Yann Console',
    InternalName: 'Yann Console',
    OriginalFilename: 'Yann Console.exe',
    LegalCopyright: '© 2026 Horyzons Group',
    LegalTrademarks: 'Yann',
    FileVersion: version,
    ProductVersion: version,
  })
}
vi.outputToResourceEntries(res.entries)
res.outputResource(pe)
fs.writeFileSync(exe, Buffer.from(pe.generate()))
console.log('Ressources mises à jour :', exe)

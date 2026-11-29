// Compile build/installateur.nsi avec le makensis fourni par electron-builder
// (Linux, macOS ou Windows) : aucun Wine nécessaire.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const cache = process.env.ELECTRON_BUILDER_CACHE || path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/electron-builder' : process.platform === 'win32' ? 'AppData/Local/electron-builder/Cache' : '.cache/electron-builder')
const racine = fs.readdirSync(path.join(cache, 'nsis-3.0.4.1')).map((d) => path.join(cache, 'nsis-3.0.4.1', d)).find((d) => fs.statSync(d).isDirectory())
if (!racine) throw new Error('NSIS introuvable : lancez d’abord electron-builder une fois.')
const bin = process.platform === 'win32' ? path.join(racine, 'makensis.exe') : path.join(racine, process.platform === 'darwin' ? 'mac' : 'linux', 'makensis')
const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version
execFileSync(bin, [`-DVERSION=${version}`, '-V2', 'installateur.nsi'], { cwd: 'build', stdio: 'inherit', env: { ...process.env, NSISDIR: racine } })
console.log(`dist/Yann-Console-Setup-${version}.exe`)

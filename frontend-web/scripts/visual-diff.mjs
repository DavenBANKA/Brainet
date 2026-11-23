#!/usr/bin/env node
/**
 * Recette visuelle : compare chaque écran rendu à sa maquette Figma exportée.
 *   1. npm run build:preview && npx vite preview --port 4173
 *   2. npm run visual [W013]     → visual-tests/out/<id>-{app,diff}.png + report.json
 * Une référence plus petite que l'écran (export Figma réduit) est comparée après
 * réduction de la capture à la même taille.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

const root = new URL('..', import.meta.url).pathname
const base = process.env.PREVIEW_URL || 'http://localhost:4173'
const chrome = process.env.CHROME_BIN || 'google-chrome'
const only = process.argv.slice(2)
const screens = JSON.parse(readFileSync(join(root, 'visual-tests/screens.json'), 'utf8')).filter(
  // `skip` : écart assumé et documenté (raison dans le champ), non comparé.
  (s) => !s.skip && (!only.length || only.some((o) => s.id.startsWith(o))),
)
const outDir = join(root, 'visual-tests/out')
mkdirSync(outDir, { recursive: true })

/** Image vide. `new PNG()` (un flux) n’est jamais libéré : ~6 Mo perdus par écran, recette tuée vers 950 écrans. */
const blank = (width, height) => ({ width, height, data: Buffer.alloc(width * height * 4) })

/** Réduction par moyenne de zone (box filter). */
function resize(png, w, h) {
  const out = blank(w, h)
  const sx = png.width / w
  const sy = png.height / h
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const acc = [0, 0, 0, 0]
      let n = 0
      for (let yy = Math.floor(y * sy); yy < Math.min(png.height, Math.ceil((y + 1) * sy)); yy++) {
        for (let xx = Math.floor(x * sx); xx < Math.min(png.width, Math.ceil((x + 1) * sx)); xx++) {
          const i = (yy * png.width + xx) * 4
          for (let c = 0; c < 4; c++) acc[c] += png.data[i + c]
          n++
        }
      }
      const o = (y * w + x) * 4
      for (let c = 0; c < 4; c++) out.data[o + c] = Math.round(acc[c] / n)
    }
  }
  return out
}

function crop(png, { x, y, w, h }) {
  const out = blank(w, h)
  PNG.bitblt(png, out, x, y, w, h, 0, 0)
  return out
}

const rows = []
for (const s of screens) {
  const refPath = join(root, 'visual-tests/figma', `${s.id}.png`)
  if (!existsSync(refPath)) {
    rows.push({ id: s.id, status: 'référence manquante' })
    continue
  }
  const appPath = join(outDir, `${s.id}-app.png`)
  // RESUME=1 : reprend une recette interrompue (réutilise les captures plus récentes que SINCE, prend les autres).
  // NO_SHOT=1 : recalcule l’écart à partir de la capture existante (plus récente que SINCE, en ms, si fourni).
  const reuse = (process.env.NO_SHOT === '1' || process.env.RESUME === '1') && existsSync(appPath) && statSync(appPath).mtimeMs > Number(process.env.SINCE || 0)
  if (process.env.NO_SHOT === '1' && !reuse) {
    rows.push({ id: s.id, status: 'capture manquante' })
    continue
  }
  const sep = s.path.includes('?') ? '&' : '?'
  const theme = s.theme ? `${sep}theme=${s.theme}` : ''
  if (!reuse) execFileSync(
    chrome,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=/tmp/bn-visual-${s.id}`,
      `--window-size=${s.width},${s.height}`,
      '--virtual-time-budget=6000',
      `--screenshot=${appPath}`,
      `${base}${s.path}${theme}`,
    ],
    { stdio: 'ignore' },
  )
  // Profil Chrome jetable : sans suppression, ~1 000 profils saturent /tmp.
  if (!reuse) rmSync(`/tmp/bn-visual-${s.id}`, { recursive: true, force: true })
  let app = PNG.sync.read(readFileSync(appPath))
  const ref = PNG.sync.read(readFileSync(refPath))
  if (app.width !== ref.width || app.height !== ref.height) app = resize(app, ref.width, ref.height)
  let a = app
  let r = ref
  // « only » : ne compare qu'une zone (ex. un panneau posé sur un contexte différent), raison documentée dans screens.json.
  // Zones « ignore » : défauts avérés de la maquette (raison dans `why`) — la référence y est recopiée.
  for (const z of s.ignore || []) PNG.bitblt(ref, app, z.x, z.y, z.w, z.h, z.x, z.y)
  // Le panneau de l'app est collé sur la référence : seul lui peut produire un écart, mesuré sur
  // l'écran entier (même seuil, même plancher de rendu des polices que les autres écrans).
  if (s.only) {
    const panel = crop(app, { ...s.only, x: s.only.x + (s.only.appDx || 0), y: s.only.y + (s.only.appDy || 0) })
    a = blank(ref.width, ref.height)
    ref.data.copy(a.data)
    PNG.bitblt(panel, a, 0, 0, s.only.w, s.only.h, s.only.x, s.only.y)
  }
  const diff = blank(r.width, r.height)
  const changed = pixelmatch(r.data, a.data, diff.data, r.width, r.height, { threshold: 0.1, includeAA: false })
  writeFileSync(join(outDir, `${s.id}-diff.png`), PNG.sync.write(diff))
  const pct = (100 * changed) / (r.width * r.height)
  // Les PNG décodés (~6 Mo chacun) ne sont pas libérés dans cette boucle synchrone : sans gc(), ~6 Go après 950 écrans.
  globalThis.gc?.()
  rows.push({ id: s.id, status: pct < 1 ? 'OK' : 'ÉCART', ecart: `${pct.toFixed(2)} %`, pixels: changed, zone: s.only ? 'panneau' : 'écran' })
}
console.table(rows)
writeFileSync(join(outDir, 'report.json'), JSON.stringify(rows, null, 2))
if (rows.some((r) => r.status !== 'OK')) process.exitCode = 1

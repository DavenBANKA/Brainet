#!/usr/bin/env node
/**
 * Recette fonctionnelle : sur chaque page, clique chaque bouton visible un par un (page rechargée entre deux)
 * et vérifie qu’il produit un effet (changement d’adresse, du DOM ou une confirmation).
 *   npm run build && npx vite preview --port 4173   puis   node scripts/click-check.mjs [/route…]
 * Sortie : visual-tests/out/click-report.json + liste des boutons sans effet et des erreurs JS.
 */
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'

const base = process.env.PREVIEW_URL || 'http://localhost:4173'
const routes = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      '/home', '/publication/post-cape-coast', '/explore', '/explore/recherche?q=océan', '/explore/recherche?q=océan&onglet=personnes',
      '/explore/recherche?q=océan&onglet=communautes', '/u/amam', '/reels',
      '/messages', '/messages/conversations', '/messages/nouveau', '/messages/conversations/lea', '/messages/conversations/lea/piece-jointe',
      '/messages/conversations/lea/vocal', '/messages/conversations/lea/media',
      '/messages/groupes', '/messages/groupes/nouveau', '/messages/groupes/ghana', '/messages/groupes/ghana/infos', '/messages/groupes/ghana/membres',
      '/messages/groupes/ghana/inviter', '/messages/groupes/ghana/parametres', '/messages/groupes/ghana/quitter',
      '/messages/communautes', '/messages/communautes/nouvelle', '/messages/communautes/regards-du-monde', '/messages/communautes/regards-du-monde/decouvrir',
      '/messages/communautes/regards-du-monde/infos', '/messages/communautes/regards-du-monde/parametres', '/messages/communautes/regards-du-monde/quitter',
      '/profile', '/profile/contenus', '/profile/abonnes', '/profile/abonnements', '/profile/modifier', '/profile/amam', '/profile/amam/options', '/notifications',
      '/settings', '/settings/informations', '/settings/securite', '/settings/notifications', '/settings/confidentialite', '/settings/bloques',
      '/settings/apparence', '/settings/langue', '/settings/parrainage', '/settings/parrainage/filleuls', '/settings/parrainage/remises',
      '/favorites', '/favorites/videos', '/favorites/detail',
      '/creer', '/creer/publication', '/creer/cadrage', '/creer/redaction', '/creer/mentions', '/creer/hashtags', '/creer/localisation',
      '/creer/collaborateurs', '/creer/aide', '/creer/memo', '/creer/reel', '/creer/moment', '/creer/envoi', '/creer/abandon',
      '/combine', '/combine/ajouter', '/combine/post', '/combine/memo', '/combine/ajoutee', '/combine/organiser', '/combine/modifier',
      '/combine/reordonner', '/combine/retirer', '/combine/couverture', '/combine/apercu', '/combine/publication', '/combine/lecture', '/combine/partie',
      '/help',
    ]

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
await context.addInitScript(() => {
  localStorage.setItem('brainet_token', 'demo-session')
  localStorage.setItem('brainet_user', JSON.stringify({ name: 'Camille Laurent' }))
  if (!sessionStorage.getItem('reset')) {
    localStorage.removeItem('brainet-etat-v1')
    sessionStorage.setItem('reset', '1')
  }
  navigator.clipboard.writeText = async () => {}
  window.open = () => null
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(`${page.url()} : ${e.message}`))

const report = []
const sig = () =>
  page.evaluate(() => {
    const root = document.getElementById('root')
    const t = document.querySelector('.bn-toaster')?.textContent || ''
    const html = (root?.innerHTML || '') + t
    let h = 0
    for (let i = 0; i < html.length; i++) h = (h * 31 + html.charCodeAt(i)) | 0
    return `${location.pathname}${location.search}|${h}|${document.fullscreenElement ? 'fs' : ''}`
  })

for (const route of routes) {
  await page.goto(base + route, { waitUntil: 'networkidle' })
  await page.waitForTimeout(150)
  const finalUrl = page.url().replace(base, '')
  const count = await page.locator('button:visible').count()
  const dead = []
  for (let i = 0; i < count; i++) {
    await page.goto(base + route, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(120)
    const btn = page.locator('button:visible').nth(i)
    if (!(await btn.count())) continue
    const label = ((await btn.getAttribute('aria-label')) || (await btn.innerText().catch(() => '')) || '').trim().slice(0, 60)
    if (await btn.isDisabled()) continue
    const before = await sig()
    try {
      await btn.click({ timeout: 1500 })
    } catch {
      dead.push(`${label} (non cliquable)`)
      continue
    }
    await page.waitForTimeout(160)
    const after = await sig()
    if (before === after) dead.push(label || `bouton #${i}`)
  }
  report.push({ route, finalUrl, buttons: count, dead })
  console.log(`${route} → ${finalUrl} · ${count} boutons · ${dead.length} sans effet${dead.length ? ' : ' + dead.join(' | ') : ''}`)
}
await browser.close()
mkdirSync('visual-tests/out', { recursive: true })
writeFileSync('visual-tests/out/click-report.json', JSON.stringify({ report, errors }, null, 2))
console.log(`\nTotal sans effet : ${report.reduce((n, r) => n + r.dead.length, 0)} · erreurs JS : ${errors.length}`)
errors.slice(0, 20).forEach((e) => console.log('  ERR', e))

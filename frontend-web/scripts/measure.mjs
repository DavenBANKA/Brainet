#!/usr/bin/env node
/** Mesure les boîtes d’éléments (sélecteurs CSS) d’un écran : node scripts/measure.mjs /screen/13 1440 1024 '.sel' ... */
import { chromium } from 'playwright-core'

const [path, w, h, ...selectors] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 })
await page.goto(`${process.env.PREVIEW_URL || 'http://localhost:4173'}${path}`, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
for (const sel of selectors) {
  const boxes = await page.$$eval(sel, (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect()
      return `${r.x.toFixed(1)},${r.y.toFixed(1)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`
    }),
  )
  console.log(sel.padEnd(34), boxes.slice(0, 8).join(' | '))
}
await browser.close()

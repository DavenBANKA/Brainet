import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Écran de démarrage : le logo est écrit dans index.html (data URI), il s’affiche avant même le chargement du JS. */
function bootLogo(): Plugin {
  return {
    name: 'brainet-boot-logo',
    transformIndexHtml(html) {
      const logo = readFileSync(new URL('./src/assets/figma/logo-officiel.png', import.meta.url)).toString('base64')
      return html
        .replace('</head>', `    <style>html,body{margin:0;background:#000}#boot{position:fixed;inset:0;background:#000;z-index:100}#boot img{position:absolute;left:50%;top:50%;width:112px;height:112px;transform:translate(-50%,-50%)}</style>\n  </head>`)
        .replace('<div id="root"></div>', `<div id="boot"><img src="data:image/png;base64,${logo}" alt="" /></div>\n    <div id="root"></div>`)
    },
  }
}

export default defineConfig({
  plugins: [react(), bootLogo()],
  // Chemins relatifs pour la version autonome (VITE_HASH_ROUTER=1).
  base: process.env.VITE_HASH_ROUTER === '1' ? './' : '/',
  server: {
    port: 5174,
  },
})

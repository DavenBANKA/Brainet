import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import './styles/base.css'
import './styles/access.css'
import './styles/shell.css'
import './styles/home.css'
import './styles/live.css'
import './styles/analytics.css'
import './styles/pages.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* VITE_HASH_ROUTER=1 : version autonome (aperçu hébergé sans serveur de réécriture d’URL). */}
    {import.meta.env.VITE_HASH_ROUTER === '1' ? <HashRouter><App /></HashRouter> : <BrowserRouter><App /></BrowserRouter>}
  </StrictMode>,
)

// L’écran de démarrage reste affiché tant que la page de lancement est visible (aucun second logo) ;
// sur toute autre page, il est retiré dès le premier rendu.
if (!/^\/?$/.test(window.location.pathname)) requestAnimationFrame(() => document.getElementById('boot')?.remove())
window.setTimeout(() => document.getElementById('boot')?.remove(), 8000)

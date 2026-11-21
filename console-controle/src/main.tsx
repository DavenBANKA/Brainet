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

// L’application a pris le relais : on retire l’écran de démarrage (même logo, même position, donc sans saut).
requestAnimationFrame(() => document.getElementById('boot')?.remove())

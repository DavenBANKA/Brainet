import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppErrorBoundary, SystemStatus } from './components/SystemStatus'
import './styles/base.css'
import './styles/auth.css'
import './ui/ui.css'
import { Toaster } from './ui/Toaster'
import { applyTheme, readThemePreference } from './lib/theme'
import { startI18n } from './lib/i18n'
import { watchImages } from './lib/imageFx'
import { bootSafety, scheduleBootRelease } from './lib/boot'
import { initAnalytics } from './lib/analytics'

applyTheme(readThemePreference())
watchImages()

initAnalytics()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppErrorBoundary>
        <SystemStatus />
        <App />
        <Toaster />
      </AppErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)

// Page de garde statique (index.html) : retirée quand la vraie page est peinte (lib/boot).
requestAnimationFrame(() => scheduleBootRelease())
startI18n()
bootSafety()

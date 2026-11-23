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
import { watchImages } from './lib/imageFx'

applyTheme(readThemePreference())
watchImages()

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

// Page de garde statique (index.html) : retirée dès que React a peint la sienne, au même endroit.
requestAnimationFrame(() => {
  document.documentElement.classList.remove('bn-booting')
  document.getElementById('bn-boot')?.remove()
})

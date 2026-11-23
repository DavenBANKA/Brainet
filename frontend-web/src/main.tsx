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

applyTheme(readThemePreference())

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

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppErrorBoundary, SystemStatus } from './components/SystemStatus'
import './styles.css'

const savedTheme = localStorage.getItem('brainet_theme') || 'dark'
document.documentElement.dataset.theme = savedTheme === 'system'
  ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  : savedTheme

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter><AppErrorBoundary><SystemStatus/><App /></AppErrorBoundary></BrowserRouter>
  </StrictMode>,
)

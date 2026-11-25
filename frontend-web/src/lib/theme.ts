/** Thème Sombre / Clair / Système (W-103 Apparence). */
import { prefStorage } from './consent'
export type ThemePreference = 'dark' | 'light' | 'system'

const KEY = 'brainet_theme'

export function readThemePreference(): ThemePreference {
  try {
    const value = prefStorage.get(KEY)
    if (value === 'light' || value === 'dark' || value === 'system') return value
  } catch {
    /* stockage indisponible */
  }
  const fromUrl = new URLSearchParams(location.search).get('theme')
  return fromUrl === 'light' ? 'light' : 'dark'
}

/** Pages d'accueil et de connexion : toujours en sombre, le thème clair ne touche que l'intérieur. */
const PUBLIC = /^\/(?:$|welcome|login|register|invite|onboarding|terms|username|welcome-final|referral|verify-email|forgot-password|reset-password|auth\/)/
export function isPublicPath(path = location.pathname) {
  return PUBLIC.test(path)
}

export function applyTheme(pref: ThemePreference = readThemePreference(), path = location.pathname) {
  const resolved = isPublicPath(path) ? 'dark' : pref === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : pref
  document.documentElement.dataset.theme = resolved
}

export function saveThemePreference(pref: ThemePreference) {
  try {
    prefStorage.set(KEY, pref)
  } catch {
    /* stockage indisponible */
  }
  applyTheme(pref)
}

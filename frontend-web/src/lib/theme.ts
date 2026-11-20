/** Thème Sombre / Clair / Système (W-103 Apparence). */
export type ThemePreference = 'dark' | 'light' | 'system'

const KEY = 'brainet_theme'

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(KEY)
    if (value === 'light' || value === 'dark' || value === 'system') return value
  } catch {
    /* stockage indisponible */
  }
  const fromUrl = new URLSearchParams(location.search).get('theme')
  return fromUrl === 'light' ? 'light' : 'dark'
}

export function applyTheme(pref: ThemePreference) {
  const resolved = pref === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : pref
  document.documentElement.dataset.theme = resolved
}

export function saveThemePreference(pref: ThemePreference) {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    /* stockage indisponible */
  }
  applyTheme(pref)
}

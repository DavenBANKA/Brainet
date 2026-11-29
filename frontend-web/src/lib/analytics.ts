/**
 * Mesure d'audience Cloudflare Web Analytics, chargée UNIQUEMENT avec le consentement
 * « Mesure d'audience ». Sans cookie ni empreinte du navigateur ; statistiques agrégées.
 * L'injection automatique de Cloudflare est désactivée (installation manuelle).
 */
import { hasConsent, subscribeConsent } from './consent'

const TOKEN = import.meta.env.VITE_CF_ANALYTICS_TOKEN || '83b015e2fdf1485589bb7c38cffa374a'
const SRC = 'https://static.cloudflareinsights.com/beacon.min.js'
let loaded = false

function load() {
  if (loaded || !TOKEN || location.pathname.startsWith('/screen') || /^(localhost|127\.)/.test(location.hostname)) return
  loaded = true
  const s = document.createElement('script')
  s.defer = true
  s.src = SRC
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN, spa: true }))
  document.head.appendChild(s)
}

/** À appeler une fois au démarrage. */
export function initAnalytics() {
  if (hasConsent('analytics')) load()
  subscribeConsent((c) => {
    if (c?.choices.analytics) load()
    // Accord retiré après chargement : on recharge la page pour arrêter la mesure immédiatement.
    else if (loaded) window.location.reload()
  })
}

/**
 * Consentement aux cookies et traceurs (RGPD, directive ePrivacy, recommandations CNIL).
 *
 * - Les traceurs « strictement nécessaires » ne demandent pas de consentement.
 * - Les autres catégories sont refusées par défaut tant que le membre n’a pas choisi.
 * - Refuser est aussi simple qu’accepter ; le choix est révisable à tout moment.
 * - Le choix est conservé 6 mois, puis redemandé ; il est aussi redemandé si la liste des
 *   traceurs change (CONSENT_VERSION).
 * - Une preuve horodatée du choix est envoyée au serveur (identifiant de consentement aléatoire).
 */
import { API_URL, authToken } from './api'

export type ConsentCategory = 'necessary' | 'preferences' | 'analytics'
export type ConsentChoices = Record<ConsentCategory, boolean>
export type ConsentRecord = {
  id: string
  version: number
  choices: ConsentChoices
  decidedAt: string
  expiresAt: string
  method: 'accept_all' | 'reject_all' | 'custom' | 'dismiss'
}

/** À augmenter quand un nouveau traceur soumis au consentement est ajouté : le choix est redemandé. */
export const CONSENT_VERSION = 1
/** Durée de conservation du choix (6 mois, recommandation CNIL). */
export const CONSENT_DAYS = 182
const COOKIE = 'brainet_consent'
const MIRROR = 'brainet_consent'

const DEFAULT: ConsentChoices = { necessary: true, preferences: false, analytics: false }

/** Clés de stockage rattachées à la catégorie « Préférences ». */
export const PREFERENCE_KEYS = ['brainet_theme', 'brainet_lang', 'brainet-etat-v1', 'brainet-moments-vus'] as const

const listeners = new Set<(c: ConsentRecord | null) => void>()

function readCookie(name: string): string | null {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
    return m ? decodeURIComponent(m[1]) : null
  } catch {
    return null
  }
}

function writeCookie(name: string, value: string, days: number) {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${Math.round(days * 86400)}; Path=/; SameSite=Lax${secure}`
  } catch { /* cookies désactivés : le miroir local suffit */ }
}

function parse(raw: string | null): ConsentRecord | null {
  if (!raw) return null
  try {
    const r = JSON.parse(raw) as ConsentRecord
    if (!r || r.version !== CONSENT_VERSION || !r.choices || new Date(r.expiresAt).getTime() < Date.now()) return null
    return { ...r, choices: { ...DEFAULT, ...r.choices, necessary: true } }
  } catch {
    return null
  }
}

let cached: ConsentRecord | null | undefined

/** Choix en vigueur, ou null s’il faut demander. */
export function getConsent(): ConsentRecord | null {
  if (cached !== undefined) return cached
  let stored: string | null = readCookie(COOKIE)
  if (!stored) { try { stored = localStorage.getItem(MIRROR) } catch { stored = null } }
  cached = parse(stored)
  return cached
}

export function hasConsent(category: ConsentCategory): boolean {
  if (category === 'necessary') return true
  return Boolean(getConsent()?.choices[category])
}

export function subscribeConsent(listener: (c: ConsentRecord | null) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const randomId = () => {
  try { return crypto.randomUUID() } catch { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}` }
}

/** Enregistre le choix, applique ses effets et en envoie la preuve. */
export function saveConsent(choices: Partial<ConsentChoices>, method: ConsentRecord['method']): ConsentRecord {
  const previous = getConsent()
  const now = new Date()
  const record: ConsentRecord = {
    id: previous?.id || randomId(),
    version: CONSENT_VERSION,
    choices: { ...DEFAULT, ...choices, necessary: true },
    decidedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + CONSENT_DAYS * 86400000).toISOString(),
    method,
  }
  const raw = JSON.stringify(record)
  writeCookie(COOKIE, raw, CONSENT_DAYS)
  try { localStorage.setItem(MIRROR, raw) } catch { /* indisponible */ }
  cached = record
  applyStorageConsent(record.choices)
  void sendProof(record)
  listeners.forEach((l) => l(record))
  return record
}

export const acceptAll = () => saveConsent({ preferences: true, analytics: true }, 'accept_all')
export const rejectAll = () => saveConsent({ preferences: false, analytics: false }, 'reject_all')
/** « Continuer sans accepter » : vaut refus, comme le recommande la CNIL. */
export const dismissConsent = () => saveConsent({ preferences: false, analytics: false }, 'dismiss')

/** Ouvre le centre de préférences depuis n’importe quel lien « Gérer les cookies ». */
export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent('brainet:cookies'))
}

/**
 * Préférences refusées : on ne garde rien sur l’appareil au-delà de la session.
 * Les valeurs passent en stockage de session (elles disparaissent à la fermeture de l’onglet).
 * Préférences acceptées : on les rapatrie dans le stockage persistant.
 */
function applyStorageConsent(choices: ConsentChoices) {
  for (const key of PREFERENCE_KEYS) {
    try {
      if (choices.preferences) {
        const v = sessionStorage.getItem(key)
        if (v !== null) { localStorage.setItem(key, v); sessionStorage.removeItem(key) }
      } else {
        const v = localStorage.getItem(key)
        if (v !== null) { sessionStorage.setItem(key, v); localStorage.removeItem(key) }
      }
    } catch { /* stockage indisponible */ }
  }
}

/** Stockage des préférences : persistant seulement avec le consentement « Préférences ». */
export const prefStorage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key) ?? sessionStorage.getItem(key) } catch { return null }
  },
  set(key: string, value: string) {
    try {
      if (hasConsent('preferences')) { localStorage.setItem(key, value); sessionStorage.removeItem(key) }
      else { sessionStorage.setItem(key, value); localStorage.removeItem(key) }
    } catch { /* stockage indisponible : la valeur reste en mémoire */ }
  },
  remove(key: string) {
    try { localStorage.removeItem(key); sessionStorage.removeItem(key) } catch { /* indisponible */ }
  },
}

/** Exécute `run` dès que la catégorie est acceptée (immédiatement si elle l’est déjà). */
export function whenConsented(category: ConsentCategory, run: () => void) {
  if (hasConsent(category)) { run(); return () => undefined }
  return subscribeConsent((c) => { if (c?.choices[category]) run() })
}

/** Signal « Global Privacy Control » du navigateur : on ne propose pas d’activer la mesure d’audience. */
export function globalPrivacyControl(): boolean {
  try { return Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) } catch { return false }
}

async function sendProof(record: ConsentRecord) {
  try {
    await fetch(`${API_URL}/consents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(authToken() ? { Authorization: `Bearer ${authToken()}` } : {}) },
      keepalive: true,
      body: JSON.stringify({ consentId: record.id, version: record.version, choices: record.choices, method: record.method, page: location.pathname.slice(0, 120), gpc: globalPrivacyControl() }),
    })
  } catch { /* la preuve sera renvoyée au prochain choix */ }
}

// Au chargement : si le consentement « Préférences » n’est pas (ou plus) donné, rien ne persiste.
if (typeof window !== 'undefined') {
  const c = getConsent()
  if (!c?.choices.preferences) applyStorageConsent(DEFAULT)
}

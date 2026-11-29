/**
 * Client HTTP de la console.
 *
 * Aucune donnée fictive en production : une panne réseau lève une `ApiError`
 * de type `network`, que l'interface affiche (écran « Connexion interrompue », A022).
 * Les données de démonstration ne sont chargées que si VITE_DEMO=1 (voir demo.ts).
 */

export type Admin = { id: string; email: string; name: string; role: string; status?: string; rulesAcceptedAt?: string | null; preferences?: Record<string, unknown> }
export type ApiError = Error & { status?: number; code?: string; network?: boolean; data?: Record<string, unknown> }

const BASE_URL = (import.meta.env.VITE_YANN_API_URL || import.meta.env.VITE_BRAINET_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')
export const DEMO = import.meta.env.VITE_DEMO === '1'
const KEY = 'brainet_admin_token'

export function authToken() {
  return sessionStorage.getItem(KEY) || localStorage.getItem(KEY)
}

export function saveToken(token: string, remember?: boolean) {
  const keepLocal = remember ?? Boolean(localStorage.getItem(KEY))
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  ;(keepLocal ? localStorage : sessionStorage).setItem(KEY, token)
}

export function clearToken() {
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
}

type Listener = (state: { offline: boolean }) => void
const listeners = new Set<Listener>()
export function onConnectivity(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
/** Heure de la dernière réponse du serveur (A022B : « Dernière synchronisation »). */
export let lastSyncAt: Date | null = null
function notify(offline: boolean) {
  if (!offline) lastSyncAt = new Date()
  listeners.forEach((listener) => listener({ offline }))
}

// Le navigateur signale aussi la perte et le retour du réseau (A022).
if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => notify(true))
  window.addEventListener('online', () => notify(false))
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (DEMO) return (await import('./demo')).demoResponse<T>(path, init).then((r) => { if (navigator.onLine) lastSyncAt = new Date(); return r })
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  const token = authToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  } catch {
    notify(true)
    const error: ApiError = new Error('La connexion est momentanément indisponible. Réessayez.')
    error.network = true
    throw error
  }
  notify(false)
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error: ApiError = new Error(body.error || 'Une erreur est survenue.')
    error.status = response.status
    error.code = body.code
    error.data = body
    if (response.status === 401 && token) window.dispatchEvent(new CustomEvent('yann:session-ended', { detail: body.code }))
    if (response.status === 403 && body.code?.startsWith('ACCOUNT_')) window.dispatchEvent(new CustomEvent('yann:account-unavailable', { detail: body.code }))
    throw error
  }
  return body as T
}

export async function downloadFile(path: string, filename: string) {
  if (DEMO) return
  const token = authToken()
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  } catch {
    const error: ApiError = new Error('L’export n’a pas pu être téléchargé. Réessayez.')
    error.network = true
    throw error
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error: ApiError = new Error(body.error || 'L’export n’a pas pu être généré.')
    error.status = response.status
    throw error
  }
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export type LoginResult =
  | { token: string; admin: Admin; needsRules: boolean }
  | { challenge: { id: string; method: 'email'; destination: string; resendInSeconds: number } }

export async function login(email: string, password: string, remember: boolean) {
  const result = await api<LoginResult>('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email, password, remember }) })
  if ('token' in result) saveToken(result.token, remember)
  return result
}

export async function verifyCode(challengeId: string, code: string, remember: boolean) {
  const result = await api<{ token: string; admin: Admin; needsRules: boolean }>('/admin/auth/verify', { method: 'POST', body: JSON.stringify({ challengeId, code }) })
  saveToken(result.token, remember)
  return result
}

export async function reauthenticate(password: string) {
  const result = await api<{ token: string; expiresInSeconds: number }>('/admin/auth/reauthenticate', { method: 'POST', body: JSON.stringify({ password }) })
  saveToken(result.token)
  return result
}

export async function logout() {
  try {
    await api('/admin/auth/logout', { method: 'POST', body: '{}' })
  } finally {
    clearToken()
  }
}

/** Téléverse une image ou une vidéo (campagnes, annonces) ; renvoie une URL absolue. */
export async function uploadMedia(file: File): Promise<{ url: string; type: 'image' | 'video' }> {
  const form = new FormData()
  form.append('file', file)
  const headers = new Headers()
  const token = authToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${BASE_URL}/admin/uploads`, { method: 'POST', body: form, headers })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(body.error || 'Le fichier n’a pas pu être envoyé.'), { status: response.status })
  const url = String(body.url || '')
  const origin = BASE_URL.replace(/\/api\/?$/, '')
  return { url: url.startsWith('/') ? `${origin || window.location.origin}${url}` : url, type: body.type === 'video' ? 'video' : 'image' }
}

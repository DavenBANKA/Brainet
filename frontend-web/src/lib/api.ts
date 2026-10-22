const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

type ApiOptions = RequestInit & { token?: string; suppressAuthEvent?: boolean }

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, suppressAuthEvent, headers, ...request } = options
  const isFormData = request.body instanceof FormData
  const response = await fetch(`${API_URL}${path}`, {
    ...request,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  const payload = await response.json().catch(() => ({}))
  if (response.status === 401 && !suppressAuthEvent) {
    window.dispatchEvent(new CustomEvent('brainet:session-expired'))
  }
  if (!response.ok) throw new Error(payload.error || 'Une erreur est survenue.')
  return payload
}

export type BrainetUser = { id: string; firstName?: string; lastName?: string; email?: string; avatar_url?: string; role?: string }

export function persistSession(token: string, user?: BrainetUser) {
  localStorage.setItem('brainet_token', token)
  if (user) localStorage.setItem('brainet_user', JSON.stringify(user))
}

export function getSessionUser(): BrainetUser | null {
  try { return JSON.parse(localStorage.getItem('brainet_user') || 'null') } catch { return null }
}

export function authToken() { return localStorage.getItem('brainet_token') || '' }

export function clearSession() {
  localStorage.removeItem('brainet_token')
  localStorage.removeItem('brainet_user')
}

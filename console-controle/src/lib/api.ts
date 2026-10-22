const BASE_URL = (import.meta.env.VITE_BRAINET_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')
const TOKEN_KEY = 'brainet_admin_token'

export type Admin = { id: string; email: string; name?: string; role: string }
export type ApiError = Error & { status?: number; code?: string }

export const authToken = () => localStorage.getItem(TOKEN_KEY)
export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  const token = authToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error: ApiError = new Error(body.error || 'Une erreur est survenue.')
    error.status = response.status
    error.code = body.code
    throw error
  }
  return body as T
}

export async function adminLogin(email: string, password: string) {
  const result = await api<{ token: string; admin: Admin }>('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  saveToken(result.token)
  return result
}

/** Requests a short-lived confirmation token required by sensitive operations. */
export async function adminReauthenticate(password: string) {
  const result = await api<{ token: string; expiresInSeconds: number }>('/admin/auth/reauthenticate', {
    method: 'POST', body: JSON.stringify({ password }),
  })
  saveToken(result.token)
  return result
}

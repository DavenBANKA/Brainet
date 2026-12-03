/**
 * Client HTTP du backend Yann.
 * Aucune donnée fictive de repli : une erreur réseau ou serveur est remontée telle quelle
 * pour que l’interface affiche les états « erreur » et « hors connexion » du Figma.
 */
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

type ApiOptions = RequestInit & { token?: string; suppressAuthEvent?: boolean }

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token = authToken(), suppressAuthEvent, headers, ...request } = options
  const isFormData = request.body instanceof FormData

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...request,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    })
  } catch {
    throw new ApiError('Connexion impossible. Vérifiez votre réseau puis réessayez.', 0)
  }

  const payload = await response.json().catch(() => ({}))
  // « Session expirée » seulement si une session était réellement envoyée (pas sur la page de connexion,
  // ni pour un mauvais mot de passe ou un appel public sans jeton).
  if (response.status === 401 && !suppressAuthEvent && token && !path.startsWith('/auth/')) {
    window.dispatchEvent(new CustomEvent('yann:session-expired'))
  }
  if (!response.ok) {
    throw new ApiError(payload.error || 'Une erreur est survenue.', response.status)
  }
  return payload as T
}

/** Le backend nomme le compte connecté « student » (voir backend/src/routes/studentRoutes.js). */
export type YannUser = { id: string; firstName?: string; lastName?: string; email?: string; avatar_url?: string; role?: string }

export function persistSession(token: string, user?: YannUser) {
  localStorage.setItem('brainet_token', token)
  if (user) localStorage.setItem('brainet_user', JSON.stringify(user))
}

export function getSessionUser(): YannUser | null {
  try {
    const raw = localStorage.getItem('brainet_user')
    return raw ? (JSON.parse(raw) as YannUser) : null
  } catch {
    return null
  }
}

export function authToken(): string {
  return localStorage.getItem('brainet_token') || ''
}

export function clearSession() {
  localStorage.removeItem('brainet_token')
  localStorage.removeItem('brainet_user')
  // Déconnexion aussi de Firebase (sinon le compte Firebase resterait ouvert dans le navigateur).
  void import('./firebase').then((m) => m.signOutFirebase()).catch(() => undefined)
}

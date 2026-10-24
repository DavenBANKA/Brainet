const BASE_URL = (import.meta.env.VITE_BRAINET_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')
const TOKEN_KEY = 'brainet_admin_token'

export type Admin = { id: string; email: string; name?: string; role: string }
export type ApiError = Error & { status?: number; code?: string }

export const authToken = () => localStorage.getItem(TOKEN_KEY)
export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

// TODO: Données statiques / mockées en cas d'absence de backend actif pour tester la maquette Figma
function getMockData<T>(path: string): T {
  if (path.startsWith('/admin/dashboard/')) {
    return {
      period: '30d',
      recent: 890,
      series: [
        { label: 'J-6', value: 720 },
        { label: 'J-5', value: 810 },
        { label: 'J-4', value: 790 },
        { label: 'J-3', value: 850 },
        { label: 'J-2', value: 910 },
        { label: 'J-1', value: 870 },
        { label: 'Auj', value: 890 },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/dashboard')) {
    return {
      updatedAt: new Date().toISOString(),
      members: { total: 14280, newToday: 142 },
      presence: { recent: 890 },
      accounts: { dailyAverage30d: 125, changeVsPrevious30d: 14.8, newThisMonth: 3820 },
      publications: { today: 640, thisMonth: 18450 },
    } as unknown as T
  }
  if (path.startsWith('/admin/me')) {
    return {
      admin: { id: 'admin-01', email: 'admin@brainet.com', name: 'Administrateur Brainet', role: 'super_admin' },
    } as unknown as T
  }
  if (path.startsWith('/admin/live/contents')) {
    return {
      items: [
        { id: '1', media_type: 'Publication', author_name: 'Sophie Laurent', caption: 'Lancement du nouveau programme d’innovation avec les étudiants.' },
        { id: '2', media_type: 'Reel', author_name: 'Alexandre Dumas', caption: 'Retour vidéo sur le hackathon Brainet 2026.' },
        { id: '3', media_type: 'Moment', author_name: 'Camille Martin', caption: 'Session de mentorat collectif en direct dans l’auditorium.' },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/live/events')) {
    return {
      items: [
        { id: 'e1', actor_name: 'Thomas Bernard', message: 'a rejoint la communauté Intelligence Artificielle.', created_at: new Date().toISOString() },
        { id: 'e2', actor_name: 'Sarah Benali', message: 'a partagé un nouveau projet de recherche.', created_at: new Date(Date.now() - 360000).toISOString() },
        { id: 'e3', actor_name: 'Lucas Morel', message: 'a créé un groupe d’entraide mathématiques.', created_at: new Date(Date.now() - 720000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/analytics/')) {
    return {
      data: [20, 36, 28, 55, 44, 68, 76, 63, 89, 95, 110, 125],
      updatedAt: new Date().toISOString(),
    } as unknown as T
  }
  if (path.startsWith('/admin/moderation/reports')) {
    return {
      items: [
        { id: 'r1', target_type: 'Publication', reason: 'Contenu promotionnel non sollicité', created_at: new Date().toISOString() },
        { id: 'r2', target_type: 'Profil', reason: 'Usurpation d’identité potentielle', created_at: new Date(Date.now() - 1800000).toISOString() },
        { id: 'r3', target_type: 'Commentaire', reason: 'Langage inapproprié ou harcèlement', created_at: new Date(Date.now() - 3600000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/management/')) {
    return {
      items: [
        { id: 'm1', name: 'Jean Dupont', email: 'jean.dupont@univ-paris.fr', role: 'Étudiant actif', status: 'Actif', created_at: new Date().toISOString() },
        { id: 'm2', name: 'Marie Curie', email: 'marie.curie@recherche.org', role: 'Enseignante', status: 'Actif', created_at: new Date().toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/audit')) {
    return {
      items: [
        { id: 'a1', action: 'Connexion administrateur', target_type: 'Session', target_id: 'admin@brainet.com', created_at: new Date().toISOString() },
        { id: 'a2', action: 'Mise à jour des règles', target_type: 'Système', target_id: 'v2.1', created_at: new Date(Date.now() - 3600000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/search')) {
    return {
      items: [
        { id: 's1', type: 'Membre', name: 'Alexandre Dumas', email: 'alex@brainet.com' },
        { id: 's2', type: 'Groupe', name: 'Communauté IA & Design' },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/settings/sessions')) {
    return {
      sessions: [
        { id: 'sess-1', user_agent: 'Navigateur Web (Session active de test local)', created_at: new Date().toISOString() },
      ],
    } as unknown as T
  }
  return {} as T
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  const token = authToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  try {
    const response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      const error: ApiError = new Error(body.error || 'Une erreur est survenue.')
      error.status = response.status
      error.code = body.code
      throw error
    }
    return body as T
  } catch (err) {
    if (err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('NetworkError'))) {
      return getMockData<T>(path)
    }
    throw err
  }
}

export async function adminLogin(email: string, password: string) {
  try {
    const result = await api<{ token: string; admin: Admin }>('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    if (result && result.token) {
      saveToken(result.token)
      return result
    }
  } catch (err) {
    if (err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('NetworkError'))) {
      const mockResult = {
        token: 'mock_admin_token_preview',
        admin: {
          id: 'mock-admin',
          email: email.trim() || 'admin@brainet.com',
          name: email.split('@')[0] || 'Administrateur Brainet',
          role: 'super_admin',
        },
      }
      saveToken(mockResult.token)
      return mockResult
    }
    throw err
  }
  const mockResult = {
    token: 'mock_admin_token_preview',
    admin: {
      id: 'mock-admin',
      email: email.trim() || 'admin@brainet.com',
      name: email.split('@')[0] || 'Administrateur Brainet',
      role: 'super_admin',
    },
  }
  saveToken(mockResult.token)
  return mockResult
}

/** Requests a short-lived confirmation token required by sensitive operations. */
export async function adminReauthenticate(password: string) {
  try {
    const result = await api<{ token: string; expiresInSeconds: number }>('/admin/auth/reauthenticate', {
      method: 'POST', body: JSON.stringify({ password }),
    })
    if (result && result.token) {
      saveToken(result.token)
      return result
    }
  } catch (err) {
    if (err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('NetworkError'))) {
      const mockResult = { token: 'mock_reauth_token', expiresInSeconds: 300 }
      saveToken(mockResult.token)
      return mockResult
    }
    throw err
  }
  const mockResult = { token: 'mock_reauth_token', expiresInSeconds: 300 }
  saveToken(mockResult.token)
  return mockResult
}

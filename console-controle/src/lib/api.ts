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
  if (path.match(/\/admin\/moderation\/reports\/[^/?]+/)) {
    return {
      id: path.split('/').pop() || 'r1',
      target_type: 'Publication',
      reason: 'Signalement pour contenu trompeur et spam commercial répété.',
      category: 'spam',
      created_at: new Date(Date.now() - 1800000).toISOString(),
      details: 'L’auteur du post a publié 14 messages identiques en 5 minutes avec un lien externe non vérifié.',
      author_name: 'Membre suspect',
    } as unknown as T
  }
  if (path.startsWith('/admin/moderation/reports')) {
    const allReports = [
      { id: 'r1', target_type: 'Publication', reason: 'Contenu promotionnel non sollicité ou spam répété', created_at: new Date(Date.now() - 300000).toISOString(), type: 'post' },
      { id: 'r2', target_type: 'Commentaire', reason: 'Langage injurieux et non-respect des règles de la communauté', created_at: new Date(Date.now() - 900000).toISOString(), type: 'comment' },
      { id: 'r3', target_type: 'Profil', reason: 'Usurpation d’identité ou profil suspect non vérifié', created_at: new Date(Date.now() - 1800000).toISOString(), type: 'profile' },
      { id: 'r4', target_type: 'Reel', reason: 'Violation de propriété intellectuelle et droits d’auteur', created_at: new Date(Date.now() - 3600000).toISOString(), type: 'reel' },
      { id: 'r5', target_type: 'Moment', reason: 'Contenu éphémère à caractère trompeur ou diffamatoire', created_at: new Date(Date.now() - 5400000).toISOString(), type: 'moment' },
      { id: 'r6', target_type: 'Communauté', reason: 'Espace public diffusant des sollicitations frauduleuses', created_at: new Date(Date.now() - 7200000).toISOString(), type: 'community' },
      { id: 'r8', target_type: 'Combiné', reason: 'Publication et reel liés signalés pour le même contenu trompeur', created_at: new Date(Date.now() - 9000000).toISOString(), type: 'combined' },
    ]
    const urlParams = new URLSearchParams(path.split('?')[1] || '')
    const filter = urlParams.get('type')
    const items = filter && filter !== 'all' ? allReports.filter(r => r.type === filter) : allReports
    return { items } as unknown as T
  }
  if (path.startsWith('/admin/moderation/appeals')) {
    return {
      items: [
        { id: 'appeal-1', target_type: 'Recours', message: 'Demande de réexamen suite à une restriction temporaire du compte.', status: 'pending', created_at: new Date(Date.now() - 10800000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/access/roles')) {
    return {
      sensitiveActions: [
        { action: 'admin.create', label: 'Création d’un compte administrateur', requiresReauth: true },
        { action: 'admin.update_access', label: 'Changement de rôle ou d’état d’un accès', requiresReauth: true },
      ],
      roles: [
        { id: 'super_admin', label: 'Super administrateur', summary: 'Périmètre complet, y compris les comptes administratifs.', limits: ['Seul rôle autorisé à créer ou modifier un accès.', 'Ne peut pas désactiver son propre accès.', 'Ne peut pas retirer le dernier super administrateur actif.'], permissions: ['*'] },
        { id: 'moderator', label: 'Modération', summary: 'Examine et tranche les signalements publics.', limits: ['Écriture limitée à la modération.', 'Aucun accès aux paiements ni aux comptes administratifs.'], permissions: ['dashboard.read', 'live.read', 'moderation.read', 'moderation.write', 'audit.read'] },
        { id: 'support_manager', label: 'Assistance', summary: 'Répond aux membres et suit les dossiers.', limits: ['Écriture limitée à l’assistance.', 'Aucun accès à la modération ni aux paiements.'], permissions: ['dashboard.read', 'users.read', 'support.read', 'support.write', 'audit.read'] },
        { id: 'analyst', label: 'Analyses', summary: 'Consulte et exporte les indicateurs.', limits: ['Aucune action d’écriture hors export des analyses.'], permissions: ['dashboard.read', 'live.read', 'analytics.read', 'analytics.export'] },
        { id: 'payments_manager', label: 'Paiements', summary: 'Suit paiements, remboursements et parrainage.', limits: ['Écriture limitée aux paiements.', 'Aucun accès à la modération ni aux comptes administratifs.'], permissions: ['dashboard.read', 'payments.read', 'payments.write', 'referrals.read', 'audit.read'] },
        { id: 'read_only_admin', label: 'Lecture seule', summary: 'Consulte la console sans modifier les données.', limits: ['Aucune permission d’écriture.'], permissions: ['dashboard.read', 'live.read', 'analytics.read', 'moderation.read', 'users.read', 'payments.read', 'referrals.read', 'support.read', 'audit.read', 'health.read'] },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/management/admins')) {
    return {
      items: [
        { id: 'admin-01', name: 'Administrateur Brainet', email: 'admin@brainet.com', role: 'super_admin', status: 'active', created_at: new Date().toISOString() },
        { id: 'admin-02', name: 'Équipe modération', email: 'moderation@brainet.com', role: 'moderator', status: 'active', created_at: new Date(Date.now() - 86400000).toISOString() },
        { id: 'admin-03', name: 'Équipe assistance', email: 'support@brainet.com', role: 'support_manager', status: 'suspended', created_at: new Date(Date.now() - 172800000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.match(/\/admin\/management\/[^/]+\/[^/?]+/)) {
    return {
      id: path.split('/').pop() || '1',
      name: 'Jean Dupont',
      email: 'jean.dupont@univ-paris.fr',
      role: 'Étudiant actif',
      status: 'Actif',
      created_at: new Date().toISOString(),
      notes: 'Compte validé lors de la rentrée 2026. Aucune infraction constatée.',
    } as unknown as T
  }
  if (path.startsWith('/admin/management/')) {
    return {
      items: [
        { id: 'm1', name: 'Jean Dupont', email: 'jean.dupont@univ-paris.fr', role: 'Étudiant actif', status: 'Actif', created_at: new Date().toISOString() },
        { id: 'm2', name: 'Marie Curie', email: 'marie.curie@recherche.org', role: 'Enseignante-chercheuse', status: 'Actif', created_at: new Date(Date.now() - 1800000).toISOString() },
        { id: 'm3', name: 'Alexandre Dumas', email: 'alex@brainet.com', role: 'Modérateur certifié', status: 'Actif', created_at: new Date(Date.now() - 86400000).toISOString() },
        { id: 'm4', name: 'Sophie Bernard', email: 'sophie.b@campus.fr', role: 'Responsable communauté', status: 'En attente', created_at: new Date(Date.now() - 172800000).toISOString() },
      ],
    } as unknown as T
  }
  if (path.startsWith('/admin/audit')) {
    return {
      items: [
        { id: 'a0', action: 'admin.update_access', target_type: 'admin', target_id: 'support@brainet.com', reason: 'Passage du compte assistance en lecture seule le temps de l’audit.', created_at: new Date(Date.now() - 30000).toISOString() },
        { id: 'a1', action: 'Connexion administrateur', target_type: 'Session', target_id: 'admin@brainet.com', created_at: new Date(Date.now() - 60000).toISOString() },
        { id: 'a2', action: 'Modération de contenu', target_type: 'Publication', target_id: '#pub-8942', created_at: new Date(Date.now() - 900000).toISOString() },
        { id: 'a3', action: 'Validation de compte', target_type: 'Membre', target_id: 'sophie.laurent@edu.fr', created_at: new Date(Date.now() - 1800000).toISOString() },
        { id: 'a4', action: 'Mise à jour des règles', target_type: 'Système', target_id: 'Règles v2.1', created_at: new Date(Date.now() - 3600000).toISOString() },
        { id: 'a5', action: 'Export d’analyses', target_type: 'Rapport', target_id: 'CSV 30j', created_at: new Date(Date.now() - 86400000).toISOString() },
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

import type { ApiError } from './api'
/**
 * Données de démonstration, identiques aux exemples de la maquette Figma.
 * Chargées uniquement quand VITE_DEMO=1 (revue visuelle, captures). Jamais en production :
 * sans cette variable, Vite retire ce code du paquet final.
 */
const now = () => new Date().toISOString()
const day = (i: number) => new Date(Date.now() - (29 - i) * 86400000).toISOString().slice(0, 10)
const wave = (base: number, amp: number, len = 30, trend = 0) =>
  Array.from({ length: len }, (_, i) => ({ day: day(i + 30 - len), value: ((v: number) => (base < 100 ? Math.round(v * 100) / 100 : Math.round(v)))(base + trend * i + amp * Math.sin(i / 2.2) + amp * 0.4 * Math.cos(i / 1.3)) }))
const cumul = (start: number, end: number) => Array.from({ length: 30 }, (_, i) => ({ day: day(i), value: Math.round(start + ((end - start) * (i / 29)) ** 1 + 900 * Math.sin(i / 4)) }))

const admin = { id: 'demo', email: 'admin@brainet.com', name: 'Administrateur Brainet', role: 'super_admin', status: 'active', rulesAcceptedAt: now(), preferences: {} }

const analytics: Record<string, { kpis: Record<string, number | null>; series: Record<string, { day: string; value: number }[]>; available?: boolean }> = {
  global: { kpis: { membersTotal: 248760, present: 18492, newToday: 1284, dailyAverage: 1106 }, series: { members: cumul(216000, 248760), present: wave(16000, 800, 30, 80), newAccounts: wave(1050, 140), returning: wave(9000, 400) } },
  growth: { kpis: { membersTotal: 248760, newAccounts: 31842, growthPercent: 14.68, versusPreviousPercent: 8.4 }, series: { members: cumul(216000, 248760), newAccounts: wave(1050, 160), previousNewAccounts: wave(980, 120) } },
  users: { kpis: { membersTotal: 248760, present: 18492, newAccounts: 31842, returning: 9731 }, series: { members: cumul(216000, 248760), present: wave(16000, 900), newAccounts: wave(1050, 160), returning: wave(320, 40) } },
  engagement: { kpis: { likes: 118400, comments: 26480, reposts: 7860, shares: 12460, favorites: 18430, engagementRate: 4.8 }, series: { likes: wave(3900, 300, 30, 10), comments: wave(880, 90), reposts: wave(260, 30), shares: wave(415, 40), favorites: wave(614, 50) } },
  retention: { available: false, kpis: {}, series: {} },
  publications: { kpis: { created: 286430, deleted: 1840, photos: 182600, videos: 73830, texts: 30000 }, series: { total: wave(9500, 600), photos: wave(6000, 400), videos: wave(2400, 200), texts: wave(1000, 120) } },
  'reels-moments': { available: false, kpis: {}, series: {} },
  combined: { available: false, kpis: {}, series: {} },
  messaging: { kpis: { conversations: 18240, messages: 8426000, activeGroups: 12480, failureRate: 0.38, media: 614200 }, series: { messages: wave(280000, 20000), conversations: wave(600, 60), failures: wave(0.38, 0.05) } },
  'private-groups': { kpis: { created: 1340, posts: 9840, averageMembers: 24.6, newMembers: 2140, deleted: 84 }, series: { created: wave(44, 8), members: wave(70, 10), posts: wave(330, 40), deleted: wave(3, 1), averageMembers: wave(24.6, 0.4) } },
  communities: { kpis: { created: 286, total: 4820, newMembers: 56420, posts: 84260 }, series: { created: wave(9, 3), members: wave(1880, 200), posts: wave(2800, 300) } },
  'paid-badge': { kpis: { started: 4218, active: 18640, renewals: 3862, cancellations: 426, paymentsSucceeded: 7826, paymentsFailed: 254 }, series: { started: wave(140, 20), cancellations: wave(14, 4), renewals: wave(128, 18), active: cumul(15800, 18640), paymentSuccessRate: wave(96.8, 0.6) } },
  referrals: { kpis: { invitations: 12460, pending: 2184, validated: 6312, rewardsUsed: 4286, conversionPercent: 50.7 }, series: { invitations: wave(415, 40), validated: wave(210, 30), rewardsUsed: wave(143, 20) } },
  reports: { kpis: { received: 3480, pending: 624, processed: 2420, rejected: 436, averageDelayHours: 6.4 }, series: { received: wave(116, 20), processed: wave(80, 15), previousReceived: wave(105, 18), delayHours: wave(6.4, 1.2) } },
  performance: { available: false, kpis: {}, series: {} },
}

const people = ['Ali', 'Ama', 'Koffi', 'Sena', 'Yao']
/** Visuels de démonstration neutres (dégradés), à la place des photos de la maquette. */
const pic = (a: string, b: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="708" height="472"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="708" height="472" fill="url(#g)"/></svg>`)}`
const contents = [
  { id: 'c1', author: { name: 'Ali', id: 'u1', handle: 'ali.regards' }, media_type: 'image', media_url: pic('#d9d4cb', '#6f7a5c'), content: 'La lumière traverse la cour. Tout devient plus calme.', created_at: now() },
  { id: 'c2', author: { name: 'Koffi', id: 'u2' }, media_type: 'video', content: 'Une autre manière d’habiter la lumière.', created_at: now() },
  { id: 'c3', author: { name: 'Sena', id: 'u3' }, media_type: 'text', content: 'Prendre le temps de regarder. Une lumière, une ombre, un détail que l’on n’avait jamais remarqué.', created_at: now() },
  { id: 'c4', author: { name: 'Ama', id: 'u4' }, media_type: 'image', media_url: pic('#4b5a3a', '#1d2418'), content: 'Lumières de passage', created_at: now() },
  { id: 'c5', author: { name: 'Yao', id: 'u5' }, media_type: 'image', media_url: pic('#e8e4dc', '#a8a39a'), content: 'Le marché au petit matin.', created_at: now() },
]
const events = [
  { id: 'e1', event_type: 'publication', actor_name: 'Ali', summary: 'Ali a publié une photo.', target_type: 'Photo', created_at: now() },
  { id: 'e2', event_type: 'combined', actor_name: 'Ama', summary: 'Ama a créé un Combiné.', target_type: 'Combiné', created_at: now() },
  { id: 'e3', event_type: 'reel', actor_name: 'Koffi', summary: 'Koffi a publié un Reel.', target_type: 'Reel', created_at: now() },
  { id: 'e4', event_type: 'community', actor_name: null, summary: 'Une communauté vient d’être créée.', target_type: 'Communauté', created_at: now() },
  { id: 'e5', event_type: 'report', actor_name: null, summary: 'Une publication vient d’être signalée.', target_type: 'Signalement', created_at: now() },
]

/** Période précédente de démonstration : mêmes courbes, valeurs réduites. */
const scaled = (v: unknown, f: number): unknown => typeof v === 'number' ? (Number.isInteger(v) ? Math.round(v * f) : Math.round(v * f * 100) / 100) : Array.isArray(v) ? v.map((x) => scaled(x, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'day' ? x : scaled(x, f)])) : v

/**
 * Accès de démonstration restreint à un seul compte, fourni au moment du build et jamais dans le dépôt :
 * VITE_DEMO_CREDENTIALS_SHA256 = sha256(« e-mail en minuscules:mot de passe »). Ni l’e-mail ni le mot de passe
 * ne figurent en clair. Sans cette variable, la démo accepte n’importe quels identifiants.
 */
const DEMO_CREDENTIALS_SHA256 = import.meta.env.VITE_DEMO_CREDENTIALS_SHA256 as string | undefined
let demoEmail = ''
async function demoCredentialsMatch(email: string, password: string) {
  if (!DEMO_CREDENTIALS_SHA256) return true
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${email.trim().toLowerCase()}:${password}`))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('') === DEMO_CREDENTIALS_SHA256
}

export async function demoResponse<T>(path: string, init: RequestInit = {}): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 120))
  // Revue visuelle de l’état de chargement : ?attente laisse les analyses en suspens.
  if (location.search.includes('attente') && path.includes('/analytics/')) await new Promise(() => {})
  const url = new URL(path, 'http://demo')
  const p = url.pathname.replace(/^\/admin/, '')
  const method = (init.method || 'GET').toUpperCase()
  let body: unknown = {}
  if (p === '/auth/login' || p === '/auth/reauthenticate') {
    const sent = JSON.parse(String(init.body || '{}')) as { email?: string; password?: string }
    const email = p === '/auth/login' ? sent.email || '' : demoEmail || sessionStorage.getItem('brainet_demo_email') || ''
    if (!(await demoCredentialsMatch(email, sent.password || ''))) {
      const error: ApiError = Object.assign(new Error('Les informations saisies ne permettent pas de vous connecter.'), { status: 401, code: p === '/auth/login' ? 'ADMIN_LOGIN_INVALID' : 'REAUTH_INVALID' })
      throw error
    }
    if (p === '/auth/login') { demoEmail = email.trim().toLowerCase(); sessionStorage.setItem('brainet_demo_email', demoEmail) }
    body = { token: 'demo', admin: { ...admin, email: demoEmail || admin.email }, needsRules: false, expiresInSeconds: 300 }
  }
  else if (p === '/auth/verify') body = { token: 'demo', admin, needsRules: false, expiresInSeconds: 300 }
  else if (p.startsWith('/auth/password/reset/')) body = { state: 'valid' }
  else if (p.startsWith('/auth/')) body = { sent: true, destination: 'a•••@brainet.com', updated: true, closed: true }
  else if (p === '/me') body = { admin: { ...admin, email: demoEmail || sessionStorage.getItem('brainet_demo_email') || admin.email }, permissions: ['*'] }
  else if (p === '/dashboard') body = { updatedAt: now(), members: { total: 248760, newToday: 1284 }, presence: { recent: 18492, windowMinutes: 15 }, accounts: { dailyAverage30d: 1106, changeVsPrevious30d: 8.4, newThisMonth: 31842 }, publications: { today: 9706, thisMonth: 286430 } }
  else if (p.startsWith('/dashboard/')) {
    const metric = p.split('/')[2]
    const hours = Array.from({ length: 25 }, (_, h) => ({ label: `${String(h).padStart(2, '0')}h`, value: Math.round((h / 24) ** 1.3 * 1284 + 30 * Math.sin(h)) }))
    if (metric === 'health') body = { updatedAt: now(), availability: 99.98, requests: 48200000, responseTimeMs: 184, errorRate: 0.12, api: { status: 'available' }, database: { status: 'available', latencyMs: 184 } }
    else if (metric === 'members') body = { value: 248760, change: 1284, series: cumul(216000, 248760).map((x, i) => ({ label: String(i + 1), value: x.value })) }
    else if (metric === 'presence') body = { value: 18492, series: Array.from({ length: 16 }, (_, i) => ({ label: String(i - 15), value: 17000 + i * 90 + Math.round(200 * Math.sin(i)) })) }
    else if (metric === 'publications') body = { value: 9706, month: 286430, series: hours.map((x) => ({ ...x, value: Math.round((x.value / 1284) * 9706) })) }
    else body = url.searchParams.get('mode') === 'month' ? { mode: 'month', value: 31842, changePercent: 8.4, series: Array.from({ length: 28 }, (_, i) => ({ label: String(i + 1), value: Math.round(1137 * (i + 1) + 120 * Math.sin(i)) })) } : { mode: 'day', value: 1284, changePercent: 6.2, series: hours }
  } else if (p === '/live/contents') body = { items: contents, total: contents.length }
  else if (p === '/live/events') body = { items: events, total: events.length }
  else if (/^\/analytics\/[^/]+\/compare$/.test(p)) { const d = p.split('/')[2]; body = { current: { domain: d, data: analytics[d] }, comparison: { domain: d, data: scaled(analytics[d], 0.872) } } }
  else if (p.startsWith('/analytics/')) { const d = p.split('/')[2]; body = { domain: d, period: url.searchParams.get('period') || '30d', data: { available: true, ...analytics[d] } } }
  else if (p === '/access/roles') body = { roles: [], sensitiveActions: [] }
  else if (p === '/moderation/reports') body = { items: [
    { id: 'r1', target_type: 'publication', reason: 'Contenu promotionnel non sollicité ou spam répété', status: 'pending', priority: 'high', created_at: now() },
    { id: 'r2', target_type: 'comment', reason: 'Langage injurieux et non-respect des règles de la communauté', status: 'pending', priority: 'normal', created_at: now() },
    { id: 'r3', target_type: 'user', reason: 'Usurpation d’identité ou profil suspect non vérifié', status: 'reviewing', priority: 'normal', created_at: now() },
  ], total: 3 }
  else if (p === '/moderation/appeals') body = { items: [{ id: 'a1', status: 'pending', reason: 'Demande de réexamen suite à une restriction temporaire du compte.', created_at: now() }], total: 1 }
  else if (p.startsWith('/live/authors/')) body = { id: p.split('/')[3], name: 'Ali', handle: 'ali.regards', bio: 'Architecture, lumière et petits instants du quotidien. Je partage les lieux qui invitent à ralentir.', counts: { publications: 24, followers: 128, following: 96 } }
  else if (p === '/moderation/summary') body = { priority: 4, recent: 37, assigned: 6, pendingDecisions: 2, updatedAt: now() }
  else if (p.startsWith('/moderation/reports/')) body = { id: 'r1', target_type: 'publication', reason: 'Contenu promotionnel non sollicité ou spam répété', status: 'pending', priority: 'high', created_at: now(), assigned_to: null, moderation_evidence: [{ id: 'e1', content_snapshot: 'Gagnez 500 000 F en une semaine, cliquez ici.', created_at: now() }], moderation_notes: [], moderation_decisions: [] }
  else if (p === '/management/support/m0') body = { ticket: { id: 'm0', subject: 'Accès au badge payant', status: 'open', created_at: now() }, messages: [{ id: 'x1', sender_type: 'member', body: 'Bonjour, mon badge n’apparaît pas après paiement.', created_at: now() }] }
  else if (/^\/management\/users\/[^/]+\/relationships$/.test(p)) body = { referrals: [], rewards: [], subscriptions: [{}], payments: [{}, {}] }
  else if (/^\/management\/[^/]+\/[^/]+$/.test(p)) body = { id: p.split('/')[3], first_name: 'Ali', last_name: 'Mensah', email: 'ali@exemple.tg', name: 'Ali Mensah', status: 'active', role: 'moderator', amount: 2500, currency: 'XOF', provider: 'Mobile Money', state: 'available', type: 'public', created_at: now() }
  else if (p.startsWith('/management/')) body = { items: people.map((name, i) => ({ id: `m${i}`, first_name: name, last_name: 'Mensah', email: `${name.toLowerCase()}@exemple.tg`, name: `Espace ${name}`, status: i === 3 ? 'restricted' : 'active', provider: 'Mobile Money', created_at: now(), role: 'moderator', amount: 2500, currency: 'XOF', state: 'available', subject: 'Accès au badge payant' })), total: people.length }
  else if (p === '/audit') body = { items: [{ id: 'l1', action: 'auth.login', target_type: 'admin', target_id: 'admin@brainet.com', created_at: now(), result: 'success' }, { id: 'l2', action: 'moderation.decision', target_type: 'post', target_id: 'pub-8942', reason: 'Spam répété', created_at: now(), result: 'success' }], total: 2 }
  else if (p === '/settings/sessions') body = { sessions: [{ id: 's1', user_agent: 'Safari · iPad', ip_address: '102.64.•••', created_at: now(), expires_at: now(), current: true }] }
  else if (p === '/search') { const q = url.searchParams.get('q') || ''; body = { items: q ? [{ type: 'user', id: 'u1', first_name: 'Ali', last_name: 'Mensah', status: 'active' }, { type: 'community', id: 'g1', name: 'Regards du jour', created_at: now() }, { type: 'report', id: 'r1', target_type: 'post', reason: 'Spam répété', status: 'pending' }] : [], total: q ? 3 : 0 } }
  else if (method !== 'GET') body = { ok: true }
  return body as T
}

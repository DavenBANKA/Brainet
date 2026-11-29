/**
 * Temps réel : flux d'événements du serveur (SSE sur /realtime/stream), lu avec
 * fetch pour pouvoir envoyer le jeton dans l'en-tête Authorization.
 * Reconnexion automatique (1 s → 30 s), pause quand l'onglet est masqué depuis
 * plus de 5 minutes, reprise au retour. Chaque événement relance les écrans
 * concernés via `revalidate` (sans squelette) ou met à jour le cache.
 */
import { API_URL, authToken } from './api'
import { mutateMatching, revalidate } from './useApi'

export type RealtimeEvent = { type: string; data: Record<string, unknown> }
type Handler = (e: RealtimeEvent) => void

const handlers = new Set<Handler>()
let controller: AbortController | null = null
let retry = 1000
let hiddenSince = 0
let started = false
let path = '/realtime/stream'

export function onRealtime(h: Handler) {
  handlers.add(h)
  return () => { handlers.delete(h) }
}

function dispatch(type: string, raw: string) {
  let data: Record<string, unknown> = {}
  try { data = JSON.parse(raw || '{}') } catch { /* ignoré */ }
  const e = { type, data }
  for (const h of handlers) { try { h(e) } catch { /* un écran défaillant n'arrête pas les autres */ } }
}

async function connect() {
  const token = authToken()
  if (!token || controller) return
  const ctrl = new AbortController()
  controller = ctrl
  try {
    const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal: ctrl.signal, cache: 'no-store' })
    if (res.status === 401 || res.status === 403) { controller = null; return }
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
    retry = 1000
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      let i: number
      while ((i = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, i)
        buffer = buffer.slice(i + 2)
        let type = 'message'
        const data: string[] = []
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) type = line.slice(6).trim()
          else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
        }
        if (data.length) dispatch(type, data.join('\n'))
      }
    }
  } catch {
    if (ctrl.signal.aborted) return
  } finally {
    if (controller === ctrl) controller = null
  }
  if (!ctrl.signal.aborted && document.visibilityState !== 'hidden') {
    window.setTimeout(connect, retry)
    retry = Math.min(retry * 2, 30_000)
  }
}

function stop() {
  controller?.abort()
  controller = null
}

/** Réactions par défaut : messages, notifications, fil, groupes. */
function defaults(e: RealtimeEvent) {
  const d = e.data
  switch (e.type) {
    case 'message:new':
      revalidate(`messages:${String(d.conversationId)}`)
      revalidate('conversations')
      revalidate('unread:messages')
      break
    case 'notification:new':
      revalidate('aside:notifs')
      break
    case 'post:counts':
      mutateMatching(['feed:', 'profile-posts:', 'post:'], (v) => {
        const fix = (p: unknown) => {
          const post = p as { id?: string; likes?: number; repost?: { id?: string } }
          return post && post.id === d.id && typeof d.likes_count === 'number' ? { ...post, likes: d.likes_count } : p
        }
        return Array.isArray(v) ? v.map(fix) : fix(v)
      })
      break
    case 'comment:new':
      revalidate(`comments:${String(d.postId)}`)
      mutateMatching(['feed:', 'profile-posts:', 'post:'], (v) => {
        const fix = (p: unknown) => {
          const post = p as { id?: string; commentCount?: number }
          return post && post.id === d.postId && typeof d.comments_count === 'number' ? { ...post, commentCount: d.comments_count } : p
        }
        return Array.isArray(v) ? v.map(fix) : fix(v)
      })
      break
    case 'group:post':
      revalidate(`groups:feed:${String(d.groupId)}`)
      revalidate('groups:mine')
      break
    case 'follow:changed':
      revalidate('reco:')
      revalidate('aside:people')
      break
  }
}

/** Démarre le flux (une fois) ; `admin` : flux de la console. */
export function startRealtime(opts: { path?: string } = {}) {
  if (started) return
  started = true
  if (opts.path) path = opts.path
  handlers.add(defaults)
  connect()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenSince = Date.now()
      window.setTimeout(() => { if (document.visibilityState === 'hidden' && Date.now() - hiddenSince >= 300_000) stop() }, 300_000)
    } else if (!controller) {
      retry = 1000
      connect()
      // Rattrapage après une coupure : on relit ce qui a pu changer.
      revalidate('conversations'); revalidate('aside:notifs'); revalidate('unread:')
    }
  })
  window.addEventListener('online', () => { if (!controller) connect() })
  window.addEventListener('brainet:auth', () => { stop(); retry = 1000; connect() })
}

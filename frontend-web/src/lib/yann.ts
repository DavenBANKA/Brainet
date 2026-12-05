/**
 * Accès aux données Yann (API de production https://api.horyzonshq.tech).
 * Chaque fonction renvoie des objets prêts pour les composants (types de src/data/*),
 * convertis depuis les réponses de l'API par les adaptateurs ci-dessous.
 */
import { imageDiffusion, videoDiffusion, blurhashDe, type MediaNtn } from './ntn'
import { locale } from './i18n'
import { invalidate, mutateMatching } from './useApi'
import { api, API_URL, ApiError, authToken, getSessionUser, persistSession, type YannUser } from './api'
import type { Person } from '../data/people'
import type { Post, Comment } from '../data/feed'

/* ───────── Types de l'API (champs utiles) ───────── */

export type ApiAuthor = {
  id?: string
  uid?: string | null
  name?: string
  displayName?: string
  first_name?: string
  last_name?: string
  username?: string | null
  avatar_url?: string | null
  avatarUrl?: string | null
  is_verified?: boolean
  is_premium?: boolean
  author_type?: string
  bio?: string | null
}

export type ApiPost = {
  id: string
  author_id: string
  author_type?: string
  content?: string | null
  media_type?: string | null
  media_url?: string | null
  cover_url?: string | null
  /** NTN : variantes (largeurs, hauteurs) et BlurHash connus pour chaque média. */
  ntn_media?: Record<string, MediaNtn> | null
  location?: string | null
  created_at: string
  likes_count?: number
  comments_count?: number
  views_count?: number
  reposts_count?: number
  author?: ApiAuthor
  is_liked?: boolean
  is_bookmarked?: boolean
  is_following?: boolean
  group_id?: string | null
  group_name?: string | null
  original_post?: ApiPost | null
  extra?: Record<string, unknown> | null
}

export type ApiComment = { id: string; content: string; created_at: string; author_id: string; author?: ApiAuthor; likes_count?: number; is_liked?: boolean; parent_id?: string | null }

export type Me = {
  id: string
  uid: string | null
  name: string
  firstName: string
  lastName: string
  username: string | null
  avatarUrl: string | null
  email: string
  bio: string | null
  headline: string | null
  location: string | null
  pronouns: string | null
  website: { label: string | null; url: string } | null
  isPrivate: boolean
  isVerified?: boolean
  createdAt: string
}

/* ───────── Session ───────── */

/** Identifiant du membre connecté pour les routes historiques (`userId`, `authorId`…). */
export function myId(): string {
  const u = getSessionUser() as { id?: string; uid?: string } | null
  return String(u?.id || u?.uid || cachedMe()?.id || '')
}

/**
 * Vrai si `id` désigne le membre connecté. Un membre Google est identifié par son uid Firebase
 * dans la session, mais par son uuid dans `students.id` (profils, auteurs, abonnés…).
 */
export function isMe(id: unknown): boolean {
  if (id == null || id === '') return false
  const k = String(id)
  const me = cachedMe() as (Me & { uid?: string | null }) | null
  return k === myId() || (Boolean(me?.id) && k === String(me!.id)) || (Boolean(me?.uid) && k === String(me!.uid))
}

export async function fetchMe(): Promise<Me> {
  const me = await api<Me>('/me')
  const stored = getSessionUser()
  persistSession(authToken(), { ...(stored || {}), id: me.id, firstName: me.firstName, lastName: me.lastName, email: me.email, avatar_url: me.avatarUrl || undefined } as YannUser)
  localStorage.setItem('brainet_me', JSON.stringify(me))
  return me
}

export function cachedMe(): Me | null {
  try {
    const raw = localStorage.getItem('brainet_me')
    return raw ? (JSON.parse(raw) as Me) : null
  } catch {
    return null
  }
}

/* ───────── Adaptateurs ───────── */

export function mediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  if (/^(https?:|data:|blob:)/.test(url)) return url
  return `${import.meta.env.VITE_MEDIA_BASE || ''}${url.startsWith('/') ? '' : '/'}${url}`
}

export function toPerson(a?: ApiAuthor | null, fallbackId = ''): Person {
  const name = (a?.displayName || a?.name || [a?.first_name, a?.last_name].filter(Boolean).join(' ') || 'Membre Yann').trim()
  const id = String(a?.id || a?.uid || fallbackId || name)
  return {
    id,
    name,
    firstName: a?.first_name || name.split(' ')[0] || name,
    handle: a?.username || (a as { settings?: { username?: string } } | null)?.settings?.username || name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || id.slice(0, 8),
    verified: Boolean(a?.is_verified ?? (a as { isVerified?: boolean } | null)?.isVerified),
    sizes: [],
    avatarUrl: mediaUrl(a?.avatar_url || a?.avatarUrl) || null,
  }
}

export function meToPerson(me: Me | null): Person {
  return toPerson(me ? { id: me.id, name: me.name, first_name: me.firstName, last_name: me.lastName, username: me.username, avatar_url: me.avatarUrl, is_verified: Boolean(me.isVerified) } : null)
}

const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' })
export function relativeTime(iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'à l’instant'
  if (abs < 3600) return `il y a ${Math.round(abs / 60)} min`
  if (abs < 86400) return `il y a ${Math.round(abs / 3600)} h`
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), 'day')
  return new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
}
export const longDate = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })

export type FeedPost = Post & {
  raw: ApiPost
  liked: boolean
  /** Fichier vidéo à lire (la miniature reste dans media.src). */
  videoSrc?: string
  /** Republication : la carte montre l’original ; `id` reste celui de l’original (J’aime, commentaires…). */
  repost?: { id: string; by: Person; mine: boolean; at: string }
  /** Citation (republication avec un texte, comme sur X) : la publication citée. */
  quoted?: FeedPost | null
  /** Original supprimé ou inaccessible. */
  unavailable?: boolean
  likes: number
  bookmarked: boolean
  mediaKind?: 'image' | 'video' | 'audio'
  mine: boolean
}

function firstMedia(p: ApiPost): { src?: string; kind?: FeedPost['mediaKind']; file?: string; blurhash?: string } {
  let url = p.media_url || undefined
  // Albums : media_url peut contenir un tableau JSON.
  // (ou un objet JSON { url } / { parts: [...] }).
  if (url && /^[[{]/.test(url.trim())) {
    try {
      const raw = JSON.parse(url) as unknown
      const list = (Array.isArray(raw) ? raw : (raw as { parts?: unknown[] }).parts ?? [raw]) as (string | { url?: string; src?: string })[]
      const first = list[0]
      url = typeof first === 'string' ? first : first?.url || first?.src
    } catch { /* garder tel quel */ }
  }
  const t = (p.media_type || '').toLowerCase()
  // Un Moment (ou une publication) peut être une vidéo sans que media_type le dise : on regarde aussi l’extension.
  const isVideoFile = /\.(mp4|mov|webm|m4v|mkv)(\?|#|$)/i.test(url || '')
  const kind = t.includes('video') || t === 'reel' || isVideoFile ? 'video' : t.includes('audio') ? 'audio' : url ? 'image' : undefined
  const visuel = kind === 'video' ? p.cover_url || url : url
  // NTN : l'image à la largeur de la carte (pas l'original 1600 px), la vidéo légère sur réseau lent.
  const src = kind === 'image' && visuel ? imageDiffusion(visuel, p) ?? mediaUrl(visuel) : mediaUrl(visuel)
  return { src, kind, file: url ? (kind === 'video' ? videoDiffusion(url, p) ?? mediaUrl(url) : mediaUrl(url)) : undefined, blurhash: blurhashDe(visuel || undefined, p) }
}

export function toPost(p: ApiPost): FeedPost {
  // Republication : on affiche la publication d’origine, avec « X a republié » au-dessus.
  if ((p.media_type || '') === 'repost' && (p.content || '').trim()) {
    const orig = p.original_post && p.original_post.id ? toPost(p.original_post) : null
    return { ...basePost(p), mediaKind: undefined, media: undefined, videoSrc: undefined, quoted: orig }
  }
  if ((p.media_type || '') === 'repost') {
    const by = toPerson(p.author, p.author_id)
    const orig = p.original_post && p.original_post.id ? p.original_post : null
    if (orig) {
      const inner = toPost(orig)
      return { ...inner, repost: { id: p.id, by, mine: isMe(p.author_id) || isMe(p.author?.id), at: relativeTime(p.created_at) } }
    }
    const base = basePost(p)
    return { ...base, text: undefined, unavailable: true, repost: { id: p.id, by, mine: base.mine, at: relativeTime(p.created_at) } }
  }
  return basePost(p)
}

function basePost(p: ApiPost): FeedPost {
  const author = toPerson(p.author, p.author_id)
  const { src, kind, file, blurhash } = firstMedia(p)
  const likes = Number(p.likes_count || 0)
  const comments = Number(p.comments_count || 0)
  const text = (p.content || '').trim()
  const me = myId()
  return {
    id: p.id,
    author,
    meta: `@${author.handle} · ${relativeTime(p.created_at)}`,
    text: text || undefined,
    expandable: text.length > 280,
    media: src ? { src, alt: text ? text.slice(0, 120) : `Publication de ${author.name}`, blurhash } : undefined,
    likedBy: likes ? `${likes} mention${likes > 1 ? 's' : ''} J’aime` : 'Soyez le premier à aimer',
    caption: [p.location, p.group_name].filter(Boolean).join(' · '),
    topComments: [],
    commentCount: comments,
    date: longDate(p.created_at),
    raw: p,
    videoSrc: kind === 'video' ? file : undefined,
    liked: Boolean(p.is_liked),
    likes,
    bookmarked: Boolean(p.is_bookmarked),
    mediaKind: kind,
    mine: Boolean(me) && (isMe(p.author_id) || isMe(p.author?.id) || isMe(p.author?.uid)),
  }
}

export function toComment(c: ApiComment & { post_id?: string }): Comment {
  // Mon propre commentaire sans auteur renvoyé : afficher mon profil plutôt qu'un nom générique.
  const author = !c.author && isMe(c.author_id) ? meToPerson(cachedMe()) : toPerson(c.author, c.author_id)
  return { id: c.id, author, text: c.content, meta: relativeTime(c.created_at), reply: Boolean(c.parent_id), likes: c.likes_count || 0, liked: Boolean(c.is_liked), at: c.created_at, postId: c.post_id }
}

/* ───────── Publications ───────── */

const q = (o: Record<string, string | number | undefined | null>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&')

export async function fetchFeed(opts: { profileUserId?: string; mediaType?: string; groupId?: string; scope?: 'following'; limit?: number; offset?: number } = {}) {
  const rows = await api<ApiPost[]>(`/social/feed?${q({ userId: myId(), userType: 'student', limit: opts.limit ?? 30, offset: opts.offset ?? 0, profileUserId: opts.profileUserId, mediaType: opts.mediaType, groupId: opts.groupId, scope: opts.scope })}`)
  return (rows || []).map(toPost)
}

export async function fetchPost(id: string) {
  return toPost(await api<ApiPost>(`/social/posts/${encodeURIComponent(id)}?${q({ userId: myId(), userType: 'student' })}`))
}

export async function fetchComments(postId: string) {
  const rows = await api<ApiComment[]>(`/social/posts/${encodeURIComponent(postId)}/comments?${q({ userId: myId(), userType: 'student' })}`)
  return (rows || []).map(toComment)
}

export async function addComment(postId: string, content: string) {
  return toComment(await api<ApiComment>(`/social/posts/${encodeURIComponent(postId)}/comments`, { method: 'POST', body: JSON.stringify({ authorId: myId(), authorType: 'student', content }) }))
}

export async function toggleCommentLike(postId: string, commentId: string): Promise<{ liked: boolean; likes: number }> {
  const r = await api<{ liked?: boolean; likes_count?: number }>(`/social/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/like`, { method: 'POST', body: JSON.stringify({ userId: myId(), userType: 'student' }) })
  return { liked: Boolean(r.liked), likes: r.likes_count ?? 0 }
}

export async function deleteComment(postId: string, commentId: string) {
  await api(`/social/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}?${q({ userId: myId() })}`, { method: 'DELETE', body: JSON.stringify({ userId: myId() }) })
}

export async function toggleLike(postId: string): Promise<{ liked: boolean; likes?: number }> {
  const r = await api<{ liked?: boolean; isLiked?: boolean; likes_count?: number; likesCount?: number }>(`/social/posts/${encodeURIComponent(postId)}/like`, { method: 'POST', body: JSON.stringify({ userId: myId(), userType: 'student' }) })
  return { liked: Boolean(r.liked ?? r.isLiked), likes: r.likes_count ?? r.likesCount }
}

export async function createPost(input: { content: string; mediaUrl?: string | null; mediaType?: string; location?: string; groupId?: string; extra?: Record<string, unknown> }) {
  return toPost(await api<ApiPost>('/social/posts', { method: 'POST', body: JSON.stringify({ authorId: myId(), authorType: 'student', content: input.content, mediaType: input.mediaType || (input.mediaUrl ? 'image' : 'text'), mediaUrl: input.mediaUrl || null, location: input.location || null, groupId: input.groupId || null, extra: input.extra || null }) }))
}

export async function updatePost(id: string, content: string) {
  await api(`/social/posts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ authorId: myId(), content }) })
}

export async function deletePost(id: string) {
  await api(`/social/posts/${encodeURIComponent(id)}?${q({ userId: myId(), userType: 'student' })}`, { method: 'DELETE', body: JSON.stringify({ userId: myId(), userType: 'student' }) })
}

export async function hidePost(id: string) {
  await api(`/me/hidden-posts/${encodeURIComponent(id)}`, { method: 'PUT', body: '{}' })
}

export async function reportContent(targetType: string, targetId: string, reason: string, description?: string) {
  await api('/reports', { method: 'POST', body: JSON.stringify({ targetType, targetId, reason, description }) })
}

/** Met à jour une publication dans tous les écrans en cache (fil, profil, détail…). */
export function patchCachedPost(postId: string, patch: Partial<FeedPost>) {
  const fix = (p: unknown) => (p && typeof p === 'object' && (p as FeedPost).id === postId ? { ...(p as FeedPost), ...patch } : p)
  mutateMatching(['feed:', 'post:', 'profile:', 'explore:', 'reels:'], (data) => Array.isArray(data) ? data.map(fix) : fix(data))
}

/** Suivi d'un auteur mis à jour partout (fil, profils…) et proposé dans « Des personnes à découvrir » après un désabonnement. */
export function setAuthorFollowing(author: Person, following: boolean) {
  const fix = (p: unknown) => {
    const f = p as FeedPost
    return f && typeof f === 'object' && f.raw && (String(f.raw.author_id) === author.id || f.author?.id === author.id) ? { ...f, raw: { ...f.raw, is_following: following } } : p
  }
  mutateMatching(['feed:', 'post:', 'profile-posts:', 'reels:'], (data) => Array.isArray(data) ? data.map(fix) : fix(data))
  unfollowedStore.set(following ? unfollowedStore.get().filter((x) => x.id !== author.id) : [author, ...unfollowedStore.get().filter((x) => x.id !== author.id)].slice(0, 5))
}

const unfollowedListeners = new Set<() => void>()
let unfollowed: Person[] = []
export const unfollowedStore = {
  get: () => unfollowed,
  set: (v: Person[]) => { unfollowed = v; unfollowedListeners.forEach((l) => l()) },
  subscribe: (l: () => void) => { unfollowedListeners.add(l); return () => { unfollowedListeners.delete(l) } },
}

export async function toggleFavorite(postId: string): Promise<{ saved: boolean }> {
  const r = await api<{ status?: string }>('/favorites/toggle', { method: 'POST', body: JSON.stringify({ userId: myId(), userType: 'student', itemId: postId, itemType: 'post' }) })
  const saved = r.status === 'added'
  patchCachedPost(postId, { bookmarked: saved })
  invalidate('favorites:')
  return { saved }
}

/** Envoi d'un fichier (photo, vidéo, audio, document) → URL publique. */
/** Envoi avec progression (0 → 1), comme l'app : la bulle affiche le pourcentage. */
export function uploadFileProgress(file: File, kind: 'media' | 'audio', onProgress: (ratio: number) => void): Promise<{ url: string; type?: string; thumbnail?: string | null }> {
  const form = new FormData()
  form.append('file', file)
  form.append('userId', myId())
  form.append('userType', 'student')
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_URL}/upload/${kind}`)
    const token = authToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.min(0.99, e.loaded / e.total)) }
    xhr.onload = () => {
      let body: { url?: string; error?: string } = {}
      try { body = JSON.parse(xhr.responseText || '{}') } catch { /* réponse vide */ }
      if (xhr.status >= 200 && xhr.status < 300 && body.url) { onProgress(1); resolve(body as { url: string }) }
      else reject(new ApiError(body.error || 'Envoi impossible.', xhr.status))
    }
    xhr.onerror = () => reject(new ApiError('Connexion impossible. Vérifiez votre réseau puis réessayez.', 0))
    xhr.send(form)
  })
}

export async function uploadFile(file: File, kind: 'media' | 'avatar' | 'cover' | 'audio' = 'media'): Promise<{ url: string; type?: string; thumbnail?: string | null }> {
  const form = new FormData()
  form.append(kind === 'avatar' ? 'avatar' : kind === 'cover' ? 'cover' : 'file', file)
  form.append('userId', myId())
  form.append('userType', 'student')
  return api(`/upload/${kind}`, { method: 'POST', body: form })
}

/* ───────── Profils et abonnements ───────── */

export type ApiProfile = ApiAuthor & { stats?: { posts?: number; followers?: number; following?: number; followersCount?: number; followingCount?: number; postsCount?: number }; isFollowing?: boolean; bio?: string | null; cover_url?: string | null; is_private?: boolean; website_url?: string | null; website_label?: string | null; pronouns?: string | null; location?: string | null }

export async function fetchProfile(id: string) {
  return api<ApiProfile>(`/social/profile/${encodeURIComponent(id)}?${q({ viewerId: myId() })}`)
}

export type Relationship = { userId: string; isSelf: boolean; isPrivate: boolean; following: boolean; followedBy: boolean; requested: boolean; requestId: string | null; incomingRequestId: string | null; blockedByMe: boolean; blockedMe: boolean; prefs: { mutePosts: boolean; muteMoments: boolean; notifyPosts: boolean } }
export async function fetchRelationship(userId: string) {
  return api<Relationship>(`/me/relationships/${encodeURIComponent(userId)}`)
}

export async function toggleFollow(userId: string) {
  return api<{ followed?: boolean; requested?: boolean; status?: string }>('/social/follow', { method: 'POST', body: JSON.stringify({ followerId: myId(), followerType: 'student', followingId: userId, followingType: 'student' }) })
}

type FollowRow = { profile?: ApiAuthor; isFollowing?: boolean; follower_id?: string; following_id?: string }
const rowsToPeople = (rows: FollowRow[] | undefined, key: 'follower_id' | 'following_id') => (rows || []).map((r) => ({ person: toPerson(r.profile, r[key]), isFollowing: Boolean(r.isFollowing) }))

export async function fetchFollowers(userId: string) {
  return rowsToPeople(await api<FollowRow[]>(`/social/profile/${encodeURIComponent(userId)}/followers`), 'follower_id')
}

export async function fetchFollowing(userId: string) {
  return rowsToPeople(await api<FollowRow[]>(`/social/profile/${encodeURIComponent(userId)}/following`), 'following_id')
}

export async function updateProfile(patch: Partial<{ firstName: string; lastName: string; username: string; bio: string; pronouns: string; website: { label?: string; url: string } | null; location: string; avatarUrl: string; coverUrl: string; headline: string }>) {
  return api<Me>('/me/profile', { method: 'PATCH', body: JSON.stringify(patch) })
}

/* ───────── Recherche ───────── */

export type SearchHit = ApiAuthor & { type?: 'student' | 'organization' | 'community'; description?: string }
export async function searchUsers(term: string) {
  const list = await api<SearchHit[]>(`/social/search/users?${q({ q: term, limit: 30 })}`)
  return (list || []).filter((r) => (r.type || 'student') !== 'community').map((a) => toPerson(a))
}

export async function globalSearch(term: string) {
  return api<{ students?: ApiAuthor[]; posts?: ApiPost[]; groups?: { id: string; name: string; description?: string }[] }>(`/social/search?${q({ q: term })}`)
}

/* ───────── Notifications ───────── */

export type ApiNotification = { id: string; type?: string; title?: string; message?: string; body?: string; is_read?: boolean; read?: boolean; created_at: string; data?: Record<string, unknown> | null; actor?: ApiAuthor | null; link?: string | null }

export async function fetchNotifications() {
  return api<ApiNotification[]>(`/students/${encodeURIComponent(myId())}/notifications`)
}

export async function markAllNotificationsRead() {
  await api(`/students/${encodeURIComponent(myId())}/notifications/read-all`, { method: 'PUT', body: '{}' })
}

/* ───────── Messages ───────── */

export type ApiConversation = { id: string; last_message_at?: string; otherParticipant: ApiAuthor & { user_type?: string }; lastMessage?: { content?: string; created_at?: string; sender_id?: string; media_type?: string } | null; blockedByMe?: boolean; unread_count?: number; unreadCount?: number }
export type ApiMessage = { id: string; conversation_id: string; sender_id: string; content?: string | null; media_type?: string | null; media_url?: string | null; created_at: string; is_read?: boolean }

export async function fetchConversations() {
  return api<ApiConversation[]>(`/messages/conversations/${encodeURIComponent(myId())}`)
}

export async function fetchMessages(conversationId: string) {
  return api<ApiMessage[]>(`/messages/messages/${encodeURIComponent(conversationId)}`)
}

export async function sendMessage(conversationId: string, content: string, media?: { url: string; type: string }) {
  return api<ApiMessage>('/messages/messages', { method: 'POST', body: JSON.stringify({ conversationId, senderId: myId(), senderType: 'student', content, mediaType: media?.type || 'text', mediaUrl: media?.url || null }) })
}

/** Répond à un Moment (message privé à son auteur, avec la miniature du Moment). */
export async function replyToMoment(authorId: string, momentId: string, text: string) {
  const { conversationId } = await openConversation(authorId)
  return api<ApiMessage>('/messages/messages', { method: 'POST', body: JSON.stringify({ conversationId, senderId: myId(), senderType: 'student', content: text, mediaType: 'text', replyToMomentId: momentId }) })
}

export async function openConversation(userId: string) {
  return api<{ conversationId: string }>('/messages/conversations/init', { method: 'POST', body: JSON.stringify({ userId1: myId(), type1: 'student', userId2: userId, type2: 'student' }) })
}

export async function unreadMessages() {
  return api<{ count?: number; unread?: number }>('/messages/unread-count')
}

/* ───────── Réglages ───────── */

export type MemberSettings = { isPrivate?: boolean; privacy?: Record<string, string>; notifications?: Record<string, boolean>; theme?: string; language?: string; options?: Record<string, string[]> }

export const fetchSettings = () => api<MemberSettings>('/me/settings')
export const saveSettings = (patch: Partial<MemberSettings>) => api<MemberSettings>('/me/settings', { method: 'PATCH', body: JSON.stringify(patch) })
export const fetchPersonal = () => api<{ email: string; birthDate: string | null; country: string | null; emailVerified?: boolean }>('/me/personal')
export const savePersonal = (patch: { birthDate?: string; country?: string }) => api('/me/personal', { method: 'PATCH', body: JSON.stringify(patch) })
export const requestEmailChange = (email: string, password: string) => api('/me/email', { method: 'POST', body: JSON.stringify({ email, password }) })
export const changePassword = (currentPassword: string, newPassword: string) => api<{ message: string }>('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) })
export type ApiSession = { id: string; device?: string; userAgent?: string; ip?: string; lastSeenAt?: string; createdAt?: string; current?: boolean; location?: string | null }
export const fetchSessions = () => api<ApiSession[] | { sessions: ApiSession[] }>('/me/sessions')
export const revokeSession = (id: string) => api(`/me/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' })
export const revokeOtherSessions = () => api<{ revoked: number }>('/me/sessions/revoke-others', { method: 'POST', body: '{}' })
export type ApiBlock = ApiAuthor & { firstName?: string; lastName?: string; blockedAt?: string }
export const fetchBlocks = (term = '') => api<ApiBlock[]>(`/me/blocks?${q({ q: term })}`)
export const blockUser = (userId: string) => api('/me/blocks', { method: 'POST', body: JSON.stringify({ userId }) })
export const unblockUser = (userId: string) => api(`/me/blocks/${encodeURIComponent(userId)}`, { method: 'DELETE' })
export const logout = () => api('/auth/logout', { method: 'POST', body: '{}', suppressAuthEvent: true }).catch(() => undefined)

export async function repostPost(postId: string, content = '') {
  return api(`/social/posts/${encodeURIComponent(postId)}/repost`, { method: 'POST', body: JSON.stringify({ authorId: myId(), authorType: 'student', content }) })
}

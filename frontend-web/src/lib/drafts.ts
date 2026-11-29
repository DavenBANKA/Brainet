/** Brouillons réels (API /me/drafts) : enregistrement de la création en cours, reprise et suppression. */
import { api } from './api'
import { uploadFile } from './brainet'
import { addFiles, clearPicked, getLiveDraft, getPicked, setLiveDraft, type LiveDraft } from './creation'
import { invalidate } from './useApi'

export type ServerDraft = { id: string; kind: string; title: string | null; payload: { draft?: LiveDraft; media?: { url: string; kind: 'image' | 'video'; name?: string }[] }; createdAt: string; updatedAt: string }

const KIND: Record<LiveDraft['kind'], string> = { publication: 'post', memo: 'memo', reel: 'reel', moment: 'moment' }
export const DRAFT_ROUTE: Record<string, string> = { post: '/creer/publication', memo: '/creer/memo', reel: '/creer/reel', moment: '/creer/moment', combined: '/combine' }
export const DRAFT_LABEL: Record<string, string> = { post: 'Publication', memo: 'Mémo', reel: 'Reel', moment: 'Moment', combined: 'Combiné' }

/** Enregistre la création en cours (texte, options, médias téléversés). */
export async function saveCurrentDraft(fallbackKind: LiveDraft['kind'] = 'publication') {
  const d = getLiveDraft() || { kind: fallbackKind, text: '' }
  const files = getPicked()
  const media = []
  for (const p of files) {
    const up = await uploadFile(p.file, 'media')
    media.push({ url: up.url, kind: p.kind, name: p.file.name })
  }
  const title = (d.text || '').split('\n')[0].slice(0, 120) || null
  await api('/me/drafts', { method: 'POST', body: JSON.stringify({ kind: KIND[d.kind] || 'post', title, payload: { draft: d, media } }) })
  invalidate('drafts:')
}

export const fetchDrafts = () => api<ServerDraft[]>('/me/drafts?limit=100')

export async function deleteDraft(id: string) {
  await api(`/me/drafts/${encodeURIComponent(id)}`, { method: 'DELETE' })
  invalidate('drafts:')
}

/** Recharge un brouillon dans l'éditeur ; renvoie la page de création à ouvrir. */
export async function resumeDraft(d: ServerDraft) {
  clearPicked()
  if (d.payload?.draft) setLiveDraft(d.payload.draft)
  const files: File[] = []
  for (const m of d.payload?.media || []) {
    try {
      const blob = await (await fetch(m.url)).blob()
      files.push(new File([blob], m.name || `media.${m.kind === 'video' ? 'mp4' : 'jpg'}`, { type: blob.type || (m.kind === 'video' ? 'video/mp4' : 'image/jpeg') }))
    } catch { /* média indisponible : le texte est repris quand même */ }
  }
  if (files.length) addFiles(files)
  return DRAFT_ROUTE[d.kind] || '/creer/publication'
}

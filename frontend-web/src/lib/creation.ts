/**
 * Création réelle : fichiers choisis par le membre (en mémoire), puis envoi
 * (téléversement des médias + publication via l'API) depuis l'écran « Envoi ».
 */
import { useSyncExternalStore } from 'react'
import { createPost, uploadFile } from './brainet'
import { invalidate } from './useApi'

export type Picked = { id: string; file: File; url: string; kind: 'image' | 'video' }
export type LiveDraft = { kind: 'publication' | 'memo' | 'reel' | 'moment'; text: string; location?: string; mentions?: string[]; hashtags?: string[]; collaborators?: { id: string; name: string; handle: string }[] }

let picked: Picked[] = []
let draft: LiveDraft | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const isLive = () => !window.location.pathname.startsWith('/screen')

export function addFiles(files: FileList | File[]) {
  const list = Array.from(files).filter((f) => /^(image|video)\//.test(f.type))
  picked = [...picked, ...list.map((file) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file), kind: (file.type.startsWith('video') ? 'video' : 'image') as Picked['kind'] }))].slice(0, 10)
  emit()
}
export function removePicked(id: string) {
  const p = picked.find((x) => x.id === id)
  if (p) URL.revokeObjectURL(p.url)
  picked = picked.filter((x) => x.id !== id)
  emit()
}
export function clearPicked() {
  picked.forEach((p) => URL.revokeObjectURL(p.url))
  picked = []
  emit()
}
export function getPicked() {
  return picked
}
export function usePicked(): Picked[] {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => picked)
}
export function setLiveDraft(d: LiveDraft) {
  draft = d
}

/** Met à jour le brouillon en gardant le reste (texte, lieu, mentions…), même en changeant de page. */
export function patchLiveDraft(p: Partial<LiveDraft>) {
  draft = { kind: 'publication', text: '', ...(draft || {}), ...p }
}

/** Ajoute des mots (@pseudo, #hashtag) à la fin de la légende s'ils n'y sont pas déjà. */
export function appendToDraftText(words: string[]) {
  const text = draft?.text || ''
  const add = words.filter((w) => w && !new RegExp(`(^|\\s)${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s|$)`, 'i').test(text))
  if (!add.length) return
  patchLiveDraft({ text: (text.trimEnd() + (text.trim() ? ' ' : '') + add.join(' ')).slice(0, 2200) })
}
export function getLiveDraft() {
  return draft
}

/** Envoie les médias puis crée la publication ; `onProgress` de 0 à 100. */
export async function publishLiveDraft(onProgress: (p: number, step: string) => void) {
  const d = draft
  if (!d) throw new Error('Rien à publier.')
  const files = d.kind === 'memo' ? [] : picked
  if ((d.kind === 'reel' || d.kind === 'moment') && !files.length) throw new Error('Ajoutez d’abord un média.')
  if (d.kind === 'reel' && files[0]?.kind !== 'video') throw new Error('Un Reel doit être une vidéo.')
  const urls: string[] = []
  for (let i = 0; i < files.length; i++) {
    onProgress(Math.round((i / Math.max(files.length, 1)) * 80) + 5, `Envoi du média ${i + 1} sur ${files.length}…`)
    const r = await uploadFile(files[i].file, 'media')
    urls.push(r.url)
  }
  onProgress(90, 'Publication…')
  const firstKind = files[0]?.kind
  const mediaType = d.kind === 'reel' ? 'reel' : d.kind === 'moment' ? 'moment' : d.kind === 'memo' ? 'text' : urls.length > 1 ? 'album' : firstKind === 'video' ? 'video' : urls.length ? 'image' : 'text'
  const post = await createPost({
    content: d.text,
    mediaType,
    mediaUrl: urls.length > 1 ? JSON.stringify(urls) : urls[0] || null,
    location: d.location,
    extra: {
      ...(d.kind === 'moment' ? { expiresAt: new Date(Date.now() + 24 * 3600e3).toISOString() } : d.kind === 'memo' ? { memo: true } : {}),
      ...(d.collaborators?.length ? { collaborators: d.collaborators.map((c) => c.id) } : {}),
    },
  })
  onProgress(100, 'Terminé')
  draft = null
  clearPicked()
  invalidate('feed:')
  invalidate('profile-posts:')
  invalidate('reels')
  invalidate('moments')
  return post
}

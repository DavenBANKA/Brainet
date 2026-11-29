/** Publications créées depuis l’éditeur (mode démo) : brouillon en attente → envoi → fil d’accueil. */
import { locale } from './i18n'
import { currentUser } from '../data/people'
import type { Post } from '../data/feed'
import { readStored, useStored, writeStored } from './store'
import { modernMedia } from './imageFx'

export type Draft = { kind: 'publication' | 'memo' | 'reel' | 'moment' | 'combine'; text: string; media?: string }
export type MyPost = Draft & { id: string; at: number }

const PENDING = 'publication-en-attente'
const MINE = 'mes-publications'

export function setPending(d: Draft) {
  writeStored(PENDING, d)
}

/** Termine l’envoi : la création rejoint « mes publications » (affichées en tête du fil). */
export function finalizePending(): Draft | undefined {
  const d = readStored<Draft | undefined>(PENDING, undefined)
  if (!d) return undefined
  writeStored(MINE, [{ ...d, id: `moi-${Date.now()}`, at: Date.now() }, ...readStored<MyPost[]>(MINE, [])])
  writeStored(PENDING, undefined)
  return d
}

export function useMyPosts() {
  return useStored<MyPost[]>(MINE, [])
}

/** Conversion en carte de publication du fil. */
export function toPost(p: MyPost): Post {
  const date = new Date(p.at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
  return {
    id: p.id,
    author: currentUser,
    meta: `${p.kind === 'memo' ? 'Mémo' : p.kind === 'reel' ? 'Reel' : p.kind === 'combine' ? 'Combiné' : 'Publication'} · à l’instant`,
    quote: p.kind === 'memo' ? p.text : undefined,
    text: p.kind === 'memo' ? undefined : p.text || undefined,
    media: p.media ? { src: modernMedia(p.media), alt: 'Média de votre publication' } : undefined,
    likedBy: 'Soyez la première personne à aimer',
    caption: p.kind === 'memo' ? '' : p.text,
    topComments: [],
    commentCount: 0,
    date,
  }
}

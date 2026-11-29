import type { Tile } from '../data/profile'
import type { FeedPost } from './brainet'

/** Tuile de grille (Explorer, Favoris, profil) à partir d’une publication réelle. */
export function postTile(p: FeedPost): Tile & { id: string } {
  const multi = (p.raw.media_url || '').trim().startsWith('[')
  const kind: Tile['kind'] = !p.media ? 'memo' : p.mediaKind === 'video' ? 'video' : multi ? 'carousel' : 'photo'
  const text = p.text || ''
  const words = text.split(/\s+/).filter(Boolean).length
  return {
    id: p.id,
    kind,
    title: (text.split('\n')[0] || 'Publication').slice(0, 60),
    detail: `${p.author.name} · @${p.author.handle}`,
    // Vidéo sans miniature : on montre une image de la vidéo elle-même.
    src: kind === 'video' && !p.raw.cover_url ? p.videoSrc || p.media?.src : p.media?.src,
    excerpt: kind === 'memo' ? text.slice(0, 90) : undefined,
    reading: kind === 'memo' ? `${Math.max(1, Math.round(words / 200))} min de lecture` : undefined,
  }
}

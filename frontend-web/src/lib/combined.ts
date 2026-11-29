import type { FeedPost } from './brainet'

export type CombinedPart = { kind: 'text' | 'image' | 'video'; text?: string; url?: string }
export type CombinedExtra = { combined: true; title: string; parts: CombinedPart[] }

/** Lit les parties d’un Combiné stockées dans `extra` (objet ou chaîne JSON). */
export function parseCombined(p: FeedPost): CombinedExtra | null {
  const raw = (p.raw as { extra?: unknown }).extra
  try {
    const x = typeof raw === 'string' ? JSON.parse(raw) : raw
    return x && typeof x === 'object' && Array.isArray((x as CombinedExtra).parts) ? (x as CombinedExtra) : null
  } catch {
    return null
  }
}

import type { FeedPost } from './yann'

export type CombinedPart = { kind: 'text' | 'image' | 'video'; text?: string; url?: string }
export type CombinedExtra = { combined: true; title: string; parts: CombinedPart[] }

/** Lit les parties d’un Combiné stockées dans `extra` (objet ou chaîne JSON). */
export function parseCombined(p: FeedPost): CombinedExtra | null {
  const r = p.raw as { extra?: unknown; parts?: unknown; content?: string }
  const raw = r.extra
  try {
    const x = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (x && typeof x === 'object' && Array.isArray((x as CombinedExtra).parts)) return x as CombinedExtra
  } catch {
    /* forme API ci-dessous */
  }
  const parts = combinedPartsFromApi(r.parts)
  return parts.length ? { combined: true, title: String(r.content || '').split('\n')[0] || '', parts } : null
}

/** Parties renvoyées par /api/social/combined (`type`, `content`, `mediaUrl`). */
export function combinedPartsFromApi(list: unknown): CombinedPart[] {
  if (!Array.isArray(list)) return []
  return list.flatMap((p: { type?: string; kind?: string; content?: string; text?: string; mediaUrl?: string; url?: string }): CombinedPart[] => {
    const kind = p.kind || p.type
    const url = p.url || p.mediaUrl || undefined
    const text = p.text ?? p.content ?? ''
    if (kind === 'text' || kind === 'memo' || !url) return text ? [{ kind: 'text' as const, text }] : []
    return [{ kind: kind === 'video' ? ('video' as const) : ('image' as const), text, url }]
  })
}

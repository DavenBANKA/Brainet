import { BadgeCheck } from 'lucide-react'

/** Badge Yann à côté du nom d’un membre (même icône que sur le site). */
export function VerifiedMark({ show, size = 15 }: { show?: unknown; size?: number }) {
  if (!show) return null
  return <span className="vmark" title="Badge Yann" aria-label="Badge Yann" role="img"><BadgeCheck size={size} strokeWidth={1.8} aria-hidden="true" /></span>
}

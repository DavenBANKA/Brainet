import { BadgeCheck } from 'lucide-react'

/** Badge Brainet à côté du nom d’un membre (même icône que sur le site). */
export function VerifiedMark({ show, size = 15 }: { show?: unknown; size?: number }) {
  if (!show) return null
  return <span className="vmark" title="Badge Brainet" aria-label="Badge Brainet" role="img"><BadgeCheck size={size} strokeWidth={1.8} aria-hidden="true" /></span>
}

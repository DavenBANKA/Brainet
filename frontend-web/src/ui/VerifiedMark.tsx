import { BadgeCheck } from 'lucide-react'

/** Badge Brainet à côté d’un nom (même icône que dans le fil), affiché seulement si le membre l’a. */
export function VerifiedMark({ show, size = 15 }: { show?: boolean | null; size?: number }) {
  if (!show) return null
  return (
    <span className="bn-vmark" title="Badge Brainet" aria-label="Badge Brainet" role="img">
      <BadgeCheck size={size} strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}

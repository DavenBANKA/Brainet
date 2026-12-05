/** Petit point rouge (comme Instagram / Facebook) : signale du non-lu sans afficher de chiffre. */
export function UnreadBadge({ count, label = 'non lu(s)' }: { count: number; label?: string }) {
  if (!count) return null
  return <span className="bn-unread-badge" role="status" aria-label={`${count > 99 ? '99+' : count} ${label}`} />
}

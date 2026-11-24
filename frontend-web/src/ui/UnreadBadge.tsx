/** Pastille rouge avec le nombre d'éléments non lus (notifications, messages…). */
export function UnreadBadge({ count, label = 'non lu(s)' }: { count: number; label?: string }) {
  if (!count) return null
  return <span className="bn-unread-badge" aria-label={`${count} ${label}`}>{count > 99 ? '99+' : count}</span>
}

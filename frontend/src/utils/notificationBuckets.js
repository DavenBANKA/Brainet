/**
 * Répartition des notifications non lues pour les pastilles de navigation.
 * Types « communautés » et « groupe privé » alignés sur NotificationsPage (filtre Communautés).
 */

export function computeNotificationBuckets(notifications = []) {
  const unread = notifications.filter((n) => !n.read);

  const isDm = (n) => n.type === 'direct_message';
  const isCommunity = (n) => n.type === 'community_message';
  const isPrivateGroup = (n) =>
    n.type === 'group_message' || n.type === 'group_invitation';

  return {
    messages: unread.filter(isDm).length,
    communities: unread.filter(isCommunity).length,
    privateGroups: unread.filter(isPrivateGroup).length,
    alerts: unread.filter(
      (n) => !isDm(n) && !isCommunity(n) && !isPrivateGroup(n)
    ).length
  };
}

/** Retourne null si aucun badge à afficher, sinon texte « 1 » … « 99+ » */
export function formatNavBadgeText(count) {
  if (count == null || count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}

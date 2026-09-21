import React from 'react';
import { formatNavBadgeText } from '../utils/notificationBuckets';

/**
 * Pastille rouge compacte pour les compteurs de navigation.
 */
const NavBadge = ({ count, className = '', labelSuffix = 'non lus' }) => {
  const text = formatNavBadgeText(count);
  if (!text) return null;
  return (
    <span
      className={`nav-unread-badge ${className}`.trim()}
      aria-label={`${count} ${labelSuffix}`}
    >
      {text}
    </span>
  );
};

export default NavBadge;

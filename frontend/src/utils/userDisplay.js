/** Évite d'afficher une adresse e-mail comme nom ou pseudo. */

export function looksLikeEmail(str) {
  if (typeof str !== 'string') return false;
  const s = str.trim();
  return s.length > 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function getUserDisplayName(user) {
  if (!user) return 'Utilisateur';
  // Prioritize pseudo (username) over real name
  const un = user.username;
  if (un != null && String(un).trim() !== '') return String(un).trim();
  const fn = user.firstName ?? user.first_name;
  const ln = user.lastName ?? user.last_name;
  if (fn != null && String(fn).trim() !== '') {
    return `${String(fn).trim()} ${ln != null ? String(ln).trim() : ''}`.trim();
  }
  const dn = user.displayName || user.name;
  if (dn && !looksLikeEmail(dn)) return dn;
  return 'Utilisateur';
}

export function getUserAliasSlug(user) {
  if (!user) return 'utilisateur';
  // Prioritize pseudo
  const un = user.username;
  if (un != null && String(un).trim() !== '') return String(un).trim().toLowerCase();
  const fn = user.firstName || user.first_name || '';
  const ln = user.lastName || user.last_name || '';
  let fullName = '';
  if (fn && String(fn).trim()) {
    fullName = `${fn}${ln || ''}`.replace(/\s+/g, '');
  } else if (user.displayName && !looksLikeEmail(user.displayName)) {
    fullName = user.displayName.replace(/\s+/g, '');
  } else if (user.name && !looksLikeEmail(user.name)) {
    fullName = user.name.replace(/\s+/g, '');
  } else {
    fullName = 'utilisateur';
  }
  return fullName.toLowerCase();
}

export function getUserInitials(user) {
  if (!user) return '?';
  const fn = user.firstName || user.first_name;
  const ln = user.lastName || user.last_name;
  if (fn && String(fn).trim()) {
    const a = String(fn)[0];
    const b = ln && String(ln).trim() ? String(ln)[0] : '';
    return `${a}${b}`.toUpperCase();
  }
  const dn = getUserDisplayName(user);
  if (dn && dn !== 'Utilisateur') {
    const parts = dn.split(/\s+/).filter(Boolean);
    return `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}`.toUpperCase() || '?';
  }
  return user.email?.[0]?.toUpperCase() || '?';
}

/**
 * Partie locale de l’e-mail pour un pseudo / prénom d’affichage par défaut
 * (ex. davenlyon@gmail.com → davenlyon)
 */
export function localPartFromEmail(email) {
  if (!email || typeof email !== 'string') return 'membre';
  const at = email.indexOf('@');
  const raw = (at > 0 ? email.slice(0, at) : email).trim();
  const sanitized = raw.replace(/[^a-zA-Z0-9._-]/g, '');
  return sanitized || 'membre';
}

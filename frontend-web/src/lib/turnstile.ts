/** Dernier jeton Turnstile obtenu (voir components/Turnstile.tsx). */
let current = ''
export function setTurnstileToken(t: string) {
  current = t
}
/** En-têtes à joindre à une requête protégée (jeton fourni ou dernier jeton obtenu). */
export function turnstileHeader(token?: string): Record<string, string> {
  const t = token || current
  return t ? { 'CF-Turnstile-Response': t } : {}
}

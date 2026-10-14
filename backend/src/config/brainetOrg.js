/**
 * Organisation Brainet — même référence que createCommunity / organization_groups.
 */
export const DEFAULT_BRAINET_ORG_ID = 'a86c13d9-2afd-4eb4-a8de-df7642878234';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_COMPACT_RE = /^[0-9a-f]{32}$/i;

/** Retourne un UUID PostgreSQL canonique (minuscules + tirets) ou null — évite 42804 uuid vs varchar côté PostgREST. */
export function normalizeUuid(value) {
  if (value == null || value === '') return null;
  const s = String(value).trim();
  if (UUID_RE.test(s)) return s.toLowerCase();
  if (UUID_COMPACT_RE.test(s)) {
    const x = s.toLowerCase();
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
  }
  return null;
}

/**
 * organization_id pour INSERT : jamais chaîne vide (PostgREST peut envoyer '' → 42804 uuid vs varchar).
 */
export function organizationIdForInsert(candidate) {
  const u = normalizeUuid(candidate);
  return u || DEFAULT_BRAINET_ORG_ID;
}

/**
 * Champs d'un profil montrables à tout le monde (fil, profils, recherche,
 * commentaires…). Ne JAMAIS renvoyer la ligne brute de `students` ou
 * `organizations` : elle contient l'empreinte du mot de passe, l'e-mail, la
 * date de naissance, les réglages privés, le code d'accès, etc.
 */
const STUDENT_FIELDS = [
  'id', 'uid', 'first_name', 'last_name', 'name', 'displayName', 'avatar_url', 'cover_url',
  'bio', 'headline', 'location', 'pronouns', 'website_label', 'website_url', 'is_private',
  'is_premium', 'followers_count', 'following_count', 'created_at', 'organization_id',
];
const ORG_FIELDS = ['id', 'name', 'displayName', 'description', 'website', 'logo_url', 'avatar_url', 'cover_url', 'is_premium', 'created_at'];

export function publicProfile(row, type) {
  if (!row || typeof row !== 'object') return row;
  const isOrg = type === 'organization' || (!('first_name' in row) && ('access_code' in row || 'siret' in row || 'logo_url' in row));
  const out = {};
  for (const k of isOrg ? ORG_FIELDS : STUDENT_FIELDS) if (row[k] !== undefined) out[k] = row[k];
  if (!isOrg) {
    const s = row.settings || {};
    out.username = row.username || s.username || null;
    out.is_verified = Boolean(row.is_verified ?? s.is_verified ?? row.is_premium);
  }
  out.author_type = isOrg ? 'organization' : 'student';
  return out;
}

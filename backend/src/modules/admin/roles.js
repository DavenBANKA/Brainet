/**
 * Catalogue unique des rôles de la console.
 * `routes.js` applique `permissions` ; l’écran Accès affiche `label`, `summary` et `limits`.
 * Ne pas dupliquer cette liste dans la console : elle est servie par GET /api/admin/access/roles.
 */

export const PROVISIONAL_PASSWORD_MIN = 12

export const SENSITIVE_ACCESS_ACTIONS = Object.freeze([
  {
    action: 'admin.create',
    label: 'Création d’un compte administrateur',
    requiresReauth: true,
    roles: ['super_admin'],
  },
  {
    action: 'admin.update_access',
    label: 'Changement de rôle ou d’état d’un accès',
    requiresReauth: true,
    roles: ['super_admin'],
  },
])

export const ROLE_CATALOG = Object.freeze([
  {
    id: 'super_admin',
    label: 'Super administrateur',
    summary: 'Périmètre complet de la console, y compris la gestion des comptes administratifs.',
    limits: [
      'Seul rôle autorisé à créer un accès ou à modifier un rôle et un état.',
      'Ne peut pas suspendre ou désactiver son propre accès.',
      'Ne peut pas retirer le dernier super administrateur actif.',
      'Toute création ou modification d’accès exige une réauthentification et un motif, puis est journalisée.',
    ],
    permissions: ['*'],
  },
  {
    id: 'moderator',
    label: 'Modération',
    summary: 'Examine et tranche les signalements publics.',
    limits: [
      'Peut lire l’accueil, le flux, la modération et le journal d’audit.',
      'Peut écrire uniquement sur la modération.',
      'Aucun accès aux paiements, aux analyses exportées ni aux comptes administratifs.',
    ],
    permissions: ['dashboard.read', 'live.read', 'moderation.read', 'moderation.write', 'audit.read'],
  },
  {
    id: 'support_manager',
    label: 'Assistance',
    summary: 'Répond aux membres et suit les dossiers d’assistance.',
    limits: [
      'Peut lire l’accueil, les membres et l’audit.',
      'Peut lire et écrire l’assistance.',
      'Aucun accès à la modération de contenu, aux paiements ni aux comptes administratifs.',
    ],
    permissions: ['dashboard.read', 'users.read', 'support.read', 'support.write', 'audit.read'],
  },
  {
    id: 'analyst',
    label: 'Analyses',
    summary: 'Consulte et exporte les indicateurs agrégés.',
    limits: [
      'Peut lire l’accueil, le flux et les analyses.',
      'Peut exporter les analyses.',
      'Aucune action d’écriture sur les membres, la modération, les paiements ou les accès.',
    ],
    permissions: ['dashboard.read', 'live.read', 'analytics.read', 'analytics.export'],
  },
  {
    id: 'payments_manager',
    label: 'Paiements',
    summary: 'Suit les paiements, les remboursements et le parrainage.',
    limits: [
      'Peut lire l’accueil, les paiements, le parrainage et l’audit.',
      'Peut écrire uniquement sur les paiements.',
      'Aucun accès à la modération ni aux comptes administratifs.',
    ],
    permissions: ['dashboard.read', 'payments.read', 'payments.write', 'referrals.read', 'audit.read'],
  },
  {
    id: 'read_only_admin',
    label: 'Lecture seule',
    summary: 'Consulte la console sans pouvoir modifier les données.',
    limits: [
      'Lecture de l’accueil, du flux, des analyses, de la modération, des membres, des paiements, du parrainage, de l’assistance, de l’audit et de la santé.',
      'Aucune permission d’écriture, y compris l’export d’analyses.',
    ],
    permissions: ['dashboard.read', 'live.read', 'analytics.read', 'moderation.read', 'users.read', 'payments.read', 'referrals.read', 'support.read', 'audit.read', 'health.read', 'office.read', 'platform.read'],
  },
])

export const ROLE_PERMISSIONS = Object.freeze(
  Object.fromEntries(ROLE_CATALOG.map((role) => [role.id, role.permissions])),
)

export function isAdminRole(role) {
  return Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, role)
}

export function assertProvisionalPassword(password) {
  const value = typeof password === 'string' ? password : ''
  if (value.length < PROVISIONAL_PASSWORD_MIN || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    const error = new Error('Le mot de passe provisoire doit contenir 12 caractères, une majuscule et un chiffre.')
    error.status = 400
    throw error
  }
  return value
}

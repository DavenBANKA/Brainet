import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Locale = 'fr' | 'en'

const STORAGE_KEY = 'brainet_admin_locale'
const MOTION_KEY = 'brainet_admin_motion'
const DENSITY_KEY = 'brainet_admin_density'
const DEMO_EMAIL = 'admin@brainet.com'

const fr = {
  'nav.home': 'Accueil',
  'nav.live': 'Flux en direct',
  'nav.analytics': 'Analyses',
  'nav.moderation': 'Modération',
  'nav.management': 'Gestion',
  'nav.access': 'Accès',
  'nav.search': 'Recherche globale',
  'nav.audit': 'Journal d’audit',
  'nav.settings': 'Paramètres',
  'nav.profile': 'Profil administrateur',
  'nav.logout': 'Déconnexion',
  'logout.title': 'Déconnexion',
  'logout.cancel': 'Annuler',
  'logout.confirm': 'Se déconnecter',
  'secureSession': 'Session sécurisée',
  'back': 'Retour',
  'save': 'Enregistrer',
  'status.active': 'Actif',
  'status.suspended': 'Suspendu',
  'status.disabled': 'Désactivé',
  'status.pending': 'En attente',
  'status.restricted': 'Restreint',
  'role.super_admin': 'Super administrateur',
  'role.moderator': 'Modération',
  'role.support_manager': 'Assistance',
  'role.analyst': 'Analyses',
  'role.payments_manager': 'Paiements',
  'role.read_only_admin': 'Lecture seule',
  'gestion.kicker': 'Gestion',
  'gestion.title': 'Ressources de la plateforme',
  'gestion.description': 'Membres, espaces, abonnements, paiements, parrainage et assistance.',
  'gestion.users': 'Membres',
  'gestion.groups': 'Groupes privés',
  'gestion.communities': 'Communautés',
  'gestion.subscriptions': 'Abonnements',
  'gestion.payments': 'Paiements',
  'gestion.referrals': 'Parrainage',
  'gestion.support': 'Assistance',
  'gestion.reason': 'Motif ou justification',
  'gestion.reply': 'Réponse au membre',
  'gestion.restrict': 'Restreindre 24 h',
  'gestion.refund': 'Demander un remboursement',
  'gestion.cancelReferral': 'Annuler la remise',
  'gestion.sendReply': 'Envoyer la réponse',
  'gestion.closeTicket': 'Clore le dossier',
  'gestion.saved': 'Action enregistrée et journalisée.',
  'gestion.savedPlain': 'Action enregistrée.',
  'gestion.fallback': 'Informations de gestion',
  'settings.kicker': 'Préférences',
  'settings.title': 'Paramètres',
  'settings.description': 'Les préférences sont enregistrées sur votre profil administratif.',
  'settings.motion': 'Réduire les animations',
  'settings.motionOn': 'Activé',
  'settings.motionOff': 'Désactivé',
  'settings.language': 'Langue',
  'settings.density': 'Densité des données',
  'settings.comfortable': 'Confortable',
  'settings.compact': 'Compacte',
  'settings.save': 'Enregistrer les préférences',
  'settings.saved': 'Préférences enregistrées.',
  'settings.sessions': 'Sessions',
  'settings.revoke': 'Révoquer toutes les sessions',
  'settings.revoked': 'Toutes les sessions ont été révoquées.',
  'settings.device': 'Appareil inconnu',
  'access.kicker': 'Administration',
  'access.title': 'Gestion des accès',
  'access.description': 'Droits de chaque rôle, comptes administratifs et traçabilité des actions sensibles.',
  'access.rights': 'Droits et limites',
  'access.accounts': 'Comptes administratifs',
  'access.empty': 'Aucun compte à afficher.',
  'access.new': 'Nouvel accès',
  'access.createTitle': 'Créer un compte',
  'access.editTitle': 'Modifier l’accès',
  'access.name': 'Nom',
  'access.email': 'E-mail',
  'access.role': 'Rôle',
  'access.password': 'Mot de passe provisoire',
  'access.reason': 'Motif',
  'access.state': 'État',
  'access.create': 'Créer et journaliser',
  'access.update': 'Enregistrer',
  'access.created': 'Compte créé. L’action est journalisée.',
  'access.updated': 'Accès mis à jour et journalisé.',
  'access.journal': 'Actions sensibles journalisées',
  'access.journalNote': 'Création et modification d’accès : réauthentification, motif, journal en ajout uniquement.',
  'access.catalogError': 'Catalogue des rôles indisponible.',
  'access.accountsError': 'Comptes indisponibles.',
  'profile.kicker': 'Compte',
  'profile.title': 'Profil administrateur',
  'profile.description': 'Votre nom affiché dans la console.',
  'profile.name': 'Nom affiché',
  'profile.save': 'Enregistrer le profil',
  'profile.saved': 'Profil mis à jour.',
  'reauth.kicker': 'Vérification de sécurité',
  'reauth.title': 'Confirmez votre mot de passe',
  'reauth.body': 'Cette action modifie des données de la plateforme et doit être confirmée.',
  'reauth.password': 'Mot de passe',
  'reauth.confirm': 'Confirmer',
  'reauth.pending': 'Vérification…',
}

const en: typeof fr = {
  'nav.home': 'Home',
  'nav.live': 'Live feed',
  'nav.analytics': 'Analytics',
  'nav.moderation': 'Moderation',
  'nav.management': 'Management',
  'nav.access': 'Access',
  'nav.search': 'Global search',
  'nav.audit': 'Audit log',
  'nav.settings': 'Settings',
  'nav.profile': 'Administrator profile',
  'nav.logout': 'Sign out',
  'logout.title': 'Sign out',
  'logout.cancel': 'Cancel',
  'logout.confirm': 'Sign out',
  'secureSession': 'Secure session',
  'back': 'Back',
  'save': 'Save',
  'status.active': 'Active',
  'status.suspended': 'Suspended',
  'status.disabled': 'Disabled',
  'status.pending': 'Pending',
  'status.restricted': 'Restricted',
  'role.super_admin': 'Super administrator',
  'role.moderator': 'Moderation',
  'role.support_manager': 'Support',
  'role.analyst': 'Analytics',
  'role.payments_manager': 'Payments',
  'role.read_only_admin': 'Read only',
  'gestion.kicker': 'Management',
  'gestion.title': 'Platform resources',
  'gestion.description': 'Members, spaces, subscriptions, payments, referrals and support.',
  'gestion.users': 'Members',
  'gestion.groups': 'Private groups',
  'gestion.communities': 'Communities',
  'gestion.subscriptions': 'Subscriptions',
  'gestion.payments': 'Payments',
  'gestion.referrals': 'Referrals',
  'gestion.support': 'Support',
  'gestion.reason': 'Reason',
  'gestion.reply': 'Reply to the member',
  'gestion.restrict': 'Restrict for 24 h',
  'gestion.refund': 'Request a refund',
  'gestion.cancelReferral': 'Cancel the reward',
  'gestion.sendReply': 'Send the reply',
  'gestion.closeTicket': 'Close the case',
  'gestion.saved': 'Action saved and recorded.',
  'gestion.savedPlain': 'Action saved.',
  'gestion.fallback': 'Management details',
  'settings.kicker': 'Preferences',
  'settings.title': 'Settings',
  'settings.description': 'Preferences are stored on your administrator profile.',
  'settings.motion': 'Reduce motion',
  'settings.motionOn': 'On',
  'settings.motionOff': 'Off',
  'settings.language': 'Language',
  'settings.density': 'Data density',
  'settings.comfortable': 'Comfortable',
  'settings.compact': 'Compact',
  'settings.save': 'Save preferences',
  'settings.saved': 'Preferences saved.',
  'settings.sessions': 'Sessions',
  'settings.revoke': 'Revoke all sessions',
  'settings.revoked': 'All sessions have been revoked.',
  'settings.device': 'Unknown device',
  'access.kicker': 'Administration',
  'access.title': 'Access management',
  'access.description': 'Rights for each role, administrator accounts, and a record of sensitive actions.',
  'access.rights': 'Rights and limits',
  'access.accounts': 'Administrator accounts',
  'access.empty': 'No accounts to show.',
  'access.new': 'New access',
  'access.createTitle': 'Create an account',
  'access.editTitle': 'Edit access',
  'access.name': 'Name',
  'access.email': 'Email',
  'access.role': 'Role',
  'access.password': 'Temporary password',
  'access.reason': 'Reason',
  'access.state': 'Status',
  'access.create': 'Create and record',
  'access.update': 'Save',
  'access.created': 'Account created. The action is recorded.',
  'access.updated': 'Access updated and recorded.',
  'access.journal': 'Recorded sensitive actions',
  'access.journalNote': 'Creating or changing access requires reauthentication, a reason, and an append-only log.',
  'access.catalogError': 'Role catalog unavailable.',
  'access.accountsError': 'Accounts unavailable.',
  'profile.kicker': 'Account',
  'profile.title': 'Administrator profile',
  'profile.description': 'The name shown in the console.',
  'profile.name': 'Display name',
  'profile.save': 'Save profile',
  'profile.saved': 'Profile updated.',
  'reauth.kicker': 'Security check',
  'reauth.title': 'Confirm your password',
  'reauth.body': 'This action changes platform data and must be confirmed.',
  'reauth.password': 'Password',
  'reauth.confirm': 'Confirm',
  'reauth.pending': 'Checking…',
}

const dictionaries = { fr, en }

const roleBlurbs: Record<Locale, Record<string, { summary: string; limits: string[] }>> = {
  fr: {
    super_admin: { summary: 'Périmètre complet, y compris les comptes administratifs.', limits: ['Seul rôle autorisé à créer ou modifier un accès.', 'Ne peut pas désactiver son propre accès.', 'Ne peut pas retirer le dernier super administrateur actif.'] },
    moderator: { summary: 'Examine et tranche les signalements publics.', limits: ['Écriture limitée à la modération.', 'Aucun accès aux paiements ni aux comptes administratifs.'] },
    support_manager: { summary: 'Répond aux membres et suit les dossiers.', limits: ['Écriture limitée à l’assistance.', 'Aucun accès à la modération ni aux paiements.'] },
    analyst: { summary: 'Consulte et exporte les indicateurs.', limits: ['Aucune action d’écriture hors export des analyses.'] },
    payments_manager: { summary: 'Suit paiements, remboursements et parrainage.', limits: ['Écriture limitée aux paiements.', 'Aucun accès à la modération ni aux comptes administratifs.'] },
    read_only_admin: { summary: 'Consulte la console sans modifier les données.', limits: ['Aucune permission d’écriture.'] },
  },
  en: {
    super_admin: { summary: 'Full scope, including administrator accounts.', limits: ['Only role allowed to create or change an access.', 'Cannot disable its own access.', 'Cannot remove the last active super administrator.'] },
    moderator: { summary: 'Reviews and decides public reports.', limits: ['Writing is limited to moderation.', 'No access to payments or administrator accounts.'] },
    support_manager: { summary: 'Replies to members and follows cases.', limits: ['Writing is limited to support.', 'No access to moderation or payments.'] },
    analyst: { summary: 'Reads and exports indicators.', limits: ['No write action except analytics export.'] },
    payments_manager: { summary: 'Follows payments, refunds and referrals.', limits: ['Writing is limited to payments.', 'No access to moderation or administrator accounts.'] },
    read_only_admin: { summary: 'Reads the console without changing data.', limits: ['No write permission.'] },
  },
}

type I18nValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  reducedMotion: boolean
  setReducedMotion: (value: boolean) => void
  density: 'comfortable' | 'compact'
  setDensity: (value: 'comfortable' | 'compact') => void
  t: (key: keyof typeof fr) => string
  roleCopy: (id: string) => { summary: string; limits: string[] } | null
}

const I18nContext = createContext<I18nValue | null>(null)

function readLocale(): Locale {
  return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'fr'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale)
  const [reducedMotion, setReducedMotionState] = useState(() => localStorage.getItem(MOTION_KEY) === '1')
  const [density, setDensityState] = useState<'comfortable' | 'compact'>(localStorage.getItem(DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable')

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full'
    document.documentElement.dataset.density = density
  }, [locale, reducedMotion, density])

  const value = useMemo<I18nValue>(() => ({
    locale,
    setLocale: (next) => { localStorage.setItem(STORAGE_KEY, next); setLocaleState(next) },
    reducedMotion,
    setReducedMotion: (next) => { localStorage.setItem(MOTION_KEY, next ? '1' : '0'); setReducedMotionState(next) },
    density,
    setDensity: (next) => { localStorage.setItem(DENSITY_KEY, next); setDensityState(next) },
    t: (key) => dictionaries[locale][key] || dictionaries.fr[key] || key,
    roleCopy: (id) => roleBlurbs[locale][id] || null,
  }), [locale, reducedMotion, density])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n')
  return value
}

export function statusText(value: unknown, t: I18nValue['t']) {
  const raw = String(value || 'active').toLowerCase()
  if (raw === 'actif' || raw === 'active' || raw === 'ouvert' || raw === 'open') return { label: t('status.active'), kind: 'is-active' }
  if (raw === 'suspended' || raw === 'suspendu') return { label: t('status.suspended'), kind: 'is-other' }
  if (raw === 'disabled' || raw === 'désactivé' || raw === 'desactive') return { label: t('status.disabled'), kind: 'is-other' }
  if (raw === 'pending' || raw === 'en attente') return { label: t('status.pending'), kind: 'is-other' }
  if (raw === 'restricted' || raw === 'restreint') return { label: t('status.restricted'), kind: 'is-other' }
  return { label: String(value), kind: 'is-other' }
}

export function visibleIdentity(admin: { email?: string; name?: string; role?: string } | null, t: I18nValue['t']) {
  const email = admin?.email && admin.email !== DEMO_EMAIL ? admin.email : ''
  const roleKey = admin?.role ? `role.${admin.role}` as keyof typeof fr : null
  const role = roleKey && roleKey in fr ? t(roleKey) : ''
  return { name: admin?.name || email || t('secureSession'), email, role }
}

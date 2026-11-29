import type { ConsentCategory } from './consent'

export type TrackerItem = {
  name: string
  provider: string
  purpose: string
  duration: string
  kind: 'Cookie' | 'Stockage local' | 'Stockage de session' | 'Base locale (IndexedDB)' | 'Service tiers'
}

export type CookieCategoryInfo = {
  id: ConsentCategory
  title: string
  summary: string
  required?: boolean
  emptyNote?: string
  items: TrackerItem[]
}

/** Date de dernière mise à jour de la liste (affichée dans la politique). */
export const INVENTORY_UPDATED = '25 novembre 2026'

/**
 * Inventaire réel de ce que Brainet dépose sur votre appareil.
 * Toute nouvelle clé de stockage ou tout nouveau service tiers doit être ajouté ici
 * (et CONSENT_VERSION augmentée s’il est soumis au consentement).
 */
export const COOKIE_CATEGORIES: CookieCategoryInfo[] = [
  {
    id: 'necessary',
    title: 'Strictement nécessaires',
    required: true,
    summary: 'Indispensables pour vous connecter, sécuriser votre compte et mémoriser vos choix. Ils ne peuvent pas être désactivés et ne servent jamais à vous suivre.',
    items: [
      { name: 'brainet_consent', provider: 'Brainet', kind: 'Cookie', purpose: 'Mémorise vos choix en matière de cookies et la preuve de votre consentement.', duration: '6 mois' },
      { name: 'brainet_token', provider: 'Brainet', kind: 'Stockage local', purpose: 'Maintient votre session ouverte de façon sécurisée.', duration: 'Jusqu’à la déconnexion (30 jours au plus)' },
      { name: 'brainet_user, brainet_me', provider: 'Brainet', kind: 'Stockage local', purpose: 'Garde votre nom et votre photo pour afficher l’interface sans attendre.', duration: 'Jusqu’à la déconnexion' },
      { name: 'brainet_registration, brainet_profile', provider: 'Brainet', kind: 'Stockage de session', purpose: 'Conserve les étapes de votre inscription en cours.', duration: 'Fermeture de l’onglet' },
      { name: 'brainet_ref', provider: 'Brainet', kind: 'Stockage de session', purpose: 'Retient le code de parrainage du lien d’invitation pendant l’inscription.', duration: 'Fermeture de l’onglet' },
      { name: 'brainet_feed_tab', provider: 'Brainet', kind: 'Stockage de session', purpose: 'Ouvre le bon onglet du fil après un lien (par exemple « Combinés »).', duration: 'Fermeture de l’onglet' },
      { name: 'Cloudflare Turnstile', provider: 'Cloudflare, Inc.', kind: 'Service tiers', purpose: 'Vérifie que la connexion et l’inscription viennent d’une personne et non d’un robot.', duration: 'Le temps de la vérification' },
      { name: 'firebaseLocalStorageDb', provider: 'Google (Firebase)', kind: 'Base locale (IndexedDB)', purpose: 'Uniquement si vous choisissez « Continuer avec Google » : finalise la connexion avec votre compte Google.', duration: 'Jusqu’à la déconnexion' },
    ],
  },
  {
    id: 'preferences',
    title: 'Préférences',
    summary: 'Retiennent vos réglages d’un passage à l’autre : thème, langue, Moments déjà vus et réglages de l’interface. Refusés, ces réglages fonctionnent quand même mais sont oubliés à la fermeture de l’onglet.',
    items: [
      { name: 'brainet_theme', provider: 'Brainet', kind: 'Stockage local', purpose: 'Thème choisi : sombre, clair ou système.', duration: 'Jusqu’au retrait de votre accord' },
      { name: 'brainet_lang', provider: 'Brainet', kind: 'Stockage local', purpose: 'Langue de l’interface : français ou anglais.', duration: 'Jusqu’au retrait de votre accord' },
      { name: 'brainet-moments-vus', provider: 'Brainet', kind: 'Stockage local', purpose: 'Moments déjà regardés, pour afficher d’abord les nouveaux.', duration: 'Jusqu’au retrait de votre accord' },
      { name: 'brainet-etat-v1', provider: 'Brainet', kind: 'Stockage local', purpose: 'Réglages locaux de l’interface (éléments masqués, conversations en sourdine…).', duration: 'Jusqu’au retrait de votre accord' },
    ],
  },
  {
    id: 'analytics',
    title: 'Mesure d’audience',
    summary: 'Nous aident à comprendre, de façon agrégée et anonyme, quelles pages sont consultées et à quelle vitesse elles s’affichent, pour améliorer Brainet. Sans cookie, sans profil publicitaire, sans suivi d’un site à l’autre.',
    items: [
      { name: 'Cloudflare Web Analytics (beacon.min.js)', provider: 'Cloudflare, Inc.', kind: 'Service tiers', purpose: 'Compte les pages vues et mesure les performances d’affichage (statistiques agrégées). Ne dépose aucun cookie et ne crée pas d’empreinte de votre navigateur.', duration: 'Aucun stockage sur votre appareil' },
    ],
  },
]

/** Brainet ne dépose aucun cookie publicitaire et ne vend pas vos données. */
export const NO_ADS_NOTE = 'Brainet ne dépose aucun cookie publicitaire, ne vend pas vos données et ne les partage pas avec des régies.'

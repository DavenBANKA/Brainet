/** Données de démonstration du Parrainage (W-108 → W-110), reprises du Figma. */
export type ReferralView = 'invite' | 'referrals' | 'rewards'

export const referralTitles: Record<ReferralView, string> = { invite: 'Parrainage', referrals: 'Vos filleuls', rewards: 'Vos remises' }

export const referralAside: Record<ReferralView, string> = {
  invite: 'Une remise de 10 % par filleul validé. Une seule remise par paiement : les remises ne sont pas cumulables.',
  referrals: 'Un filleul est validé après vérification de son e-mail et complétion de son profil. Son adresse e-mail n’est jamais affichée ici.',
  rewards: 'Les remises sont réservées aux paiements du badge Brainet. Leur date d’expiration est celle indiquée par le service.',
}

export const howItWorks = ['Votre proche utilise votre code ou votre lien', 'Il vérifie son e-mail et complète son profil', 'Sa validation vous donne une remise de 10 %']

export const referralTabs = ['Tous', 'En attente', 'Validés']
export const rewardTabs = ['Disponibles', 'Réservées', 'Utilisées', 'Expirées']

export type Referral = { name: string; handle: string; sub: string; status: string }
export const referrals: Referral[] = [
  { name: 'Nora Legrand', handle: '@nora.ocean', sub: 'Remise de 10 % générée', status: 'Validé' },
  { name: 'Ilyes Benali', handle: '@ilyes.b', sub: 'E-mail à vérifier', status: 'En attente' },
  { name: 'Lou Martin', handle: '@lou.m', sub: 'Profil à compléter', status: 'En attente' },
  { name: 'Mina Okafor', handle: '@mina.o', sub: 'Les informations sont en cours de vérification', status: 'Validation en cours' },
  { name: 'Alex Moreau', handle: '@alex.m', sub: 'Les conditions de validation ne sont pas réunies', status: 'Non admissible' },
]

export type Reward = { title: string; status: string; dates: string; action?: string }
export const rewards: Reward[] = [
  { title: '10 % sur le badge Brainet', status: 'Disponible · Filleul validé', dates: 'Obtenue le [DATE_OBTENTION] · Expire le [DATE_EXPIRATION]', action: 'Utiliser cette remise' },
  { title: '10 % sur le badge Brainet', status: 'Disponible · Filleul validé', dates: 'Obtenue le [DATE_OBTENTION] · Expire le [DATE_EXPIRATION]', action: 'Utiliser cette remise' },
]

/** Bloc d’état du Parrainage : titre 24 · texte 15 ; `extra` = lignes 14 en couleur principale ; `retry` = « Réessayer » texte seul ; `actions` = boutons contour pleine largeur. */
export type RefBlock = { t: string; d: string; extra?: string[]; error?: boolean; bar?: boolean; retry?: boolean; actions?: string[] }
/** `only` : le bloc remplace le corps ; `tab` : onglet actif ; `reward` : statut et action des remises. */
export type RefState = { b: RefBlock; only?: boolean; tab?: number; reward?: { status: string; action?: string } }

const loading: RefState = { b: { t: 'Chargement du parrainage…', d: 'Les codes, filleuls et remises restent conservés.', bar: true }, only: true }
const error: RefState = { b: { t: 'Cette vue n’a pas pu être chargée', d: 'Les remises ne changent pas de statut sans confirmation.', error: true, retry: true } }
const empty = (t: string): RefState => ({ b: { t, d: 'Aucun avantage n’est promis au filleul.' }, only: true })
const info = (t: string, d: string, extra: Partial<RefState> = {}): RefState => ({ b: { t, d }, ...extra })

export const refStates: Record<ReferralView, Record<string, RefState>> = {
  invite: {
    chargement: loading,
    vide: empty('Votre code n’est pas encore disponible'),
    erreur: error,
    'code-disponible': info('Votre code personnel', 'Un code et un lien uniques, réservés à votre compte.'),
    'code-copie': info('Code copié', 'Vous pouvez transmettre votre code personnel.'),
    'lien-copie': info('Lien copié', 'Le lien contient votre code unique.'),
    partage: { b: { t: 'Partager l’invitation', d: 'Dans Brainet · Partage du navigateur. QR uniquement si disponible.', actions: ['Partager dans Brainet', 'Partager avec le navigateur', 'Copier le lien'] }, only: true },
  },
  referrals: {
    chargement: loading,
    vide: empty('Aucun filleul'),
    erreur: error,
    liste: info('Tous vos filleuls', 'Aucun e-mail complet de filleul n’est affiché.'),
    'en-attente': info('Filleuls en attente', 'E-mail à vérifier · Profil à compléter · Validation en cours', { tab: 1 }),
    valides: info('Filleuls validés', 'Remise de 10 % générée pour chaque filleul validé.', { tab: 2 }),
    'e-mail-a-verifier': info('E-mail à vérifier', 'Le filleul doit confirmer son adresse pour poursuivre la validation.'),
    'profil-a-completer': info('Profil à compléter', 'Le profil doit être complété avant validation.'),
    'validation-en-cours': info('Validation en cours', 'La remise n’est pas encore attribuée.'),
    'non-admissible': info('Validation non admissible', 'Les critères officiels de validation ne sont pas remplis.'),
    pagination: info('Charger davantage', 'Votre filtre et votre position restent conservés.'),
  },
  rewards: {
    chargement: loading,
    vide: empty('Aucune remise'),
    erreur: error,
    disponibles: info('Remises disponibles', 'Une seule remise de 10 % peut être appliquée à un paiement.'),
    reservees: { b: { t: 'Remises réservées', d: 'Une remise réservée n’est pas utilisée.', extra: ['Paiement concerné · [RÉFÉRENCE_OFFICIELLE]'] }, tab: 1, reward: { status: 'Réservée · Filleul validé', action: 'Reprendre le paiement' } },
    utilisees: { b: { t: 'Remises utilisées', d: 'La remise devient utilisée uniquement après paiement confirmé.', extra: ['Date · [DATE_OFFICIELLE]', 'Montant économisé · [ÉCONOMIE_OFFICIELLE]', 'Référence · [RÉFÉRENCE_OFFICIELLE]'] }, tab: 2, reward: { status: 'Utilisée · Filleul validé' } },
    expirees: info('Remises expirées', 'Une remise expirée ne peut plus être sélectionnée.', { tab: 3, reward: { status: 'Expirée · Filleul validé' } }),
    'expiration-proche': info('Une remise expire bientôt', 'Consultez la date officielle d’expiration ; aucune durée inventée.'),
    'aucune-remise': { b: { t: 'Aucune remise disponible', d: 'Une remise de 10 % sera créée après validation d’un filleul.' }, only: true },
  },
}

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

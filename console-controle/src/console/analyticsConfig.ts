/** Les 15 analyses (A053–A067) : libellés, chiffres et séries tels que dans le Figma. */
export type Kpi = { key: string; label: string; format?: 'n' | 'percent' | 'signed' | 'hours' | 'decimal'; tone?: 'auto' }
export type Serie = { key: string; label: string; kind: 'line' | 'dashed' | 'bars' | 'area'; color: string; axis?: 'left' | 'right' }
export type Domain = { slug: string; label: string; icon: string; kpis?: Kpi[]; series?: Serie[]; axes?: [string, string?] }

const W = '#ffffff', BLUE = '#8cb9ea', VIOLET = '#b6a1db', GOLD = '#d8bd85'

export const DOMAINS: Domain[] = [
  { slug: 'global', label: 'Vue globale', icon: 'an-global', axes: ['Membres', 'Présents / comptes par jour'],
    kpis: [{ key: 'membersTotal', label: 'Membres' }, { key: 'present', label: 'Présents' }, { key: 'newToday', label: 'Nouveaux comptes / jour' }, { key: 'dailyAverage', label: 'Moyenne sur 30 jours' }],
    series: [{ key: 'members', label: 'Total des membres', kind: 'line', color: W }, { key: 'present', label: 'Présents', kind: 'dashed', color: BLUE, axis: 'right' }, { key: 'newAccounts', label: 'Nouveaux comptes / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'returning', label: 'Moyenne 30 jours', kind: 'area', color: GOLD, axis: 'right' }] },
  { slug: 'growth', label: 'Croissance', icon: 'an-growth', axes: ['Membres', 'Créations de comptes / jour'],
    kpis: [{ key: 'membersTotal', label: 'Total des membres' }, { key: 'newAccounts', label: 'Nouveaux comptes' }, { key: 'growthPercent', label: 'Croissance', format: 'signed', tone: 'auto' }, { key: 'versusPreviousPercent', label: 'Créations vs période précédente', format: 'signed', tone: 'auto' }],
    series: [{ key: 'members', label: 'Total des membres', kind: 'line', color: W }, { key: 'newAccounts', label: 'Nouveaux comptes / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'previousNewAccounts', label: 'Créations — période précédente', kind: 'dashed', color: BLUE, axis: 'right' }] },
  { slug: 'users', label: 'Utilisateurs', icon: 'an-users', axes: ['Membres', 'Activité / jour'],
    kpis: [{ key: 'membersTotal', label: 'Inscrits' }, { key: 'present', label: 'Présents' }, { key: 'newAccounts', label: 'Nouveaux' }, { key: 'returning', label: 'Revenus' }],
    series: [{ key: 'members', label: 'Inscrits', kind: 'line', color: W }, { key: 'present', label: 'Présents', kind: 'dashed', color: BLUE, axis: 'right' }, { key: 'newAccounts', label: 'Nouveaux', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'returning', label: 'Revenus', kind: 'area', color: GOLD, axis: 'right' }] },
  { slug: 'engagement', label: 'Engagement', icon: 'an-engagement', axes: ['Interactions cumulées'],
    kpis: [{ key: 'likes', label: 'J’aime' }, { key: 'comments', label: 'Commentaires' }, { key: 'reposts', label: 'Republis' }, { key: 'shares', label: 'Partages' }, { key: 'favorites', label: 'Enregistrements dans favoris' }, { key: 'engagementRate', label: 'Taux d’engagement agrégé', format: 'percent' }],
    series: [{ key: 'likes', label: 'J’aime', kind: 'line', color: W }, { key: 'comments', label: 'Commentaires', kind: 'dashed', color: BLUE }, { key: 'reposts', label: 'Republis', kind: 'bars', color: VIOLET }] },
  { slug: 'retention', label: 'Rétention', icon: 'an-retention' },
  { slug: 'publications', label: 'Publications', icon: 'an-publications', axes: ['Publications / jour'],
    kpis: [{ key: 'created', label: 'Publications créées' }, { key: 'deleted', label: 'Publications supprimées' }, { key: 'photos', label: 'Photos' }, { key: 'videos', label: 'Vidéos' }, { key: 'texts', label: 'Textes' }],
    series: [{ key: 'photos', label: 'Photos', kind: 'bars', color: VIOLET }, { key: 'videos', label: 'Vidéos', kind: 'bars', color: BLUE }, { key: 'texts', label: 'Textes', kind: 'bars', color: GOLD }, { key: 'total', label: 'Total', kind: 'line', color: W }] },
  { slug: 'reels-moments', label: 'Reels et Moments', icon: 'an-reels' },
  { slug: 'combined', label: 'Combinés', icon: 'an-combined' },
  { slug: 'messaging', label: 'Messagerie', icon: 'an-messaging', axes: ['Messages envoyés', 'Conversations créées'],
    kpis: [{ key: 'conversations', label: 'Conversations créées' }, { key: 'messages', label: 'Messages envoyés' }, { key: 'activeGroups', label: 'Groupes actifs' }, { key: 'failureRate', label: 'Taux d’échec', format: 'percent' }, { key: 'media', label: 'Médias envoyés' }],
    series: [{ key: 'messages', label: 'Messages envoyés', kind: 'line', color: W }, { key: 'conversations', label: 'Conversations créées', kind: 'bars', color: VIOLET, axis: 'right' }] },
  { slug: 'private-groups', label: 'Groupes privés', icon: 'an-groups', axes: ['Activité / jour'],
    kpis: [{ key: 'created', label: 'Groupes créés' }, { key: 'posts', label: 'Activité' }, { key: 'averageMembers', label: 'Membres moyens', format: 'decimal' }, { key: 'newMembers', label: 'Messages agrégés' }, { key: 'deleted', label: 'Groupes supprimés' }],
    series: [{ key: 'posts', label: 'Activité', kind: 'line', color: W }, { key: 'members', label: 'Nouveaux membres', kind: 'dashed', color: BLUE }, { key: 'created', label: 'Groupes créés', kind: 'bars', color: VIOLET }] },
  { slug: 'communities', label: 'Communautés', icon: 'an-communities', axes: ['Activité / jour'],
    kpis: [{ key: 'created', label: 'Communautés créées' }, { key: 'total', label: 'Communautés publiques' }, { key: 'newMembers', label: 'Nouveaux membres' }, { key: 'posts', label: 'Publications' }, { key: 'deleted', label: 'Communautés supprimées' }],
    series: [{ key: 'posts', label: 'Publications', kind: 'line', color: W }, { key: 'members', label: 'Nouveaux membres', kind: 'dashed', color: BLUE }, { key: 'created', label: 'Communautés créées', kind: 'bars', color: VIOLET }] },
  { slug: 'paid-badge', label: 'Badge payant', icon: 'an-badge', axes: ['Abonnements / jour'],
    kpis: [{ key: 'started', label: 'Nouveaux abonnements' }, { key: 'active', label: 'Abonnements actifs' }, { key: 'renewals', label: 'Renouvellements' }, { key: 'cancellations', label: 'Résiliations' }, { key: 'paymentsSucceeded', label: 'Paiements réussis' }, { key: 'paymentsFailed', label: 'Paiements échoués' }],
    series: [{ key: 'started', label: 'Nouveaux abonnements', kind: 'line', color: W }, { key: 'cancellations', label: 'Résiliations', kind: 'bars', color: VIOLET }] },
  { slug: 'referrals', label: 'Parrainage', icon: 'an-referrals', axes: ['Parrainages / jour'],
    kpis: [{ key: 'invitations', label: 'Invitations' }, { key: 'pending', label: 'Filleuls en attente' }, { key: 'validated', label: 'Filleuls validés' }, { key: 'rewardsUsed', label: 'Remises utilisées' }, { key: 'conversionPercent', label: 'Taux de conversion', format: 'percent' }],
    series: [{ key: 'invitations', label: 'Invitations', kind: 'line', color: W }, { key: 'validated', label: 'Filleuls validés', kind: 'dashed', color: BLUE }, { key: 'rewardsUsed', label: 'Remises utilisées', kind: 'bars', color: VIOLET }] },
  { slug: 'reports', label: 'Signalements', icon: 'an-reports', axes: ['Signalements / jour'],
    kpis: [{ key: 'received', label: 'Signalements reçus' }, { key: 'pending', label: 'En attente' }, { key: 'processed', label: 'Traités' }, { key: 'rejected', label: 'Rejetés' }, { key: 'averageDelayHours', label: 'Délai moyen', format: 'hours' }],
    series: [{ key: 'received', label: 'Reçus', kind: 'line', color: W }, { key: 'processed', label: 'Traités', kind: 'bars', color: VIOLET }, { key: 'previousReceived', label: 'Reçus — période précédente', kind: 'dashed', color: BLUE }] },
  { slug: 'performance', label: 'Performance technique', icon: 'an-performance' },
]

export const PERIOD_OPTIONS = [['24h', '24 h'], ['7d', '7 jours'], ['30d', '30 jours'], ['3m', '3 mois'], ['1y', '1 an']] as const
export type Period = (typeof PERIOD_OPTIONS)[number][0]

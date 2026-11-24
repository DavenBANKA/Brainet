/** Les 15 analyses (A053–A067) : libellés, chiffres et séries tels que dans le Figma. */
export type Kpi = { key: string; label: string; format?: 'n' | 'percent' | 'signed' | 'hours' | 'decimal' | 'compact'; tone?: 'auto' }
/**
 * Série d’un graphique, telle que dessinée dans la maquette :
 * line = trait blanc + cercle, dashed = pointillés 2/6 + losange, dashed2 = tirets 7/5 + carré, bars = barres 3 px + carré, area = aire + croix.
 * Les transformations ne créent aucune valeur : cumul, moyenne glissante sur 30 jours ou rapport de deux séries réelles.
 */
export type Serie = {
  key: string; label: string; kind: 'line' | 'dashed' | 'dashed2' | 'bars' | 'area'; color: string; axis?: 'left' | 'right'
  cumulative?: boolean; meanOf?: string; ratioOf?: [string, string]; strong?: boolean; solid?: boolean; panel?: 'sub'
}
export type Domain = { slug: string; label: string; title?: string; icon: string; hidden?: boolean; kpis?: Kpi[]; tight?: boolean; series?: Serie[]; axes?: [string, string?]; sub?: string; note?: string; staticTip?: boolean }

const W = '#ffffff', BLUE = '#8cb9ea', VIOLET = '#b6a1db', GOLD = '#d8bd85', RED = '#ff9b9b'

export const DOMAINS: Domain[] = [
  { slug: 'global', label: 'Vue globale', icon: 'an-global', staticTip: true, // A053 : info-bulle statique sur la dernière date
    axes: ['Membres', 'Présents / comptes par jour'],
    kpis: [{ key: 'membersTotal', label: 'Membres' }, { key: 'present', label: 'Présents' }, { key: 'newToday', label: 'Nouveaux comptes / jour' }, { key: 'dailyAverage', label: 'Moyenne sur 30 jours' }],
    series: [{ key: 'members', label: 'Total des membres', kind: 'line', color: W }, { key: 'present', label: 'Présents', kind: 'dashed', color: BLUE, axis: 'right' }, { key: 'newAccounts', label: 'Nouveaux comptes / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'avg30', label: 'Moyenne sur 30 jours', kind: 'area', color: GOLD, axis: 'right', meanOf: 'newAccounts' }] },
  { slug: 'growth', title: 'Analyse de la croissance', label: 'Croissance', icon: 'an-growth', axes: ['Membres', 'Créations de comptes / jour'],
    kpis: [{ key: 'membersTotal', label: 'Total des membres' }, { key: 'newAccounts', label: 'Nouveaux comptes' }, { key: 'growthPercent', label: 'Croissance', format: 'signed', tone: 'auto' }, { key: 'versusPreviousPercent', label: 'Créations vs période précédente', format: 'signed', tone: 'auto' }],
    series: [{ key: 'members', label: 'Total des membres', kind: 'line', color: W }, { key: 'newAccounts', label: 'Nouveaux comptes / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'previousNewAccounts', label: 'Créations — période précédente', kind: 'dashed', color: BLUE, axis: 'right' }] },
  { slug: 'users', title: 'Analyse des utilisateurs', label: 'Utilisateurs', icon: 'an-users', axes: ['Inscrits', 'Présents / nouveaux / revenus'],
    kpis: [{ key: 'membersTotal', label: 'Inscrits' }, { key: 'present', label: 'Présents' }, { key: 'newAccounts', label: 'Nouveaux' }, { key: 'returning', label: 'Revenus' }],
    series: [{ key: 'members', label: 'Inscrits', kind: 'line', color: W }, { key: 'present', label: 'Présents', kind: 'dashed', color: BLUE, axis: 'right' }, { key: 'newAccounts', label: 'Nouveaux', kind: 'dashed2', color: VIOLET, axis: 'right' }, { key: 'returning', label: 'Revenus', kind: 'area', strong: true, color: GOLD, axis: 'right' }] },
  { slug: 'engagement', title: 'Analyse de l’engagement', label: 'Engagement', icon: 'an-engagement', tight: false, axes: ['Interactions cumulées'],
    kpis: [{ key: 'likes', label: 'J’aime' }, { key: 'comments', label: 'Commentaires' }, { key: 'reposts', label: 'Republis' }, { key: 'shares', label: 'Partages' }, { key: 'favorites', label: 'Enregistrements dans favoris' }, { key: 'engagementRate', label: 'Taux d’engagement agrégé', format: 'percent' }],
    series: [{ key: 'likes', label: 'J’aime', kind: 'line', color: W, cumulative: true }, { key: 'comments', label: 'Commentaires', kind: 'dashed', color: BLUE, cumulative: true }, { key: 'reposts', label: 'Republis', kind: 'dashed2', color: VIOLET, cumulative: true }, { key: 'shares', label: 'Partages', kind: 'area', solid: true, color: GOLD, cumulative: true }, { key: 'favorites', label: 'Favoris', kind: 'dashed2', color: W, cumulative: true }] },
  { slug: 'retention', title: 'Analyse de la rétention', label: 'Rétention', icon: 'an-retention', axes: ['Membres actifs / jour'], note: 'Cohorte : comptes créés pendant la période précédente ; retenus = actifs pendant la période.',
    kpis: [{ key: 'cohort', label: 'Cohorte' }, { key: 'retained', label: 'Retenus' }, { key: 'retentionPercent', label: 'Taux de rétention', format: 'percent' }, { key: 'activeMembers', label: 'Membres actifs' }, { key: 'active7', label: 'Actifs sur 7 jours' }],
    series: [{ key: 'activeMembers', label: 'Membres actifs / jour', kind: 'line', color: W }, { key: 'avg', label: 'Moyenne sur 30 jours', kind: 'area', color: GOLD, meanOf: 'activeMembers' }] },
  { slug: 'publications', title: 'Analyse des publications', label: 'Publications', icon: 'an-publications', tight: true, axes: ['Publications cumulées', 'Créations par type / jour'],
    kpis: [{ key: 'created', label: 'Publications créées' }, { key: 'deleted', label: 'Publications supprimées' }, { key: 'photos', label: 'Photos' }, { key: 'videos', label: 'Vidéos' }, { key: 'texts', label: 'Textes' }],
    series: [{ key: 'total', label: 'Total créé', kind: 'line', color: W, cumulative: true }, { key: 'photos', label: 'Photos / jour', kind: 'bars', color: BLUE, axis: 'right' }, { key: 'videos', label: 'Vidéos / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'texts', label: 'Textes / jour', kind: 'bars', color: GOLD, axis: 'right' }] },
  { slug: 'reels-moments', title: 'Analyse des Reels et Moments', label: 'Reels et Moments', icon: 'an-reels', tight: true, axes: ['Créations cumulées', 'Créations / jour'],
    kpis: [{ key: 'reels', label: 'Reels publiés' }, { key: 'moments', label: 'Moments publiés' }, { key: 'reelViews', label: 'Vues des Reels', format: 'compact' }, { key: 'reelLikes', label: 'J’aime sur les Reels' }, { key: 'momentReplies', label: 'Réponses aux Moments' }, { key: 'creators', label: 'Créateurs' }],
    series: [{ key: 'reels', label: 'Reels cumulés', kind: 'line', color: W, cumulative: true }, { key: 'moments', label: 'Moments cumulés', kind: 'dashed', color: BLUE, cumulative: true }, { key: 'reelsDay', label: 'Reels / jour', kind: 'bars', color: VIOLET, axis: 'right' }] },
  { slug: 'combined', title: 'Analyse des Combinés', label: 'Combinés', icon: 'an-combined', tight: true, axes: ['Combinés cumulés', 'Créations / jour'],
    kpis: [{ key: 'created', label: 'Combinés créés' }, { key: 'total', label: 'Combinés en ligne' }, { key: 'averageParts', label: 'Parties moyennes', format: 'decimal' }, { key: 'views', label: 'Vues', format: 'compact' }, { key: 'likes', label: 'J’aime' }, { key: 'comments', label: 'Commentaires' }],
    series: [{ key: 'created', label: 'Combinés cumulés', kind: 'line', color: W, cumulative: true }, { key: 'createdDay', label: 'Créations / jour', kind: 'bars', color: VIOLET, axis: 'right' }] },
  { slug: 'messaging', title: 'Analyse de la messagerie', label: 'Messagerie', icon: 'an-messaging', axes: ['Messages cumulés', 'Conversations / jour'], sub: 'Échecs (%)',
    kpis: [{ key: 'conversations', label: 'Conversations créées' }, { key: 'messages', label: 'Messages envoyés', format: 'compact' }, { key: 'activeGroups', label: 'Groupes actifs' }, { key: 'failureRate', label: 'Taux d’échec', format: 'percent' }, { key: 'media', label: 'Médias envoyés' }],
    series: [{ key: 'messages', label: 'Messages envoyés', kind: 'line', color: W, cumulative: true }, { key: 'conversations', label: 'Conversations / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'failures', label: 'Échecs (%)', kind: 'dashed', color: RED, panel: 'sub' }] },
  { slug: 'private-groups', title: 'Analyse des groupes privés', label: 'Groupes privés', icon: 'an-groups', tight: true, axes: ['Groupes · volumes cumulés'], sub: 'Taille moyenne (membres)',
    kpis: [{ key: 'created', label: 'Groupes créés' }, { key: 'posts', label: 'Activité sur la période' }, { key: 'averageMembers', label: 'Membres moyens', format: 'decimal' }, { key: 'messages', label: 'Messages agrégés', format: 'compact' }, { key: 'deleted', label: 'Groupes supprimés' }],
    series: [{ key: 'posts', label: 'Activité sur la période', kind: 'line', color: W, cumulative: true }, { key: 'created', label: 'Créations', kind: 'dashed', color: BLUE, cumulative: true }, { key: 'deleted', label: 'Suppressions', kind: 'bars', color: VIOLET }, { key: 'averageMembers', label: 'Membres moyens', kind: 'area', strong: true, color: GOLD, panel: 'sub' }] },
  { slug: 'communities', title: 'Analyse des communautés', label: 'Communautés', icon: 'an-communities', tight: true, axes: ['Communautés publiques', 'Adhésions / publications cumulées'],
    kpis: [{ key: 'created', label: 'Communautés créées' }, { key: 'total', label: 'Communautés publiques' }, { key: 'newMembers', label: 'Nouveaux membres' }, { key: 'posts', label: 'Publications' }, { key: 'deleted', label: 'Communautés supprimées' }],
    series: [{ key: 'created', label: 'Croissance des communautés', kind: 'line', color: W, cumulative: true }, { key: 'members', label: 'Adhésions', kind: 'dashed', color: BLUE, axis: 'right', cumulative: true }, { key: 'posts', label: 'Publications', kind: 'bars', color: VIOLET, axis: 'right', cumulative: true }] },
  { slug: 'paid-badge', title: 'Analyse du badge payant', label: 'Badge payant', icon: 'an-badge', axes: ['Abonnements en cours', 'Renouvellements / résiliations par jour'], sub: 'Paiements réussis (%)',
    kpis: [{ key: 'started', label: 'Abonnements commencés' }, { key: 'active', label: 'Abonnements en cours' }, { key: 'renewals', label: 'Renouvellements' }, { key: 'cancellations', label: 'Résiliations' }, { key: 'paymentsSucceeded', label: 'Paiements réussis' }, { key: 'paymentsFailed', label: 'Paiements échoués' }],
    series: [{ key: 'active', label: 'Abonnements en cours', kind: 'line', color: W }, { key: 'renewals', label: 'Renouvellements / jour', kind: 'bars', color: VIOLET, axis: 'right' }, { key: 'cancellations', label: 'Résiliations / jour', kind: 'bars', color: GOLD, axis: 'right' }, { key: 'paymentSuccessRate', label: 'Paiements réussis (%)', kind: 'dashed', color: BLUE, panel: 'sub' }] },
  { slug: 'referrals', title: 'Analyse du parrainage', label: 'Parrainage', icon: 'an-referrals', axes: ['Volumes cumulés', 'Taux de conversion (%)'], note: 'Remise de 10 %, non cumulable',
    kpis: [{ key: 'invitations', label: 'Invitations' }, { key: 'pending', label: 'Filleuls en attente' }, { key: 'validated', label: 'Filleuls validés' }, { key: 'rewardsUsed', label: 'Remises utilisées' }, { key: 'conversionPercent', label: 'Taux de conversion', format: 'percent' }],
    series: [{ key: 'invitations', label: 'Invitations', kind: 'line', color: W, cumulative: true }, { key: 'validated', label: 'Validations', kind: 'dashed', color: BLUE, cumulative: true }, { key: 'rewardsUsed', label: 'Remises utilisées', kind: 'dashed2', color: VIOLET, cumulative: true }, { key: 'conversion', label: 'Conversion (%)', kind: 'area', solid: true, color: GOLD, axis: 'right', ratioOf: ['validated', 'invitations'] }] },
  { slug: 'reports', title: 'Analyse des signalements', label: 'Signalements', icon: 'an-reports', axes: ['Signalements cumulés', 'Délai (h)'],
    kpis: [{ key: 'received', label: 'Signalements reçus' }, { key: 'pending', label: 'En attente' }, { key: 'processed', label: 'Traités' }, { key: 'rejected', label: 'Rejetés' }, { key: 'averageDelayHours', label: 'Délai moyen', format: 'hours' }],
    series: [{ key: 'received', label: 'Reçus', kind: 'line', color: W, cumulative: true }, { key: 'processed', label: 'Traités', kind: 'dashed2', color: VIOLET, cumulative: true }, { key: 'previousReceived', label: 'Reçus — période précédente', kind: 'dashed', color: BLUE, cumulative: true }, { key: 'delayHours', label: 'Délai moyen (h)', kind: 'area', solid: true, color: GOLD, axis: 'right' }] },
  { slug: 'performance', label: 'Performance technique', title: 'Performance technique', icon: 'an-performance', axes: ['Événements / jour'], note: 'Mesuré sur le journal de sécurité (connexions et authentification).',
    kpis: [{ key: 'events', label: 'Événements enregistrés' }, { key: 'successRate', label: 'Taux de réussite', format: 'percent' }, { key: 'failures', label: 'Échecs' }, { key: 'serverErrors', label: 'Erreurs serveur' }, { key: 'presentNow', label: 'Membres présents' }],
    series: [{ key: 'events', label: 'Événements / jour', kind: 'line', color: W }, { key: 'failures', label: 'Échecs / jour', kind: 'bars', color: GOLD }, { key: 'serverErrors', label: 'Erreurs serveur / jour', kind: 'dashed', color: RED }] }
]

export const PERIOD_OPTIONS = [['24h', '24 h'], ['7d', '7 jours'], ['30d', '30 jours'], ['3m', '3 mois'], ['1y', '1 an']] as const
export type Period = (typeof PERIOD_OPTIONS)[number][0]

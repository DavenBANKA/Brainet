/** Données de démonstration du module Profils & activité (W-088 → W-096), reprises du Figma. */
export const tileImage = '/media/messages/chemin-cotier.webp'
export const rowAvatar = '/media/profile/row-avatar.webp'

export type Tile = { kind: 'photo' | 'carousel' | 'memo' | 'video'; title: string; detail: string; src?: string; duration?: string; excerpt?: string; reading?: string }

const row = (t1: string, t2: string, t3: string): Tile[] => [
  { kind: 'photo', title: t1, detail: 'Camille Laurent' },
  { kind: 'carousel', title: t2, detail: 'Camille Laurent' },
  { kind: 'memo', title: t3, detail: 'Camille Laurent · Mémo' },
]

export const profileTiles: Tile[][] = [row('Arriver avant le bruit', 'Ce que la lumière laisse', 'Prendre le temps de regarder'), row('Les voix du rivage', 'Un matin dehors', 'Ce que je garde')]

export const relations = [
  { name: 'Ama Mensah', handle: '@amam', sub: 'Vous suit' },
  { name: 'Nora Legrand', handle: '@nora.ocean', sub: 'Abonnement mutuel' },
  { name: 'Ilyes Benali', handle: '@ilyes.b', sub: 'Photographe' },
  { name: 'Lou Martin', handle: '@lou.m', sub: 'Vous suit' },
  { name: 'Mina Okafor', handle: '@mina.o', sub: 'Design & récits' },
]

export const activity = [
  { text: 'Ama et 12 autres personnes ont aimé votre publication.', time: 'Il y a 12 min', unread: true, action: 'Voir', width: 120 },
  { text: 'Nora Legrand a commenté : « Cette lumière ! »', time: 'Il y a 28 min', unread: true, action: 'Voir le commentaire', width: 179 },
  { text: 'Lou Martin souhaite vous suivre.', time: 'Il y a 1 h', unread: true, action: 'Accepter', width: 120 },
  { text: 'Mina vous a mentionné dans un Mémo.', time: 'Il y a 2 h', action: 'Ouvrir', width: 120 },
  { text: 'Votre filleul a été validé. Une remise de 10 % est disponible.', time: 'Aujourd’hui', action: 'Voir la remise', width: 141 },
  { text: 'Nouvelle connexion à votre compte.', time: 'Aujourd’hui', action: 'Vérifier', width: 120 },
  { text: 'Ama vous invite à collaborer sur un Combiné.', time: 'Hier', action: 'Voir l’invitation', width: 164 },
]

export const activityTabs = ['Tout', 'Interactions', 'Abonnements', 'Mentions', 'Messages', 'Groupes', 'Communautés', 'Parrainage et badge', 'Sécurité']
export const profileTabs = ['Publications', 'Reels', 'Combinés', 'Identifications']

/** États cœur des écrans W-088 → W-096 (`?etat=`). */
export const profileStates = ['chargement', 'vide', 'erreur'] as const

/** Titres des Combinés (W-090 G03). */
export const combineTitles = [['Ce que la côte nous raconte', 'Le temps des rencontres', 'Prendre le temps de regarder'], ['Les voix du rivage', 'Un matin dehors', 'Ce que je garde']]

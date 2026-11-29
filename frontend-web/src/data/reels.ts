import { people, type Person } from './people'

/** Données de démonstration des Reels (W-032 → W-036), en attendant l’API. */
export type Reel = {
  id: string
  author: Person
  title: string
  /** Légende tronquée (3 lignes) puis complète. */
  excerpt: string
  caption: string
  sound: string
  publishedAt: string
  /** Base du fichier : -295 / -331 / -439.png selon la hauteur du lecteur. */
  cover: string
  coverAlt: string
  counts: { likes: number; comments: number; reposts: number; shares: number }
  /** Membre du badge Yann. */
  badge: boolean
}

export const reelTabs = ['Pour vous', 'Abonnements', 'Live'] as const
export type ReelTab = (typeof reelTabs)[number]

export const currentReel: Reel = {
  id: 'cape-coast-matin',
  author: people.ama,
  title: 'Cape Coast, un matin calme.',
  excerpt: 'Il y a des endroits qui nous apprennent à ralentir. Ce matin, j’ai laissé la ville derrière moi…',
  caption:
    'Il y a des endroits qui nous apprennent à ralentir. Ce matin, j’ai laissé la ville derrière moi pour marcher jusqu’à l’océan, entre les maisons de terre et les palmiers.',
  sound: 'Son original · Ama Mensah',
  publishedAt: 'Publié il y a 12 min',
  cover: '/media/reels/cape-coast-reel',
  coverAlt: 'Une femme marche sur un chemin de sable entre des maisons de terre, vers l’océan, à Cape Coast.',
  counts: { likes: 128, comments: 18, reposts: 12, shares: 24 },
  badge: true,
}

/** photo : portrait propre aux frames Reels (le Figma y utilise d’autres photos des mêmes membres). */
export type ReelComment = { id: string; author: Person; text: string; meta: string; likes: number; verified?: boolean; photo?: string }

export const reelComments: ReelComment[] = [
  { id: 'c1', author: people.lea, photo: '/media/reels/lea-36.webp', text: 'Cette lumière est incroyable. Merci pour ce regard.', meta: 'Il y a 12 min', likes: 4, verified: true },
  { id: 'c2', author: people.malik, photo: '/media/reels/malik-36.webp', text: 'On entend presque la mer. Où as-tu filmé ce matin ?', meta: 'Il y a 12 min', likes: 4 },
  { id: 'c3', author: people.sofia, photo: '/media/reels/sofia-36.webp', text: 'Ces couleurs du ciel. Une vraie respiration.', meta: 'Il y a 12 min', likes: 4 },
]

export const reelReplies: ReelComment[] = [
  { id: 'r1', author: people.ama, text: 'Merci Sofia ! C’était juste avant 7 h.', meta: 'Il y a 8 min', likes: 2, verified: true },
  { id: 'r2', author: people.lea, text: 'On y retourne ensemble ?', meta: 'Il y a 5 min', likes: 1 },
]

export type ShareRecipient = { id: string; name: string; meta: string; photo: string }

export const shareRecipients: ShareRecipient[] = [
  { id: 'lea', name: 'Léa Martin', meta: 'Conversation privée', photo: '/media/reels/lea-36.webp' },
  { id: 'malik', name: 'Malik Diallo', meta: 'Conversation privée', photo: '/media/reels/malik-36.webp' },
  { id: 'atelier', name: 'Atelier photo · groupe privé', meta: 'Conversation privée', photo: '/media/reels/atelier-36.webp' },
]

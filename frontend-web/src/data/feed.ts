import { people, type Person } from './people'

export type Moment = {
  person: Person
  label: string
  /** Moment non vu : double contour blanc ; vu : contour 18 %. */
  unseen: boolean
  own?: boolean
  active?: boolean
  /** Aperçu du dernier Moment (image ou vidéo) affiché à la place de la photo de profil. */
  thumb?: { src: string; video?: boolean }
}

export type PostMedia = {
  src: string
  alt: string
  /** Aperçu flou NTN, affiché pendant le chargement. */
  blurhash?: string
}

export type Post = {
  id: string
  author: Person
  meta: string
  text?: string
  quote?: string
  excerpt?: string
  /** Texte tronqué : bouton « plus » 72 × 44 (W-015). */
  expandable?: boolean
  media?: PostMedia
  likedBy: string
  caption: string
  topComments: { author: string; text: string }[]
  commentCount: number
  date: string
}

export const moments: Moment[] = [
  { person: people.camille, label: 'Votre Moment', unseen: true, own: true },
  { person: people.ama, label: 'Ama', unseen: true, active: true },
  { person: people.lea, label: 'Léa', unseen: true },
  { person: people.malik, label: 'Malik', unseen: true },
  { person: people.sofia, label: 'Sofia', unseen: true },
  { person: people.noah, label: 'Noah', unseen: false },
  { person: people.ines, label: 'Inès', unseen: false },
]

export const feedTabs = ['Pour vous', 'Abonnements', 'Combinés'] as const
export type FeedTab = (typeof feedTabs)[number]

const sharedEngagement = {
  likedBy: 'Aimé par Léa Martin et 127 autres personnes',
  caption: 'Cape Coast, Ghana · Les couleurs d’un matin calme. #RegardsDuMonde',
  topComments: [
    { author: 'Léa Martin', text: 'Cette lumière est incroyable.' },
    { author: 'Malik Diallo', text: 'On entend presque la mer.' },
  ],
  commentCount: 18,
  date: '5 octobre 2026',
}

export const feedPosts: Post[] = [
  {
    id: 'post-cape-coast',
    author: people.ama,
    meta: '@amam · il y a 24 min',
    text: 'Il y a des endroits qui nous apprennent à ralentir. Ce matin, j’ai laissé la ville derrière moi pour écouter la côte.',
    media: { src: '/media/photos/cape-coast-feed.webp', alt: 'Pirogues colorées sur la plage de Cape Coast au lever du jour' },
    ...sharedEngagement,
  },
  {
    id: 'post-regarder-autrement',
    author: people.lea,
    meta: '@lea.m · il y a 1 h',
    text: 'Les petites choses qui nous inspirent aujourd’hui. Et vous ?',
    quote: '« Regarder autrement, c’est parfois simplement prendre le temps de rester. »',
    excerpt: 'Une rencontre au bord de l’eau, un carnet ouvert, et une idée… plus',
    ...sharedEngagement,
  },
]

/** W-015 — lecture du fil : publication texte tronquée avec « plus ». */
export const readingPosts: Post[] = [{ ...feedPosts[1], expandable: true }]

export const viewerMedia = {
  src: '/media/photos/cape-coast-full.webp',
  alt: 'Pirogues et village côtier à Cape Coast',
  caption: 'Cape Coast, Ghana · Photo par Ama Mensah',
  position: '1 / 4',
}

export const suggestedAccounts = [
  { person: people.lea, subtitle: 'Écriture & idées' },
  { person: people.malik, subtitle: 'Photographie' },
  { person: people.sofia, subtitle: 'Art & design' },
]

export const combinedHighlight = {
  cover: '/media/photos/carnets-littoral-cover.webp',
  title: 'Carnets du littoral',
  meta: 'Par Ama Mensah · 3 parties · Post / Mémo / Post',
}

export const recommendedCommunities = [
  { name: 'Regards du monde', meta: 'Photographie · 2,4 k membres' },
  { name: 'Écriture & idées', meta: 'Création · 860 membres' },
]

export type Comment = { id: string; author: Person; text: string; meta: string; reply?: boolean; likes?: number; liked?: boolean; at?: string; postId?: string }

/** W-017 — Discussion d’une publication. */
export const postComments: Comment[] = [
  { id: 'c1', author: people.lea, text: 'Cette lumière est incroyable. Merci pour ce regard.', meta: 'Il y a 12 min    J’aime 4    Répondre' },
  { id: 'c2', author: people.malik, text: 'On entend presque la mer. C’est où exactement ?', meta: 'Il y a 12 min    J’aime 4    Répondre' },
  { id: 'c3', author: people.ama, text: 'À Cape Coast, tout près du port. ✨', meta: 'Il y a 12 min    J’aime 4    Répondre', reply: true },
  { id: 'c4', author: people.sofia, text: 'Un magnifique début de journée.', meta: 'Il y a 12 min    J’aime 4    Répondre' },
]

export const detailPost: Post = {
  ...feedPosts[0],
  media: { src: '/media/photos/cape-coast-detail.webp', alt: 'Pirogues alignées sur la plage de Cape Coast' },
  topComments: [],
}

export const detailFooter = 'Avec Léa Martin · Cape Coast, Ghana · Abonnement payant'

const commentMeta = 'Il y a 12 min    J’aime 4    Répondre'

/** W-018 — panneau des commentaires. */
export const sheetComments: Comment[] = [
  { id: 's1', author: people.lea, text: 'Cette lumière est incroyable. Merci pour ce regard.', meta: commentMeta },
  { id: 's2', author: people.malik, text: 'On entend presque la mer. Où as-tu pris cette photo ?', meta: commentMeta },
  { id: 's3', author: people.sofia, text: 'Cette couleur du ciel. Une vraie respiration.', meta: commentMeta },
]

/** W-019 — réponses ouvertes sous le commentaire de Malik. */
export const threadParent: Comment = sheetComments[1]
export const threadReplies: Comment[] = [
  { id: 'r1', author: people.ama, text: 'À Cape Coast, tout près du port. Il faut y aller tôt !', meta: commentMeta, reply: true },
  { id: 'r2', author: people.lea, text: 'Je note l’adresse pour mon prochain voyage.', meta: commentMeta, reply: true },
  { id: 'r3', author: people.sofia, text: 'La côte est magnifique à cette heure.', meta: commentMeta, reply: true },
]

/** W-020 — partage. */
export const shareRecipients = [
  { id: 'lea', avatar: people.lea, name: 'Léa Martin', sub: '@lea.m · Conversation privée' },
  { id: 'malik', avatar: people.malik, name: 'Malik Diallo', sub: '@malik.d · Photographie' },
  { id: 'ghana', avatar: people['voyage-ghana'], name: 'Voyage au Ghana', sub: 'Groupe privé · 6 personnes' },
]

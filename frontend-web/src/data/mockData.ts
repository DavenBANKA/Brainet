export interface MockPost {
  id: string
  author_id: string
  content: string
  media_type: 'photo' | 'video' | 'reel' | 'combined' | 'text'
  media_url?: string | string[]
  created_at: string
  likes_count: number
  comments_count: number
  reposts_count?: number
  is_liked: boolean
  is_bookmarked: boolean
  author: {
    name: string
    displayName: string
    avatar_url: string
    handle: string
    verified: boolean
  }
}

export interface MockMoment {
  id: string
  name: string
  image: string
  avatar: string
  hasUnseen: boolean
}

export const mockMoments: MockMoment[] = [
  { id: 'm1', name: 'Léa Martin', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', hasUnseen: true },
  { id: 'm2', name: 'Ali Mensah', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', hasUnseen: true },
  { id: 'm3', name: 'Ama Lawson', image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80', hasUnseen: true },
  { id: 'm4', name: 'Koffi Amah', image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', hasUnseen: false },
  { id: 'm5', name: 'Camille Laurent', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', hasUnseen: false },
]

export const mockFeedPosts: MockPost[] = [
  {
    id: 'post-1',
    author_id: 'user-lea',
    content: 'Quelques images de cette matinée au bord de l’océan. La lumière change tout, même les lieux que l’on croit connaître par cœur.',
    media_type: 'photo',
    media_url: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?auto=format&fit=crop&w=1000&q=80',
    ],
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    likes_count: 142,
    comments_count: 18,
    reposts_count: 7,
    is_liked: false,
    is_bookmarked: false,
    author: {
      name: 'Léa Martin',
      displayName: 'Léa Martin',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      handle: '@lea.martin',
      verified: true,
    },
  },
  {
    id: 'post-2',
    author_id: 'user-ama',
    content: 'Un nouveau Combiné sur les récits qui rapprochent : trois regards, une même intention narrative.',
    media_type: 'combined',
    media_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=80',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    likes_count: 289,
    comments_count: 34,
    reposts_count: 19,
    is_liked: true,
    is_bookmarked: true,
    author: {
      name: 'Ama Lawson',
      displayName: 'Ama Lawson',
      avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      handle: '@ama.lawson',
      verified: true,
    },
  },
  {
    id: 'post-3',
    author_id: 'user-ali',
    content: 'Architecture et contrastes géométriques dans les rues du Plateau. Quand les lignes modernes s’harmonisent avec le vivant.',
    media_type: 'photo',
    media_url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
    created_at: new Date(Date.now() - 3600000 * 9).toISOString(),
    likes_count: 98,
    comments_count: 6,
    reposts_count: 2,
    is_liked: false,
    is_bookmarked: false,
    author: {
      name: 'Ali Mensah',
      displayName: 'Ali Mensah',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      handle: '@ali.mensah',
      verified: false,
    },
  },
  {
    id: 'post-4',
    author_id: 'user-koffi',
    content: 'La créativité ne commence pas devant une page blanche, elle commence par écouter ce qui résonne déjà autour de nous.',
    media_type: 'text',
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    likes_count: 320,
    comments_count: 42,
    reposts_count: 56,
    is_liked: false,
    is_bookmarked: false,
    author: {
      name: 'Koffi Amah',
      displayName: 'Koffi Amah',
      avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      handle: '@koffi.amah',
      verified: true,
    },
  },
]

export const mockReels: MockPost[] = [
  {
    id: 'reel-1',
    author_id: 'user-ama',
    content: 'Immersion au cœur des ateliers d’artisans à Grand-Bassam. Les textures et les gestes transmis de génération en génération.',
    media_type: 'reel',
    media_url: 'https://assets.mixkit.co/videos/preview/mixkit-woman-running-above-the-camera-on-a-running-track-40280-large.mp4',
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    likes_count: 1420,
    comments_count: 94,
    is_liked: true,
    is_bookmarked: true,
    author: {
      name: 'Ama Lawson',
      displayName: 'Ama Lawson',
      avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      handle: '@ama.lawson',
      verified: true,
    },
  },
  {
    id: 'reel-2',
    author_id: 'user-lea',
    content: 'Nouvelle série typographique animée pour Brainet. Quand chaque lettre respire et bouge au rythme de la voix.',
    media_type: 'reel',
    media_url: 'https://assets.mixkit.co/videos/preview/mixkit-vertical-view-of-a-dj-controlling-his-mixer-at-a-party-41712-large.mp4',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    likes_count: 875,
    comments_count: 48,
    is_liked: false,
    is_bookmarked: false,
    author: {
      name: 'Léa Martin',
      displayName: 'Léa Martin',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      handle: '@lea.martin',
      verified: true,
    },
  },
]

export const mockComments = [
  {
    id: 'c1',
    author: { name: 'Koffi Amah', displayName: 'Koffi Amah', avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80' },
    content: 'Cette série est magnifique ! Le travail sur le grain et la colorimétrie met vraiment en valeur l’ambiance.',
    created_at: 'Il y a 1 h',
    likes_count: 12,
    replies: [
      {
        id: 'c1-1',
        author: { name: 'Léa Martin', displayName: 'Léa Martin', avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80' },
        content: 'Merci infiniment Koffi ! C’était pris à l’aube vers 6h30 quand la brume se levait.',
        created_at: 'Il y a 45 min',
        likes_count: 4,
      },
    ],
  },
  {
    id: 'c2',
    author: { name: 'Ama Lawson', displayName: 'Ama Lawson', avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80' },
    content: 'Hâte de voir la suite dans le prochain volet du Combiné !',
    created_at: 'Il y a 30 min',
    likes_count: 8,
    replies: [],
  },
]

export const mockSuggestions = [
  { id: 's1', name: 'Ali Mensah', handle: '@ali.mensah', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', verified: false, relation: 'Suivi par Léa et 4 autres' },
  { id: 's2', name: 'Ama Lawson', handle: '@ama.lawson', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80', verified: true, relation: 'Créatrice recommandée' },
  { id: 's3', name: 'Koffi Amah', handle: '@koffi.amah', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', verified: true, relation: 'Populaire sur Brainet' },
]

export const mockTrending = [
  { tag: '#brainet', posts: '14,2 k publications' },
  { tag: '#photographie', posts: '8,4 k publications' },
  { tag: '#creation', posts: '6,1 k publications' },
  { tag: '#combine', posts: '4,8 k publications' },
  { tag: '#afrique', posts: '12,9 k publications' },
]

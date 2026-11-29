import { people, type Person } from './people'

/**
 * Contenus de démonstration du module Explorer (W-026 → W-031), repris du Figma.
 * Les aperçus existent en trois cadrages, comme les frames 1440 / 1280 / 1024 :
 * p (portrait, ≥ 1440), l (paysage, 1148–1439), m (1024 et téléphone).
 */
export type TileFormat = 'PHOTO' | 'VIDEO' | 'REEL' | 'CARROUSEL' | 'COMBINÉ' | 'MÉMO' | 'TEXTE'

export type ExploreTile = {
  id: string
  format: TileFormat
  title: string
  details: string
  /** Nom de base de l’aperçu dans /media/explore (sans suffixe de cadrage). */
  media?: string
  /** Durée affichée en chiffres à chasse fixe (vidéo, reel). */
  duration?: string
  /** Aperçu MÉMO / TEXTE : texte affiché à la place d’une image. */
  memo?: { lines: string[]; reading: string }
}

export const discoverTiles: ExploreTile[] = [
  { id: 'rivage', format: 'PHOTO', title: 'Là où la terre rencontre la mer', details: 'Nora Legrand · @nora.ocean', media: 'rivage' },
  { id: 'pirogues', format: 'VIDEO', title: 'Vivre au bord de l’océan', details: 'Amine Diallo · @amine.voyage', media: 'pirogues', duration: '2:34' },
  { id: 'vagues', format: 'REEL', title: 'Le mouvement des vagues', details: 'Nora Legrand · @nora.ocean', media: 'ruelle', duration: '0:18' },
  { id: 'escales', format: 'CARROUSEL', title: 'Escales sur la côte', details: '5 médias · Amine Diallo', media: 'rivage' },
  {
    id: 'large',
    format: 'MÉMO',
    title: 'Prendre le large',
    details: 'Nora Legrand · @nora.ocean',
    memo: { lines: ['Ce que l’océan', 'nous apprend.'], reading: '3 min de lecture' },
  },
  { id: 'carnet', format: 'COMBINÉ', title: 'Carnet d’océan', details: '3 parties · Post → Mémo → Post', media: 'carnet' },
]

export const recentSearches = ['océan', 'architecture', 'photographie']

/** Historique affiché pendant la saisie (W-026C). */
export const searchHistory = ['océan', 'architecture', 'photographie argentique']

export const discoverPeople: { person: Person; bio: string }[] = [
  { person: people.nora, bio: 'Photographie & voyages' },
  { person: people.amine, bio: 'Photographie & voyages' },
  { person: people.louise, bio: 'Photographie & voyages' },
]

export const discoverCommunities = [
  { id: 'hauteur-ocean', name: 'À hauteur d’océan', members: '2,4 k membres' },
  { id: 'lumiere-naturelle', name: 'Lumière naturelle', members: '1,8 k membres' },
]

export const popularCombined: ExploreTile = discoverTiles[5]

export type SearchTab = 'publications' | 'personnes' | 'communautes'

export const searchTabs: { id: SearchTab; label: string }[] = [
  { id: 'publications', label: 'Publications' },
  { id: 'personnes', label: 'Personnes' },
  { id: 'communautes', label: 'Communautés' },
]

/** W-027 — Publications autour de la requête (7 résultats, rangées de 243 px). */
export const publicationResults: ExploreTile[] = [
  discoverTiles[0],
  discoverTiles[1],
  discoverTiles[2],
  discoverTiles[3],
  {
    id: 'pensee-ocean',
    format: 'TEXTE',
    title: 'Une pensée pour l’océan',
    details: 'Nora Legrand · @nora.ocean',
    memo: { lines: ['On revient', 'toujours à la mer.'], reading: '3 min de lecture' },
  },
  discoverTiles[4],
  discoverTiles[5],
]

export const formatFilters = ['Tous les formats', 'Photos', 'Vidéos', 'Reels', 'Carrousels', 'Textes', 'Mémos', 'Combinés'] as const
export type FormatFilter = (typeof formatFilters)[number]

export const formatsByFilter: Record<FormatFilter, TileFormat[] | null> = {
  'Tous les formats': null,
  Photos: ['PHOTO'],
  Vidéos: ['VIDEO'],
  Reels: ['REEL'],
  Carrousels: ['CARROUSEL'],
  Textes: ['TEXTE'],
  Mémos: ['MÉMO'],
  Combinés: ['COMBINÉ'],
}

/** Relation avec un compte trouvé (W-028) : libellé et style du bouton. */
export type Relation = 'suivre' | 'abonne' | 'demander' | 'demande' | 'soi'

export type PersonResult = {
  person: Person
  bio: string
  /** Mention ajoutée au pseudo (ex. « Compte privé »). */
  handleNote?: string
  followsYou?: boolean
  /** Libellé de badge affiché après le nom (« ✓ Badge payant »). */
  badge?: string
  relation: Relation
}

export const personResults: PersonResult[] = [
  { person: people.nora, bio: 'Photographe, au rythme des marées.', followsYou: true, relation: 'suivre' },
  { person: people.amine, bio: 'Documenter les rivages et leurs habitants.', badge: '✓ Badge payant', relation: 'suivre' },
  { person: people.louise, bio: 'Lumière naturelle et carnets de voyage.', relation: 'suivre' },
  { person: people.julien, bio: 'L’océan, tous les jours.', relation: 'abonne' },
  { person: people.sarah, bio: 'Des moments et des idées à partager.', handleNote: 'Compte privé', relation: 'demander' },
  { person: people.emile, bio: 'Marcher, observer, photographier.', handleNote: 'Compte privé', relation: 'demande' },
  { person: { ...people.camille, handle: 'camille', name: 'Camille' }, bio: 'Explorer, créer et partager.', relation: 'soi' },
]

export const accountFilters = ['Tous les comptes', 'Comptes suivis', 'Comptes avec badge'] as const

/** W-029 — Communautés publiques (ouverte, sur demande, déjà membre, sans description). */
export type CommunityAccess = 'ouverte' | 'sur-demande' | 'membre'

export type CommunityResult = {
  id: string
  name: string
  meta: string
  description?: string
  access: CommunityAccess
}

export const communityResults: CommunityResult[] = [
  { id: 'regards-du-monde', name: 'Regards du monde', meta: 'Photographie · 2,4 k membres · Publique', description: 'Photographier les rivages et raconter le monde.', access: 'ouverte' },
  { id: 'artdev-atelier-ocean', name: 'Artdev — Atelier océan', meta: 'Photographie · 2,4 k membres · Publique', description: 'Créations et regards partagés autour de l’océan.', access: 'sur-demande' },
  { id: 'ocean-horizons', name: 'Océan & horizons', meta: 'Photographie · 2,4 k membres · Publique', description: 'Photographier les rivages et raconter le monde.', access: 'membre' },
  { id: 'carnets-du-littoral', name: 'Les carnets du littoral', meta: 'Photographie · 2,4 k membres · Publique', access: 'ouverte' },
]

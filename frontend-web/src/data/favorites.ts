/** Données de démonstration des Favoris (W-105 → W-107), reprises du Figma. */
import type { Tile } from './profile'

export type FavoritesView = 'all' | 'video' | 'detail'

export const favoriteTabs = ['Tout', 'Publications', 'Reels', 'Combinés', 'Mémos']
export const videoTabs = ['Toutes les vidéos', 'Reels', 'Vidéos de publications']

export const savedTiles: Tile[] = [
  { kind: 'photo', title: 'Arriver avant le bruit', detail: 'Camille Laurent' },
  { kind: 'carousel', title: 'Ce que la lumière laisse', detail: 'Camille Laurent' },
  { kind: 'memo', title: 'Prendre le temps de regarder', detail: 'Camille Laurent · Mémo' },
]

/** Seconde rangée W-105 : couvertures 166 px (Reel, Combiné, Vidéo). */
export const coverTiles = [
  { title: 'Un matin dehors', kind: 'Reel · 00:42' },
  { title: 'Ce que la côte nous raconte', kind: 'Combiné · 5 parties', combine: true },
  { title: 'Les voix du rivage', kind: 'Vidéo · 00:18' },
]

/** Rognure de la référence (289 × 167) : même rééchantillonnage que le Figma. */
const videoSrc = '/media/favorites/video-tile.png'
const v = (title: string): Tile => ({ kind: 'video', title, detail: 'Nora Legrand · 00:42', src: videoSrc, duration: '2:34' })
export const videoTiles: Tile[][] = [
  [v('Arriver avant le bruit'), v('Ce que la lumière laisse'), v('Prendre le temps de regarder')],
  [v('Les voix du rivage'), v('Un matin dehors'), v('Ce que je garde')],
]

export const favoritesAside: Record<FavoritesView, string> = {
  all: 'Vos favoris sont personnels. Un contenu supprimé ou devenu privé peut ne plus être accessible.',
  video: 'Chaque vidéo s’ouvre dans son format d’origine : Reel ou publication vidéo. Une partie de Combiné n’est proposée que si son enregistrement est autorisé.',
  detail: 'Le retour aux favoris conserve votre filtre et votre position dans la liste.',
}

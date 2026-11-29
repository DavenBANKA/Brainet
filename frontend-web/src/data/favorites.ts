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
const videoSrc = '/media/favorites/video-tile.webp'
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

/** Seconde rangée des états et variantes W-105 (mêmes tuiles enregistrées que la première). */
export const savedTiles2: Tile[] = [
  { kind: 'photo', title: 'Les voix du rivage', detail: 'Camille Laurent' },
  { kind: 'carousel', title: 'Un matin dehors', detail: 'Camille Laurent' },
  { kind: 'memo', title: 'Ce que je garde', detail: 'Camille Laurent · Mémo' },
]

/** Bloc d’état des Favoris : titre 24 · texte 15 (interlignes normaux), action contour pleine largeur, barre 220 × 3. */
export type FavBlock = { t: string; d: string; a?: string; error?: boolean; bar?: boolean; memo?: boolean }
/** `only` : le bloc remplace le corps ; `tab` : onglet actif ; `label` : type affiché sur les tuiles ; `memos` / `combines` / `screen` (H : autre écran). */
export type FavState = { b?: FavBlock; only?: boolean; tab?: number; label?: string; memos?: boolean; combines?: boolean; screen?: number }

const loading: FavState = { b: { t: 'Chargement des favoris…', d: 'Vos filtres et votre position sont conservés.', bar: true }, only: true }
const empty: FavState = { b: { t: 'Aucun favori', d: 'Les contenus enregistrés apparaîtront ici.', a: 'Explorer' }, only: true }
const error: FavState = { b: { t: 'Les favoris n’ont pas pu être chargés', d: 'Réessayez sans perdre vos filtres.', a: 'Réessayer', error: true } }
const info = (t: string, d: string, extra: Partial<FavState> = {}): FavState => ({ b: { t, d }, ...extra })

export const favStates: Record<FavoritesView, Record<string, FavState>> = {
  all: {
    chargement: loading,
    vide: empty,
    erreur: error,
    tous: info('Tous vos favoris', 'Les contenus enregistrés restent privés.'),
    publications: info('Publications enregistrées', 'Photos, vidéos et carrousels.', { tab: 1 }),
    reels: info('Reels enregistrés', 'Couvertures et durées disponibles.', { tab: 2, label: 'REEL' }),
    combines: info('Combinés enregistrés', 'Couverture, titre et nombre de parties.', { tab: 3, label: 'COMBINÉ', combines: true }),
    memos: info('Mémos enregistrés', 'Aperçus typographiques des textes.', { tab: 4, memos: true }),
    recherche: info('Résultats pour « rivage »', 'Votre recherche est conservée au retour.'),
    'tri-recent': info('Les plus récents', 'Tri par date d’enregistrement, si disponible.'),
    'tri-ancien': info('Les plus anciens', 'Tri par date d’enregistrement, si disponible.'),
    pagination: info('Charger davantage', 'Le filtre et la position sont conservés.'),
  },
  video: {
    chargement: loading,
    vide: empty,
    erreur: error,
    'toutes-les-videos': info('Toutes les vidéos enregistrées', 'Reels et vidéos de publications.'),
    reels: info('Reels enregistrés', 'Ouvrir le lecteur de Reels.', { tab: 1, label: 'REEL' }),
    'videos-de-publications': info('Vidéos de publications', 'Ouvrir la publication d’origine.', { tab: 2 }),
    'videos-de-combines': info('Vidéos de Combinés', 'Seulement si les parties sont enregistrables. Ouvrir la partie concernée.', { tab: -1, label: 'COMBINÉ', combines: true }),
    'video-indisponible': { b: { t: 'Ce contenu n’est plus disponible', d: 'Il peut avoir été supprimé ou être devenu privé.', a: 'Explorer' }, only: true },
  },
  detail: {
    chargement: loading,
    vide: { b: { t: 'Ce contenu n’est plus disponible', d: 'Les contenus enregistrés apparaîtront ici.', a: 'Retirer des favoris' }, only: true },
    erreur: error,
    memo: { b: { t: 'Mémo enregistré', d: 'Le contenu complet est présenté sans média imposé.', memo: true }, only: true },
    retrait: info('Retiré des favoris', 'La liste sera actualisée ; vous pouvez annuler ce retrait.', { b: { t: 'Retiré des favoris', d: 'La liste sera actualisée ; vous pouvez annuler ce retrait.', a: 'Annuler' } }),
    'annulation-du-retrait': info('Ajouté de nouveau aux favoris', 'Le contenu reste enregistré et le filtre est conservé.'),
    indisponible: { b: { t: 'Ce contenu n’est plus disponible', d: 'Vous pouvez le retirer de vos favoris.', a: 'Retirer des favoris' }, only: true },
    'lecture-publication': { screen: 17 },
    'lecture-reel': { screen: 32 },
    'lecture-combine': { screen: 86 },
    'lecture-partie': { screen: 87 },
  },
}

/** Données de démonstration du Combiné « Ce que la côte nous raconte » (W-074 → W-087). */
export type CombinePart = { type: 'POST' | 'MÉMO'; title: string; thumb?: boolean }

export const coastParts: CombinePart[] = [
  { type: 'POST', title: 'Arriver avant le bruit', thumb: true },
  { type: 'MÉMO', title: 'Prendre le temps de regarder' },
  { type: 'POST', title: 'Les voix du rivage', thumb: true },
  { type: 'MÉMO', title: 'Une lumière qui demeure' },
  { type: 'POST', title: 'Ce que je garde', thumb: true },
]

export const coastImage = '/media/creation/rivage.webp'


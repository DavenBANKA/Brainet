/** Données de démonstration du module Création (W-060 → W-073). */
export type RecentMedia = { id: string; name: string; kind: 'image' | 'video'; src: string; duration?: string }

const rivage = '/media/creation/rivage.webp'

export const recentMedia: RecentMedia[] = [
  { id: 'r1', name: 'rivage-1.jpg · JPEG', kind: 'image', src: rivage },
  { id: 'r2', name: 'rivage-2.jpg · JPEG', kind: 'image', src: rivage },
  { id: 'r3', name: 'rivage.mov · MP4', kind: 'video', src: rivage, duration: '00:18 · MP4' },
  { id: 'r4', name: 'rivage-4.jpg · JPEG', kind: 'image', src: rivage },
  { id: 'r5', name: 'rivage-5.jpg · JPEG', kind: 'image', src: rivage },
  { id: 'r6', name: 'rivage-6.jpg · JPEG', kind: 'image', src: rivage },
]

export const people = [
  { id: 'nora', name: 'Nora Legrand', handle: '@nora.ocean', avatar: '/media/creation/nora.webp' },
  { id: 'ama', name: 'Ama Mensah', handle: '@amam', avatar: '/media/creation/ama.webp' },
  { id: 'eli', name: 'Éli Martin', handle: '@eli.regards', avatar: '/media/creation/eli.webp' },
]

export const hashtagSuggestions = ['#photographie', '#lomé', '#création', '#voyage', '#brainet']

export const places = [
  { id: 'plage', name: 'Plage de Lomé', region: 'Lomé · Région maritime, Togo' },
  { id: 'marche', name: 'Grand marché de Lomé', region: 'Lomé · Région maritime, Togo' },
  { id: 'baguida', name: 'Baguida', region: 'Région maritime, Togo' },
]

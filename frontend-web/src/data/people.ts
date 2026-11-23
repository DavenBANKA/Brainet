/**
 * Personnes de démonstration — noms, pseudos et portraits repris du Figma.
 * Les portraits sont extraits des maquettes à leur taille d’affichage
 * (fichiers /media/avatars/<id>-<taille>.webp).
 */
export type Person = {
  id: string
  name: string
  firstName: string
  handle: string
  verified?: boolean
  /** Tailles de portrait disponibles (px). */
  sizes: number[]
}

export const people = {
  camille: { id: 'camille', name: 'Camille Laurent', firstName: 'Camille', handle: 'camille.l', verified: true, sizes: [36, 48, 52, 120] },
  ama: { id: 'ama', name: 'Ama Mensah', firstName: 'Ama', handle: 'amam', verified: true, sizes: [32, 36, 42, 44, 52, 88, 120] },
  lea: { id: 'lea', name: 'Léa Martin', firstName: 'Léa', handle: 'lea.m', sizes: [32, 36, 38, 42, 52] },
  malik: { id: 'malik', name: 'Malik Diallo', firstName: 'Malik', handle: 'malik.d', sizes: [32, 36, 38, 52] },
  sofia: { id: 'sofia', name: 'Sofia Rossi', firstName: 'Sofia', handle: 'sofia.r', sizes: [32, 36, 52] },
  noah: { id: 'noah', name: 'Noah Santos', firstName: 'Noah', handle: 'noah.s', sizes: [52] },
  ines: { id: 'ines', name: 'Inès Dumont', firstName: 'Inès', handle: 'ines.d', sizes: [52] },
  nora: { id: 'nora', name: 'Nora Legrand', firstName: 'Nora', handle: 'nora.ocean', sizes: [36, 48] },
  amine: { id: 'amine', name: 'Amine Diallo', firstName: 'Amine', handle: 'amine.voyage', verified: true, sizes: [36, 48] },
  louise: { id: 'louise', name: 'Louise Martin', firstName: 'Louise', handle: 'louise.m', sizes: [36, 48] },
  julien: { id: 'julien', name: 'Julien Moreau', firstName: 'Julien', handle: 'julien.mer', sizes: [48] },
  sarah: { id: 'sarah', name: 'Sarah Benali', firstName: 'Sarah', handle: 'sarah.b', sizes: [48] },
  emile: { id: 'emile', name: 'Émile Laurent', firstName: 'Émile', handle: 'emile.l', sizes: [48] },
  /** Groupe privé (avatar de groupe). */
  'voyage-ghana': { id: 'voyage-ghana', name: 'Voyage au Ghana', firstName: 'Voyage au Ghana', handle: 'voyage-ghana', sizes: [38] },
} satisfies Record<string, Person>

export type PersonId = keyof typeof people

/** Choisit le portrait dont la taille est la plus proche (au-dessus de préférence). */
export function avatarSrc(person: Person, size: number) {
  const sorted = [...person.sizes].sort((a, b) => a - b)
  const best = sorted.find((s) => s >= size) ?? sorted[sorted.length - 1]
  return `/media/avatars/${person.id}-${best}.webp`
}

export const currentUser = people.camille

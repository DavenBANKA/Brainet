/**
 * Personnes de démonstration — noms, pseudos et portraits repris du Figma.
 * Les portraits sont extraits des maquettes à leur taille d’affichage
 * (fichiers /media/avatars/<id>-<taille>.png).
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
  camille: { id: 'camille', name: 'Camille Laurent', firstName: 'Camille', handle: 'camille.l', verified: true, sizes: [36, 52] },
  ama: { id: 'ama', name: 'Ama Mensah', firstName: 'Ama', handle: 'amam', verified: true, sizes: [32, 42, 52] },
  lea: { id: 'lea', name: 'Léa Martin', firstName: 'Léa', handle: 'lea.m', sizes: [32, 36, 38, 42, 52] },
  malik: { id: 'malik', name: 'Malik Diallo', firstName: 'Malik', handle: 'malik.d', sizes: [32, 36, 38, 52] },
  sofia: { id: 'sofia', name: 'Sofia Rossi', firstName: 'Sofia', handle: 'sofia.r', sizes: [32, 36, 52] },
  noah: { id: 'noah', name: 'Noah Santos', firstName: 'Noah', handle: 'noah.s', sizes: [52] },
  ines: { id: 'ines', name: 'Inès Dumont', firstName: 'Inès', handle: 'ines.d', sizes: [52] },
  /** Groupe privé (avatar de groupe). */
  'voyage-ghana': { id: 'voyage-ghana', name: 'Voyage au Ghana', firstName: 'Voyage au Ghana', handle: 'voyage-ghana', sizes: [38] },
} satisfies Record<string, Person>

export type PersonId = keyof typeof people

/** Choisit le portrait dont la taille est la plus proche (au-dessus de préférence). */
export function avatarSrc(person: Person, size: number) {
  const sorted = [...person.sizes].sort((a, b) => a - b)
  const best = sorted.find((s) => s >= size) ?? sorted[sorted.length - 1]
  return `/media/avatars/${person.id}-${best}.png`
}

export const currentUser = people.camille

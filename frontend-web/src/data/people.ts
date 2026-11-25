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
  /** Tailles de portrait disponibles (px) — portraits de maquette uniquement. */
  sizes: number[]
  /** Photo de profil réelle (API). */
  avatarUrl?: string | null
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
  if (person.avatarUrl) return person.avatarUrl
  if (!person.sizes?.length) return initialsAvatar(person.name || person.handle || '?')
  const sorted = [...person.sizes].sort((a, b) => a - b)
  const best = sorted.find((s) => s >= size) ?? sorted[sorted.length - 1]
  return `/media/avatars/${person.id}-${best}.webp`
}

/** Pastille aux initiales quand le membre n’a pas de photo. */
export function initialsAvatar(name: string) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?'
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 35% 32%)"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="26" font-weight="600" fill="#fff">${initials}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** Membre connecté (profil réel enregistré après la connexion) ; Camille en recette /screen. */
function livePerson(): Person | null {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/screen')) return null
  try {
    const me = JSON.parse(localStorage.getItem('brainet_me') || 'null') as { id: string; name: string; firstName: string; username: string | null; avatarUrl: string | null; isVerified?: boolean } | null
    if (!me) return null
    const base = import.meta.env.VITE_MEDIA_BASE || ''
    const avatar = me.avatarUrl ? (/^(https?:|data:)/.test(me.avatarUrl) ? me.avatarUrl : `${base}${me.avatarUrl}`) : null
    return { id: me.id, name: me.name, firstName: me.firstName || me.name.split(' ')[0], handle: me.username || me.name.toLowerCase().replace(/\s+/g, '.'), verified: Boolean(me.isVerified), sizes: [], avatarUrl: avatar }
  } catch {
    return null
  }
}

export const currentUser: Person = new Proxy(people.camille as Person, {
  get(target, prop) {
    const live = livePerson()
    return Reflect.get(live ?? target, prop)
  },
})

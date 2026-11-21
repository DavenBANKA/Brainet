/** Données de démonstration des groupes privés (W-045 → W-052). */
export type Group = { id: string; initials: string; name: string; last: string; meta: string; unread?: number; muted?: boolean }

export const groups: Group[] = [
  { id: 'atelier-creatif', initials: 'Ac', name: 'Atelier créatif', last: 'Ama : On partage les références ?', meta: '4 membres · 14:32', unread: 2 },
  { id: 'projet-studio', initials: 'PS', name: 'Projet Studio', last: 'Camille : Merci pour vos retours.', meta: '6 membres · 12:08' },
  { id: 'equipe-design', initials: 'Éd', name: 'Équipe design', last: 'Sena : À demain !', meta: '5 membres · Hier', muted: true },
  { id: 'nos-idees', initials: 'Ni', name: 'Nos idées', last: 'Koffi : Voici ma proposition.', meta: '3 membres · Lun.' },
]

export type GroupMember = { id: string; initials: string; name: string; handle: string; role: 'Responsable' | 'Administrateur' | 'Membre' }

export const groupMembers: GroupMember[] = [
  { id: 'camille', initials: 'CL', name: 'Camille Laurent', handle: 'camille.laurent', role: 'Responsable' },
  { id: 'ama', initials: 'A', name: 'Ama', handle: 'amam', role: 'Membre' },
  { id: 'koffi', initials: 'K', name: 'Koffi', handle: 'koffi', role: 'Administrateur' },
  { id: 'sena', initials: 'S', name: 'Sena', handle: 'sena', role: 'Membre' },
]

/** Personnes connues, suivies, hors du groupe, ni bloquées ni inaccessibles. */
export const eligiblePeople = [
  { id: 'malik', initials: 'M', name: 'Malik', handle: 'malik' },
  { id: 'ines', initials: 'I', name: 'Inès', handle: 'ines' },
]

export const permissionQuestions = [
  { id: 'send', label: 'Qui peut envoyer des messages', value: 'all' },
  { id: 'add', label: 'Qui peut ajouter des membres', value: 'admins' },
  { id: 'invite', label: 'Qui peut inviter par e-mail', value: 'admins' },
  { id: 'edit', label: 'Qui peut modifier les informations', value: 'admins' },
  { id: 'manage', label: 'Qui peut gérer les membres', value: 'admins' },
] as const

export const permissionChoices = [
  { id: 'all', label: 'Tous les membres' },
  { id: 'admins', label: 'Administrateurs' },
  { id: 'owner', label: 'Responsable uniquement' },
] as const

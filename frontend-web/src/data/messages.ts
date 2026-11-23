/** Données de démonstration de Messages (W-037 → W-044), en attendant l’API.
 *  Une conversation privée unique par contact (annotation Figma « demo-private-<pseudo> »). */
export type Conversation = {
  id: string
  name: string
  handle: string
  /** Photo 2× ; sinon cercle avec initiales. */
  photo?: string
  initials?: string
  preview: string
  time: string
  unread?: number
  muted?: boolean
}

export const conversations: Conversation[] = [
  { id: 'amam', name: 'Ama Mensah', handle: 'amam', photo: '/media/messages/ama-38.webp', preview: 'Vous : À tout à l’heure', time: '14:32', unread: 3 },
  { id: 'koffi', name: 'Koffi Adjei', handle: 'koffi', photo: '/media/messages/koffi-38.webp', preview: 'Photo', time: '14:32' },
  { id: 'sena', name: 'Sena Akoto', handle: 'sena', photo: '/media/messages/sena-38.webp', preview: 'Vidéo', time: 'Hier' },
  { id: 'lea.martin', name: 'Léa Martin', handle: 'lea.martin', initials: 'LM', preview: 'Message vocal · 0:24', time: 'Hier', muted: true },
  { id: 'malik.diallo', name: 'Malik Diallo', handle: 'malik.diallo', initials: 'MD', preview: 'Document', time: 'Hier' },
  { id: 'sofia.rossi', name: 'Sofia Rossi', handle: 'sofia.rossi', initials: 'SR', preview: 'Localisation', time: 'Hier' },
  { id: 'noah.santos', name: 'Noah Santos', handle: 'noah.santos', initials: 'NS', preview: 'Publication partagée', time: 'Hier' },
  { id: 'ines.dumont', name: 'Inès Dumont', handle: 'ines.dumont', initials: 'ID', preview: 'Reel partagé', time: 'Hier' },
  { id: 'nora.legrand', name: 'Nora Legrand', handle: 'nora.legrand', initials: 'NL', preview: 'Combiné partagé', time: 'Hier' },
]

export const hubEntries = [
  { id: 'conversations', title: 'Conversations', text: 'Échangez directement avec vos contacts.', meta: '3 non lus · 14:32 · Vous : À tout à l’heure', to: '/messages/conversations' },
  { id: 'groupes', title: 'Groupes privés', text: 'Discutez dans des espaces accessibles sur invitation.', meta: '4 groupes actifs · 2 activités non lues', to: '/messages/groupes' },
  { id: 'communautes', title: 'Communautés', text: 'Rejoignez des espaces publics autour de vos centres d’intérêt.', meta: 'Une nouvelle publication · Regards du monde', to: '/messages/communautes' },
] as const

export const recentActivity = [
  'Conversation · Ama vous a envoyé une photo · 14:32',
  'Groupe privé · Koffi a partagé un document · 13:48',
  'Communauté · Regards du monde · 12:05',
]

export const newMessageRecipients = [
  { id: 'amam', name: 'Ama Mensah', meta: '@amam · Contact', photo: '/media/messages/ama-40.webp' },
  { id: 'koffi', name: 'Koffi', meta: '@koffi · Abonnement', photo: '/media/messages/koffi-40.webp' },
  { id: 'sena', name: 'Sena', meta: '@sena · Contact', photo: '/media/messages/sena-40.webp' },
]

export const unavailableRecipients = [
  '@camille · Vous-même · Non sélectionnable',
  '@contact · Contact bloqué · Non sélectionnable',
  '@privé · Confidentialité · Non sélectionnable',
]

export type ChatMessage =
  | { id: string; kind: 'text'; from: 'them' | 'me'; text: string; meta: string }
  | { id: string; kind: 'photo'; from: 'them'; src: string; alt: string; meta: string }

export const amaThread: ChatMessage[] = [
  { id: 'm1', kind: 'text', from: 'them', text: 'On se retrouve à Accra ?', meta: '14:20' },
  { id: 'm2', kind: 'text', from: 'me', text: 'Oui, à tout à l’heure ☀', meta: '14:22 · Envoyé' },
  { id: 'm3', kind: 'photo', from: 'them', src: '/media/messages/accra-photo.webp', alt: 'Vue d’une ville côtière, d’une plage et de la mer.', meta: '14:23 · Photo' },
]

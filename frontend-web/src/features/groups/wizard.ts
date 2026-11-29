export type GroupKind = 'groups' | 'communities'
export type Choice = { value: string; title: string; text: string }

export const joinChoices = (kind: GroupKind): Choice[] => kind === 'communities'
  ? [
      { value: 'open', title: 'Entrée libre', text: 'Tout le monde peut rejoindre directement.' },
      { value: 'approval', title: 'Sur validation', text: 'Chaque demande attend l’accord d’un administrateur.' },
      { value: 'invite', title: 'Sur invitation', text: 'Seuls les membres ajoutés ou invités par lien peuvent entrer.' },
    ]
  : [
      { value: 'open', title: 'Entrée directe par lien', text: 'Une personne qui ouvre le lien d’invitation devient membre.' },
      { value: 'approval', title: 'Validation de l’administrateur', text: 'Le lien d’invitation crée une demande à accepter.' },
    ]

export const postChoices: Choice[] = [
  { value: 'all', title: 'Tous les membres', text: 'Chaque membre peut écrire dans la discussion.' },
  { value: 'admin', title: 'Administrateurs uniquement', text: 'Les membres lisent ; seuls les administrateurs écrivent.' },
]

export const CATEGORIES = ['Photographie', 'Art & design', 'Écriture', 'Musique', 'Études', 'Sciences', 'Tech', 'Entrepreneuriat', 'Sport', 'Voyage', 'Cuisine', 'Cinéma', 'Jeux', 'Bien-être', 'Mode', 'Autre']

export const RULE_IDEAS = ['Restez bienveillant et respectueux', 'Pas de spam ni d’autopromotion', 'Partagez du contenu en lien avec le sujet', 'Citez vos sources', 'Pas de contenu choquant']

export const slugify = (v: string) => v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 40)

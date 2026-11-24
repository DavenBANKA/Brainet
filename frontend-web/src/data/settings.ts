/** Données de démonstration des Paramètres (W-097 → W-104), reprises du Figma. */
export type SettingsView = 'home' | 'personal' | 'security' | 'notifications' | 'privacy' | 'blocked' | 'appearance' | 'language'

export const settingsCategories = [
  'Informations personnelles',
  'Sécurité',
  'Confidentialité',
  'Comptes bloqués',
  'Notifications',
  'Apparence',
  'Langue',
  'Favoris',
  'Parrainage',
  'Badge Brainet',
  'Centre d’aide',
  'Gestion du compte',
]

export const settingsAside: Record<SettingsView, string> = {
  home: 'Retrouvez ici vos informations privées, vos préférences et les options de votre compte.',
  personal: 'Ces informations sont privées. Elles n’apparaissent jamais sur votre profil public.',
  security: 'Ne communiquez jamais votre mot de passe. En cas de doute sur une connexion, déconnectez l’appareil concerné.',
  notifications: 'Les notifications essentielles de sécurité peuvent rester obligatoires. Leur disponibilité dépend du service.',
  privacy: 'Votre identité publique reste visible. Un compte privé permet d’approuver les personnes qui accèdent à vos contenus privés.',
  blocked: 'Un compte bloqué ne peut pas vous contacter directement. Aucun contenu de conversation bloquée n’est affiché ici.',
  appearance: 'Le mode Système suit le thème du navigateur ou du système d’exploitation. Aucune animation n’est déclenchée dans cette maquette.',
  language: 'Seules les langues disponibles dans Brainet sont proposées.',
}

export const toggleGroups: [string, boolean][][] = [
  [['J’aime et réactions', true], ['Commentaires et réponses', true], ['Nouveaux abonnés', true], ['Demandes de suivi', true], ['Mentions', false], ['Identifications', true], ['Collaborations', true]],
  [['Messages', true], ['Groupes privés', true], ['Communautés', true], ['Reels et Moments', true], ['Parrainage', false], ['Badge et paiement', true], ['Informations Brainet', true]],
]

export const settingsViews: [number, SettingsView][] = [[97, 'home'], [98, 'personal'], [99, 'security'], [100, 'notifications'], [101, 'privacy'], [102, 'blocked'], [103, 'appearance'], [104, 'language']]

/** Adresse de chaque rubrique des paramètres. */
export const settingsRoutes: Record<string, string> = {
  'Informations personnelles': '/settings/informations',
  Sécurité: '/settings/securite',
  Confidentialité: '/settings/confidentialite',
  'Comptes bloqués': '/settings/bloques',
  Notifications: '/settings/notifications',
  Apparence: '/settings/apparence',
  Langue: '/settings/langue',
  Favoris: '/favorites',
  Parrainage: '/settings/parrainage',
  'Badge Brainet': '/settings/badge',
  'Centre d’aide': '/help',
  'Gestion du compte': '/settings/compte',
  'Envoyer un feedback': '/help/feedback',
  Assistance: '/help/assistance',
  'À propos': '/help/a-propos',
  'Conditions d’utilisation': '/help/conditions',
  'Politique de confidentialité': '/help/confidentialite',
  'Voir le profil': '/profile',
}


/** Titre de chaque vue et rubrique active dans la navigation de section. */
export const settingsTitles: Record<SettingsView, [string, string | undefined]> = {
  home: ['Paramètres', undefined],
  personal: ['Informations personnelles', 'Informations personnelles'],
  security: ['Sécurité', 'Sécurité'],
  notifications: ['Notifications', 'Notifications'],
  privacy: ['Confidentialité', 'Confidentialité'],
  blocked: ['Comptes bloqués', 'Comptes bloqués'],
  appearance: ['Apparence', 'Apparence'],
  language: ['Langue', 'Langue'],
}

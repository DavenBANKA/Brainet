export const screenTitles: Record<number, string> = {
  13:'Fil d’actualité',14:'Menu du logo',15:'Lecture du fil',16:'Visionneuse photo et vidéo',17:'Détail d’une publication',18:'Commentaires',19:'Réponses aux commentaires',20:'Partager une publication',21:'Menu d’une publication',22:'Modifier une publication',23:'Supprimer une publication',24:'Signaler un contenu',25:'Moments',
  26:'Explorer',27:'Résultats · Publications',28:'Résultats · Personnes',29:'Résultats · Communautés',30:'Aucun résultat',31:'Accès depuis les résultats',32:'Reels',33:'Commentaires du Reel',34:'Partager le Reel',35:'Menu du Reel',36:'Chargement des Reels',
  37:'Messages',38:'Conversations',39:'Nouvelle conversation',40:'Conversation privée',41:'Pièces jointes',42:'Message vocal',43:'Médias reçus',44:'Menu de conversation',45:'Groupes privés',46:'Créer un groupe',47:'Fil du groupe',48:'Informations du groupe',49:'Ajouter des membres',50:'Inviter par e-mail',51:'Paramètres du groupe',52:'Quitter le groupe',53:'Communautés',54:'Créer une communauté',55:'Présentation de la communauté',56:'Fil de communauté',57:'Informations de la communauté',58:'Paramètres de communauté',59:'Quitter la communauté',
  60:'Choisir un format',61:'Galerie',62:'Aperçu et cadrage',63:'Rédiger la publication',64:'Mentionner une personne',65:'Ajouter des hashtags',66:'Ajouter une localisation',67:'Inviter des collaborateurs',68:'Assistance IA',69:'Texte ou mémo',70:'Préparer le Reel',71:'Préparer le Moment',72:'Publication en cours',73:'Abandonner la création',
  74:'Découvrir le Combiné',75:'Choisir une partie',76:'Partie Post',77:'Partie Mémo',78:'Partie ajoutée',79:'Assembler le Combiné',80:'Modifier une partie',81:'Réordonner les parties',82:'Retirer une partie',83:'Couverture du Combiné',84:'Aperçu du Combiné',85:'Publier le Combiné',86:'Lire le Combiné',87:'Interactions d’une partie',
  88:'Mon profil',89:'Profil d’un membre',90:'Contenus du profil',91:'Abonnés',92:'Abonnements',93:'Modifier le profil',94:'Menu du profil',95:'Accès aux paramètres',96:'Activité et notifications',
  97:'Paramètres',98:'Informations personnelles',99:'Sécurité',100:'Notifications',101:'Confidentialité',102:'Comptes bloqués',103:'Apparence',104:'Langue',105:'Favoris',106:'Favoris · Vidéos et Reels',107:'Détail d’un favori',108:'Parrainage',109:'Filleuls',110:'Remises de parrainage',111:'Badge Brainet',112:'Choisir une offre',113:'Remise de 10 %',114:'Paiement',115:'Résultat du paiement',116:'Gérer l’abonnement',117:'Centre d’aide',118:'Envoyer un feedback',119:'Contacter l’assistance',120:'À propos de Brainet',121:'Conditions d’utilisation',122:'Politique de confidentialité',123:'Déconnexion',124:'Supprimer le compte',125:'Confirmation finale',
}

export function pathForScreen(id: number) {
  if (id <= 25) return '/home'
  if (id <= 31) return '/explore'
  if (id <= 36) return '/reels'
  if (id <= 59) return '/messages'
  if (id <= 73) return '/create'
  if (id <= 87) return '/combined'
  if (id <= 96) return '/profile'
  return '/settings'
}

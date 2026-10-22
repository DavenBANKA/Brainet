export type ScreenKind = 'feed'|'viewer'|'sheet'|'search'|'list'|'chat'|'builder'|'profile'|'settings'|'form'|'commerce'|'confirm'|'status'
export type ScreenDetail = { description:string; kind:ScreenKind; items:string[]; primary?:string; secondary?:string }

const details: Record<number, ScreenDetail> = {}
function add(start:number, kind:ScreenKind, rows:Array<[string,string[],string?,string?]>) {
  rows.forEach(([description,items,primary,secondary],index)=>{details[start+index]={description,kind,items,primary,secondary}})
}

add(13,'feed',[
 ['Retrouvez les Moments et les publications des personnes que vous suivez.',['Moments récents','Publications recommandées','Suggestions pour vous'],'Créer une publication'],
 ['Accédez rapidement à vos contenus enregistrés et au badge Brainet.',['Favoris','S’abonner au badge Brainet'],'Ouvrir'],
 ['Parcourez tous les formats du fil dans une lecture continue.',['Texte','Photo','Carrousel','Vidéo','Combiné'],'Voir la publication'],
 ['Affichez un média sans distraction, avec zoom et commandes de lecture.',['Photo en haute définition','Lecture vidéo','Plein écran'],'Fermer'],
 ['Consultez une publication avec son contexte et toutes ses interactions.',['Auteur et date','Contenu complet','Réactions et commentaires'],'Commenter'],
 ['Lisez la discussion et rédigez votre commentaire.',['Commentaires récents','Commentaires populaires','Votre réponse'],'Publier'],
 ['Suivez une conversation dans un fil de réponses contextualisé.',['Commentaire d’origine','Réponses','Ajouter une réponse'],'Répondre'],
 ['Envoyez cette publication à une personne ou vers une autre application.',['Destinataires récents','Copier le lien','Partage système'],'Envoyer'],
 ['Choisissez une action adaptée à votre relation avec la publication.',['Enregistrer','Masquer','Ne plus suivre','Signaler'],'Continuer'],
 ['Mettez à jour le texte, les mentions ou la localisation de votre publication.',['Légende','Mentions','Localisation'],'Enregistrer','Annuler'],
 ['Cette publication sera retirée de votre profil et du fil.',['Publication concernée','Conséquence immédiate'],'Supprimer','Annuler'],
 ['Indiquez pourquoi ce contenu doit être examiné par Brainet.',['Spam','Harcèlement','Nudité','Fausses informations','Autre'],'Envoyer le signalement','Annuler'],
 ['Regardez les Moments en plein écran et répondez directement.',['Progression','Réaction rapide','Réponse privée'],'Envoyer une réponse'],
])

add(26,'search',[
 ['Recherchez des publications, des personnes et des communautés.',['Champ de recherche','Résultats suggérés','Recherches récentes'],'Rechercher'],
 ['Explorez les publications correspondant à votre recherche.',['Les plus pertinentes','Les plus récentes','Photos et vidéos'],'Ouvrir'],
 ['Trouvez un membre par son nom ou son pseudo.',['Membres vérifiés','Comptes suivis','Suggestions'],'Voir le profil'],
 ['Découvrez des communautés publiques autour de vos centres d’intérêt.',['Communautés populaires','Nouvelles communautés','Catégories'],'Découvrir'],
 ['Aucun résultat ne correspond encore à cette recherche.',['Vérifier l’orthographe','Essayer moins de mots','Explorer les tendances'],'Effacer la recherche'],
 ['Ouvrez directement le résultat sélectionné et revenez à votre recherche.',['Profil sélectionné','Publication sélectionnée','Contexte de recherche'],'Ouvrir'],
])

add(32,'viewer',[
 ['Faites défiler les Reels verticalement et interagissez sans quitter la lecture.',['Reel en cours','Auteur et légende','J’aime, commentaire et partage'],'Reel suivant'],
 ['Consultez et publiez les commentaires du Reel.',['Commentaires','Réponses','Ajouter un commentaire'],'Publier'],
 ['Partagez le Reel avec vos contacts ou copiez son lien.',['Contacts récents','Copier le lien','Partage système'],'Envoyer'],
 ['Gérez ce Reel et choisissez les recommandations associées.',['Ajouter aux favoris','Pas intéressé','Signaler'],'Terminer'],
 ['Le prochain Reel est en cours de préparation.',['Chargement du flux','Réessayer','Découvrir des créateurs'],'Actualiser'],
])

add(37,'chat',[
 ['Choisissez votre espace de communication.',['Conversations','Groupes privés','Communautés'],'Ouvrir'],
 ['Retrouvez vos échanges privés et recherchez un contact.',['Conversations récentes','Messages non lus','Recherche'],'Nouvelle conversation'],
 ['Sélectionnez la personne avec qui démarrer un échange.',['Recherche de membre','Suggestions','Sélection'],'Démarrer'],
 ['Échangez des messages et des médias dans un espace privé.',['Historique','Indicateur de saisie','Zone de message'],'Envoyer'],
 ['Ajoutez le contenu adapté à votre message.',['Image','Vidéo','Document','Vocal','Localisation'],'Joindre'],
 ['Maintenez pour enregistrer puis écoutez avant l’envoi.',['Durée','Annuler','Préécouter'],'Envoyer le vocal'],
 ['Consultez les photos, vidéos, documents et vocaux reçus.',['Média ouvert','Informations','Télécharger'],'Fermer'],
 ['Gérez la sécurité et la présence de cette conversation.',['Bloquer ou débloquer','Supprimer pour moi','Signaler'],'Appliquer'],
 ['Retrouvez vos groupes privés et leurs dernières activités.',['Recherche','Groupes récents','Invitations'],'Créer un groupe'],
 ['Donnez une identité au groupe et choisissez ses premiers membres.',['Nom du groupe','Photo','Membres'],'Créer'],
 ['Partagez des contenus réservés aux membres du groupe.',['Publications du groupe','Créer','Membres présents'],'Publier'],
 ['Consultez l’identité, les membres et les règles du groupe.',['Photo et description','Liste des membres','Rôles'],'Modifier'],
 ['Recherchez puis sélectionnez plusieurs membres.',['Recherche','Membres sélectionnés','Suggestions'],'Ajouter'],
 ['Envoyez une invitation sécurisée à une adresse e-mail.',['Adresse e-mail','Message facultatif','Durée du lien'],'Envoyer'],
 ['Définissez qui peut publier, inviter et administrer le groupe.',['Informations','Permissions','Validation des membres'],'Enregistrer'],
 ['Confirmez cette action concernant l’appartenance au groupe.',['Quitter le groupe','Retirer le membre','Transfert de responsabilité'],'Confirmer','Annuler'],
 ['Recherchez vos communautés et découvrez de nouveaux espaces publics.',['Mes communautés','Découvrir','Recherche'],'Explorer'],
 ['Créez un espace public avec une identité et des règles claires.',['Nom','Description','Visuels','Règles'],'Créer'],
 ['Découvrez la communauté avant de choisir de la rejoindre.',['Présentation','Publications récentes','Membres'],'Rejoindre'],
 ['Parcourez et publiez dans la communauté.',['Fil communautaire','À la une','Nouvelle publication'],'Publier'],
 ['Consultez les responsables, les membres et les règles.',['Responsables','Membres','Règles'],'Voir les membres'],
 ['Gérez la visibilité, les permissions et la modération.',['Informations','Adhésion','Publication','Modération'],'Enregistrer'],
 ['Vous ne recevrez plus les publications de cette communauté.',['Communauté concernée','Effet sur vos contenus'],'Quitter','Annuler'],
])

add(60,'builder',[
 ['Choisissez le format qui donnera la meilleure forme à votre idée.',['Publication','Reel','Moment','Combiné'],'Continuer'],
 ['Sélectionnez un ou plusieurs médias depuis votre appareil.',['Photos','Vidéos','Sélection multiple'],'Continuer'],
 ['Recadrez, réordonnez et vérifiez chaque média.',['Format original','Carré','Portrait','Paysage'],'Suivant'],
 ['Ajoutez une légende et préparez la diffusion.',['Légende','Aperçu','Options de publication'],'Publier'],
 ['Recherchez une personne et insérez sa mention.',['Recherche','Suggestions','Personnes sélectionnées'],'Ajouter'],
 ['Ajoutez des mots-clés pour rendre le contenu découvrable.',['Hashtags suggérés','Tendances','Vos hashtags'],'Ajouter'],
 ['Recherchez un lieu ou utilisez votre position actuelle.',['Lieux proches','Recherche','Position actuelle'],'Ajouter'],
 ['Invitez des personnes à apparaître comme coauteurs.',['Collaborateurs','Invitations en attente','Recherche'],'Inviter'],
 ['Améliorez votre légende tout en gardant votre intention.',['Ton naturel','Version courte','Correction','Hashtags'],'Utiliser la suggestion'],
 ['Publiez une pensée sans ajouter de média.',['Texte','Fond noir Brainet','Aperçu'],'Publier'],
 ['Préparez le cadrage, la couverture et la légende du Reel.',['Vidéo','Couverture','Audio','Légende'],'Suivant'],
 ['Préparez un Moment temporaire avec texte et réactions.',['Média','Texte','Durée','Audience'],'Partager'],
 ['Suivez l’envoi du contenu vers Brainet.',['Préparation','Téléversement','Publication'],'Voir le résultat'],
 ['Votre brouillon contient des modifications non enregistrées.',['Continuer la création','Enregistrer le brouillon','Abandonner'],'Continuer','Abandonner'],
])

add(74,'builder',[
 ['Découvrez le format Brainet qui assemble plusieurs contenus en une histoire.',['Post et Mémo','Ordre libre','Interactions par partie'],'Créer un Combiné'],
 ['Choisissez le type de la prochaine partie.',['Post avec média','Mémo texte'],'Continuer'],
 ['Ajoutez le média et la légende de cette partie Post.',['Galerie','Cadrage','Légende'],'Ajouter la partie'],
 ['Écrivez le texte de cette partie Mémo.',['Titre facultatif','Texte','Aperçu'],'Ajouter la partie'],
 ['La partie est ajoutée à votre histoire.',['Continuer avec une partie','Prévisualiser','Terminer'],'Ajouter une partie','Terminer'],
 ['Organisez les parties qui composent le Combiné.',['Post 01','Mémo 02','Post 03'],'Aperçu'],
 ['Mettez à jour le contenu de la partie sélectionnée.',['Type de partie','Contenu','Aperçu'],'Enregistrer'],
 ['Faites glisser les parties dans le bon ordre narratif.',['Poignée de déplacement','Nouvel ordre','Prévisualisation'],'Enregistrer l’ordre'],
 ['Cette partie sera retirée du Combiné.',['Partie sélectionnée','Nombre de parties restant'],'Retirer','Annuler'],
 ['Choisissez la couverture et le titre visibles dans le fil.',['Couverture','Titre','Résumé'],'Continuer'],
 ['Vérifiez l’histoire complète avant publication.',['Couverture','Toutes les parties','Interactions'],'Publier'],
 ['Suivez la création et la publication de chaque partie.',['Médias','Assemblage','Publication'],'Voir le Combiné'],
 ['Lisez toutes les parties dans l’ordre choisi par l’auteur.',['Couverture','Progression','Parties'],'Commencer la lecture'],
 ['Ouvrez une partie pour l’aimer, la commenter ou la partager.',['Partie active','Réactions','Commentaires'],'Interagir'],
])

add(88,'profile',[
 ['Consultez votre identité, votre biographie et tous vos contenus.',['Avatar et identité','Compteurs','Publications'],'Modifier le profil'],
 ['Découvrez un membre et choisissez de le suivre ou de lui écrire.',['Profil public','Contenus','Relations'],'Suivre','Envoyer un message'],
 ['Filtrez les contenus publiés sur ce profil.',['Publications','Reels','Combinés','Identifications'],'Afficher'],
 ['Consultez les personnes abonnées à ce profil.',['Recherche','Abonnés récents','Relations communes'],'Voir le profil'],
 ['Consultez les comptes suivis par ce profil.',['Recherche','Abonnements','Suggestions'],'Voir le profil'],
 ['Mettez à jour votre avatar et les informations visibles.',['Photo de profil','Nom','Pseudo','Biographie','Localisation'],'Enregistrer'],
 ['Choisissez une action liée à ce profil.',['Partager le profil','Copier le lien','Bloquer','Signaler'],'Continuer'],
 ['Ouvrez les réglages de votre compte depuis votre profil.',['Compte','Confidentialité','Expérience'],'Ouvrir les paramètres'],
 ['Consultez les réactions, abonnements, mentions et informations Brainet.',['Aujourd’hui','Cette semaine','Plus anciennes'],'Tout marquer comme lu'],
])

add(97,'settings',[
 ['Gérez votre compte, votre expérience et votre relation avec Brainet.',['Votre compte','Votre expérience','Brainet','Session'],'Ouvrir'],
 ['Modifiez les informations personnelles liées à votre compte.',['Nom','Adresse e-mail','Date de naissance','Téléphone'],'Enregistrer'],
 ['Renforcez la sécurité et changez votre mot de passe.',['Mot de passe actuel','Nouveau mot de passe','Sessions actives'],'Mettre à jour'],
 ['Choisissez les événements pour lesquels Brainet vous avertit.',['J’aime et commentaires','Nouveaux abonnés','Messages','Communautés','E-mail'],'Enregistrer'],
 ['Contrôlez votre visibilité et les interactions autorisées.',['Compte privé','Mentions','Commentaires','Messages','Partage'],'Enregistrer'],
 ['Consultez et gérez les comptes ou conversations bloqués.',['Comptes bloqués','Conversations bloquées','Recherche'],'Débloquer'],
 ['Choisissez l’apparence utilisée par Brainet.',['Sombre','Clair','Réglage du système'],'Appliquer'],
 ['Choisissez la langue de l’interface et du contenu suggéré.',['Français','English','Langue du contenu'],'Enregistrer'],
 ['Retrouvez tous les contenus enregistrés.',['Tous','Publications','Reels','Combinés'],'Ouvrir'],
 ['Affichez uniquement les vidéos et les Reels enregistrés.',['Vidéos','Reels','Tri récent'],'Lire'],
 ['Consultez le contenu enregistré ou retirez-le de vos favoris.',['Contenu','Auteur','Date d’enregistrement'],'Retirer des favoris'],
])

add(108,'commerce',[
 ['Invitez vos proches avec votre code ou votre lien personnel.',['Code Brainet','Lien de partage','Conditions'],'Partager'],
 ['Suivez la validation de chaque personne invitée.',['En attente','Validés','Date d’inscription'],'Inviter une personne'],
 ['Consultez vos réductions de badge et leur disponibilité.',['Disponibles','Réservées','Utilisées','Expirées'],'Utiliser une remise'],
 ['Découvrez les avantages du badge Brainet et son prix officiel.',['Badge visible','Fonctions avancées','Assistance prioritaire'],'Choisir une offre'],
 ['Choisissez la durée adaptée à votre utilisation.',['Mensuel','Trimestriel','Annuel'],'Continuer'],
 ['Appliquez une remise de parrainage de 10 %, non cumulable.',['Remise disponible','Prix avant remise','Prix après remise'],'Appliquer'],
 ['Vérifiez le montant et choisissez votre moyen de paiement.',['Offre','Remise','Total','Moyen de paiement'],'Payer'],
 ['Consultez le résultat sécurisé de votre paiement.',['Référence','Montant','État de l’abonnement'],'Continuer'],
 ['Gérez le renouvellement et téléchargez vos justificatifs.',['Offre active','Prochaine échéance','Factures','Annulation'],'Gérer'],
])

add(117,'form',[
 ['Trouvez une réponse ou explorez les rubriques d’assistance.',['Premiers pas','Compte','Sécurité','Badge et paiements'],'Rechercher'],
 ['Partagez votre expérience pour aider Brainet à progresser.',['Sujet','Message','Capture facultative'],'Envoyer'],
 ['Décrivez votre problème à l’équipe d’assistance.',['Catégorie','Objet','Description','Pièce jointe'],'Envoyer la demande'],
 ['Découvrez la mission, la version et les informations officielles.',['Notre mission','Version de l’application','Licences'],'En savoir plus'],
 ['Consultez les règles contractuelles applicables à Brainet.',['Acceptation','Utilisation','Contenus','Résiliation'],'Télécharger'],
 ['Comprenez comment Brainet traite et protège vos données.',['Données collectées','Utilisation','Conservation','Vos droits'],'Télécharger'],
])

add(123,'confirm',[
 ['Confirmez la fermeture de la session sur cet appareil.',['Compte actuel','Brouillons conservés','Reconnexion possible'],'Se déconnecter','Annuler'],
 ['Prenez connaissance des conséquences avant toute suppression.',['Profil masqué','Contenus supprimés','Délai de rétractation','Abonnement'],'Continuer','Annuler'],
 ['Réauthentifiez-vous et confirmez définitivement votre demande.',['Mot de passe','Mot SUPPRIMER','Confirmation finale'],'Supprimer définitivement','Annuler'],
])

export const screenDetails = details

export function assertCompleteScreenInventory() {
  const missing:number[]=[]
  for(let id=13;id<=125;id+=1) if(!screenDetails[id]) missing.push(id)
  if(missing.length) throw new Error(`Écrans Brainet manquants : ${missing.join(', ')}`)
  return true
}

assertCompleteScreenInventory()

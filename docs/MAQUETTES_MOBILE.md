# Brainet mobile — inventaire Figma révisé

## Navigation demandée

**Accueil · Explorer · Reels · Messages · Profil**

- Accueil : ligne des Moments et fil de publications. En haut, logo Brainet avec chevron ; un petit menu ouvre les Favoris ou le parcours « S’abonner au badge ».
- Explorer : la page de recherche sociale. Le backend identifie cette entrée via `/api/social/explore` (alias de recherche). Le fil peut continuer d'utiliser `/api/social/feed`.
- Reels : lecteur de vidéos verticales.
- Messages : hub avec trois entrées visibles : **Conversations, Groupes privés, Communautés**. Il distribue vers les API existantes de messagerie et de groupes ; ce hub est une interface à construire.
- Profil : page profil avec menu « … » et bouton vers les paramètres. Les Favoris, le Parrainage et le Badge payant sont accessibles dans les paramètres.

L'activité n'est pas un sixième onglet. Elle peut être ouverte par une action d'en-tête ou depuis le profil. La création reste accessible depuis un bouton visible de l'accueil ; son placement final est à maqueter.

## Principes des interactions

La création de publication reprend le parcours demandé : galerie, sélection et cadrage, puis légende et options avant publication. Le format Combiné s'ajoute à Publication, Reel et Moment.

Les commentaires et le partage s'ouvrent dans des panneaux superposés depuis le bas, avec le comportement de clavier et de fermeture à prototyper. Le menu du logo est un petit menu ancré au chevron, pas un écran plein format.

Combiné regroupe plusieurs parties Post ou Mémo dans une seule publication structurée. Le contrat historique utilise un parent de type `album` et des parties ; il doit être conservé ou migré explicitement par le futur client. Aucune certification d'engagement ni ancien niveau n'est remis en place.

Le badge payant est une offre distincte des anciens niveaux. Les écrans de paiement représentent le parcours à développer ; aucun prestataire de paiement n'est actuellement intégré pour cette nouvelle offre.

## Écrans et fenêtres, un par un

Les éléments ci-dessous sont des maquettes à créer : pages, panneaux et variantes. Leur présence dans cette liste ne signifie pas que chaque fonctionnalité est déjà intégralement développée dans l'API.

### Connexion et démarrage

1. **Lancement Brainet**.
2. **Bienvenue : connexion / inscription**.
3. **Connexion e-mail et Google**.
4. **Inscription membre**.
5. **Onboarding : informations personnelles**.
6. **Acceptation des conditions**.
7. **Choix du pseudo**.
8. **Bienvenue finale**.
9. **Code de parrainage : saisie ou récupération du lien reçu**.
10. **Vérification e-mail : demande et e-mail envoyé**.
11. **Vérification e-mail : résultat, lien expiré ou déjà utilisé**.
12. **Mot de passe oublié et confirmation de récupération (à développer)**.

### Accueil

13. **Fil d’actualité : logo Brainet avec chevron, actions de création, ligne des Moments puis publications**.
14. **Petit menu sous le logo : Favoris / S’abonner au badge**.
15. **Lecture du fil : texte, photo, carrousel, vidéo et aperçu de Combiné**.
16. **Visionneuse de photo et lecteur vidéo**.
17. **Détail d’une publication**.
18. **Commentaires : panneau remontant depuis le bas, clavier et rédaction**.
19. **Réponses aux commentaires : variante à définir côté API**.
20. **Partage : panneau depuis le bas, destinataires, copier le lien et partage système**.
21. **Menu « … » d’un post : actions du propriétaire ou du lecteur**.
22. **Modifier son post**.
23. **Supprimer son post : confirmation**.
24. **Signalement : motif et confirmation (parcours à compléter)**.
25. **Moments : lecteur plein écran, progression, réaction et réponse**.

### Explorer = recherche

26. **Explorer : recherche sociale, champ et résultats**.
27. **Recherche : résultats Publications**.
28. **Recherche : résultats Personnes**.
29. **Recherche : résultats Communautés publiques**.
30. **Recherche sans résultat**.
31. **Accès à un profil ou à une publication depuis les résultats**.

### Reels

32. **Lecteur vertical de Reels**.
33. **Commentaires du Reel : panneau bas**.
34. **Partage du Reel : panneau bas**.
35. **Menu du Reel : favoris et autres actions**.
36. **Liste vide ou chargement des Reels**.

### Messages : trois entrées

37. **Hub Messages : trois tuiles ou entrées Conversations / Groupes privés / Communautés**.
38. **Conversations : liste et recherche**.
39. **Nouvelle conversation : sélection du destinataire**.
40. **Conversation privée**.
41. **Pièces jointes : image, vidéo, document, vocal et localisation**.
42. **Enregistrer et envoyer un vocal**.
43. **Lecture des médias reçus**.
44. **Menu de conversation : blocage, déblocage et suppression**.
45. **Groupes privés : liste et recherche**.
46. **Créer un groupe privé**.
47. **Fil du groupe privé**.
48. **Informations du groupe et membres**.
49. **Ajouter des membres : recherche et sélection multiple**.
50. **Inviter un membre par e-mail**.
51. **Paramètres du groupe : informations et permissions**.
52. **Quitter le groupe ou retirer un membre : confirmation**.
53. **Communautés : liste, recherche et découverte**.
54. **Créer une communauté**.
55. **Présentation d’une communauté avant adhésion**.
56. **Fil de communauté**.
57. **Informations et membres de la communauté**.
58. **Paramètres de communauté pour le responsable**.
59. **Quitter une communauté : confirmation**.

### Créer une publication

60. **Sélecteur de format : Publication / Reel / Moment / Combiné**.
61. **Galerie : sélection simple et multiple**.
62. **Aperçu et cadrage des médias**.
63. **Rédaction : légende, aperçu et options**.
64. **Mentionner une personne**.
65. **Ajouter des hashtags**.
66. **Ajouter une localisation**.
67. **Inviter des collaborateurs**.
68. **Assistance IA de rédaction**.
69. **Publication d’un texte ou mémo sans média**.
70. **Préparation du Reel**.
71. **Préparation du Moment**.
72. **Envoi : progression, succès ou échec**.
73. **Abandon d’une création : confirmation**.

### Combiné : différence Brainet

74. **Introduction au format Combiné**.
75. **Choix de partie : Post ou Mémo**.
76. **Créer une partie Post : média et légende**.
77. **Créer une partie Mémo : texte**.
78. **Partie ajoutée : continuer ou terminer**.
79. **Assemblage du Combiné : liste ordonnée des parties**.
80. **Modifier une partie**.
81. **Réordonner les parties**.
82. **Retirer une partie : confirmation**.
83. **Couverture et présentation du Combiné**.
84. **Aperçu final du Combiné**.
85. **Publication du Combiné : progression et résultat**.
86. **Lecture du Combiné : page réunissant les différentes parties**.
87. **Ouvrir une partie et ses interactions**.

### Profil

88. **Mon profil : avatar, identité, biographie, compteurs et publications**.
89. **Profil d’un autre membre : suivre et envoyer un message**.
90. **Onglets de contenus du profil**.
91. **Liste des abonnés**.
92. **Liste des abonnements**.
93. **Modifier le profil et l’avatar**.
94. **Menu « … » du profil**.
95. **Bouton Paramètres depuis mon profil**.
96. **Activité / notifications accessibles depuis le profil ou une action d’en-tête**.

### Paramètres

97. **Accueil des paramètres**.
98. **Compte : informations personnelles**.
99. **Sécurité et changement de mot de passe**.
100. **Préférences de notifications (à compléter côté API)**.
101. **Confidentialité et règles d’interaction (à compléter)**.
102. **Comptes ou conversations bloqués**.
103. **Apparence : clair, sombre, système**.
104. **Langue**.
105. **Favoris : tous les contenus enregistrés**.
106. **Favoris : filtre vidéos / Reels**.
107. **Détail d’un favori et retirer des favoris**.
108. **Parrainage : code et lien à partager**.
109. **Parrainage : liste des filleuls en attente et validés**.
110. **Parrainage : remises disponibles, réservées, utilisées ou expirées**.
111. **Badge payant : présentation et prix officiel**.
112. **Badge payant : choix de l’offre**.
113. **Badge payant : choix d’une remise de parrainage de 10 %**.
114. **Badge payant : récapitulatif, montant et paiement**.
115. **Badge payant : succès ou échec du paiement**.
116. **Badge payant : gestion de l’abonnement et justificatifs**.
117. **Centre d’aide et détail d’un article**.
118. **Envoyer un feedback**.
119. **Contacter l’assistance**.
120. **À propos de Brainet**.
121. **Conditions d’utilisation**.
122. **Politique de confidentialité**.
123. **Déconnexion : confirmation**.
124. **Suppression du compte : conséquences**.
125. **Suppression du compte : réauthentification et confirmation finale**.

## Variantes à prévoir

Pour chaque écran concerné : chargement, état vide, erreur, hors connexion, accès refusé, session expirée, clavier ouvert, média en transfert, contenu supprimé et action réussie. Décliner les composants en thème clair et sombre.

Les permissions caméra, galerie, microphone, localisation et notifications sont des interfaces système ; prévoir les explications et les états refusés dans l'application.

Les interfaces entreprise et administration peuvent être maquettées séparément. Elles ne doivent pas encombrer les cinq onglets du membre.

## Ordre de maquettage

1. Composants et navigation.
2. Accueil, menu du logo et commentaires/partage.
3. Création de Publication, Reel, Moment et Combiné.
4. Explorer, Reels et hub Messages.
5. Profil, paramètres et favoris.
6. Parrainage et badge payant.
7. Connexion, onboarding, erreurs et prototype des parcours complets.

Ce document est un inventaire et une spécification de parcours. Aucun fichier de maquettes Figma ni nouvelle interface utilisateur n'est créé par cette modification du backend.

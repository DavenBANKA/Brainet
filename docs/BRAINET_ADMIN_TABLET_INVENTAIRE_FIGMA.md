# Brainet Admin Tablet — Inventaire Figma révisé

## Vision du produit

Brainet Admin Tablet est une console de supervision et de gestion conçue en priorité pour une tablette en mode paysage.

L’interface doit rester simple, contemporaine et reconnaissable :

- Navigation verticale composée uniquement de boutons icônes.
- Chaque icône est placée dans un cercle avec un effet de verre très discret.
- Aucun libellé affiché en permanence dans la navigation.
- Aucun trait de séparation.
- Aucun point vert, pastille « actif » ou indicateur décoratif.
- Le centre de l’écran est réservé à l’information principale.
- Les informations secondaires apparaissent comme de petits textes libres, sans cadre.
- Les valeurs en temps réel affichent simplement leur heure d’actualisation.
- Bouton Agrandir/Réduire sur les vues principales.
- Thème sombre uniquement.
- Usage prioritaire sur tablette en mode paysage.

---

## A. Accès et sécurité

1. **Lancement Brainet Admin** — Fond noir avec logo Brainet centré.
2. **Connexion administrateur** — E-mail, mot de passe et connexion sécurisée.
3. **Connexion avec authentification renforcée** — Code à usage unique ou méthode de sécurité configurée.
4. **Code incorrect, expiré ou nouvelle demande**.
5. **Mot de passe oublié**.
6. **Lien de récupération envoyé**.
7. **Création d’un nouveau mot de passe**.
8. **Session expirée** — Réauthentification sans perdre inutilement la page consultée.
9. **Accès refusé** — Compte sans rôle administratif suffisant.
10. **Compte administrateur suspendu ou désactivé**.
11. **Choix d’un espace administratif** — Uniquement si plusieurs environnements sont prévus.
12. **Première connexion et acceptation des règles administratives**.

---

## B. Structure générale de l’application

13. **Structure principale avec navigation verticale**.

    Navigation principale :

    - Accueil.
    - Flux en direct.
    - Analyses.
    - Modération.
    - Gestion.

    Actions inférieures :

    - Recherche globale.
    - Journal d’audit.
    - Paramètres.
    - Profil administrateur.
    - Déconnexion.

    Aucun libellé permanent. Le nom du bouton apparaît uniquement au survol, au focus clavier, par appui long sur tablette ou pour les technologies d’assistance.

14. **Navigation verticale réduite**.
15. **Navigation avec une action sélectionnée**.
16. **Menu du profil administrateur**.
17. **Recherche administrative globale**.
18. **Résultats de la recherche globale**.
19. **Aucun résultat administratif**.
20. **Mode Agrandi** — Les navigations disparaissent et seul le contenu principal reste affiché.
21. **Mode Réduit** — Retour à la disposition complète.
22. **Application hors connexion**.
23. **Session nécessitant une réauthentification**.

---

# 1. Accueil

## C. Accueil au repos

24. **Accueil principal avec logo central**.

    Au centre :

    - Logo Brainet officiel.
    - Aucun graphique au repos.
    - Aucun cadre autour du logo.

    En haut à gauche :

    - Nombre total de membres.
    - Nouveaux comptes aujourd’hui.

    En haut à droite :

    - Utilisateurs présents durant les dernières minutes.
    - Publications créées aujourd’hui.

    En bas à gauche :

    - Moyenne quotidienne de créations de comptes sur 30 jours.
    - Évolution par rapport aux 30 jours précédents.

    En bas à droite :

    - Nouveaux comptes du mois.
    - Nombre de contenus publiés durant le mois.

    Les informations sont affichées comme de petits textes directement sur le fond.

    Ne pas afficher :

    - De carte.
    - De fond derrière les chiffres.
    - De point vert.
    - De texte « Actif ».
    - De badge « Temps réel ».
    - De bordure.

    Afficher uniquement une information discrète, par exemple : `Actualisé à 18:42:06`.

## D. Navigation contextuelle de l’accueil

25. **Mini-navigation contextuelle de l’accueil**.

    À droite, boutons icônes circulaires en verre :

    - Membres.
    - Présence.
    - Créations de comptes.
    - Publications.
    - Santé de la plateforme.

26. **Accueil — nombre total de membres sélectionné**.
27. **Accueil — utilisateurs présents sélectionnés**.
28. **Accueil — créations quotidiennes sélectionnées**.
29. **Accueil — créations mensuelles sélectionnées**.
30. **Accueil — publications créées sélectionnées**.
31. **Accueil — santé globale sélectionnée**.

    Informations centrales possibles :

    - Disponibilité globale.
    - Requêtes traitées.
    - Temps de réponse moyen.
    - Erreurs récentes.

32. **Indicateur central en mode Agrandi**.
33. **Donnée indisponible ou retard d’actualisation**.
34. **Accueil en chargement**.
35. **Accueil en erreur**.

---

# 2. Flux en direct

## E. Supervision des contenus publics

36. **Flux en direct principal**.

    Au centre :

    - Carrousel des contenus publics récemment publiés.
    - Contenu actif grand et net.
    - Contenu précédent à gauche, plus petit.
    - Contenu suivant à droite, plus petit.
    - Contenus latéraux légèrement flous.
    - Défilement tactile horizontal.
    - Navigation avec flèches.

    Formats visibles :

    - Publication texte.
    - Photo.
    - Carrousel.
    - Vidéo.
    - Reel.
    - Moment public si applicable.
    - Mémo.
    - Combiné.

37. **Publication photo dans le flux en direct**.
38. **Publication vidéo dans le flux en direct**.
39. **Reel dans le flux en direct**.
40. **Mémo dans le flux en direct**.
41. **Combiné dans le flux en direct**.

    Le Combiné affiche :

    - Couverture.
    - Titre.
    - Nombre de parties.
    - Aperçu Post → Mémo → Post.

42. **Liste d’événements en direct**.

    Exemples :

    - « Ali a publié une photo. »
    - « Ama a créé un Combiné. »
    - « Koffi a publié un Reel. »
    - « Une communauté vient d’être créée. »
    - « Une publication vient d’être signalée. »

    Chaque ligne contient :

    - Avatar ou icône.
    - Nom.
    - Action.
    - Heure.
    - Type de contenu.

    Ne pas utiliser de carte par événement, de point vert, de badge « En direct » ou de séparateur entre les lignes.

43. **Flux d’événements mis en pause**.
44. **Nouveaux événements disponibles** — Exemple : « 8 nouvelles activités ».
45. **Filtres du flux en direct**.

    Filtres :

    - Tous.
    - Publications.
    - Reels.
    - Moments.
    - Mémos.
    - Combinés.
    - Communautés.
    - Signalements.

46. **Ouverture d’un contenu depuis le flux**.
47. **Informations publiques de l’auteur**.
48. **Flux en mode Agrandi**.
49. **Contenu indisponible**.
50. **Flux vide**.
51. **Flux en chargement ou en erreur**.

---

# 3. Analyses

## F. Navigation contextuelle des analyses

52. **Accueil des analyses**.

    Navigation contextuelle à droite :

    - Vue globale.
    - Croissance.
    - Utilisateurs.
    - Engagement.
    - Rétention.
    - Publications.
    - Reels et Moments.
    - Combinés.
    - Messagerie.
    - Groupes privés.
    - Communautés.
    - Badge payant.
    - Parrainage.
    - Signalements.
    - Performance technique.

    Les libellés apparaissent uniquement au survol, au focus ou par appui long.

## G. Pages analytiques

53. **Vue globale**.

    Graphique combiné :

    - Nombre total de membres.
    - Utilisateurs présents.
    - Nouveaux comptes par jour.
    - Moyenne quotidienne sur 30 jours.

    Présentation :

    - Courbe continue.
    - Courbe pointillée.
    - Barres.
    - Aire légère.
    - Légende interactive.
    - Info-bulle au toucher.
    - Périodes : 24 h, 7 jours, 30 jours, 3 mois et 1 an.

54. **Analyse de la croissance**.
55. **Analyse des utilisateurs**.
56. **Analyse de l’engagement**.
57. **Analyse de la rétention**.
58. **Analyse des publications**.
59. **Analyse des Reels et Moments**.
60. **Analyse des Combinés**.
61. **Analyse de la messagerie**.

    Afficher uniquement des données agrégées :

    - Conversations créées.
    - Messages envoyés.
    - Groupes actifs.
    - Taux d’échec.
    - Médias envoyés.

    Ne jamais exposer le contenu des messages privés.

62. **Analyse des groupes privés**.
63. **Analyse des communautés**.
64. **Analyse du badge payant**.
65. **Analyse du parrainage**.

    La remise reste toujours de 10 % et non cumulable.

66. **Analyse des signalements**.
67. **Performance technique**.
68. **Analyse en mode Agrandi**.
69. **Comparaison entre deux périodes**.
70. **Export d’une analyse**.
71. **Données analytiques indisponibles**.
72. **Analyse en chargement ou en erreur**.

---

# 4. Modération

## H. File de modération

73. **Accueil de la modération**.

    Afficher :

    - Signalements prioritaires.
    - Signalements récents.
    - Dossiers attribués.
    - Décisions en attente.

    Navigation contextuelle :

    - Tous.
    - Publications.
    - Commentaires.
    - Reels.
    - Moments.
    - Combinés.
    - Profils.
    - Communautés.
    - Contestations.
    - Historique.

74. **File des signalements**.
75. **Filtres de modération**.
76. **Détail d’une publication signalée**.
77. **Détail d’un commentaire signalé**.
78. **Détail d’un Reel signalé**.
79. **Détail d’un Moment signalé**.
80. **Détail d’un Combiné signalé**.

    Permettre d’identifier :

    - Le Combiné complet.
    - La partie concernée.
    - Le contexte avant et après la partie.

81. **Détail d’un profil signalé**.
82. **Détail d’une communauté signalée**.
83. **Historique du contenu ou du compte**.
84. **Preuves et contexte du signalement**.
85. **Attribuer un dossier à un modérateur**.
86. **Ajouter une note interne**.
87. **Décision : conserver le contenu**.
88. **Décision : masquer temporairement**.
89. **Décision : retirer le contenu**.
90. **Décision : avertir le membre**.
91. **Décision : restreindre le compte**.
92. **Décision : suspendre le compte**.
93. **Confirmation d’une décision sensible**.

    Demander :

    - Motif.
    - Note interne.
    - Durée si temporaire.
    - Confirmation.

94. **Décision appliquée**.
95. **Échec de la décision**.
96. **Contestations ou appels**.
97. **Détail d’une contestation**.
98. **Historique des décisions de modération**.
99. **Modération en mode Agrandi**.
100. **Aucun signalement**.
101. **File en chargement ou en erreur**.

---

# 5. Gestion

## I. Navigation contextuelle de gestion

102. **Accueil de la gestion**.

    Navigation contextuelle :

    - Utilisateurs.
    - Groupes privés.
    - Communautés.
    - Badge et paiements.
    - Parrainage.
    - Notifications système.
    - Assistance.
    - Administrateurs et rôles.
    - Journal d’audit.
    - Santé de la plateforme.

## J. Gestion des utilisateurs

103. **Liste des utilisateurs**.
104. **Recherche d’un utilisateur**.
105. **Filtres des utilisateurs**.
106. **Détail administratif d’un utilisateur**.
107. **Historique du compte**.
108. **Contenus publics du compte**.
109. **Groupes et communautés du compte**.
110. **Parrainage du compte**.
111. **Badge et paiements du compte**.
112. **Restreindre un compte**.
113. **Suspendre un compte**.
114. **Réactiver un compte**.
115. **Suppression déjà demandée par un membre**.

Ne pas permettre une suppression arbitraire sans procédure définie.

## K. Groupes et communautés

116. **Liste administrative des groupes privés**.
117. **Détail administratif d’un groupe privé**.
118. **Liste administrative des communautés**.
119. **Détail administratif d’une communauté**.
120. **Communauté en attente de vérification**.
121. **Restreindre une communauté**.
122. **Archiver une communauté**.
123. **Transférer un dossier à la modération**.

## L. Badge et paiements

124. **Tableau de gestion du badge**.
125. **Liste des abonnements**.
126. **Détail d’un abonnement**.
127. **Historique des paiements**.
128. **Détail d’un paiement**.
129. **Justificatif**.
130. **Remboursement à examiner**.
131. **Confirmation d’un remboursement**.
132. **Paiement en litige**.

Ne jamais afficher intégralement les données bancaires.

## M. Parrainage

133. **Tableau administratif du parrainage**.
134. **Filleuls en attente**.
135. **Filleuls validés**.
136. **Remises disponibles**.
137. **Remises réservées**.
138. **Remises utilisées**.
139. **Remises expirées**.
140. **Détail d’une relation de parrainage**.

    Afficher :

    - Parrain.
    - Filleul.
    - Date d’attribution.
    - Vérification de l’e-mail.
    - Profil complété.
    - Qualification.
    - Remise générée.

    Règles :

    - 10 % par filleul validé.
    - Une seule remise par paiement.
    - Remises non cumulables.
    - Aucun avantage promis au filleul.

141. **Anomalie ou tentative de fraude au parrainage**.
142. **Annulation administrative d’une remise avec justification**.

Cette action doit rester exceptionnelle et enregistrée dans l’audit.

## N. Assistance

143. **Liste des demandes d’assistance**.
144. **Filtres de l’assistance**.
145. **Détail d’une demande**.
146. **Réponse à une demande**.
147. **Attribuer une demande**.
148. **Fermer une demande**.
149. **Rouvrir une demande**.
150. **Historique des échanges d’assistance**.

## O. Administrateurs et rôles

151. **Liste des administrateurs**.
152. **Détail d’un administrateur**.
153. **Créer ou inviter un administrateur**.
154. **Attribuer un rôle**.

    Rôles possibles à confirmer :

    - Super administrateur.
    - Modérateur.
    - Responsable assistance.
    - Analyste.
    - Responsable paiements.
    - Lecture seule.

155. **Permissions d’un rôle**.
156. **Modifier un rôle**.
157. **Suspendre l’accès administratif**.
158. **Réauthentification pour une action critique**.

## P. Journal d’audit

159. **Journal d’audit principal**.

    Afficher :

    - Administrateur.
    - Action.
    - Cible.
    - Date.
    - Résultat.
    - Motif.

160. **Filtres du journal**.
161. **Détail d’un événement d’audit**.
162. **Export du journal**.

Le journal d’audit est en lecture seule. Aucun administrateur ne peut modifier ou supprimer un événement depuis l’interface.

## Q. Santé de la plateforme

163. **État général des services**.
164. **API et temps de réponse**.
165. **Base de données et files de traitement**.
166. **Téléversements des médias**.
167. **Service e-mail**.
168. **Service de paiement**.
169. **Notifications**.
170. **Historique des incidents**.
171. **Détail d’un incident**.
172. **Mode Agrandi de la santé plateforme**.

---

# 6. Paramètres administratifs

173. **Accueil des paramètres administratifs**.
174. **Profil administrateur**.
175. **Modifier le profil administrateur**.
176. **Changer le mot de passe**.
177. **Sécurité et sessions**.
178. **Authentification renforcée**.
179. **Préférences de notifications administratives**.
180. **Apparence**.

    Pour l’administration :

    - Thème sombre uniquement.
    - Aucun thème clair.
    - Possibilité de réduire les animations.
    - Taille de l’interface si nécessaire.

181. **Langue**.
182. **Préférences d’affichage des données**.
183. **Déconnexion**.
184. **Déconnexion de tous les appareils**.

---

# 7. États globaux et composants

185. **Chargement initial de l’administration**.
186. **Chargement d’une donnée**.
187. **Actualisation silencieuse**.
188. **Donnée temporairement indisponible**.
189. **Erreur réseau**.
190. **Mode hors connexion**.
191. **Permission insuffisante**.
192. **Session expirée**.
193. **Action réussie**.
194. **Action échouée**.
195. **Confirmation d’une action dangereuse**.
196. **Réauthentification requise**.
197. **Mode Agrandi générique**.
198. **Mode Réduit générique**.
199. **Aucun résultat**.
200. **Aucune donnée pour la période**.

---

# Navigation finale recommandée

## Navigation principale

1. Accueil.
2. Flux en direct.
3. Analyses.
4. Modération.
5. Gestion.

## Actions inférieures

6. Recherche globale.
7. Journal d’audit.
8. Paramètres.
9. Profil administrateur.
10. Déconnexion.

Chaque bouton respecte les règles suivantes :

- Cercle individuel.
- Effet de verre très discret.
- Icône seule.
- Aucun texte permanent.
- Aucun trait reliant les boutons.
- Aucun point d’état.
- Aucun compteur décoratif.
- Libellé uniquement au survol, au focus ou par appui long.

---

# Signatures visuelles de Brainet Admin

## 1. Le centre vivant

Le logo ou la donnée principale occupe le centre, sans carte autour.

## 2. Les données périphériques

De petites informations sont placées autour du centre comme du texte libre.

## 3. La navigation en orbite

Les commandes contextuelles utilisent des boutons circulaires en verre, indépendants et sans rail visible.

## 4. Le mode concentration

Agrandir masque toute navigation et conserve uniquement le résultat, le contenu ou le graphique.

## 5. Le flux cinématique

Le contenu actif est grand et net, tandis que le précédent et le suivant restent plus petits et légèrement flous.

---

# Ordre de conception recommandé

La première série Figma doit se concentrer sur les écrans **1 à 35**, puis sur le Flux, les Analyses, la Modération et la Gestion. Cette progression permet de fixer l’identité visuelle et les composants structurants avant de produire les 200 écrans et états.

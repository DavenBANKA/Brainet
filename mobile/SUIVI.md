# Suivi d'avancement — application mobile Yann

> À mettre à jour **après chaque étape** (voir `ETAPES.md`).
> Format : `[x]` fait · `[ ]` à faire · date · n° de CI · écart (tolérance 1 px).

## Où on en est

- **Page en cours :** 08B Paramètres réalisée (sections 97 à 125, 580/586) ; 07B réalisée (134/184 comptés, 50 cadres exclus)
- **Dernière CI verte :** 46172671418 (28/11/2026)
- **Prochaine action :** construire le .aab signé (com.yann.app) dès que Gradle peut télécharger ses dépendances ; enregistrer com.yann.app dans Firebase (google-services.json) pour les notifications push ; écrans détaillés du badge (offre, paiement, résultat).

## Pages

| Page | Écrans | État | Date | Écart moyen |
|---|---|---|---|---|
| 02 Authentification | 39 | ✅ terminée | 25/11/2026 | 0,56 % (37/39 < 1 %) |
| 03A Fil & interactions | 66 | ✅ terminée (65 rendus + 1 référence système) | 25/11/2026 | 57/66 < 1 % ; 5 références Figma défectueuses ; 3 à 1,0-1,1 % |
| 08A Profil & activité | 300 | ✅ terminée | 26/11/2026 | 295/300 < 1 % ; 3 références Figma défectueuses (90.4 ×2, 95.5 clair) ; 93.6 à 1,0-1,1 % |
| 05 Messages, groupes & communautés | 400 | ✅ terminée | 26/11/2026 | 400/400 < 1 % (moyenne 0,30 %) ; dialogues 358 px du Figma masqués |
| 04 Reels | 130 | ✅ terminée | 26/11/2026 | 130/130 < 1 % ; panneaux 33-35 hors cadre dans le Figma (zone masquée) |
| 03B Explorer | 66 | ✅ terminée | 28/11/2026 | 63/66 < 1 % (moyenne 0,50 %) ; 3 à 1,01-1,04 % |
| 07A Création | 346 | ✅ terminée | 28/11/2026 | 336/346 < 1 % (moyenne 0,40 %) ; 10 entre 1,08 et 1,99 % (rendu du texte) |
| 07B Combiné | 234 | réalisée, parcours branché | 134/184 (+50 exclus) | 50 cadres « Clair » restés sombres dans le Figma ; cartes de 79 non thémées en clair |
| 08B Paramètres | 586 | réalisée | 580 | 6 à 1,06-1,19 % (124 : textes denses) |

## 07A Création — avancement par section

173 cadres sombres + 173 clairs (appairage par nom : « — Sombre » / « — Clair »).

| Section | Cadres sombres | État |
|---|---|---|
| 60 Principal | 5 | 9/10 (Combiné sombre 1,02 %) |
| 61 Choisir les médias | 10 | ✅ 20/20 (CI 46141769248) |
| 62 Cadrer les médias | 9 | ✅ 18/18 |
| 63 Légende et options | 11 | 20/22 ; mentions dans la légende à 1,1-2,0 % (hauteur du champ multiligne) |
| 64 Mentionner des personnes | 8 | ✅ 16/16 |
| 65 Ajouter des hashtags | 7 | ✅ 14/14 |
| 66 Ajouter une localisation | 10 | ✅ 20/20 (CI 46165749357) |
| 67 Inviter des collaborateurs | 11 | ✅ 22/22 (CI 46167097670) |
| 68 Aide à la rédaction | 11 | 16/22 ; aperçu de proposition et confirmations à 1,1-1,25 % (rendu du texte, ±1 px) |
| 69 Nouveau Mémo | 12 | 22/24 ; texte long clair à 1,08 % |
| 70 Nouveau Reel | 14 | ✅ 28/28 (CI 46169805805) |
| 71 Nouveau Moment | 17 | ✅ 34/34 |
| 72 Préparation et publication | 37 | ✅ 74/74 (CI 46171759392) |
| 73 Abandon et sauvegarde | 11 | ✅ 22/22 (CI 46172671418) |

## 03B Explorer — avancement par section

Code : `lib/features/explorer/explorer_screen.dart`. Captures : `test/figma/explorer_figma_test.dart` (paires sombre ↔ clair).
Médias des tuiles et clavier découpés dans les références (`tool/figma/extraire_tuiles_explorer.py`, badges opaques). Masques : tuiles « Photo » cassées (26, 27, 31A, 31C). Références recomposées : 31B (navigation placée en haut dans le Figma).

| Section | Cadres | État |
|---|---|---|
| 26 Explorer, recherche active (4) | 8 | ✅ 8/8 (CI 46134370663) |
| 27 Recherche — Publications (5) | 10 | ✅ 10/10 |
| 28 Recherche — Personnes (3) | 6 | 5/6 ; échec du suivi à 1,02 % |
| 29 Recherche — Communautés (5) | 10 | ✅ 10/10 |
| 30 Recherche sans résultat (4) | 8 | ✅ 8/8 |
| 31A Profil depuis la recherche (5) | 10 | ✅ 10/10 |
| 31B Publication depuis la recherche (4) | 8 | 6/8 ; Combiné et « enregistrée » sombres à 1,01-1,04 % (références recomposées) |
| 31C Retour aux résultats (3) | 6 | ✅ 6/6 (bouton « Demandé » plein du Figma masqué) |

## 05 Messages — avancement par section

Code : `lib/features/messages/` (messages_screen, nouveau_message, conversation, pieces_jointes, vocal). Captures : `test/figma/messages_figma_test.dart`, appairage sombre ↔ clair par nom (« — Clair »).
Masques (`figma-exports/05-messages/ref/masques.json`, voir LISEZMOI) : 38.1/38.2 (aperçu de ligne cassé), panneaux/dialogues de 358 px calés à gauche (40 menu + annulation, 41 annulation, 42 annulation).

| Section | Cadres | État |
|---|---|---|
| 37 Hub · 38 Conversations · 39 Nouveau message | 38 | ✅ |
| 40 Conversation privée · 41 Pièces jointes · 42 Vocal · 43 Médias reçus | 102 | ✅ (visionneuses en sombre comme le Figma) |
| 44 Menu conversation | 18 | ✅ |
| 45 → 52 Groupes privés (liste, création, fil, infos, membres, invitation, paramètres, départ) | 130 | ✅ |
| 53 → 59 Communautés (liste, création, présentation, fil, infos, paramètres, départ) | 112 | ✅ |

Code : `messages_screen`, `nouveau_message`, `conversation`, `pieces_jointes`, `vocal`, `groupes`, `communautes` (+ `PublicationVue.introGras` dans le kit).
Écrans génériques réutilisés : `EcranPieceJointe` (en-tête, contenu, pied fixe, dialogue, défilement), `ConversationScreen` (DM et groupe), `DialogueBas`, `PanneauLignes`, `LigneAction`, `EncadreInfo`, `VideCompact`.
Points backend à prévoir (non faits) : groupes privés et communautés (routes CRUD, membres, rôles, invitations e-mail, demandes d'adhésion), messages vocaux, pièces jointes, accusés de lecture.

## 04 Reels — détail

Code : `lib/features/reels/` (`reels_screen` : lecteur toujours sombre, états 36 ; `panneaux_reel` : menus 35). Commentaires et partage réutilisent les panneaux du Fil (option `opaciteVoile` 55 %).
Couverture vidéo : reconstituée depuis la référence 32.1 (`tool/figma/reel_fond.py` : retrait des dégradés + inpainting des textes), le quota MCP Figma étant épuisé.
Défaut Figma : panneaux des sections 33-35 placés hors cadre (y = 844) → zone du panneau masquée, voir `figma-exports/04-reels/ref/LISEZMOI-masques.md`.
Toasts et dialogues suivent le thème clair ; le lecteur et la barre restent sombres.
**Écart volontaire (28/11, demande de Daven)** : colonne d'actions façon TikTok — icônes centrées, compteur sous l'icône, ordre J'aime · Commenter · Republier · Enregistrer · Partager, colonne calée en bas sur la légende. Les écrans 32 du lecteur ne suivent plus le Figma sur cette zone.

## 02 Authentification — détail (terminée)

Lancement, Bienvenue, Connexion, Inscription, Profil étape 1, Conditions (+ acceptées),
Pseudo (vide, vérification, disponible, déjà pris + suggestions, format invalide),
Bienvenue finale, Parrainage (saisie, lien, validation, succès, inconnu, personnel,
déjà associé), Vérification e-mail (demande, envoi, envoyé, échec), Résultat
(vérification, vérifiée, invalide, déjà utilisé ×2), Récupération (demande, invalide,
envoi, confirmée), Nouveau mot de passe (saisie, critères, différents,
enregistrement, terminé, lien indisponible).

Écarts volontaires : note « Code d'exemple pour cette maquette » remplacée par un texte
utile au même endroit ; écran « Modifier mon adresse e-mail » ajouté (absent du Figma).
Au-dessus de 1 % : 12-6559 (1,10 %, anticrénelage), 12-6963 (1,01 %, texte remplacé).

## 03A Fil & interactions — détail

66 cadres Figma de 390 × 844. Chaque case correspond à un écran ou état à valider en CI.

### 13 — Fil d’actualité (15)

- [ ] `91:1194` — Fil d'actualité
- [ ] `91:1301` — Chargement
- [ ] `91:1383` — Fil vide
- [ ] `91:1459` — Erreur
- [ ] `91:1540` — Création ouverte
- [ ] `91:1660` — Publication enregistrée
- [ ] `97:13854` — Informations ouvertes
- [ ] `97:14018` — Republier
- [ ] `97:14176` — Publication republiée
- [ ] `97:14361` — J'aime actif
- [ ] `93:6276` — Fil d'actualité — Clair
- [ ] `97:14687` — Informations ouvertes — Clair
- [ ] `97:14851` — Republier — Clair
- [ ] `97:15009` — Publication republiée — Clair
- [ ] `97:15194` — J'aime actif — Clair

### 14 — Menu Yann (2)

- [ ] `91:1772` — Menu Yann
- [ ] `93:6344` — Menu Yann — Clair

### 15 — Formats de publication (12)

- [x] `91:1886` — Publication photo
- [x] `91:1966` — Publication texte
- [x] `91:2047` — Publication carrousel
- [x] `91:2137` — Publication vidéo
- [x] `91:2224` — Publication combiné
- [x] `91:2310` — Publication vidéo chargement
- [x] `91:2394` — Publication vidéo indisponible
- [x] `97:14539` — Publication avec badge officiel
- [x] `93:6430` — Publication photo — Clair
- [x] `97:15372` — Publication avec badge officiel — Clair
- [x] `336:103708` — Options du post ouvertes — Sombre
- [x] `336:103858` — Options du post ouvertes — Clair

### 16 — Visionneuse photo et lecteur vidéo (9)

- [x] `91:2478` — Visionneuse photo
- [x] `91:2572` — Lecteur vidéo
- [x] `91:2516` — Photo zoomée
- [x] `91:2607` — Vidéo terminée
- [x] `91:2554` — Commandes masquées
- [x] `91:2642` — Chargement
- [x] `91:2676` — Média indisponible
- [x] `93:6481` — Visionneuse photo — Clair
- [x] `93:6520` — Lecteur vidéo — Clair

### 17 — Détail de publication (4)

- [x] `91:2701` — Détail de publication
- [x] `91:2782` — Détail du Combiné
- [x] `91:2867` — Publication indisponible
- [x] `93:6555` — Détail de publication — Clair

### 18 — Commentaires (7)

- [x] `91:2912` — Commentaires — Partiel
- [x] `91:3036` — Commentaires — Développé
- [x] `91:3150` — Commentaires — Clavier ouvert
- [x] `91:3317` — Commentaires — Envoi en cours
- [x] `91:3441` — Commentaires — Échec d’envoi
- [x] `91:3563` — Commentaires — Aucun commentaire
- [x] `93:6619` — Commentaires — Partiel — Clair

### 19 — Réponses aux commentaires (6)

- [x] `91:3642` — Réponses aux commentaires
- [x] `91:3760` — Réponse en rédaction
- [x] `91:3934` — Chargement des réponses
- [x] `91:4025` — Aucune réponse
- [x] `91:4115` — Échec de chargement
- [x] `93:6734` — Réponses aux commentaires — Clair

### 20 — Partage de publication (11)

- [x] `91:4207` — Partage — Aucun destinataire
- [x] `91:4315` — Partage — Plusieurs destinataires
- [x] `91:4426` — Partage — Recherche avec résultats
- [x] `91:4518` — Partage — Aucun résultat
- [x] `91:4604` — Partage — Envoi en cours
- [x] `91:4716` — Partage — Partage envoyé
- [x] `91:4829` — Partage — Échec d’envoi
- [x] `91:4942` — Partage — Lien copié
- [x] `91:5052` — Partage — Accès limité
- [—] `91:5159` — Feuille de partage native — Référence (feuille du système, ouverte par « Partager via… » avec `share_plus` : non dessinée par l'app)
- [x] `93:6842` — Partage — Aucun destinataire — Clair

## 03A — avancement par section

- [x] 13 Fil d'actualité (15 cadres) — fil, chargement, vide, erreur, création ouverte, publication enregistrée, informations, republier, republiée, J'aime actif ; sombre + clair
- [x] 14 Menu Yann (2 cadres)
- [x] 15 Formats de publication (12 cadres) — photo, texte, carrousel, vidéo (lecture, chargement, indisponible), Combiné, badge officiel, menu d'options ; liste sans Moments avec filets ; 11/12 < 1 % (la 12e est la référence défectueuse 97-15372)
- [x] 16 Visionneuse photo et lecteur vidéo (9 cadres) — 9/9 < 1 % ; `lib/features/fil/visionneuse.dart`
- [x] 17 Détail de publication (4 cadres) — `lib/features/fil/detail.dart` ; 2/4 < 1 %, 91-2701 et 91-2782 à 1,0-1,1 % (« Profil » actif dans la barre du Figma)
- [x] 18 Commentaires (7 cadres) — 7/7 < 1 % ; `lib/features/fil/commentaires.dart`
- [x] 19 Réponses aux commentaires (6 cadres) — 6/6 < 1 % ; mode « Réponses » de `PanneauCommentaires`
- [x] 20 Partage de publication (11 cadres) — 10/10 < 1 % + 1 référence système ; `lib/features/fil/partage.dart`

Écarts connus (erreurs du Figma, ne pas « corriger » le code pour les suivre) :
- 97-14687, 97-14851, 97-15009, 97-15194 (« … — Clair ») : fond du cadre noir avec un contenu en thème clair dans le Figma → référence défectueuse ; le rendu clair correct est celui de 93-6276.
- 97-15372 (badge officiel — Clair) : même défaut de fond noir → défectueuse ; le rendu clair correct est celui de 93-6430.
- Section 17 (91-2701, 91-2782, 91-2867, 93-6555) : la barre du bas est placée en haut dans le Figma → références recomposées sans retouche dans `figma-exports/03A-fil/ref-corrigees/` (la CI les copie par-dessus `ref/`).
- Texte introductif : graisse 400 dans 20 cadres, 600 dans 4 anciens (91-1194, 91-1540, 91-1660, 93-6276) → on suit 400.

Méthode établie pour 03A (à réutiliser) :
- Boucle rapide : l'APK est dans un job parallèle ; lire l'écart dès la fin du job « flutter » (≈ 2 min 30) via `gh api repos/DavenBANKA/Brainet/actions/jobs/<id>/logs` (les journaux du run complet ne sont disponibles qu'à la fin de l'APK).
- Captures plein écran (section 16) : boucle `immersifs` ; panneaux au-dessus du fil (section 18) : boucle `panneaux` (paramètre `dessus` de `cadreFil`) ; clavier iOS = image de référence `fixtures/03A/clavier.png` + `viewInsets` 278.
- Icônes du Figma extraites des SVG de composants : `tool/figma/extraire_picto.py` → `lib/ui/pictos.dart` (jamais tracées à la main).
- Photos de démonstration des captures découpées dans les références : `test/figma/fixtures/<page>/`.
- Écran = `FilScreen(etat:, superposition:, toast:, publications:, moments:, avecMoments:, separateurs:)` — toujours passer `etat:` dans les captures, sinon l'écran charge l'API et affiche « vide » ;
- Formats : `PublicationVue(format: FormatPublication.x, etatVideo:, officiel:, titre:, medias:, surtitre:, sousTitre:, legende:)` rendus par `CartePublication` ; captures dans `test/figma/fil_figma_test.dart`.

## 08A Profil & activité — détail


### 88 — Mon profil (28)

- [x] `174:44049` — 88.1 — Profil complet — Sombre
- [x] `174:44453` — 88.1 — Profil complet — Clair
- [x] `268:56226` — 88.2 — Sans biographie — Sombre
- [x] `268:56349` — 88.2 — Sans biographie — Clair
- [x] `268:56472` — 88.3 — Sans publication — Sombre
- [x] `268:56600` — 88.3 — Sans publication — Clair
- [x] `268:56728` — 88.4 — Moment actif — Sombre
- [x] `268:56852` — 88.4 — Moment actif — Clair
- [x] `268:56976` — 88.5 — Avec badge — Sombre
- [x] `268:57101` — 88.5 — Avec badge — Clair
- [x] `268:57226` — 88.6 — Sans badge — Sombre
- [x] `268:57349` — 88.6 — Sans badge — Clair
- [x] `268:57472` — 88.7 — Plusieurs liens — Sombre
- [x] `268:57596` — 88.7 — Plusieurs liens — Clair
- [x] `268:57720` — 88.8 — Chargement — Sombre
- [x] `268:57850` — 88.8 — Chargement — Clair
- [x] `268:57980` — 88.9 — Erreur — Sombre
- [x] `268:58108` — 88.9 — Erreur — Clair
- [x] `268:58236` — 88.10 — Compte temporairement restreint — Sombre
- [x] `268:58364` — 88.10 — Compte temporairement restreint — Clair
- [x] `268:58492` — 88.11 — Profil long — Sombre
- [x] `268:58615` — 88.11 — Profil long — Clair
- [x] `268:58738` — 88.12 — En-tête réduit — Sombre
- [x] `268:58864` — 88.12 — En-tête réduit — Clair
- [x] `268:58990` — 88.13 — Avatar agrandi — Sombre
- [x] `268:59118` — 88.13 — Avatar agrandi — Clair
- [x] `268:59246` — 88.14 — Liens ouverts — Sombre
- [x] `268:59378` — 88.14 — Liens ouverts — Clair

### 89 — Profil d’un membre (30)

- [x] `174:44863` — 89.1 — Public non suivi — Sombre
- [x] `174:45268` — 89.1 — Public non suivi — Clair
- [x] `174:45673` — 89.2 — Compte privé — Sombre
- [x] `174:45802` — 89.2 — Compte privé — Clair
- [x] `174:45931` — 89.3 — Compte bloqué par utilisateur — Sombre
- [x] `174:46061` — 89.3 — Compte bloqué par utilisateur — Clair
- [x] `268:59538` — 89.4 — Suivi — Sombre
- [x] `268:59643` — 89.4 — Suivi — Clair
- [x] `268:59748` — 89.5 — Demande en attente — Sombre
- [x] `268:59818` — 89.5 — Demande en attente — Clair
- [x] `268:59888` — 89.6 — Vous suit — Sombre
- [x] `268:59994` — 89.6 — Vous suit — Clair
- [x] `268:60100` — 89.7 — Suivi mutuel — Sombre
- [x] `268:60206` — 89.7 — Suivi mutuel — Clair
- [x] `268:60312` — 89.8 — Profil indisponible — Sombre
- [x] `268:60421` — 89.8 — Profil indisponible — Clair
- [x] `268:60530` — 89.9 — Moment actif — Sombre
- [x] `268:60636` — 89.9 — Moment actif — Clair
- [x] `268:60742` — 89.10 — Avec badge — Sombre
- [x] `268:60849` — 89.10 — Avec badge — Clair
- [x] `268:60956` — 89.11 — Sans badge — Sombre
- [x] `268:61061` — 89.11 — Sans badge — Clair
- [x] `268:61166` — 89.12 — Message non autorisé — Sombre
- [x] `268:61313` — 89.12 — Message non autorisé — Clair
- [x] `268:61460` — 89.13 — Chargement — Sombre
- [x] `268:61572` — 89.13 — Chargement — Clair
- [x] `268:61684` — 89.14 — Erreur — Sombre
- [x] `268:61794` — 89.14 — Erreur — Clair
- [x] `268:61904` — 89.15 — Sans contenu — Sombre
- [x] `268:62029` — 89.15 — Sans contenu — Clair

### 90 — Contenus du profil (36)

- [x] `174:46197` — 90.1 — Publications — Sombre
- [x] `174:46878` — 90.1 — Publications — Clair
- [x] `268:62184` — 90.2 — Reels — Sombre
- [x] `268:62328` — 90.2 — Reels — Clair
- [x] `268:62472` — 90.3 — Combinés — Sombre
- [x] `268:62598` — 90.3 — Combinés — Clair
- [x] `268:62724` — 90.4 — Identifications — Sombre
- [x] `268:62839` — 90.4 — Identifications — Clair
- [x] `268:62954` — 90.5 — Gestion identification — Sombre
- [x] `268:63075` — 90.5 — Gestion identification — Clair
- [x] `268:63196` — 90.6 — Publications vides · Mon profil — Sombre
- [x] `268:63315` — 90.6 — Publications vides · Mon profil — Clair
- [x] `268:63434` — 90.7 — Reels vides · Mon profil — Sombre
- [x] `268:63553` — 90.7 — Reels vides · Mon profil — Clair
- [x] `268:63672` — 90.8 — Combinés vides · Mon profil — Sombre
- [x] `268:63791` — 90.8 — Combinés vides · Mon profil — Clair
- [x] `268:63910` — 90.9 — Identifications vides · Mon profil — Sombre
- [x] `268:64027` — 90.9 — Identifications vides · Mon profil — Clair
- [x] `268:64144` — 90.10 — Publications vides · Membre — Sombre
- [x] `268:64261` — 90.10 — Publications vides · Membre — Clair
- [x] `268:64378` — 90.11 — Reels vides · Membre — Sombre
- [x] `268:64495` — 90.11 — Reels vides · Membre — Clair
- [x] `268:64612` — 90.12 — Combinés vides · Membre — Sombre
- [x] `268:64729` — 90.12 — Combinés vides · Membre — Clair
- [x] `268:64846` — 90.13 — Identifications vides · Membre — Sombre
- [x] `268:64963` — 90.13 — Identifications vides · Membre — Clair
- [x] `268:65080` — 90.14 — Chargement — Sombre
- [x] `268:65200` — 90.14 — Chargement — Clair
- [x] `268:65320` — 90.15 — Pagination — Sombre
- [x] `268:65435` — 90.15 — Pagination — Clair
- [x] `268:65550` — 90.16 — Erreur — Sombre
- [x] `268:65669` — 90.16 — Erreur — Clair
- [x] `268:65788` — 90.17 — Contenu indisponible — Sombre
- [x] `268:65906` — 90.17 — Contenu indisponible — Clair
- [x] `268:66024` — 90.18 — Publication épinglée — Sombre
- [x] `268:66140` — 90.18 — Publication épinglée — Clair

### 91 — Abonnés (26)

- [x] `174:47565` — 91.1 — Liste — Sombre
- [x] `174:47733` — 91.1 — Liste — Clair
- [x] `268:80480` — 91.2 — Recherche — Sombre
- [x] `268:80608` — 91.2 — Recherche — Clair
- [x] `268:80736` — 91.3 — Aucun résultat — Sombre
- [x] `268:80800` — 91.3 — Aucun résultat — Clair
- [x] `268:80864` — 91.4 — Aucun abonné — Sombre
- [x] `268:80927` — 91.4 — Aucun abonné — Clair
- [x] `268:80990` — 91.5 — Chargement — Sombre
- [x] `268:81058` — 91.5 — Chargement — Clair
- [x] `268:81126` — 91.6 — Pagination — Sombre
- [x] `268:81188` — 91.6 — Pagination — Clair
- [x] `268:81250` — 91.7 — Erreur — Sombre
- [x] `268:81316` — 91.7 — Erreur — Clair
- [x] `268:81382` — 91.8 — Compte inaccessible — Sombre
- [x] `268:81445` — 91.8 — Compte inaccessible — Clair
- [x] `268:81508` — 91.9 — Liste masquée — Sombre
- [x] `268:81572` — 91.9 — Liste masquée — Clair
- [x] `268:81636` — 91.10 — Menu abonné — Sombre
- [x] `268:81793` — 91.10 — Menu abonné — Clair
- [x] `268:81950` — 91.11 — Confirmation retrait — Sombre
- [x] `268:82019` — 91.11 — Confirmation retrait — Clair
- [x] `268:82088` — 91.12 — Retrait réussi — Sombre
- [x] `268:82150` — 91.12 — Retrait réussi — Clair
- [x] `268:82212` — 91.13 — Échec retrait — Sombre
- [x] `268:82281` — 91.13 — Échec retrait — Clair

### 92 — Abonnements (24)

- [x] `174:47907` — 92.1 — Liste — Sombre
- [x] `174:48075` — 92.1 — Liste — Clair
- [x] `268:82376` — 92.2 — Recherche — Sombre
- [x] `268:82504` — 92.2 — Recherche — Clair
- [x] `268:82632` — 92.3 — Aucun résultat — Sombre
- [x] `268:82696` — 92.3 — Aucun résultat — Clair
- [x] `268:82760` — 92.4 — Aucun abonnement — Sombre
- [x] `268:82823` — 92.4 — Aucun abonnement — Clair
- [x] `268:82886` — 92.5 — Chargement — Sombre
- [x] `268:82954` — 92.5 — Chargement — Clair
- [x] `268:83022` — 92.6 — Pagination — Sombre
- [x] `268:83084` — 92.6 — Pagination — Clair
- [x] `268:83146` — 92.7 — Erreur — Sombre
- [x] `268:83212` — 92.7 — Erreur — Clair
- [x] `268:83278` — 92.8 — Menu de relation — Sombre
- [x] `268:83439` — 92.8 — Menu de relation — Clair
- [x] `268:83600` — 92.9 — Confirmation compte privé — Sombre
- [x] `268:83669` — 92.9 — Confirmation compte privé — Clair
- [x] `268:83738` — 92.10 — Ne plus suivre réussi — Sombre
- [x] `268:83800` — 92.10 — Ne plus suivre réussi — Clair
- [x] `268:83862` — 92.11 — Sourdine publications — Sombre
- [x] `268:83931` — 92.11 — Sourdine publications — Clair
- [x] `268:84000` — 92.12 — Sourdine Moments — Sombre
- [x] `268:84069` — 92.12 — Sourdine Moments — Clair

### 93 — Modifier le profil (50)

- [x] `174:48249` — 93.1 — Aucun changement — Sombre
- [x] `174:48327` — 93.1 — Aucun changement — Clair
- [x] `268:84162` — 93.2 — Modifications actives — Sombre
- [x] `268:84206` — 93.2 — Modifications actives — Clair
- [x] `268:84250` — 93.3 — Clavier ouvert — Sombre
- [x] `268:84361` — 93.3 — Clavier ouvert — Clair
- [x] `268:84472` — 93.4 — Enregistrement en cours — Sombre
- [x] `268:84517` — 93.4 — Enregistrement en cours — Clair
- [x] `268:84562` — 93.5 — Succès — Sombre
- [x] `268:84611` — 93.5 — Succès — Clair
- [x] `268:84660` — 93.6 — Échec avec modifications conservées — Sombre
- [x] `268:84707` — 93.6 — Échec avec modifications conservées — Clair
- [x] `268:84754` — 93.7 — Avatar téléversement — Sombre
- [x] `268:84799` — 93.7 — Avatar téléversement — Clair
- [x] `268:84844` — 93.8 — Menu photo — Sombre
- [x] `268:84899` — 93.8 — Menu photo — Clair
- [x] `268:84954` — 93.9 — Permission appareil photo — Sombre
- [x] `268:85005` — 93.9 — Permission appareil photo — Clair
- [x] `268:85056` — 93.10 — Permission galerie — Sombre
- [x] `268:85107` — 93.10 — Permission galerie — Clair
- [x] `268:85158` — 93.11 — Permission refusée — Sombre
- [x] `268:85209` — 93.11 — Permission refusée — Clair
- [x] `268:85260` — 93.12 — Recadrage avatar — Sombre
- [x] `268:85313` — 93.12 — Recadrage avatar — Clair
- [x] `268:85366` — 93.13 — Photo agrandie — Sombre
- [x] `268:85415` — 93.13 — Photo agrandie — Clair
- [x] `268:85464` — 93.14 — Supprimer photo confirmation — Sombre
- [x] `268:85516` — 93.14 — Supprimer photo confirmation — Clair
- [x] `268:85568` — 93.15 — Pseudo disponible — Sombre
- [x] `268:85618` — 93.15 — Pseudo disponible — Clair
- [x] `268:85668` — 93.16 — Pseudo indisponible — Sombre
- [x] `268:85718` — 93.16 — Pseudo indisponible — Clair
- [x] `268:85768` — 93.17 — Pseudo vérification — Sombre
- [x] `268:85818` — 93.17 — Pseudo vérification — Clair
- [x] `268:85868` — 93.18 — Pseudo format invalide — Sombre
- [x] `268:85918` — 93.18 — Pseudo format invalide — Clair
- [x] `268:85968` — 93.19 — Information fréquence — Sombre
- [x] `268:86018` — 93.19 — Information fréquence — Clair
- [x] `268:86068` — 93.20 — Aperçu du profil — Sombre
- [x] `268:86137` — 93.20 — Aperçu du profil — Clair
- [x] `268:86206` — 93.21 — Liste liens — Sombre
- [x] `268:86263` — 93.21 — Liste liens — Clair
- [x] `268:86320` — 93.22 — Ajouter lien clavier — Sombre
- [x] `268:86443` — 93.22 — Ajouter lien clavier — Clair
- [x] `268:86566` — 93.23 — Réordonner liens — Sombre
- [x] `268:86623` — 93.23 — Réordonner liens — Clair
- [x] `268:86680` — 93.24 — URL invalide — Sombre
- [x] `268:86737` — 93.24 — URL invalide — Clair
- [x] `268:86794` — 93.25 — Confirmation abandon — Sombre
- [x] `268:86845` — 93.25 — Confirmation abandon — Clair

### 94 — Menu du profil (42)

- [x] `174:48411` — 94.1 — Menu compact membre — Sombre
- [x] `174:48814` — 94.1 — Menu compact membre — Clair
- [x] `328:12696` — 94.2 — Menu de Mon profil — Sombre
- [x] `328:12832` — 94.2 — Menu de Mon profil — Clair
- [x] `328:12968` — 94.3 — Menu compte privé non suivi — Sombre
- [x] `328:13104` — 94.3 — Menu compte privé non suivi — Clair
- [x] `328:13240` — 94.4 — Confirmation blocage — Sombre
- [x] `328:13372` — 94.4 — Confirmation blocage — Clair
- [x] `328:13504` — 94.5 — Menu compte bloqué — Sombre
- [x] `328:13639` — 94.5 — Menu compte bloqué — Clair
- [x] `328:13774` — 94.6 — Confirmation déblocage — Sombre
- [x] `328:13906` — 94.6 — Confirmation déblocage — Clair
- [x] `328:14038` — 94.7 — Lien copié — Sombre
- [x] `328:14168` — 94.7 — Lien copié — Clair
- [x] `328:14298` — 94.8 — Partage système — Sombre
- [x] `328:14435` — 94.8 — Partage système — Clair
- [x] `328:14572` — 94.9 — Publications en sourdine — Sombre
- [x] `328:14707` — 94.9 — Publications en sourdine — Clair
- [x] `328:14842` — 94.10 — Moments en sourdine — Sombre
- [x] `328:14977` — 94.10 — Moments en sourdine — Clair
- [x] `328:15112` — 94.11 — Action en cours — Sombre
- [x] `328:15240` — 94.11 — Action en cours — Clair
- [x] `328:15368` — 94.12 — Action confirmée — Sombre
- [x] `328:15498` — 94.12 — Action confirmée — Clair
- [x] `328:15628` — 94.13 — Échec de l’action — Sombre
- [x] `328:15760` — 94.13 — Échec de l’action — Clair
- [x] `328:15892` — 94.14 — Signalement · motifs — Sombre
- [x] `328:16034` — 94.14 — Signalement · motifs — Clair
- [x] `328:16176` — 94.15 — Signalement · précisions — Sombre
- [x] `328:16311` — 94.15 — Signalement · précisions — Clair
- [x] `328:16446` — 94.16 — Signalement · clavier — Sombre
- [x] `328:16646` — 94.16 — Signalement · clavier — Clair
- [x] `328:16846` — 94.17 — Signalement · envoi — Sombre
- [x] `328:16974` — 94.17 — Signalement · envoi — Clair
- [x] `328:17102` — 94.18 — Signalement reçu — Sombre
- [x] `328:17232` — 94.18 — Signalement reçu — Clair
- [x] `328:17362` — 94.19 — Signalement · échec — Sombre
- [x] `328:17497` — 94.19 — Signalement · échec — Clair
- [x] `328:17632` — 94.20 — Confirmation ne plus suivre — Sombre
- [x] `328:17764` — 94.20 — Confirmation ne plus suivre — Clair
- [x] `328:17896` — 94.21 — Ne plus suivre confirmé — Sombre
- [x] `328:18026` — 94.21 — Ne plus suivre confirmé — Clair

### 95 — Accès Paramètres (10)

- [x] `174:49223` — 95.1 — Accès depuis profil — Sombre
- [x] `174:49627` — 95.1 — Accès depuis profil — Clair
- [x] `174:50031` — 95.2 — Aperçu Paramètres — Sombre
- [x] `174:50113` — 95.2 — Aperçu Paramètres — Clair
- [x] `174:55236` — 95.3 — Retour profil défilé — Sombre
- [x] `174:55620` — 95.3 — Retour profil défilé — Clair
- [x] `174:56004` — 95.4 — Paramètres Chargement — Sombre
- [x] `174:56039` — 95.4 — Paramètres Chargement — Clair
- [x] `174:56074` — 95.5 — Paramètres Erreur — Sombre
- [x] `174:56107` — 95.5 — Paramètres Erreur — Clair

### 96 — Activité et notifications (54)

- [x] `174:50201` — 96.1 — Activité récente Tout — Sombre
- [x] `174:50381` — 96.1 — Activité récente Tout — Clair
- [x] `174:50561` — 96.2 — Filtre Abonnements — Sombre
- [x] `174:50683` — 96.2 — Filtre Abonnements — Clair
- [x] `174:50805` — 96.3 — Filtre Mentions — Sombre
- [x] `174:50958` — 96.3 — Filtre Mentions — Clair
- [x] `174:51111` — 96.4 — Filtre Communautés — Sombre
- [x] `174:51206` — 96.4 — Filtre Communautés — Clair
- [x] `174:51301` — 96.5 — Badge et parrainage — Sombre
- [x] `174:51358` — 96.5 — Badge et parrainage — Clair
- [x] `174:51415` — 96.6 — Alertes sécurité — Sombre
- [x] `174:51472` — 96.6 — Alertes sécurité — Clair
- [x] `328:92586` — 96.7 — Notifications non lues — Sombre
- [x] `328:92754` — 96.7 — Notifications non lues — Clair
- [x] `328:92913` — 96.8 — Filtre Interactions — Sombre
- [x] `328:93070` — 96.8 — Filtre Interactions — Clair
- [x] `328:93227` — 96.9 — Tout lu — Sombre
- [x] `328:93357` — 96.9 — Tout lu — Clair
- [x] `328:93487` — 96.10 — Chargement — Sombre
- [x] `328:93591` — 96.10 — Chargement — Clair
- [x] `328:93695` — 96.11 — Pagination — Sombre
- [x] `328:93831` — 96.11 — Pagination — Clair
- [x] `328:93967` — 96.12 — Erreur avec Réessayer — Sombre
- [x] `328:94062` — 96.12 — Erreur avec Réessayer — Clair
- [x] `328:94157` — 96.13 — Liste vide — Sombre
- [x] `328:94251` — 96.13 — Liste vide — Clair
- [x] `328:94345` — 96.14 — Notifications regroupées — Sombre
- [x] `328:94480` — 96.14 — Notifications regroupées — Clair
- [x] `328:94615` — 96.15 — Contenu indisponible — Sombre
- [x] `328:94710` — 96.15 — Contenu indisponible — Clair
- [x] `328:94805` — 96.16 — Demande acceptée — Sombre
- [x] `328:94937` — 96.16 — Demande acceptée — Clair
- [x] `328:95069` — 96.17 — Demande refusée — Sombre
- [x] `328:95179` — 96.17 — Demande refusée — Clair
- [x] `328:95289` — 96.18 — Collaboration acceptée — Sombre
- [x] `328:95402` — 96.18 — Collaboration acceptée — Clair
- [x] `328:95515` — 96.19 — Collaboration refusée — Sombre
- [x] `328:95625` — 96.19 — Collaboration refusée — Clair
- [x] `328:95735` — 96.20 — Tout marquer comme lu · en cours — Sombre
- [x] `328:95846` — 96.20 — Tout marquer comme lu · en cours — Clair
- [x] `328:95957` — 96.21 — Échec de l’action — Sombre
- [x] `328:96074` — 96.21 — Échec de l’action — Clair
- [x] `328:96191` — 96.22 — Retour conservé · Mentions — Sombre
- [x] `328:96329` — 96.22 — Retour conservé · Mentions — Clair
- [x] `328:96467` — 96.23 — Suivi confirmé — Sombre
- [x] `328:96580` — 96.23 — Suivi confirmé — Clair
- [x] `328:96693` — 96.24 — Demande acceptation · en cours — Sombre
- [x] `328:96803` — 96.24 — Demande acceptation · en cours — Clair
- [x] `328:96913` — 96.25 — Collaboration · en cours — Sombre
- [x] `328:97023` — 96.25 — Collaboration · en cours — Clair
- [x] `328:97133` — 96.26 — Invitation groupe acceptée — Sombre
- [x] `328:97246` — 96.26 — Invitation groupe acceptée — Clair
- [x] `328:97359` — 96.27 — Invitation groupe refusée — Sombre
- [x] `328:97469` — 96.27 — Invitation groupe refusée — Clair

Méthode 08A :
- Section 96 : données des captures générées depuis les nœuds Figma par `tool/figma/generer_activite.py` (écrit aussi les vignettes dans `fixtures/08A/act_*`). Même méthode réutilisable pour les listes longues des pages suivantes.
- Figma défectueux : 95.5 Clair (174-56107) — bouton « Réessayer » blanc sur blanc, libellé invisible.
- Figma défectueux : 90.4 « Identifications » (268-62724 / 268-62839) — en-tête réduit cassé (nom compressé à 64 de large, « 24 publicati ons » sur 4 lignes) → l'app garde l'en-tête réduit normal (≈ 7 %).
- Onglets « encadrés » (actif 100,5 bordé de 2) dans 90.2-90.13 : `OngletsProfil(encadre: true)`.
- Figma corrigé par le design system : 89.4 « Suivi » et 89.5 « Demande en attente » et 89.7 « Suivi mutuel » gardent par erreur « Suivre » / « Demander ». Le composant `Yann/Recherche/Résultat personne` (112:10423, 112:10431) définit « Abonné » / « Demandé » en bouton surface → l'app suit le design system ; le bouton est exclu de la mesure (`masques.json`).
- Grille de contenus : la « Tuile de publication » du Figma est une instance de publication écrasée (défaut) → l'app affiche une vraie tuile ; zones exclues de la mesure par `figma-exports/08A-profil/ref/masques.json`.
- Captures : `test/figma/profil_figma_test.dart`, une entrée par paire (sombre, clair).

## Points ouverts (à décider par Daven)

- Menu du profil : blocage, déblocage, sourdine et signalement d'un compte n'ont pas de route vérifiée côté serveur. L'app appelle `POST /api/social/block`, `/api/social/unblock`, `/api/reports` → à confirmer ou créer dans Daven-backend ; en cas d'erreur l'app affiche « L'action n'a pas abouti ».

- Modifier le profil : `POST /api/social/profile/update` n'enregistre ni `username`, ni `pronouns`, ni `links` (seulement nom, bio, localisation, avatar). L'app les envoie déjà → à ajouter côté serveur (et une route de disponibilité du pseudo ; l'app passe aujourd'hui par la recherche de membres).

- « Retirer cet abonné » : aucune route côté serveur. L'app appelle `POST /api/social/followers/remove` (`followerId`) → à créer dans Daven-backend ; d'ici là l'app affiche « Le retrait a échoué ».

- Réponses aux commentaires : le serveur (`POST /api/social/posts/:id/comments`) ignore `parentId` → l'app l'envoie déjà, il faut l'enregistrer côté backend (`parent_id`) pour que les réponses restent rattachées.

- Turnstile en mode `enforce` bloquerait l'app → prévoir une exemption mobile avant.
- Liens des e-mails → ouvrir l'app : configurer App Links / Universal Links.
- Google sur mobile : fournir les valeurs Firebase au build (`--dart-define=FIREBASE_*`).

## Journal

- 29/11/2026 (après-midi) — Notifications du téléphone façon Facebook : autorisation demandée une fois après la connexion (refus respecté), canaux Messages / Appels / Activité, icône de notification monochrome, pastille chiffrée sur l'icône (nombre de non-lues envoyé par l'API), effacée à l'ouverture de l'app ; notification d'appel entrant qui rouvre l'écran d'appel. Écart volontaire au Figma 07A : hashtag suggéré « #yann » au lieu de « #brainet » (6 cadres 151-93517… échouent à 0,1 %).

- 29/11/2026 — Appels et lives : moteur WebRTC (`lib/features/appels/rtc.dart`, flutter_webrtc, même protocole que le site), écran d'appel façon WhatsApp et appels entrants partout (`appels.dart`, installé dans `main.dart`), boutons d'appel des conversations et des espaces branchés, onglet « Live » des Reels → `lives.dart` (liste, studio, salle). Badge masqué (`badgeOuvert = false`), réponses aux Moments, assistance IA (/api/ai/rewrite), lien profil depuis les messages. Android : minSdk 23, signature par `android/key.properties` (hors dépôt). Test `screens_test` 390 px : golden `welcome.png` à régénérer depuis le renommage (échouait déjà avant).

- 28/11/2026 (soir) — 07B : masques sur figma-exports (50 cadres « Clair » dessinés en sombre exclus du décompte, cartes non thémées masquées) ; figma_diff gère `_exclus` ; panneaux de lecture recalés ; parcours du Combiné branché dans « Créer » (galerie, Mémo, assemblage, réorganisation, présentation, aperçu, POST /api/social/combined). 08B : CI ajoutée, section 97 (paramètres) 16/16. CI : envoi d'artefacts non bloquant (quota de stockage GitHub atteint).

- 28/11/2026 — 07B Combiné, sections 74 à 87 (234 écrans) : introduction, choix de partie, parties Post et Mémo, partie ajoutée, assemblage, modification, réorganisation, retrait, présentation, aperçu final, publication, lecture du Combiné et d'une partie. CI : 118/234 sous 1 %. Défauts Figma relevés : 50 cadres « Clair » rendus en sombre (vues 01 de 74-81, 75 vues 02-05, toute la section 78 et 82), cartes de partie de 79 non thémées en clair, dialogues 79/80 décalés (contenu remonté). Restent approximatifs : panneaux et dialogues de 86/87, Long Combiné, Fin de lecture.

- 28/11/2026 — 07A, branchements demandés par Daven : galerie de l'appareil (photo_manager 3.12 : autorisation, accès limité, refus → paramètres, vignettes et durées), Reel complet (galerie vidéos → aperçu avec durée contrôlée → légende → publication), Moment photo/vidéo publié, collaborateurs envoyés via /api/social/collab, dialogue d'abandon avec brouillon (Légende, Mémo, Moment), assistance IA sur les vraies routes (improve-text, hashtags).

- 28/11/2026 — 07A terminée : 336/346 < 1 %. Parcours réels : Créer → médias → cadrage → légende (mentions, hashtags, lieu, collaborateurs, assistance) → publication ; Mémo et Moment texte publiés. Reel : l'ancien compositeur reste branché (pas de vignette vidéo sans extension) ; écrans 70 prêts.

- 28/11/2026 — 03B terminée : 63/66 < 1 % ; test de bout en bout `test/explorer_flow_test.dart` ; onglet Explorer, profils et publications ouverts depuis la recherche branchés.

- 28/11/2026 — 03B : 66 cadres recensés, page ajoutée à la CI ; sections 26 (découverte, recherche active, historique) et 27 (Publications : grille, squelette, suite, erreur, fin).

- 26/11/2026 — 08A terminée : sections 95 (accès Paramètres) et 96 (activité, 54/54 du premier coup, données générées depuis le Figma).

- 26/11/2026 — 08A section 94 (menu du profil) : 42/42 < 1 % du premier coup.

- 26/11/2026 — 08A section 93 (Modifier le profil) : 48/50 < 1 %, 93.6 « Échec » à 1,0-1,1 %.

- 25/11/2026 — 08A : bouton de suivi « Abonné » / « Demandé » aligné sur le design system ; sections 91-92 (abonnés, abonnements) 50/50 < 1 % du premier coup ; nouveaux jetons `feuille` et `destructif`.

- 25/11/2026 — 08A : sections 88 (Mon profil), 89 (profil d'un membre), 90 (contenus) — 94 cadres, 92 < 1 % du premier coup ou presque ; écrans `lib/features/profil/`.

- 25/11/2026 — 03A terminée : sections 19 (réponses) et 20 (partage) du premier coup.

- 25/11/2026 — CI accélérée (APK en parallèle). 03A sections 16 (visionneuse, lecteur), 17 (détail, Combiné, indisponible) et 18 (commentaires : partiel, développé, clavier, envoi, échec, vide).

- 25/11/2026 — 03A section 15 : formats de publication, états vidéo, badge officiel, menu d'options (« Signaler » en rouge, couleur `danger`) ; lecture des formats depuis l'API comme le site (albums, vidéo, Combiné via `extra`).

- 25/11/2026 — Revue du travail de GPT (3 cadres hors objectif, icônes tracées à la main) ; reprise : kit social exact, sections 13 et 14 (17 cadres, 12 < 1 %, 4 références Figma défectueuses).

- 25/11/2026 — Page 02 terminée (39 écrans), guide `AGENTS.md`, feuille de route `ETAPES.md`, export Figma complet sur `figma-exports`.
- 25/11/2026 — 03A : 66 cadres recensés depuis `figma-exports/03A-fil/index.json`.
- 29/11/2026 — 08B : sections 98 à 106 et 108 (parrainage) ; 238/238 écrans implémentés sous 1 %. CI GitHub bloquée (facturation) : mesure faite en local avec Flutter 3.50.1.
- 29/11/2026 (suite) — 08B : sections 107 (favoris : publication, Reel et Combiné réutilisent 03A/04), 109 à 125 (filleuls, remises, badge, offre, paiement, résultat, gestion, aide, feedback, assistance, à propos, documents juridiques, déconnexion, suppression du compte) ; 580/586 sous 1 %. Cadre de test : indicateur d'accueil réglable (cadres courts du Figma). Mesures locales (Flutter 3.50.1), CI toujours bloquée par la facturation.
- 29/11/2026 (nuit) — 08B branchée : ParcoursParametres remplace SettingsScreen (Fil, Profil) ; apparence → Session.setTheme ; déconnexion → Session.signOut. Données encore d'exemple.
- 29/11/2026 (nuit, suite) — Création de groupe privé (2 étapes) et de communauté (4 étapes) au niveau du web, branchées sur l'API. 08B branchée sur l'API : informations personnelles, sécurité (sessions, mot de passe), confidentialité, notifications, langue, thème, comptes bloqués (/api/me/blocks), favoris, parrainage, badge (statut, offres, paiement, liste d'attente), assistance (/api/member/support/tickets), feedback, suppression du compte. Correctif : un 401 sur une vérification de mot de passe ne déconnecte plus. Tests : creation_espaces_test, parametres_donnees_test.
- 29/11/2026 — 04 Reels branchés (ReelsEnDirect remplace l'ancien onglet). 05 Messages branchés : MessagesEnDirect (onglet 3) → hub, conversations (recherche, suppression), échange (saisie réelle, envoi, photo/vidéo, vocal, blocage, suppression, actualisation 5 s), nouveau message (contacts récents, abonnements, recherche → conversations/init), groupes privés et communautés (mes espaces, découvrir, rejoindre, discussion = flux du groupe, quitter). Bouton « Message » du profil et notifications de conversation ouvrent l'écran Figma. 05 toujours 400/400. Test : messages_en_direct_test. Reste : page de groupe/communauté du Figma (FilCommunaute, réglages), lecture du Combiné, aide/à propos/documents, profil contenus.
- 29/11/2026 (suite) — Lecture du Combiné branchée depuis le détail (partie touchée → lecture, précédente/suivante, sommaire). Communautés : fil du Figma (FilCommunaute) branché (GET /api/groups/:id, flux du groupe, publier, Récentes/Populaires, recherche, infos et règles, rejoindre/demander, quitter) ; les groupes privés restent en discussion. 08B : centre d'aide (catégories et articles → site /help, assistance dans l'app), à propos (version, site, licences), documents juridiques → site /terms (le Figma ne contient que des gabarits). Profil : onglets Reels et Combinés alimentés par l'API. Scores inchangés : 05 400/400, 08A 295/300, 08B 580/586, 07B 134/184, 03A 57/66. Tests : lecture_combine_test, messages_en_direct_test (communauté).
- 29/11/2026 — Dépôt unifié (branche `unification` → PR vers `main`). Identifications (GET /api/social/profile/:id/tagged), lecture des vocaux (just_audio), paramètres de groupe/communauté (sections 51, 52, 57, 58), aperçu des paramètres (section 95). Recommandations : encarts comptes et communautés dans le fil, « Voir tout », défilement infini. Temps réel : core/temps_reel.dart (SSE) sur messages, espaces, fil. Renommage Brainet → Yann (paquet yann_app, id com.yann.app). Icône : logo blanc sur fond noir. Cookies cités dans la case des Conditions.

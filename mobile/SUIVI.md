# Suivi d'avancement — application mobile Brainet

> À mettre à jour **après chaque étape** (voir `ETAPES.md`).
> Format : `[x]` fait · `[ ]` à faire · date · n° de CI · écart (tolérance 1 px).

## Où on en est

- **Page en cours :** 03A Fil & interactions terminée → suivante : 08A Profil & activité
- **Dernière CI verte :** 45658656625 (25/11/2026)
- **Prochaine action :** 08A Profil & activité : recenser les cadres depuis `figma-exports/08A*/index.json` dans ce fichier, puis section par section (plusieurs sections par envoi)

## Pages

| Page | Écrans | État | Date | Écart moyen |
|---|---|---|---|---|
| 02 Authentification | 39 | ✅ terminée | 25/11/2026 | 0,56 % (37/39 < 1 %) |
| 03A Fil & interactions | 66 | ✅ terminée (65 rendus + 1 référence système) | 25/11/2026 | 57/66 < 1 % ; 5 références Figma défectueuses ; 3 à 1,0-1,1 % |
| 08A Profil & activité | 300 | à faire | | |
| 05 Messages, groupes & communautés | 400 | à faire | | |
| 04 Reels | 130 | à faire | | |
| 03B Explorer | 66 | à faire | | |
| 07A Création | 346 | à faire | | |
| 07B Combiné | 234 | à faire | | |
| 08B Paramètres | 586 | à faire | | |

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

### 14 — Menu Brainet (2)

- [ ] `91:1772` — Menu Brainet
- [ ] `93:6344` — Menu Brainet — Clair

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
- [x] 14 Menu Brainet (2 cadres)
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

## Points ouverts (à décider par Daven)

- Réponses aux commentaires : le serveur (`POST /api/social/posts/:id/comments`) ignore `parentId` → l'app l'envoie déjà, il faut l'enregistrer côté backend (`parent_id`) pour que les réponses restent rattachées.

- Turnstile en mode `enforce` bloquerait l'app → prévoir une exemption mobile avant.
- Liens des e-mails → ouvrir l'app : configurer App Links / Universal Links.
- Google sur mobile : fournir les valeurs Firebase au build (`--dart-define=FIREBASE_*`).

## Journal

- 25/11/2026 — 03A terminée : sections 19 (réponses) et 20 (partage) du premier coup.

- 25/11/2026 — CI accélérée (APK en parallèle). 03A sections 16 (visionneuse, lecteur), 17 (détail, Combiné, indisponible) et 18 (commentaires : partiel, développé, clavier, envoi, échec, vide).

- 25/11/2026 — 03A section 15 : formats de publication, états vidéo, badge officiel, menu d'options (« Signaler » en rouge, couleur `danger`) ; lecture des formats depuis l'API comme le site (albums, vidéo, Combiné via `extra`).

- 25/11/2026 — Revue du travail de GPT (3 cadres hors objectif, icônes tracées à la main) ; reprise : kit social exact, sections 13 et 14 (17 cadres, 12 < 1 %, 4 références Figma défectueuses).

- 25/11/2026 — Page 02 terminée (39 écrans), guide `AGENTS.md`, feuille de route `ETAPES.md`, export Figma complet sur `figma-exports`.
- 25/11/2026 — 03A : 66 cadres recensés depuis `figma-exports/03A-fil/index.json`.

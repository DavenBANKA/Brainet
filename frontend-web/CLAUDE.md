# Brainet (Yann) — frontend web · consignes pour Claude Code

Répondre en français, court et technique. Demander avant toute modification majeure.

## Objectif
Reproduire le Figma au pixel près, module par module, sur la branche `Daven-frontend`.
Figma : fichier `VmY75MoTSANg3cmM4mGKAI` (Brainet — Web App / Desktop App). Web 1440 / 1280 / 1024 + version téléphone (< 820 px) dessinée dans le même style (pas de maquette mobile dans le Figma).

## Fait (W-001 → W-125)
- W-001 → W-012 : authentification refaite au pixel (`src/pages/AuthPages.tsx`, `src/components/AuthShell.tsx`, `Form.tsx`, `src/styles/auth.css` réécrit, assets `public/brand/auth`). Aperçus figés : `/?fige`, `/verify-email/result?fige`.
- W-013 → W-025 : Accueil & publications (`src/screens/home`, `src/features/feed`, `src/features/comments`) ; toutes sous 1 % (W-013 1280 : 1,00 %, limite).
- W-013 → W-025 états : 28 états cœur sous 1 % en sombre et en clair. `?etat=<slug>` transmis par `FeedStateContext` (`src/features/feed/feedState.ts`, `feedStates()` dans le registre) et lu par `HomeFeed`, `MediaViewer`, `PostDetail`, `CommentsSheet`, `ShareSheet`, `PostDialogs`, `MomentsViewer`. Nouveaux : `VideoControls` (« Lecteur vidéo », couleurs immersives), `.bn-spinner`, étape « Précisions du signalement » (W-024). Les états des panneaux reprennent le `only` de l'écran de base.
- W-026 → W-031 : Explorer & Recherche (`src/screens/explore`, `src/features/explore`).
- W-032 → W-036 : Reels (`src/screens/reels`, `src/features/reels`).
- W-037 → W-044 : Messages (`src/screens/messages`, `src/features/messages`) ; 59 états cœur sous 1 % en sombre et en clair : `src/features/messages/messageStates.ts` (`msgStates[view][slug]`, `viewerStates` pour la visionneuse W-043, vue `received` = média reçu dans Messages). Composants : `StateBlock` (« État vide / Chargement / Erreur / UI » 604×180, alerte = contour erreur + circle-help 20), `Skeleton`, `Progress` (4 px, `--etat-selection`), `Waveform` (48 barres 3 px), `DangerDialog` (W-044).
- W-045 → W-052 : Groupes privés (`src/screens/groups`, `src/features/groups`) ; 25 états cœur sous 1 % en sombre et en clair : `src/features/groups/groupStates.ts` (`grpStates[view][slug]`). `StateBlock` = composant Figma 420×160 dont le contenu est centré sur x = 210 quelle que soit la largeur de l'instance ; icônes `Glyph24` (lock / info / error, tracés Figma). W-046 états = étape « 2 · Membres » (`CreateMembers`, `PickRow`, `Chips`). W-052L chargement : bouton « Action / Disabled » resté sombre dans le Figma → `ignore`.
- W-053 → W-059 : Communautés (`src/screens/communities`, `src/features/communities`), en flex (auto-layout Figma) ; 34 états cœur sous 1 % en sombre et en clair : `src/features/communities/communityStates.ts` (`comStates[view][slug]`). Composants : `Line` (« État vide / Erreur » 40 px), `Bars` (« Chargement » 280/235/190 × 12), `SkelRows`, `ComDialog` (transfert, archivage, suppression, départ ; padding 28). Autres variantes (Visibilité, Règles…) à compléter.
- W-060 → W-073 : Création de contenu (`src/screens/create/Create.tsx`, `src/features/create/` : `CreateShell` (en-tête 88 px plein écran, sans navigation), `CreateOption`, `CreateToolbar`, `CreateField`, `Glyph` = Lucide trait absolu 1,6) ; routes `/creer/*` ; 14 écrans + 34 états cœur (chargement, erreur, vide, hors connexion) sous 1 % en sombre et en clair : `?etat=<slug>` (`src/features/create/createStatus.ts`), bandeau `CreateStatusBanner` (sm p16/gap8/barre 240×3 · md p20/gap12/piste 4 px), panneau `CreateStatePanel` (W-072/073). Autres variantes (survol, focus, sélection…) à compléter.

- W-074 → W-087 : Combiné (`src/screens/combine/Combine.tsx`, routes `/combine/*`, `src/features/combine/` : `CombineSymbol` (tracé Figma, currentColor), `CompactPart` (« Partie compacte » : rail 22, miniature 32×40, poignée 16), `CombineCentered` ; données `src/data/combine.ts`) ; réutilise `CreateShell` (+ `leadingLabel`), `CreateOption`, `CreateToolbar`, `Author` (exporté de Create). 14 écrans sous 1 % en sombre et en clair. W-077L / W-083L : « Champ avec label permanent » resté sombre dans le Figma → `ignore`.
- W-088 → W-096 : Profils & activité (`src/screens/profile/Profile.tsx`, vues me/other/contents/followers/following/edit/options/hint/activity ; routes `/profile/*`, `/notifications` ; `src/features/profile/` : `Workspace` (« Espace de travail » p 32 × 24, gap 32 + « Contexte et aide » 220 px pt 80), `Tabs`, `ContentGrid`/`ContentTile` (220 px, pastille immersive), `SettingRow` (min 52), `Field`, `MemberRow`, `Btn` ; données `src/data/profile.ts`). « Corps défilant » : défile sous l’en-tête, coupé à 992 px comme le Figma. Jetons `--immersif-fond/texte` (identiques dans les deux thèmes). Portrait 48 propre au module : `/media/profile/camille-48.png`. 9 écrans sous 1 % en sombre et en clair. Téléphone : avatar 88, onglets défilants, notifications sur deux lignes. États cœur (27 × sombre/clair, `?etat=chargement|vide|erreur`) : `StateBlock` (py 16, gap 12 ; titre 24/35 ; erreur 18/26 `--etat-erreur` ; barre 220 × 3 ; action pleine largeur r 8) — Chargement/Vide remplacent le contenu, Erreur se place au-dessus ; W-096 : textes propres + erreur 24 avec « Réessayer » en texte. Variantes G + « Étapes métier » : voir ligne Variantes ci-dessous.
- W-097 → W-104 : Paramètres (`src/screens/settings/Settings.tsx`, vues home/personal/security/notifications/privacy/blocked/appearance/language ; routes `/settings/*` ; `src/features/settings/settings.css`, données `src/data/settings.ts`). Réutilise `Workspace` (+ prop `section` = « Navigation de section » 180 px), `SettingRow` (+ `value`, `sub`), `Field` (+ `placeholder`), `MemberRow`, `Tabs`, `StateBlock`, `VerifiedBadge` (exporté de ProfileParts). Interrupteur = `input[type=checkbox]` 40 × 24 (`.bn-set-switch`). Miniaperçus de thème : « Sombre » toujours noir, « Clair » #fafafa, « Système » sur `--surface-fond` (comme le Figma). 8 écrans + 24 états cœur sous 1 % en sombre et en clair (textes d’état propres : « Chargement des paramètres… », vide sans bouton, erreur 24 px « Cette section n’a pas pu être chargée »). Variantes G : voir ci-dessous.
- Variantes W-088 → W-104 (137 × sombre/clair, toutes sous 1 %) : `src/data/variants.ts` généré du Figma — `b` (bloc `VariantBlock` : info sm 18/26 · xs 24 normal · lg 24/35 ; act (action pleine largeur, `tone` error = titre rouge) ; confirm encadré px 28 (Annuler contour + action, `danger` = `--etat-erreur`) ; choice (5 options, « Abonnés » plein) ; form ; notif W-096), `only` (le bloc remplace le corps), `mods` (noBio, noGrid, noMoment = anneau, noNames, compact = avatar 32 en tête, private/requested/subscribed, pathLock/pathClock/pathBlocked = `PathState`, reels, combines = `CombineGrid`, ownMenu, blockDialog, report, tabs, allRead, allOn, light/system). `?etat=<slug>` ; W-104 « erreur » = variante G (remplace l’état cœur). W-103 : `ThemeChoice` lit `readThemePreference()` et appelle `saveThemePreference` (aperçus figés avec `theme="dark"`) ; coche seulement sur « Sombre » et miniaperçu Système clair quand Clair est choisi (comme le Figma).
- Favoris W-105 → W-107 (`screens/favorites/Favorites.tsx`, vues all / video / detail, routes `/favorites`, `/favorites/videos`, `/favorites/detail`) : réutilise Workspace, Field, Tabs, ContentTile (`footer` « Favori enregistré », tuile `video` = badge VIDEO + durée 2:34, miniature = rognure 289 × 167 `media/favorites/video-tile.png`), PostCard (W-107). États + variantes dans `data/favorites.ts` (`favStates` : bloc 24 / 15 interlignes normaux, action contour pleine largeur, barre 220 × 3 ; `only`, `tab`, `label`, `memos`, `combines`) ; H01 → H04 = écrans 17 / 32 / 86 / 87 via le registre. 6 + 62 captures sous 1 % (sombre + clair).
- Parrainage W-108 → W-110 (`screens/referral/Referral.tsx`, vues invite / referrals / rewards, routes `/settings/parrainage`, `/filleuls`, `/remises`) : `SettingsShell` + `Group` exportés de `Settings.tsx` ; filleul = avatar 48 + 15/23 · 12/18 · 13/20 + statut 13 medium ; remise = Group + statut 13 + dates 12 + Btn 194. États dans `data/referral.ts` (`refStates` : bloc Favoris `bn-fav-state`, `extra` lignes 14 principal, `retry` texte seul, `actions` contour ; `only`, `tab`, `reward`). 6 + 54 captures sous 1 %.

- Badge & paiement W-111 → W-116 (`screens/badge/Badge.tsx`, routes `/settings/badge`, `/offres`, `/remise`, `/paiement`, `/resultat`, `/gerer` ; `features/badge/badge.css`) : `SettingsShell` « Badge Brainet ». Paiement = démonstration (aucun débit, aucune donnée bancaire) : « Payer » → badge actif (`badge-actif`) → résultat. 6 écrans sous 1 % (sombre 1440 uniquement).
- Aide & légal W-117 → W-122 (`screens/help/Help.tsx`, routes `/help`, `/help/feedback`, `/help/assistance`, `/help/a-propos`, `/help/conditions` (+ `/help/regles`), `/help/confidentialite` ; `features/help/help.css`) : `Workspace` sans navigation de section, nav active « Aide ». 6 écrans sous 1 % (sombre 1440).
- Gestion du compte W-123 → W-125 (`screens/account/Account.tsx`, routes `/settings/compte` (avant suppression), `/settings/compte/deconnexion`, `/settings/compte/suppression` ; `features/account/account.css`). 3 écrans sous 1 % (sombre 1440).
- États W-111 → W-125 (128 sombres + jumelles claires + 15 bases claires, 286 vues) : `src/data/figStates.ts` **généré** depuis les métadonnées Figma (`scripts/figma/states/gen_states.py` puis `write_ts.py` ; blocs « État · … » → éléments t/h/h18/p/s/bar/a/o/f, `only`, `box`, `err`). Rendu : `features/states/FigState.tsx` (`FigStateBlock`, classes `.bn-vb` + `figstate.css`). `?etat=<slug>` via `figScreenStates()` du registre. Titres rouges = mesurés sur les références (`red.json`), retours à la ligne reconstitués d’après la hauteur des textes (perdus dans `get_metadata`). Variantes de corps : W-118 envoi (formulaire rempli, Envoyer 28 %), W-111 badge non actif, W-112 offre choisie (contour), W-113 remise réservée/expirée, W-124 accepté / non accepté (case icône, bouton 28 %), W-125 étapes métier B–E (`DeleteStep`), W-123 succès = page seule (`.bn-acc-out`). 269 / 286 sous 1 % ; 17 entre 1,00 et 1,27 % (plancher du rendu des polices sur textes denses : W-117 article, W-123/124 erreurs et conséquences).
- Références Figma en masse : `get_screenshot` d’une **section** entière (`maxDimension` = sa hauteur, marge 40 px) puis découpe des frames d’après `get_metadata` (une capture par écran au lieu de 20).
- 1024 (W-111 → W-125, 60 vues sombre + clair) : espace de travail décalé à 88 px, marges 32 (`profile.css`, 820–1147 px), zone du rail ignorée (rail Figma 88 / app 80). 28 / 30 sous 1 % (W-124 1024 : 1,25 %).
- **1280 : rail 80 px partout** (décision de Daven, 23/11) : les frames W-111 → W-125 en 1280 dessinent une navigation de 216 px ; l’app garde le rail de l’accueil, le contenu se place à côté. Les 30 vues 1280 portent `skip` dans screens.json (non comparées, raison dans le champ).
- Références W-111 → W-125 : `get_screenshot` avec `enableBase64Response: true` quand figma.com est bloqué au téléchargement (le fichier est enregistré sous /tmp/claude-tool-results, à copier dans `visual-tests/figma`).

## Interactions (23/11, demande de Daven : « rien ne fonctionne »)
- **Navigation unifiée** : identique à l’accueil sur toutes les pages (tons explore/reels/messages/groups/communities supprimés de `Navigation.tsx` et `layout.css`). Écart assumé avec le Figma sur la zone de navigation de ces modules.
- `src/lib/store.ts` : état local persistant (localStorage `brainet-etat-v1`) — `useStored`, `useFlag`, `useList`, `useFollow(id)`, `useHidden()`, `toast()`, `copyText()`. Clés : `suivi:<personne>`, `aime:<post>`, `favori:<post>`, `republie:<post>`, `commentaires:<post>`, `conversation:amam`, `groupe-msgs:…`, `notif:<libellé>`, `audience:<libellé>`, `info:<champ>`… À remplacer par l’API quand le backend sera branché.
- `src/lib/publish.ts` : brouillon en attente → `/creer/envoi` (≈ 2 s) → publication en tête du fil (`mes-publications`). Désactivé sous `/screen/*` (recette).
- Composants partagés à comportement par défaut : `PostCard` (menu local, détail `/publication/:id`, partage = copie du lien), `Tabs` (onglet local), `SettingRow` (`to` / `onClick`), `Btn` (`to` / `onClick` / `disabled`), `MemberRow` (Suivre/Suivi, menu), `CreateOption` (Autorisé ↔ Désactivé), `CreateToolbar` (outil actif).
- Recette fonctionnelle : `node scripts/click-check.mjs [/route…]` (build + `vite preview --port 4173`) clique chaque bouton de chaque page et liste ceux sans effet (onglet déjà actif, envoi vide, `prompt`/`confirm` et sélecteur de fichier sont des faux positifs connus).
- Liens réparés : « Créer » → `/creer`, « Aide » → `/help`, nouvelle route `/publication/:id` (W-017).

## Logo, chargement et performance (23/11)
- Logos **en ligne** (WebP sans perte, ~6 Ko, couleur unie + alpha) : `--logo-blanc` / `--logo-noir` / `--logo` dans `tokens.css`, `logoOfficiel` dans `src/lib/brandAssets.ts`. Plus aucune requête pour un logo ; même taille dans le nav sur toutes les pages (surcharge 47 px de profile.css supprimée).
- Page de garde **dans index.html** (`#bn-boot`, logo en data URI, script de thème autorisé par empreinte `sha256-…` dans la CSP — à recalculer si le script change) : visible avant le JavaScript, retirée par `main.tsx` après le premier rendu. Repli des routes paresseuses = même logo (`.bn-route-loading`).
- Icône d’onglet : logo noir recadré (`public/favicon.ico`, `public/brand/icons/*`).
- Logo du nav = bouton : ≥ 1440 réduit en rail (mémorisé `nav-reduite`), 820–1439 ouvre la navigation complète par-dessus la page (fermée au changement de page). Classes `.is-collapsed` / `.is-open` (layout.css).
- Chevron du logo du fil supprimé (le Figma le coupe à 4 px : « petit point blanc »).
- Écrans en `React.lazy` (`src/lib/lazyRoute.ts`) préchargés après `load` ; accueil + auth dans le paquet principal (707 → 330 Ko). Firebase chargé à la demande (connexion Google).
- `public/media` en WebP (photos q90, images à transparence sans perte) : 11 → 4,5 Mo. Références `.webp` partout.
- `src/lib/imageFx.ts` : image en attente = squelette pulsé (`--etat-selection`), sans fondu (une animation gelée en arrière-plan rendait les photos invisibles) ; spinner animé ; désactivé sous `/screen` (recette inchangée).
- Premier affichage réel du fil : état « Chargement du fil » (W-013) tant que les 2 premières photos ne sont pas prêtes (4 s max).
- Caddy (projet `brainet-admin`) : `/assets/*` immuable, tout le reste `no-cache` ; un fichier absent renvoie index.html (200, HTML) → une image disparue apparaît cassée. Anciennes adresses `/media/…png|jpg` (publications de démo gardées dans le navigateur, ancien code en cache) : `modernMedia()` (`lib/imageFx.ts`) les réécrit en `.webp`, et toute image `/media` en erreur est rechargée en `.webp`.
- Recette : construire avec `npm run build:preview` (sinon `/screen/*` renvoie vers la connexion). `scripts/visual-diff.mjs` : plus de `new PNG()` (fuite ~6 Mo/écran, tué vers 950 écrans), `RESUME=1 SINCE=<ms>` reprend une recette interrompue. Bilan 23/11 : 1 631 / 1 654 sous 1 % ; W-013 1280 à 1,02 % (point blanc du logo retiré exprès), le reste = plancher des textes denses (W-087 mémo, W-094, W-117, W-118, W-124).

## États (chargement, erreur, vide, hors ligne)
- Inventaire : 630 états sombres 1440 sur W-013 → W-073, dont 215 « cœur ». Ordre : Création ✔ · Messages ✔ · Groupes ✔ · Communautés ✔ · Accueil ✔ · Explorer ✔ · Reels ✔ · Combiné ✔ (35 états cœur + 60 variantes exemple/succès, sombre et clair).
- Explorer (états) : `state` sur `Explore`/`ExploreResults`, `ExploreTile` (loading/unavailable, `fullSource` = image source entière `*-src.jpg` quand la hauteur de rangée change), `ExploreMessage`/`ExploreToast` dans `SearchParts`.
- Reels (états W-033 → W-035) : prop `panelState` sur `Reels` → `ReelCommentsPanel state` (echec/vide/chargement), `ReelSharePanel state` (aucun-resultat/echec), `ReelEditDialog`/`ReelDeleteDialog` (`src/features/reels/ReelDialogs.tsx`, menu « Propre Reel »), `ReportDialog failed` (W-035C, décalé de 21 px comme le Figma). Jeton `--etat-danger` (#ff4f4f / clair #bd1414) — ne pas utiliser `--danger`, écrasé par auth.css.
- Combiné (états) : `src/features/combine/combineStates.ts` — `combineStatus[view][slug]` (bandeau md : `bar` 220 × 3 ou `track`, `third` = « Retour »), `combinePanels` (panneau centré W-078/082/085/086, `bordered`, `fill`), `combineSaved()` (« Sauvegarde en cours… » / « Brouillon conservé · Action requise » / date en lecture), `combineDisabled` (bouton d’en-tête à 45 % d’opacité, `fadeDisabled`). `Shell` dans Combine.tsx lit l’état via contexte. Variantes : `combineInfo` (bandeau d’information `I(titre, texte)`), panneaux `part.partage` / `part.favori`, `largeThumb`, action `danger` ; superposition Mémo W-087 (`.bn-combine-memo-overlay`, couleur `--texte-principal`) reste à 1,1 % (rendu des glyphes sur photo, positions alignées au pixel). W-077L/W-083L variantes : `ignore` décalé de la hauteur du bandeau.
- Les textes des instances (Chargement, Erreur…) ne sont pas dans `get_metadata` : lire la référence (rognure zoomée) ou `get_design_context` sur le composant.
- Méthode : frames d'état listées depuis `get_metadata` (nom contient Chargement/Erreur/Échec/Hors/vide/Aucun/indisponible) ; références `W0XX-<slug>-1440` et `W0XX-<slug>L-1440` (jumelle claire = même nom avec « Clair ») ; `?etat=<slug>`.

## Thème clair
- `--etat-erreur` clair = #b42318 (Figma), sombre = #ff8a8a.
- Jetons `[data-theme='light']` (`src/styles/tokens.css`), activés par `?theme=light` (aperçus) ou `saveThemePreference`.
- Écrans clairs comparés : `W0XXL-<largeur>` dans `screens.json` (frame « Clair » jumelle de la frame sombre). W-013 → W-073 : 76/76 sous 1 %. W-001 → W-012 : pas de version claire dans le Figma.
- Reels : en clair, la scène (`.bn-reels__stage`) reste noire → jetons sombres redéclarés sur la scène ; états W-036 : scène noire, carte d'état claire ; téléphone : tout le module reste sombre.
- `ignore` dans screens.json : zone où la maquette est fautive (raison dans `why`), la référence y est recopiée. Ex. W-064L → W-067L : « Champ » resté en thème Sombre dans le Figma.
- Pour chaque nouveau module : télécharger aussi la frame « B — Clair · Normal » et ajouter l'entrée `W0XXL-1440` (`path` + `?theme=light`). Ne jamais coder de couleur en dur : toujours les jetons.

## À faire, dans l'ordre
États + thème clair + 1280/1024 de W-111 → W-125 · brancher le backend (remplacer `lib/store` par `lib/api`).
Un module = un commit + push sur `Daven-frontend`, avec les écarts dans le message.

## Stack et conventions
Vite 7, React 19, TypeScript, React Router 7, lucide-react, @fontsource/inter. **Pas de Tailwind** : CSS simple + jetons (`src/styles/tokens.css`).
- Coque : `src/layout/AppLayout.tsx` (variants `feed`, `detail`, `surface`, `immersive`, `messages`), navigation `src/layout/Navigation.tsx` (une seule navigation, identique partout ; prop `navTone` ignorée).
- UI partagée : `src/ui` (Avatar, Icon (`tight` = tracé plein cadre), IconButton, Menu, BottomSheet, Dialog, useFocusTrap).
- Données de démo : `src/data/*.ts` (pas d'appel API simulé ; `src/lib/api.ts` = vrai client).
- Chaque écran est enregistré dans `src/screens/registry.tsx` (états : `/screen/32?etat=pause`).

## Règles de fidélité Figma (apprises)
- Contours Figma = intérieurs : padding − 1 px + border, ou `box-shadow: inset`. Exception : enfants positionnés en absolu dans un cadre à contour → reprendre les coordonnées Figma telles quelles.
- Interlignage « 1,4 » du Figma : il l'arrondit au pixel (13 → 18, 14 → 20, 28 → 39) ; écrire la valeur arrondie en px, sinon dérive verticale cumulée.
- Hauteurs de ligne arrondies : 11→17, 12→18 (ou 17), 13→19/20, 14→20/21, 15→23, 16→23/24, 20→30, 22→27/32.
- Ne jamais placer une image à une position fractionnaire (utiliser `round()`), sinon rééchantillonnage.
- Les icônes « Icône … » des Reels occupent tout le cadre : `<Icon tight />` (viewBox 2 2 20 20, trait 1,4).

## Boucle de travail par écran (économe en tokens)
1. Lister les frames d'une page : `get_metadata` sur la page, une seule fois, sauvegarder le fichier. Positions : `python3 scripts/figma/figboxes.py <fichier> <nodeId>`.
2. Référence : `get_screenshot` **sans base64** → télécharger l'URL avec `curl -L -o visual-tests/figma/W0XX-1440.png`.
3. `get_design_context` uniquement sur le composant utile (panneau, menu…), pas sur la frame entière, avec `excludeScreenshot: true`.
4. Assets : télécharger les URL d'assets avec curl (ou `python3 scripts/figma/crop_assets.py ref.png public/media/... nom:x,y,w,h`).
5. Si la comparaison donne ~97 % d'écart partout, le serveur d'aperçu est arrêté : le relancer.
   Ajouter l'entrée dans `visual-tests/screens.json`, puis :
   `npm run build:preview && npx vite preview --port 4173` (dans un autre terminal), puis `node scripts/visual-diff.mjs W0XX-1440`.
   Objectif < 1 % (le reste = rendu des polices). Carte des écarts : `python3 scripts/figma/heat.py visual-tests/out/W0XX-1440-diff.png`. Mesures : `node scripts/measure.mjs /screen/XX 1440 1024 '.selecteur'`.
6. `npm test` (lint + types), commit, `git push origin HEAD:Daven-frontend`.

Trailer des commits :
```
Co-Authored-By: Claude <noreply@anthropic.com>
```
- Titres Inter ≥ 27 px : le Figma les rend ~0,6 % plus étroits → `letter-spacing: -0.1px` (sinon retour à la ligne parasite).
- Paragraphes Inter 400 du fil (13–15 px) : ~0,5 % plus étroits dans le Figma → `letter-spacing: -0.04px` (citation 20 px : -0.02px). Ne pas l'étendre au rail de droite (testé : pire).
- `only` dans screens.json (panneaux posés sur un contexte simplifié dans le Figma) : le panneau de l'app est collé sur la référence et l'écart est mesuré sur l'écran entier. Un panneau de texte mesuré seul donne 1 à 4 % de plancher (rendu des polices) : ne pas comparer de rognures seules.
- Rail 1024–1439 : logo 32 × 24 centré (pas 44 × 33).
- Icônes Lucide du module Création : trait 1,6 px quelle que soit la taille → `absoluteStrokeWidth` (`Glyph`).
- Bordure « dashed » du Figma = tirets 6 / 6 ; Chrome dessine 3 / 3 → SVG `rect` avec `stroke-dasharray: 6 6` (`.bn-create-drop__frame`).
- `:where(.bn-create) button { font: inherit }` : sans `:where`, la règle écrase la taille des classes de boutons (spécificité 0,1,1).

## Hébergement de test — yann.horyzonshq.tech
- Mode démo : `src/lib/demo.ts` — actif si `VITE_DEMO_SHA256` est défini au build (SHA-256 de « e-mail en minuscules:mot de passe ») ; la connexion W-003 compare l’empreinte, aucun identifiant en clair dans le dépôt ; jeton `demo-session`, le lancement redirige vers /home.
- Servi par le projet Docker `brainet-admin` du VPS Hostinger (id 2159704) : service `build-yann` (clone `Daven-frontend`, `frontend-web`, `npm ci && npm run build`) + même Caddy que control.horyzonshq.tech (2e bloc de site, HTTPS auto). Variables GH_TOKEN / DEMO_SHA256 du projet, jamais dans le dépôt.
- **En ligne depuis le 22/11 13h33** (certificat Let’s Encrypt OK, DNS `yann` A/AAAA → VPS, TTL 300). Le projet Traefik `traefik-wrcm` installé d’office par Hostinger (en échec en boucle, il prenait les ports 80/443) a été **arrêté** avec l’accord de Daven — ne pas le relancer, sinon control et yann tombent.
- Mise à jour : pousser sur `Daven-frontend` puis `vps_docker_update` du projet `brainet-admin` (reconstruit aussi la console admin, ~2 min de coupure).

# Guide de reprise — Application mobile Brainet (Flutter)

> À lire **en entier** avant toute modification. Il décrit exactement comment le
> travail a été fait jusqu'ici (parcours « 02 — Authentification » terminé et
> validé) et comment continuer page par page au même niveau d'exigence.
> **Étapes pas à pas : `ETAPES.md`. Avancement : `SUIVI.md` (à mettre à jour après chaque étape).**
> Répondre à Daven en **français**, court, concret, sans jargon inutile.

---

## 1. Le projet en une minute

**Brainet** (nom de code *Yann*) est un réseau social. Un seul dépôt GitHub :
`DavenBANKA/Brainet`. Chaque partie vit sur sa **propre branche** :

| Partie | Branche | Dossier | Production |
|---|---|---|---|
| API Node/Express + Supabase | `Daven-backend` | `backend/` | https://api.horyzonshq.tech |
| Site web (Vite + React 19 + TS) | `Daven-frontend-api` | `frontend-web/` | https://yann.horyzonshq.tech |
| Console d'administration | `Daven-admin` | `console-controle/` | https://control.horyzonshq.tech |
| **Application mobile Flutter** | **`Daven-mobile`** | **`mobile/`** | APK de test via la CI |
| Captures produites par la CI | `Daven-mobile-captures` | — | (écrasée à chaque CI) |
| Export complet du Figma mobile | `figma-exports` | — | (référence, ne pas modifier) |

Le web et l'admin sont **terminés et en production**. Le chantier en cours est
**l'application mobile**, qui doit reproduire **au pixel près** le Figma
`m8sHJqCQtsIvw8mIlP8lwG` (« Brainet — the social network »), cadre iPhone **390 × 844**.

Ne jamais travailler directement sur une autre branche que celle de la partie
concernée. Ne jamais fusionner les branches entre elles sans demande de Daven.

---

## 2. Règles de sécurité (non négociables)

- **Aucun secret** (mot de passe, clé d'API, jeton) n'est jamais écrit dans le code,
  un commit, un message ou un champ. Si une valeur secrète est nécessaire, c'est
  **Daven** qui la saisit lui‑même (hPanel, GitHub Secrets…).
- Ne jamais afficher/recopier les valeurs des variables d'environnement de prod :
  on peut lire les **noms**, jamais les **valeurs**.
- Ne jamais créer de compte (de test ou autre) sur la production sans l'accord de Daven.
- Ne jamais affaiblir une protection (pare-feu, Device Guard du PC, règles de
  sécurité, Turnstile…). Sur le PC de Daven, `dart.exe` est bloqué par Device
  Guard : **ne pas contourner**, la CI GitHub sert à cela.
- Toute action irréversible (suppression de données, envoi d'e-mails, déploiement
  risqué) : demander d'abord.

---

## 3. Où tourne quoi (mobile)

- **Flutter ne tourne ni dans le conteneur ni sur le PC.** Tout est validé par la
  CI GitHub Actions `.github/workflows/mobile.yml` (déclenchée à chaque push sur
  `Daven-mobile` touchant `mobile/**`) :
  1. `flutter pub get`, `flutter analyze --no-fatal-infos` (les *warnings* font échouer),
  2. `flutter test --update-goldens` (tous les tests + captures),
  3. `tool/figma_diff.py` → **tableau des écarts avec le Figma** dans le résumé du job,
  4. publication des captures sur la branche **`Daven-mobile-captures`**
     (`figma/goldens/<page>/<id>.png`, `figma/diffs/<page>/<id>.png`, `figma/ecarts-<page>.json`),
  5. APK de debug (`apk-debug`, artefact) pointant sur `https://api.horyzonshq.tech`.
- Lire le résultat :
  ```bash
  gh run list -R DavenBANKA/Brainet --branch Daven-mobile --limit 1
  gh run view <id> -R DavenBANKA/Brainet --log | grep "Écart avec le Figma"   # tableau
  gh run view <id> -R DavenBANKA/Brainet --log-failed                         # erreurs
  git fetch origin Daven-mobile-captures && git archive origin/Daven-mobile-captures | tar -x -C /tmp/caps
  ```
  (Si les artefacts GitHub ne sont pas téléchargeables depuis ton environnement,
  utilise la branche `Daven-mobile-captures` : c'est fait pour ça.)
- Compter **~6 minutes** par exécution de CI. Donc : relire son code très
  soigneusement avant de pousser (imports inutilisés = échec, types, `const`…).

---

## 4. Les données Figma (déjà exportées — ne pas refaire)

Le Figma a été exporté **intégralement** (2 167 cadres) sur la branche **`figma-exports`** :

```
<page>/index.json            liste des écrans (id, nom, section, taille)
<page>/ref/<id>.png          capture du cadre NORMALISÉE 390 × 844  ← référence
<page>/noeuds/<id>.txt       arbre lisible : type, nom, x,y (relatifs au cadre),
                             taille, remplissage, bord (couleur/épaisseur/tirets),
                             rayon, auto-layout (padding/espacement), texte
                             « contenu » + police, graisse, taille/interligne, espacement
<page>/json/<id>.json.gz     JSON complet (format REST Figma)
01-design-system/composants/<id>.svg   géométrie des composants
```
Pages : `01-design-system`, `02-authentification`, `03A-fil`, `03B-explorer`,
`04-reels`, `05-messages`, `07A-creation`, `07B-combine`, `08A-profil`, `08B-parametres`.

Récupérer : `git fetch origin figma-exports && git worktree add /tmp/fx origin/figma-exports`.

**Pièges de l'export (déjà corrigés dans `ref/`, à connaître) :**
- Les PNG bruts contiennent au-dessus du cadre un « Repère extérieur » (≈ 30 px).
  `ref/` est recadré grâce à `absoluteRenderBounds` vs `absoluteBoundingBox`
  (`tool/figma/normaliser_refs.py`).
- Ids : `12:6513` (Figma) → `12-6513` (fichiers).
- Les icônes (cadres nommés `arrow-left`, `eye`…) n'ont pas de géométrie dans le
  JSON : ce sont des **icônes Lucide** → voir §7.
- Le `.txt` ne montre que le style de base d'un texte. Les **runs** (mot en gras,
  lien souligné, couleur différente) sont dans le JSON : `characterStyleOverrides`
  + `styleOverrideTable`.
- Certains écrans existent en **Sombre ET Clair** (08A, 08B…) : il faut les deux.
- Les maquettes contiennent parfois des **notes de designer** (« Code d'exemple pour
  cette maquette. »). Ne pas les montrer aux utilisateurs : garder l'emplacement
  (même taille, même position) avec un texte utile, et le signaler dans le commit.

Si un jour il faut ré-exporter (Figma modifié) : plugin local `tool/figma-export/`
(Figma Desktop sur le PC de Daven → Plugins › Development › Import plugin from
manifest → `manifest.json`, lancer `receiver.mjs` avec Node avant, exporter page
par page ; fichiers dans `C:\Users\USER\workplace\figma-mobile`). Le MCP Figma est
limité à 20 appels/mois (compte Starter) : ne pas compter dessus.

---

## 5. Architecture du code mobile

```
mobile/
  lib/core/            api.dart, session.dart, push.dart, firebase.dart   ← ON GARDE (branché au backend)
  lib/ui/tokens.dart   BrainetColors (sombre/clair), BrainetText, BrainetSize ← SEULE source de style
  lib/ui/theme.dart    ThemeData construit depuis les jetons
  lib/ui/icons.dart    icônes Lucide tracées + pictos pleins (BrainetIcon, BrainetPicto)
  lib/features/auth/   parcours 02 (modèle à suivre) :
      auth_ui.dart          kit de composants du parcours (champ, boutons, alerte…)
      auth_common.dart      logique partagée (validation, liens, Google)
      auth_entree.dart, auth_onboarding.dart, auth_verification.dart, auth_recuperation.dart
  lib/features/*.dart  ANCIENS écrans de Paulin (non conformes) → à remplacer page par page
  test/figma/          ref/<page>/<id>.png, <page>_figma_test.dart, barre_systeme.dart
  tool/figma_diff.py   mesure des écarts (CI)
  tool/figma/          dump_noeud.py, normaliser_refs.py, comparer.py
```

**Règles de code :**
- Jamais de couleur, taille de police ou mesure « en dur » hors `tokens.dart`
  (exception tolérée : valeurs géométriques lues dans le Figma pour un composant
  précis, ex. `width: 108` d'une puce, à mettre dans le composant).
- Couleurs : `final c = BrainetColors.of(context);` puis `c.fond`, `c.surface`,
  `c.bordure`, `c.texte`, `c.texteSecondaire`, `c.actionFond`, `c.actionTexte`,
  `c.jaime`, `c.erreur`.
- Typo : `BrainetText.titre30`, `texte15`, `semi15`, `regular15`, `medium13`,
  `regular13`, `semi13`, `medium12`, `erreur12`, `legal11`, `semi11`, `titre40`,
  `texte16`… Ajouter un style manquant **dans `BrainetText`** avec `_s(taille, graisse, height:…, spacing:…)`.
- **Chaque écran = un `StatefulWidget` qui accepte un paramètre `etat` (enum)**
  pour imposer un état dans les captures (voir `PseudoScreen(etat: EtatPseudo.pris)`).
  La logique réelle (appels API) calcule l'état quand il n'est pas imposé.
- Textes en **français** exactement comme dans le Figma (apostrophes typographiques `’`, `…`, espaces avant `?`).
- Composants communs à plusieurs pages : quand un composant du parcours auth sert
  ailleurs (bouton, champ, alerte…), **le déplacer** dans `lib/ui/` (kit commun)
  plutôt que le dupliquer.

---

## 6. Typographie : les 4 pièges déjà résolus (ne pas défaire)

Police : `assets/fonts/Inter.ttf` = **Inter 4 variable** (axes `wght` et `opsz`).
1. **opsz = 14** (défaut du fichier) : c'est ce qu'utilise Figma (mesuré : largeur
   de « Rejoignez Brainet » identique à 1 px près). Ne pas faire varier `opsz`.
2. **Graisse uniquement par `FontVariation.weight(…)`**, avec `fontWeight: w400`.
   Un `fontWeight` > 400 ajoute un **gras synthétique** par-dessus → texte trop gras.
3. **Interligne « auto » de Figma = 1,2099609375** (`BrainetText.auto`), appliqué
   par défaut. Sans ça Flutter prend 1,43 → +3 px par ligne, tout l'écran glisse.
   Les métriques « win » du fichier ont aussi été alignées sur « typo » (1984/494).
4. `leadingDistribution: TextLeadingDistribution.even` (comme Figma).

Interlignes explicites du Figma : 30/34,8 → `height: 1.16`, 15/22,5 → 1.5,
16/25,6 → 1.6, 12/18 → 1.5, 11/17,6 → 1.6, 40/44,8 → 1.12. Espacement des
lettres en **px** (`letterSpacing: -0.8` pour 30, `-1.4` pour 40).

---

## 7. Icônes et images

- Icônes : **Lucide** (`lucide-static` sur npm). Elles sont tracées par
  `BrainetIcon(BrainetIcons.xxx, taille: 20, epaisseur: 1.6, couleur: …)`.
  `epaisseur` = épaisseur du trait **en pixels écran comme dans Figma** (lire
  `strokeWeight` du vecteur dans le JSON : 1,6 pour 16–28 px, 1,7 pour la flèche
  retour de 03/04/05, 1,31 pour le chevron 18…).
- Ajouter une icône : récupérer le SVG Lucide du même nom que le cadre Figma
  (`npm pack lucide-static`), convertir `circle/rect/line` en chemins (voir le
  générateur décrit en tête de `icons.dart`) et l'ajouter à `BrainetIcons`.
- Pictos pleins (logo, G Google, barre système) : `BrainetVector` + `BrainetShape`
  avec les `d=` des SVG de `01-design-system/composants/`.
- Logo Brainet : `assets/Logo abstrait blanc sur fond transparent.png` affiché en
  `BoxFit.cover` dans son cadre Figma (72 × 54 en-tête, 116 × 87 lancement) =
  même recadrage que Figma (`SymboleBrainet`).
- Rendu synchrone obligatoire pour les captures : pas de `flutter_svg` pour les
  icônes ; les images d'assets sont pré-chargées dans le test (`precacheImage` dans `runAsync`).

---

## 8. La boucle de travail, écran par écran

Pour chaque page (dans l'ordre §11) :

1. **Inventaire** : `index.json` de la page → liste des écrans/états. Regrouper par
   section (un écran + ses états). Regarder les `ref/*.png` en planche (ex. 5 par image).
2. **Mesures** : lire `noeuds/<id>.txt` de chaque état. Tout y est : positions,
   tailles, couleurs, rayons, auto-layout (`paddeft`=padding gauche, `paddTop`,
   `iteming`=espacement), styles de texte. Repérer les composants communs
   (bouton 52 r12, champ 52 r12, alerte, en-tête 56…) et les différences entre états.
3. **Composants** : réutiliser `auth_ui.dart` / kit commun ; créer les nouveaux
   composants dans un fichier `<page>_ui.dart` (puis kit commun s'ils servent ailleurs).
4. **Écran** : `StatefulWidget` + enum d'état + logique API (voir §9).
5. **Capture** : `test/figma/<page>_figma_test.dart` sur le modèle de
   `auth_figma_test.dart` : une entrée par id → widget dans l'état voulu ; cadre
   iPhone (marges 44/34, barre système + indicateur d'accueil du Figma).
   Pour le **thème clair** : `brainetTheme(Brightness.light)` et barre système en
   noir (`BrainetPicto(barreSystemeFigma, couleur: …)`, indicateur noir).
   Copier les références de la page : `figma-exports/<page>/ref/*.png` →
   `mobile/test/figma/ref/<page>/` et ajouter la page dans la CI
   (`python3 tool/figma_diff.py <page> --diffs test/figma/diffs/<page>`).
6. **Push → CI → lecture des écarts** (tableau + planches
   `tool/figma/comparer.py ids sortie.png` : référence | capture | différences en rouge).
7. **Corriger** jusqu'à l'objectif, puis commit final de la page.

**Objectif de conformité** : < 1 % d'écart **avec tolérance 1 px** sur chaque
écran (colonne « Tolérance 1 px »). La colonne « Strict » reste autour de 2–3 % à
cause de l'anticrénelage du texte (Skia ≠ Figma) : c'est normal, impossible à
annuler. Pour juger un écart, mesurer les boîtes d'encre (bbox) des textes
réf/capture : un écart de ±1 px est acceptable, ≥ 2 px est un vrai défaut.

**Pièges déjà rencontrés :**
- `TextField` hérite du `inputDecorationTheme` (fond + bord) → toujours une
  `InputDecoration` explicite sans fond ni bord (voir `ChampBrainet`).
- Dans Figma, la **valeur saisie** d'un champ est grise comme l'indication : on suit Figma.
- `Border.all` d'un `BoxDecoration` est dessiné à l'intérieur (= `strokeAlign INSIDE` de Figma) ✔.
- Bord en tirets `[4, 3]` : peintre `_BordChamp` (champ en erreur).
- Anneau de progression : `arcData` du JSON (0 → 270°, trait 2).
- `Row` avec icône + libellé dans un bouton : libellé en `Flexible` + ellipsis
  (sinon débordement pendant les transitions de page → test en échec).
- Tests : ne pas faire `pumpAndSettle()` sur un écran avec compte à rebours
  (il va jusqu'à 0) → `pump(Duration(...))`.
- Les champs « date » et « sélecteur » ne sont pas des TextField : `ChampBrainet(onTap: …)`.

---

## 9. Brancher au backend (règle d'or)

**Le site web en production est la référence des appels API** : avant de coder
une action, chercher comment le web la fait (`frontend-web/src/lib/brainet.ts`,
`src/lib/api.ts`, pages et écrans sur la branche `Daven-frontend-api`), puis
vérifier la route dans le backend (`backend/src/modules/**`, `src/routes/**` sur
`Daven-backend`). Toutes les routes sont préfixées `/api`.

Client mobile : `SessionScope.of(context).api.get/post/put/patch/delete('/api/…')`
(jeton ajouté automatiquement), erreurs = `ApiException(message, status)`.
Session : `s.user`, `s.id`, `s.authenticate`, `s.register`, `s.accept`,
`s.refreshUser`, `s.signOut`, `s.needsOnboarding`.

Routes déjà utilisées (auth) : `/auth/unified-login`, `/auth/register`,
`/auth/firebase` (Google), `/auth/password/forgot`, `/auth/password/reset(/:token)`,
`/auth/email/verify/send`, `/auth/email/verify`, `/me/personal` (PATCH),
`/me/email`, `/students/check-username/:u`, `/students/:id/onboarding` (PUT),
`/referrals/attribute`. Les anciens appels de Paulin (`/api/auth/password-reset/...`,
`create-from-firebase`…) sont **obsolètes**.

Chaque parcours doit avoir au moins un **test de bout en bout** contre une API
simulée (`MockClient`) comme `test/auth_flow_test.dart`.

---

## 10. Commits et pushes

- Un commit clair par étape, en français ; un parcours terminé = un commit
  récapitulatif listant les écrans et **les écarts volontaires restants**.
- `git push origin Daven-mobile` puis surveiller la CI jusqu'au vert.
- Ne jamais réécrire l'historique de `Daven-mobile` (pas de `push -f`).
- Ne pas committer les captures (la CI les publie) ni l'export Figma (branche `figma-exports`).
- Pas de lignes d'attribution d'un autre assistant dans tes commits.

---

## 11. État d'avancement et suite

| Page | Écrans | État |
|---|---|---|
| 01 Design System | 9 + 392 composants | jetons et composants auth faits ; à compléter au fil des pages |
| **02 Authentification** | 39 | ✅ **fait** — 37/39 < 1 % (tolérance 1 px), CI verte, test bout en bout |
| 03A Fil & interactions | 66 | **prochaine** : fil (15 états), menu Brainet, formats de publication (12), visionneuse/lecteur (9), détail (4), commentaires (7), réponses (6), partage (11) |
| 08A Profil & activité | 300 (sombre + clair) | puis |
| 05 Messages, groupes & communautés | 400 | puis |
| 04 Reels | 130 | puis |
| 03B Explorer | 66 | puis |
| 07A Création | 346 | puis |
| 07B Combiné | 234 | puis |
| 08B Paramètres | 586 | en dernier |

Pour 03A : le fil a besoin de la **barre de navigation inférieure** (composant
`Brainet/Social/Navigation inférieure`, 86 px, 5 onglets) et de l'**en-tête du fil**
(`Brainet/Social/En-tête du fil`) : les construire dans le kit commun, ils
serviront à toutes les pages suivantes. Le web (`frontend-web/src/features/feed/`)
montre les données disponibles (posts, médias, Combinés, Moments, annonces officielles).

**Points ouverts à signaler à Daven (pas à faire seul) :**
- Si `TURNSTILE_MODE=enforce` est activé côté serveur, connexion/inscription/
  « mot de passe oublié » seront refusées depuis l'app (pas de widget Turnstile
  natif) → prévoir une exemption mobile (App Check…) avant de l'activer.
- Les liens des e-mails (vérification, réinitialisation) ouvrent le site : pour
  qu'ils ouvrent l'app il faudra configurer les App Links / Universal Links
  (fichiers `assetlinks.json` / `apple-app-site-association` sur le domaine web).
- Connexion Google mobile : nécessite les `--dart-define=FIREBASE_*` au build.

---

## 12. Manière de travailler avec Daven

- Il veut du **très pro, pixel-perfect, complet (tous les états)** — « sans oublier
  les états ». Ne jamais livrer un écran sans ses états (chargement, vide, erreur,
  succès, désactivé…).
- Il préfère que tu **fasses toi-même** plutôt que de lui donner des instructions,
  sauf ce qui exige ses identifiants ou une décision.
- Réponses courtes : ce qui est fait, ce qui reste, ce qu'il doit faire lui (s'il y a lieu).
- Quand un retour n'est pas clair, reformuler ce que tu as compris avant de tout refaire.

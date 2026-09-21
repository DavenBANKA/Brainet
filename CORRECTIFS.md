# Brainet — Correctifs appliqués (sécurité, outillage, hygiène)

Ce document récapitule les changements apportés lors de la passe d'audit &
remédiation, les **actions d'exploitation obligatoires** avant déploiement, et
les chantiers restants.

---

## 1. 🔴 Sécurité (P0)

### 1.1 Fin du bypass d'authentification
- `backend/src/middleware/auth.js` **réécrit** : suppression du repli
  `jwt.decode()` **non vérifié** qui laissait forger n'importe quelle identité
  étudiant. Les ID tokens Firebase sont désormais **vérifiés
  cryptographiquement** via `firebase-admin` (`verifyIdToken`).
- `backend/src/platform/firebaseAdmin.js` (nouveau) : init partagée du SDK admin
  (`FIREBASE_SERVICE_ACCOUNT_JSON`, JSON brut ou base64).
- Plus de `console.log` de contenu de token.

### 1.2 Secret JWT
- Suppression de la valeur par défaut `'votre_secret_jwt_super_securise'`
  (`config.js`, `auth.js`). `assertConfig()` **exige** désormais `JWT_SECRET` et
  **refuse** la valeur d'exemple → le serveur ne démarre pas avec un secret
  faible/absent.

### 1.3 Autorisation des routes (le trou était systémique)
Ajout de gardes là où il n'y en avait **aucune** :

| Zone | Avant | Après |
|---|---|---|
| `/api/admin/*` (super-admin) | **ouvert à tous** | `authenticateToken` + `requireSuperAdmin` (sauf `/login`) |
| `/api/organization/*` | ouvert | auth requise + **propriété du `:orgId`** (org ↔ son id, super-admin libre) |
| `/api/social/*` (mutations) | ouvert | token requis + `assertSelf()` anti-usurpation (post, repost, like, commentaire, follow, pin, suppression, profil) |
| `/api/upload/*` | ouvert | token requis + `assertSelf()` sur avatar/cover |
| `/api/messaging/*` | **lecture ouverte** (fuite de conversations) | token requis sur **tout** + propriété du `:userId` |
| `/api/students/*` (mutations) | ouvert (dont **suppression de compte**) | token requis sur les mutations |
| `/api/favorites/toggle` | ouvert | token requis + `assertSelf()` |
| `/api/announcements` (écriture) | ouvert (bandeaux globaux) | super-admin uniquement |

- `backend/src/platform/identity.js` (nouveau) : `protectMutations` (exige un
  token sur POST/PUT/PATCH/DELETE, lectures publiques), `assertSelf()` et
  `resolveCallerIds()` qui **réconcilie `id` Supabase ↔ `uid` Firebase** pour ne
  pas casser les étudiants Firebase.

> **Note RLS** : l'API utilise la clé `service_role` (contourne la RLS). La
> sécurité repose donc sur ces gardes applicatives — la RLS seule ne protège pas
> le chemin API.

### 1.4 Durcissement du serveur (`server.js`)
- `helmet` (en-têtes de sécurité ; CSP désactivée côté API, ressources
  cross-origin autorisées pour les médias).
- CORS en **liste blanche** via `CORS_ORIGINS` (permissif + avertissement si non
  défini, pour ne pas casser la prod par surprise).
- Limite de corps JSON ramenée de **500 Mo → 50 Mo** (`JSON_BODY_LIMIT`).
- `trust proxy` (derrière la passerelle Go) + gestionnaire d'erreurs centralisé
  (respecte `err.status`, masque les stack traces 500).

---

## 2. ⚠️ Actions d'exploitation OBLIGATOIRES avant déploiement

1. **Définir `JWT_SECRET`** (unique, aléatoire) — sinon le serveur ne démarre pas.
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
2. **Définir `FIREBASE_SERVICE_ACCOUNT_JSON`** — **désormais requis** pour que les
   connexions étudiants Google/Firebase fonctionnent (les tokens sont vérifiés).
   Sans lui, ces connexions sont **refusées** (comportement voulu).
3. **Définir `CORS_ORIGINS`** en production (ex. `https://www.lebrainet.com`).
4. `npm install` dans `backend/` (ajout de `helmet` + devDeps de lint).

Voir `backend/.env.example` (mis à jour).

---

## 3. 🛠️ Outillage & CI (P1)

- `.editorconfig`, `.prettierrc.json`, `.prettierignore` (racine).
- `backend/eslint.config.js` (flat config ESLint 9) + scripts `lint`, `lint:fix`,
  `format`, `test` dans `backend/package.json`.
- Tests unitaires d'auth : `backend/src/platform/auth.test.js` (`npm test`).
- **CI GitHub Actions** `.github/workflows/ci.yml` : lint+test backend, build des
  deux frontends, `go build`/`go vet` (gateway), `cargo check` (media-service).

---

## 4. 🧹 Hygiène & dette (P2)

- `.gitignore` durci : `backend/public/uploads/*` (sauf avatar par défaut +
  `.gitkeep`), installeurs `frontend/public/Brainet*.{exe,dmg,AppImage,apk,ipa}`,
  `media-service/target/`, `Untitled-*.txt`.
- Dépendances **mortes retirées** du frontend : `sharp` (lib native serveur, sans
  usage) et `three` (non importé — `NeuronBackground` utilise Canvas 2D).
- `scripts/cleanup-repo.sh` (**opt-in**) : supprime les scripts jetables de
  réparation JSX (`fix-*.js`, `find-jsx-error.js`, `rebuild-jsx-structure.js`…) et
  les fichiers `Untitled`. Le dépôt n'étant pas sous Git, **rien n'a été supprimé
  automatiquement** — à vous de lancer le script après relecture.

---

## 4bis. Chantiers structurants (2ᵉ passe)

### A. Uploads → Cloudflare R2 (fin des écritures disque en prod)
Le flux uploadait déjà vers R2 mais **repliait silencieusement sur le disque
local** à la moindre erreur — d'où le disque qui se remplit et des fichiers
perdus au redémarrage du conteneur.
- `cloudflareR2Service.isConfigured()` (nouveau).
- `uploadRoutes.js` : repli local **désactivé en production** (`ALLOW_LOCAL_UPLOAD_FALLBACK`,
  défaut prod=off) → en cas d'échec R2, **erreur 502 explicite** au lieu d'une
  écriture disque. Avertissement au démarrage si R2 non configuré en prod.

### B. Découpage de `SocialFeed.js` (5 117 → 4 322 lignes)
Extraction de ~800 lignes en 4 sous-modules sous `src/components/SocialFeed/` :
- `postUtils.js` — helpers purs (certification, formatage, résolution média, filtrage).
- `certification.jsx` — `useAlbumCertification`, badges de certification.
- `media.jsx` — `PostFeedVideo`, `PostImageFrame`, `PostImageCarousel`, `MediaDisplay`.
- `ExpandableText.jsx` — texte repliable.
- **Vérifié** : `vite build` OK (3030 modules) + contrôle d'absence de référence orpheline.

### C. Frontend CRA → Vite
- `react-scripts` remplacé par **Vite** (`vite.config.js`, `index.html` à la racine).
- Sortie conservée dans `build/` (compat Capacitor + `SERVE_SPA` + scripts de déploiement).
- JSX-dans-`.js` (héritage CRA) géré via le loader esbuild + `@vitejs/plugin-react`.
- Variables d'env **inchangées** (`REACT_APP_*`, `PUBLIC_URL`, `NODE_ENV`) : injectées par
  `define`, aucun fichier source à migrer.
- `sharp` et `three` (dépendances mortes) retirées.
- Ancien `public/index.html` conservé en `public/index.html.cra-backup`.
- **Vérifié** : `npm install` + `vite build` OK.

### D. Code-splitting des routes (React.lazy)
- Les **56 pages** de `App.js` chargées en `React.lazy` (chunks à la demande),
  `<Routes>` enveloppé dans `<Suspense>` avec un spinner de fallback.
- `vite.config.js` : `manualChunks` isole les vendors lourds
  (`react-vendor`, `firebase-vendor`, `charts-vendor`) pour un meilleur cache.
- **Résultat mesuré** : bundle cœur **1 846 Ko → 194 Ko** (gzip 488 → 60 Ko),
  AdminSpace 401 Ko → 14 Ko (recharts sorti). Plus aucune alerte de taille.

### E. ESLint frontend + poursuite du découpage + Firebase paresseux (3ᵉ passe)
- **ESLint frontend** (`frontend/eslint.config.js`) axé sur `no-undef` /
  `react/jsx-no-undef` — attrape les **imports manquants** que le build esbuild
  ignore. Script `npm run lint` (0 erreur, warnings legacy tolérés) + **ajouté à la CI**.
- **`SocialPostCard` extrait** dans `SocialFeed/SocialPostCard.jsx` (~1 690 lignes) :
  `SocialFeed.js` passe de **4 322 → 2 632 lignes** (5 117 → 2 632 depuis le début, −49 %).
  Vérifié par ESLint (0 réf. non définie) + `vite build`.
- **Firebase en import dynamique** (`AuthContext.js`) : app + auth sortent du bundle
  critique (chunk `firebase-vendor` ~290 Ko désormais **asynchrone**, chargé en
  parallèle du rendu). Sémantique d'auth préservée (init au montage).
  ⚠️ **À smoke-tester** : login email, inscription, Google (popup/redirect), logout.

### F. Découpage final du feed + nettoyage ESLint (4ᵉ passe)
- `SuggestionCarousel` et les helpers de suppression de posts extraits →
  **`SocialFeed.js` : 5 117 → 2 491 lignes (−51 %)**, en 6 sous-modules propres
  (`postUtils`, `media`, `certification`, `ExpandableText`, `SuggestionCarousel`,
  `SocialPostCard`).
- Imports morts de `SocialFeed.js` supprimés (confirmés par ESLint).
- **ESLint : 178 → 0 problème** (0 erreur, 0 warning — `npm run lint` totalement
  vert). Nettoyage sûr et vérifié (`vite build` vert, aucune référence orpheline) :
  imports/params/états morts retirés, `const res = await …` → appel conservé,
  espaces insécables corrigés, fonctions mortes *legacy* préfixées `_` (convention
  « intentionnellement inutilisé », renommage monoligne sans risque). Aucune
  logique supprimée à l'aveugle.

---

## 5. Chantiers restants recommandés

- **Impact frontend à vérifier** : les mutations sociales/upload envoient
  `authorId`/`userId` dans le corps ; `assertSelf` tolère `id` **et** `uid`, mais
  testez les parcours (post, follow, upload avatar, messagerie) après déploiement.
- Restreindre finement certaines **lectures** encore publiques
  (`/api/students/:id/notifications`, profils) selon le besoin produit.
- Ownership sur `messaging` par **conversation** (et pas seulement `:userId`).
- **Purger** de l'historique Git les ~181 Mo d'uploads et ~270 Mo d'installeurs
  (`git filter-repo`) ; les servir via Releases/CDN.
- Le composant `SocialFeed` fait encore ~2 490 lignes (feed + composeur intégré) :
  sa décomposition plus fine demande un découpage de logique (hooks), à valider en
  environnement d'exécution.
- Retirer définitivement les fonctions *legacy* préfixées `_` (code mort neutralisé)
  une fois leur inutilité confirmée en exécution.
- Réintroduire `package-lock.json` (builds reproductibles) puis passer la CI à
  `npm ci`.
- Rotation du secret ⇒ pensez à réduire la durée de vie des JWT (30 j actuellement)
  et à un mécanisme de révocation.

# CLAUDE.md — Brainet / console d’administration

> Lis ce fichier en premier. Ne refais pas l’exploration du dépôt ni l’audit Figma : tout ce qu’il faut est ici.
> Mets à jour la section « État » à la fin de chaque session (court, factuel).

## Règles de travail (économie de quota)
- Réponds en **français**, factuel, court. Pas de récapitulatif des étapes.
- Ne relis pas les fichiers entiers : `grep -n` puis `Read` avec `offset/limit`.
- Traite la data par scripts (Python/Node) plutôt qu’en raisonnant dans le chat.
- Figma : n’utilise jamais `get_design_context` sur un écran entier (trop gros). Utilise `use_figma` avec un
  extracteur compact (textes + positions + couleurs) ou `get_screenshot` à `maxDimension: 683`
  avec `enableBase64Response: true` (le téléchargement direct des URLs Figma est bloqué par le proxy ;
  l’image est enregistrée dans `/tmp/claude-tool-results/…`).
- Demande avant toute action majeure (base de données réelle, suppression, déploiement).
- Ne jamais écrire d’identifiants réels (e-mail, mot de passe) dans le dépôt ou dans une commande.

## Dépôt
- GitHub `DavenBANKA/Brainet`. Branche de travail : **`Daven-admin`** (partie de `console-control`).
- Push : `git -c push.negotiate=true push origin Daven-admin`. Commits terminés par les lignes d’attribution.
- `backend/` : Node/Express + Supabase. Admin dans `src/modules/admin/` (`auth.js`, `security.js`,
  `routes.js`, `service.js`, `validation.js`). Schéma : `backend/supabase_schema.sql`
  (fonction `get_brainet_admin_analytics`). Tests : `cd backend && npm test` (31 tests, PGlite pour le SQL).
- `console-controle/` : React 19 + Vite + TS, **français uniquement**.
  - `src/access/AccessScreens.tsx` : A001–A012 (connexion, code, récupération, session, espaces, première connexion)
  - `src/console/Shell.tsx` : rail, barre du bas, recherche (A017), hors ligne (A022), identité (A023), `useShell()`
  - `src/console/Home.tsx` (A024–A035), `Live.tsx` (A036–A051), `Analytics.tsx` + `analyticsConfig.ts` (A052–A072)
  - `src/console/Pages.tsx` : écrans sans maquette (modération, gestion, comptes, journal, paramètres, profil)
  - `src/lib/api.ts` (client, erreurs, connectivité), `demo.ts` (données de la maquette, `VITE_DEMO=1`), `format.ts`
  - `src/styles/*.css` : un fichier par zone ; icônes + logo Figma dans `src/assets/figma/` (intégrés en data URI via
    `src/lib/figmaAssets.ts` : `figmaAsset()`, `LOGO`) ; logo de démarrage écrit dans index.html (plugin `bootLogo` de vite.config)
  - Spécifications extraites du Figma : `console-controle/docs/FIGMA_SPEC.md`

## Figma
- Fichier `qUE606Pz6GmpT4tIqMncUD`. Toile **1366 × 1024**. Pages : `2:4` Accès (A001–A012), `17:2` Structure (A013–A072).
- Nœuds clés (page 17:2) : A024 `108:20615`, A026 `108:21461`, A031 `108:24098`, A036 `160:5336`, A043 `171:7458`,
  A045 `171:16599`, A046 `171:17217`, A047 `171:17787`, A048 `171:22806`, A049 `171:23076`, A050 `171:23613`,
  A051 `171:23988`, A052 `191:8757`, A053 `191:8946`, A054 `210:18618`, A056 `191:9257`, A058 `210:20313`,
  A061 `191:10160`, A064 `191:10457`, A066 `191:11064`, A068 `191:11654`, A069 `191:11773`, A070 `191:12058`,
  A071 `191:12294`, A072 `191:12523`. Accès (page 2:4) : A002A `14:18`, A003A `14:259`, A005A `14:568`,
  A006A `14:685`, A007B `14:798`, A008A `14:1009`. Recherche A017A `83:1401`, hors ligne A022A `83:3708`, identité A023A `83:4018`.
- Les frames A013–A023 sont un ancien gabarit (rail sans squircles) : n’en reprendre que les fenêtres (recherche, hors ligne, identité).
- Incohérences connues de la maquette (ne pas copier) : rail décalé sur A061/A066.
- **Décision de Daven (21/11)** : même rail (tuiles 84, icônes 36, variante `home`) et même barre du bas (64) sur toutes
  les pages, et navigation contextuelle de l’accueil toujours visible — même si certains écrans Figma montrent un rail réduit.

## Conventions UI (issues du Figma)
- Texte blanc ; secondaire `.66`, tertiaire `.42`. Vert `#a8dfc0`, rouge `#ff9b9b`, bleu `#8cb9ea`, violet `#b6a1db`, or `#d8bd85`.
- Inter 400/500, `line-height: 1.21` pour coller aux boîtes de texte Figma. Pas de chiffres tabulaires.
- Boutons 56 px, rayon 18 (pastilles) ou 12 (champs, boutons d’accès). Fond `rgba(255,255,255,.03)`.
- Toile : sous 1366 × 1024 la console est réduite (`useCanvasScale`). **Au-delà en largeur, la mise en page doit
  s’étirer** (marges droites du Figma, jamais de largeurs fixes qui laissent un vide à droite).
- Graphiques : barres 3 px, courbe 1,7 px, pointillés `2 6` (bleu, losange), tirets `7 5` (carré), aire (croix),
  échelles « rondes » (`niceCeil`), libellés J1 J8 J15 J22 J30.
- Pas de fausses données hors démo : panne = état d’erreur. Séries dérivées seulement depuis des données réelles
  (cumul, moyenne glissante, rapport).

## Vérification visuelle
- Démo : `cd console-controle && VITE_DEMO=1 npx vite build --outDir /tmp/demo-dist && npx vite preview --outDir /tmp/demo-dist --port 4180`
- Outils : `console-controle/tools/figma/` — `cap.py nom=/route …` (captures 1366), `diff.py figma.png mien.png sortie.png`
  (superposition rouge = Figma, vert = nous), `measure.py /route` (positions des textes dans le DOM).
  Chrome : `/usr/bin/google-chrome`. Jeton démo : `sessionStorage brainet_admin_token=demo`.
- Version autonome (artefact) : `VITE_DEMO=1 VITE_HASH_ROUTER=1 VITE_DEMO_CREDENTIALS_SHA256=<sha256("email:mdp")> npx vite build`.
  Artefact publié : slug `8e7c938b-a92d-40ed-9e9a-c35d82963eda` (republier avec `publish_files` + `base_version`).

## Hébergement test : control.horyzonshq.tech
- Compte Hostinger : domaine `horyzonshq.tech` (A → VPS 93.188.165.202, AAAA 2a02:4780:10:f2f::1). Pas d’hébergement
  mutualisé : un **VPS KVM 2** `srv2159704` (id 2159704, Ubuntu 26.04), abonnement **non renouvelé, expire le 13/12/2026**.
- Paquet : `console-controle/scripts/build-hostinger.sh demo|api` → `dist-hostinger/` + zip (`.htaccess` inclus si hébergement Apache).
- VPS : `deploy/Dockerfile` (build + Caddy, HTTPS auto) + `deploy/docker-compose.yml` (ports 80/443) + `deploy/Caddyfile`.
  Commande sur le VPS : `DEMO_SHA256=… docker compose -f console-controle/deploy/docker-compose.yml up -d --build`.
  Variante sans dépôt : `python3 deploy/vps-compose.py dist-hostinger` → compose autonome (site embarqué) pour le Docker Manager.
- DNS `control` A/AAAA → VPS créé le 21/11 (TTL 300).
- Docker Manager de Hostinger : compose limité à **32 768 caractères** (le compose autonome de 480 Ko est refusé).
  Fichier retenu : `deploy/hostinger-compose.yml` (2,4 Ko) — service `build` (node:22, clone la branche avec `GH_TOKEN`
  en lecture seule, construit la démo avec `DEMO_SHA256`) puis `web` (Caddy, HTTPS auto). Variables saisies dans le projet, jamais dans le dépôt.
  Gist, secrets GitHub Actions et clé SSH sont bloqués depuis la session.
- **En ligne depuis le 21/11 15h42** : projet Docker `brainet-admin` sur le VPS (créé via l’API Hostinger `vps_docker_create`,
  variables GH_TOKEN + DEMO_SHA256 dans le projet). Certificat Let’s Encrypt OK. Mise à jour : pousser sur `Daven-admin`
  puis `vps_docker_update` (projet `brainet-admin`) — reconstruit depuis la branche. `package-lock.json` désormais suivi (forcé).

## Variables d’environnement
- Backend : `ADMIN_CONSOLE_URL`, `ADMIN_MFA_REQUIRED`, `RESEND_API_KEY`, `MAIL_FROM`. Premier compte :
  `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create`.
- Console : `VITE_BRAINET_API_URL` (avec `/api`), `VITE_DEMO`, `VITE_HASH_ROUTER`, `VITE_DEMO_CREDENTIALS_SHA256`.

## État (mettre à jour)
- 2026-11-21 : console refaite et alignée sur le Figma (accès, accueil, flux, analyses, recherche, hors ligne, identité).
  Non reproductible : A003B (application d’authentification, pas de TOTP côté serveur), A012G (règles intégrées).
- 2026-11-21 (soir) : mise en page fluide au-delà de 1366 px (graphiques mesurés par ResizeObserver, marges droites
  du Figma, carrousel du flux centré). Contrôles en verre alignés : barre du bas large .03 sans contour, rail du flux
  rayon 19 (variante `live`), rail des analyses rond .05 / sélection 58×52 .14, bouton agrandir .03 sans contour.
  Écarts restants mesurés à 1366 : accueil 1 %, analyses 0,4–2,5 % (données de démo), flux 19 % (photos absentes en démo).
- Artefact démo : dernière version `1795273175-2cce`.
- 2026-11-21 (14h30) : rail/barre du bas uniformes partout, raccourcis de l’accueil toujours visibles. Accès vérifiés : première connexion 0,7 %, espaces 6 % (5 espaces en démo contre 3 dans la maquette).
- 2026-11-21 (14h45) : Modération/Gestion — seules A015D/A015E existent (cadre vide) ; contenu harmonisé : grille des
  analyses (titre 59, onglets 100, indicateurs 190, liste 300), lignes au gabarit A018 (72 px, avatar 40, 15/500 + 14/500 .66),
  panneau de détail 440 px rayon 16, boutons 56/18. Page de garde A001 : symbole centré fixe, « Admin » apparaît dessous.
  Accès mesurés : A001 0 %, A002D 0,8 %, A005B 0,4 %, A007D 1 % (non-correspondance en direct), A008D 0,4 %, A009A 0,5 %,
  A010A 0,7 %, A012B 1,3 %. Script `tools/figma/acces.py` (build démo avec empreinte de test admin@brainet.com:Essai-12345678).
- 2026-11-21 (15h) : page de garde = A001B (`14:6`, identique à la couverture `14:2595`) : symbole 112 + « Admin » affichés
  ensemble (écart 0 %). Écrans d’accès à l’échelle 1:1 (plus de réduction ; colonne centrée +109/+16 par padding, `margin:auto`
  pour défiler si l’écran est court). Modération/Gestion : aucune maquette (A015D/E vides, recherche faite) ; barre de défilement discrète.
  Pour mesurer A002B/A002D, reconstruire avec l’empreinte de test (sinon la connexion démo réussit).
- 2026-11-21 (15h) bis — décisions de Daven : page de garde = symbole seul (A001A) pendant 3 s, puis ouverture — jamais « Admin »
  Panneau de détail Modération/Gestion collé en bas (bottom 0, sans contour bas),
  défilement invisible. Textes agrandis (12→13, 13→14, 14→16, 15→17, 16→18) dans pages.css et live.css ; lignes 80 px, avatar 44.
- 2026-11-21 (15h15) : préparation de l’hébergement de test (voir section dédiée). Pas de fusion dans `console-control` (décision de Daven).
- 2026-11-21 (16h) : plus aucun chargement visible : icônes/logo intégrés au paquet (0 requête image), logo de la page
  de garde dans index.html (visible avant le JS, retiré au montage de React, même position : écart 0 %). Logo réduit à 336 px.
- À faire si Daven le demande : états de l’accueil A033–A035 ; A002B (indice Verr Maj non simulable en test).

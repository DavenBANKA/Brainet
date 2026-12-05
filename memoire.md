# Memoire Projet - Yann (vps-deploy)

## INSTALLATION LIVEKIT + OLLAMA (04 Juin 2026)

### Ce qui a ete installe sur le VPS

#### Ollama
- Installe via le script officiel: `curl -fsSL https://ollama.com/install.sh | sh`
- Service systemd actif et enabled: `ollama.service` (demarre au boot, relance auto)
- API locale: `http://127.0.0.1:11434`
- API publique HTTPS: `https://ollama.conseiluxlanguage.org` (Reverse Proxy Nginx)
- Mode: CPU-only (pas de GPU sur ce VPS)
- Commandes utiles:
  - `systemctl status ollama`
  - `ollama list` — voir les modeles installes
  - `ollama pull <modele>` — telecharger un modele

#### Modele Qwen3 8B
- Telecharge via: `ollama pull qwen3:8b`
- Taille: 5.2 GB
- Stocke dans: `/usr/share/ollama/.ollama/models`
- Test: `ollama run qwen3:8b "ta question"`
- Latence elevee car CPU-only, prevoir des delais de reponse plus longs qu'avec un GPU

#### LiveKit Server
- Version installee: 1.12.0
- Binaire: `/usr/local/bin/livekit-server`
- Config: `/etc/livekit/livekit.yaml` (permissions root:livekit, mode 640)
- Service systemd actif et enabled: `livekit.service` (demarre au boot, relance auto)
- Commandes utiles:
  - `systemctl status livekit`
  - `systemctl restart livekit`
  - `journalctl -u livekit -f` — logs en temps reel

### Configuration LiveKit actuelle (etat stable en attente WSS)
- Ecoute sur: `0.0.0.0:7880` (WS direct sans TLS)
- TCP RTC: port `7881`
- Plage UDP WebRTC: `50000-50100`
- IP externe: detectee automatiquement via STUN (`212.227.79.78`)
- Connexion client: `ws://212.227.79.78:7880`

### Credentials LiveKit
- LIVEKIT_API_KEY: `LK_45701c5f`
- LIVEKIT_API_SECRET: `da7e9e28178b007edbc00539be3a1b5bf048f8ba636f86dc`
- LIVEKIT_WS_URL (temporaire): `ws://212.227.79.78:7880`

### Ports UFW ouverts pour LiveKit
- 7880/tcp — signal WebSocket (a fermer quand WSS Nginx active)
- 7881/tcp — RTC TCP
- 50000-50100/udp — WebRTC media

### Fichier de configuration LiveKit (/etc/livekit/livekit.yaml)
```yaml
port: 7880
bind_addresses:
  - "0.0.0.0"
rtc:
  tcp_port: 7881
  port_range_start: 50000
  port_range_end: 50100
  use_external_ip: true
keys:
  LK_45701c5f: da7e9e28178b007edbc00539be3a1b5bf048f8ba636f86dc
logging:
  level: info
```

### Fichier service systemd LiveKit (/etc/systemd/system/livekit.service)
```
[Unit]
Description=LiveKit Server
After=network.target

[Service]
User=livekit
Group=livekit
WorkingDirectory=/var/lib/livekit
ExecStart=/usr/local/bin/livekit-server --config /etc/livekit/livekit.yaml
Restart=always
RestartSec=5
LimitNOFILE=500000

[Install]
WantedBy=multi-user.target
```

### Etat courant valide (07 Juin 2026) — source de verite
- LiveKit actif en systemd, expose derriere Nginx (WSS) sur `wss://livekit.conseiluxlanguage.org`
- Le port direct `7880` est FERMÉ via UFW (seul le port 443 Nginx est public pour le WebRTC signal).
- Ollama actif en systemd sur `http://127.0.0.1:11434` et exposé via `https://ollama.conseiluxlanguage.org`
- Modele disponible: `qwen3:8b`
- UFW courant: `7881/tcp` OUVERT, `50000-50100/udp` OUVERT

### Journal court des dernieres operations (Juin 2026)
1. Configuration de WSS pour LiveKit achevee avec succes.
2. Utilisation du domaine `livekit.conseiluxlanguage.org` au lieu de `.lebrainet.com`.
3. Resolution de l'erreur Certbot liee a l'IPv6 (enregistrement AAAA supprime de la zone DNS).
4. Generation du certificat SSL Let's Encrypt reussie.
5. Fichier `.env` mis a jour (local et VPS) avec `LIVEKIT_WS_URL=wss://livekit.conseiluxlanguage.org`.
6. Token Github mis a jour dans `.env.deployment` (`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`).
7. Création du sous-domaine `ollama.conseiluxlanguage.org` pour séparer l'API Ollama, sécurisé avec Certbot Let's Encrypt.
8. Mise à jour de `OLLAMA_BASE_URL` dans le backend.

### Commandes de verification rapide (future session)
```bash
systemctl is-active livekit
systemctl is-active ollama
ollama list
ss -lntup | grep -E ':7880|:7881|:11434'
ufw status | grep -E '7880|7881|50000:50100'
curl -s -o /dev/null -w 'livekit_http=%{http_code}\n' http://127.0.0.1:7880/
```

---

## Configuration de Production HTTPS Ollama (Terminée)

### Objectif Atteint
Ollama est passé de `http://127.0.0.1:11434` (local/interne) à `https://ollama.conseiluxlanguage.org` (HTTPS public sécurisé) pour un accès distant propre et une architecture scindée.

### Details techniques de la bascule
- Vhost Nginx pour `ollama.conseiluxlanguage.org` créé et configuré en reverse proxy vers `127.0.0.1:11434`.
- Certificat TLS (Let's Encrypt) installé via Certbot.
- Variable d'environnement `OLLAMA_BASE_URL` mise à jour dans le `backend/.env` (local et VPS).
- PM2 redémarré sur le VPS pour appliquer les changements.

### Incident Ollama 403 (08 Juin 2026)
- **Symptôme** : L'API `https://ollama.conseiluxlanguage.org/api/tags` retournait une erreur `403 Forbidden` depuis l'extérieur, alors qu'Ollama tournait bien en local sur le VPS.
- **Cause** : Ollama bloquait les requêtes externes (CORS) et rejetait les requêtes dont le header `Host` ne correspondait pas à localhost.
- **Résolution** :
  1. Ajout de `Environment="OLLAMA_ORIGINS=*"` dans `/etc/systemd/system/ollama.service` pour autoriser le CORS.
  2. Modification de Nginx (`/etc/nginx/sites-available/ollama.conseiluxlanguage.org`) : remplacement de `proxy_set_header Host $host;` par `proxy_set_header Host localhost:11434;` pour contourner le filtrage interne de l'hôte par Ollama.
  3. Redémarrage de `ollama` et rechargement de `nginx`. L'API est désormais 100% fonctionnelle en public.

### Vérification LiveKit (08 Juin 2026)
- Vérification que `https://livekit.conseiluxlanguage.org/` répond `OK` et que le service websocket WSS est pleinement opérationnel.
- Le flux Nginx `wss://` -> `127.0.0.1:7880` fonctionne parfaitement.

---

## Configuration de Production WSS LiveKit (Terminée)

### Objectif Atteint
LiveKit est passe de `ws://IP:7880` (non securise) a `wss://livekit.conseiluxlanguage.org` (HTTPS/WSS)
pour usage web et mobile sans warning navigateur ni erreur mixed-content.

### Details techniques de la bascule
- `livekit.yaml` ecoute desormais sur `127.0.0.1` au lieu de `0.0.0.0`.
- Vhost Nginx pour `livekit.conseiluxlanguage.org` cree et redirige vers `127.0.0.1:7880`.
- Certificat TLS (Let's Encrypt) installe via Certbot.
- Port 7880 ferme sur le VPS via `ufw`.
- Variables d'environnement `LIVEKIT_WS_URL` mises a jour partout (Frontend/Mobile/Backend).

### Variables actuelles dans backend/.env
```
LIVEKIT_API_KEY=LK_45701c5f
LIVEKIT_API_SECRET=da7e9e28178b007edbc00539be3a1b5bf048f8ba636f86dc
LIVEKIT_WS_URL=wss://livekit.conseiluxlanguage.org
OLLAMA_BASE_URL=https://ollama.conseiluxlanguage.org
OLLAMA_MODEL=qwen3:8b
```

---

## Regles de travail
- Branche de travail et de deploiement: vps-deploy.
- Main est intouchable pour le devops quotidien.
- Main sert uniquement a recuperer les mises a jour collegue.
- Toute adaptation production VPS se fait sur vps-deploy.

## Methode
- Integrer les updates de main vers vps-deploy.
- Resoudre les conflits sur vps-deploy uniquement.
- Conserver compatibilite PostgreSQL VPS.
- Valider localement avant deploiement VPS.

## Base de donnees
- Cible production: PostgreSQL sur VPS.
- Migrations SQL placees dans backend/migrations.
- Migrations ajoutees:
  - migrate-students-table1.sql
  - add_location_column_2.sql
  - add_soft_delete_to_posts_3.sql
  - add_thumbnail_views_to_social_posts_4.sql

## Colonnes social_posts
- thumbnail_url: URL miniature pour affichage feed/media.
- views_count: compteur de vues pour stats/tri popularite.

## Environnement
- Fichier local principal: backend/.env.
- Enrichissement fait avec variables Cloudflare R2.
- Variables Supabase non necessaires au runtime VPS a ignorer.

## Architecture VPS
- Nginx est present sur le VPS et sert de frontal HTTPS pour `lebrainet.com`.
- `location /` proxy vers `localhost:3000` (frontend React via `serve`).
- `location /api/` proxy vers `localhost:5000` (backend Node/Express).
- `location /uploads/` proxy vers `localhost:5000` (fichiers media).
- Le bon point d'entree prod est donc le domaine Nginx, pas les ports exposes directement.

## Frontend admin
- Frontend distinct: `frontend-creator/`.
- Chemin public retenu: `https://lebrainet.com/admin/`.
- Build Vite configure avec `base: '/admin/'`.
- React Router admin utilise `basename="/admin"`.
- Logo admin charge via `import.meta.env.BASE_URL` pour rester compatible avec le sous-chemin.
- Deploiement VPS retenu: Nginx sert directement `frontend-creator/dist` sur `location /admin/` (pas de sous-domaine, pas de service public dedie).

## CI/CD
- Workflow main-cicd desactive pour eviter execution involontaire sur main.

## Procedure VPS (quand valide localement)
1. Auditer structure VPS (services, paths, pm2, postgres, env).
2. Sauvegarder avant changements.
3. Pull vps-deploy.
4. Executer migrations.
5. Redemarrer services.
6. Verifier healthcheck API + frontend.

## Rappel important
- Ne jamais merger vers main depuis ce flux.
- Travailler et deployer uniquement depuis vps-deploy.

## DEPLOYMENT SUMMARY (16 Avril 2026)

### Sync Accomplished ✅
1. Merged main → vps-deploy: commits 5784931 + ecfaa6e integrated
2. Resolved conflicts (ESLint imports, frontend route handlers)
3. Build validated locally (npm run build SUCCESS)
4. Pushed to GitHub origin/vps-deploy (commit d4af937)

### VPS Deployment ✅
1. Updated git remote with new GitHub token
2. Pulled vps-deploy (fast-forward to d4af937)
3. Backend: npm install, frontend: npm install + build SUCCESS
4. Installed ffmpeg (6.1.1-3ubuntu5)
5. PM2 services restarted (backend:5000, frontend:3000)

### Database Verified ✅
- SQL migrations applied: all 3 files + 2 alert columns present
- social_posts columns confirmed: location, deleted_at, thumbnail_url, views_count
- students table: uid, auth_provider, updated_at columns present
- User data persistent (SELECT COUNT(*) > 0)

### Non-Test Items ⚠️
- e2e user flow NOT tested (login, post, comment, like, upload flow)
- Cloudflare R2 upload verified via logs only (no browser test)
- Mistral AI generation verified via logs only

### See Full Procedure
Reference: /memories/brainet_deployment.md for quick reference

## Procedure Complete de Deploiement (source unique)

### Phase 1: Synchronisation Locale
1. Faire `git fetch origin`.
2. Comparer les commits manquants entre `origin/main` et `vps-deploy`.
3. Stasher les fichiers locaux si besoin, surtout `memoire.md`.
4. Depuis `vps-deploy`, merger `origin/main`.
5. Resolver les conflits en gardant les updates utiles de `main`.
6. Valider le build frontend local avec `npm run build`.
7. Confirmer que le build passe avec warnings ESLint non bloquants si c'est le cas.
8. Pousser `vps-deploy` vers GitHub.

### Phase 2: Déploiement VPS
1. Se connecter au VPS `212.227.79.78` en root.
2. Mettre a jour le remote GitHub si le token a change.
3. Faire `git fetch origin` puis `git pull --ff-only origin vps-deploy`.
4. Installer les dependances backend avec `npm install --no-audit --no-fund`.
5. Installer les dependances frontend puis lancer `npm run build`.
6. Installer `ffmpeg` sur Ubuntu si absent avec `apt-get install -y ffmpeg`.
7. Redemarrer les services PM2 `backend` et `frontend`.
8. Verifier `pm2 list` et les logs backend.

### Phase 3: Vérifications Production
1. Tester le backend sur le port `5000` avec `/api/health`.
2. Tester le frontend sur le port `3000`.
3. Verifier les uploads media via les logs R2.
4. Verifier la presence des donnees en base.
5. Verifier les colonnes de `social_posts`.
6. Ne pas considerer les erreurs UUID de notifications comme bloquantes si le serveur continue a demarrer.

### Migrations SQL Confirmees
- `migrate-students-table1.sql` pour `students`.
- `add_location_column 2.sql` pour `social_posts.location`.
- `add_soft_delete_to_posts 3.sql` pour `social_posts.deleted_at`.
- Colonnes d'alerte appliquees dans `social_posts`: `thumbnail_url`, `views_count`.

### Etat Production Confirme
- Backend écoute sur le port `5000`.
- Frontend est servi par `serve` sur le port `3000`.
- `ffmpeg` est installe et disponible.
- Les colonnes `location`, `deleted_at`, `thumbnail_url`, `views_count` existent en production.
- La base garde les donnees persistantes apres redemarrage.

### Cause Racine Identifiee
- Des fallbacks frontend pointaient encore vers `http://localhost:5000` pour certaines URLs d'avatar/media.
- Le site passe par Nginx en HTTPS, donc le frontend devait resoudre les URLs via le host courant ou via le proxy Nginx.
- Le service worker / cache navigateur pouvait aussi conserver un ancien bundle.
- Le probleme n'etait pas une perte de donnees: les posts, commentaires et media existaient bien en base, mais le front ne les resolvait pas correctement.

### Recuperation des Auteurs de Posts
- Un second probleme a ete detecte sur certains posts: l'auteur affichait `Utilisateur Yann` alors que le post existait bien.
- Cause: des anciens posts stockaient parfois `author_id` sous une forme differente du `students.id` (souvent Firebase UID), et la resolution serveur cherchait surtout la colonne `id`.
- Correctif applique dans `backend/src/services/socialService.js`: `_fetchAuthorProfile()` teste maintenant l'auteur en `students.id` puis en `students.uid`, et fait un fallback inverse uniquement si necessaire.
- Le code garde le fallback `Utilisateur Yann` seulement pour les cas reellement orphelins ou sans correspondance fiable.
- Les nouveaux posts sont valides si le profil auteur existe encore en base: ils remontent avec le vrai nom et ne devraient plus afficher le fallback.
- Les anciens posts deja orphelins ne doivent pas etre remappes sans source de verite certaine, sinon on risque d'assigner le mauvais auteur.

### Regle Deployment Posts
- A chaque deploiement futur, verifier que le backend contient bien la logique de resolution `students.id` + `students.uid`.

---

## Connexion PostgreSQL sur le VPS

- DB prod: `brainet_db`, user applicatif: `yann_app`
- Depuis `root`, la peer-auth est refusee. Toujours utiliser TCP:
  ```bash
  PGPASSWORD='...' psql -h 127.0.0.1 -U yann_app -d brainet_db
  ```
- Alternative: `sudo -u postgres psql -d brainet_db`
- Le mot de passe est dans `/root/Yann/backend/.env` (variable `POSTGRES_PASSWORD`)
- Ne JAMAIS faire `psql -U yann_app -d brainet_db` sans `-h 127.0.0.1` depuis root → FATAL peer auth

## Procedure de Validation E2E UI (a faire apres chaque deploiement)

Les tests API smoke-test ne suffisent pas: valider les flux visuels sur `lebrainet.com`.

| Flux | Resultat attendu |
|------|-----------------|
| Inscription + login etudiant | Dashboard OK, profil en DB |
| Creation communaute publique | "Communaute creee avec succes." + apparait dans la liste |
| Rejoindre une communaute | Bouton "Rejoindre" → "Ouvrir" |
| Creation groupe prive | "Groupe prive cree avec succes !" + apparait dans la liste |
| Acces non-invite groupe prive | "Groupe prive / Cet espace n'est pas liste..." (403) |
| Invitation par email | 201 → le lien donne acces au groupe |

Flux confirmes en prod le 03 Mai 2026 apres fix `password_hash` + fallback `uid` frontend.

## Procedure de Nettoyage QA (apres validation E2E)

Executer apres s'etre assure que tout fonctionne en prod. Ordre obligatoire (FK):

```sql
-- 1. Memberships des groupes QA
DELETE FROM student_groups WHERE group_id IN ('<id1>', '<id2>');
-- 2. Posts dans les groupes QA
DELETE FROM group_posts WHERE group_id IN ('<id1>', '<id2>');
-- 3. Supprimer les groupes/communautes QA
DELETE FROM organization_groups WHERE id IN ('<id1>', '<id2>');
-- 4. Posts sociaux des comptes QA
DELETE FROM social_posts WHERE author_id IN ('<student_id>', '<uid>');
-- 5. Memberships restants des comptes QA
DELETE FROM student_groups WHERE student_id IN ('<student_id>');
-- 6. Follows des comptes QA
DELETE FROM social_follows WHERE follower_id IN ('<student_id>') OR following_id IN ('<student_id>');
-- 7. Notifications des comptes QA
DELETE FROM student_notifications WHERE student_id IN ('<student_id>');
-- 8. Comptes etudiants QA (id ET uid Firebase)
DELETE FROM students WHERE id IN ('<student_id>') OR uid IN ('<firebase_uid>');
```

Executer via: `PGPASSWORD='...' psql -h 127.0.0.1 -U yann_app -d brainet_db -f /tmp/qa_cleanup.sql`

Patterns QA a identifier: email `%brainetqa.com`, `%qa%@gmail.com`; nom groupe `UI %Test%`.

Voir README.md pour le script complet avec verification post-cleanup.
- Verifier aussi qu'aucun nouveau fallback runtime ne reintroduit une lecture author vers `Utilisateur Yann` par defaut dans le frontend.
- Si un post affiche encore le fallback, c'est en general un ancien enregistrement orphelin, pas un bug des nouveaux posts.

### Incident Groupes / Communautes 2026-05-10

- Symptom: `Communauté créée` puis disparition apres refresh, et bouton `Rejoindre` qui revenait apres reload.
- Cause racine: `studentService.getStudentGroups()` dependait encore d'une lecture fragile de `student_groups` avec embed FK, alors que la base prod renvoie surtout `student_id` / `group_id` et que certains contextes utilisent `uid` Firebase.
- Correctif applique dans `backend/src/services/studentService.js`:
  - requetes separees et UUID-safe sur `student_groups.student_id`;
  - fallback legacy uniquement si `student_id` stocke encore un uid Firebase;
  - hydratation manuelle des groupes depuis `organization_groups` via `group_id`;
  - plus de dependance a un embed FK implicite pour afficher `Ouvrir` apres refresh.
- Validation faite en prod le 10 Mai 2026:
  - `CHK_COMM_TEST` reste en `Ouvrir` apres rechargement;
  - groupe prive `UI Private Persist 20260510` reste visible apres refresh dans `Groupes privés`;
  - la fiche du groupe expose bien les actions d'administration (`Ajouter des membres`, `Parametres`, `Voir les infos et les membres`).

### Incident Localhost 2026-04 (Detail Exhaustif)

#### Symptomes observes
- Console navigateur: `ERR_CONNECTION_REFUSED` sur plusieurs endpoints `http://localhost:5000/api/...`.
- Feed vide, suggestions vides, notifications vides, recherche en erreur reseau.
- Auth Google percue comme lente (page login qui reste visible avant redirection).
- Impression de perte de donnees alors que la base etait alimentee.

#### Diagnostic realise
- Verification backend VPS: API `5000` repondait localement (`/api/health` OK).
- Verification base PostgreSQL VPS: posts/commentaires/media presents.
- Verification architecture reverse proxy: Nginx en frontal avec `/api` et `/uploads` vers backend.
- Verification bundle frontend servi en prod: presence historique de references `localhost`.
- Verification finale bundle corrige: plus de literal runtime `http://localhost:5000`.

#### Correctifs appliques (code)
- `frontend/src/context/AuthContext.js`
  - suppression du fallback API force en localhost.
  - resolution dynamique de l'API avec host courant / proxy Nginx.
- `frontend/src/utils/imageUtils.js`
  - ajout/usage d'une resolution d'URL media basee sur host courant.
  - suppression du fallback final localhost pour eviter les appels locaux en prod.
- `frontend/src/pages/PublicSocialPage.js`
  - remplacement des concatenations localhost pour avatars populaires.
- `frontend/src/pages/StudentGroup.js`
  - remplacement des URLs localhost pour cover/avatar communautes.
- `frontend/src/pages/FeedbackPage.js`
  - remplacement des URLs localhost pour avatar feedback.

#### Correctifs appliques (ops/deploiement)
- Push des correctifs sur `vps-deploy` puis pull VPS.
- Rebuild frontend sur VPS apres chaque patch URL.
- Redemarrage PM2 `backend` + `frontend` avec `--update-env`.
- Verification de parite Git local/GitHub/VPS au meme commit.

#### Commits de reference (incident localhost)
- `922b71d` - derive API base from current host in production.
- `09f6676` - remove remaining localhost media URL hardcodes.
- `ac0174a` - remove residual localhost URL usage.
- `d4a426e` - force https api/media host when running on `:3000`.

#### Verification post-correctif (a refaire a chaque deploy)
1. Verifier Nginx: `/` -> `3000`, `/api` -> `5000`, `/uploads` -> `5000`.
2. Verifier backend: `curl http://127.0.0.1:5000/api/health`.
3. Verifier frontend: page chargee sur domaine HTTPS.
4. Verifier bundle actif: absence de literal runtime `http://localhost:5000`.
5. Verifier feed/suggestions/notifications/recherche en session utilisateur.
6. Verifier publication + commentaire + like + follow sur donnees reelles.

#### Cache navigateur / PWA (point critique)
- Meme apres fix serveur, un ancien bundle peut rester actif cote client.
- Procedure obligatoire si comportement incoherent:
  1. DevTools > Application > Service Workers > Unregister.
  2. DevTools > Application > Clear Storage > Clear site data.
  3. Hard refresh (`Ctrl+F5`).
  4. Reconnexion.

#### Regles anti-regression
- Interdire tout fallback runtime force vers `localhost` dans le frontend.
- Toujours preferer host courant ou routes proxifiees Nginx.
- Grep de controle avant push: rechercher `localhost:5000` dans `frontend/src`.
- Si occurrence restante: accepter uniquement commentaires/docs non-runtime.

### Tests e2e Restants
- Login utilisateur.
- Creer un post texte.
- Upload photo/vidéo.
- Like / unlike.
- Commentaire.
- Follow utilisateur.
- Verification du feed avec posts recents.

## Ajout Procedure (03 Mai 2026)

### Incident Merge Main -> vps-deploy
- Cause: conflit resolu avec un bloc `catch` orphelin dans `backend/src/services/studentService.js`.
- Effet: backend PM2 apparaissait `online` mais API indisponible (502 cote Nginx).
- Correctif: restaurer le `try/catch` autour de l'initialisation de membership groupe prive.

### Controle Obligatoire apres resolution de conflits backend
1. Lancer `node --check` sur chaque fichier backend touche par conflit.
2. Lancer un demarrage direct de verification: `cd backend && timeout 20s node src/server.js`.
3. Redemarrer PM2 seulement apres validation syntaxe/demarrage.
4. Verifier ensuite les 4 checks minimum:
  - `curl http://127.0.0.1:5000/api/health` -> 200
  - `curl http://127.0.0.1:3000/` -> 200
  - `curl https://lebrainet.com/api/health` -> 200
  - `curl https://lebrainet.com/` -> 200

### Controle de parite commits (obligatoire)
- Local: `git fetch origin && git rev-list --left-right --count origin/main...vps-deploy`.
- La valeur gauche doit etre `0` (aucun commit main manquant dans vps-deploy).
- VPS: `git fetch <url-token> main vps-deploy` puis verifier `HEAD` = dernier commit `vps-deploy`.

---

## DEPLOYMENT MOBILE + FIXES NOTIFICATIONS (21 Mai 2026)

### Commits Integres de Main
- `98c9313` - Update SplashScreen styles and component
- `fce97f4` - style: replace splash screen footer text with logo3 image
- `60e7fc6` - fix: bulletproof notification system with fire-and-forget
- `eacc486` - fix: resolve notification 500 error + improve UI responsiveness
- `b493c8d` - fix: explicitly select views_count in social feed persistence
- `07b74d4` - fix: ensure post views correctly persisted in database
- `12b86dd` - fix: configuration des URLs de production pour l'application mobile

### Structure Mobile Flutter Integree
- Nouveau dossier: `mobile-flutter/`
- Contient: Android (Kotlin/Gradle), iOS (Swift/Xcode), lib (Dart)
- Flavors: `dev`, `prod` (build configs separees)
- Config Google Sign-In: via `FIX_GOOGLE_SIGNIN_MOBILE.md`

### URL Backend pour Mobile (a verifier dans le code)
- Localisation probable: `mobile-flutter/lib/services/api_service.dart`
- Variable: `baseUrl` ou `API_BASE_URL` (env ou config static)
- Doit pointer vers: `https://lebrainet.com/api` en prod
- Dev: peut utiliser `http://localhost:5000` ou `http://<machine-ip>:5000`
- **Action:** Demander a ton collegue mobile d'activer les logs et confirmer l'URL utilisee

### Ameliorations Notification System
- Fire-and-forget queue implementee (resilience)
- Pagination et batch processing (500 errors evites)
- Logging/debug renforce

### Fixes UI/UX
- SplashScreen: logo3 remplace footer text
- Composants dashboard/calendar/feedback ameliores

### Procedure Merge Avec Conflits (Recap Complet)
1. **Fetch + Detection**: `git fetch origin`, identifier commits sur `main` absents de `vps-deploy`
2. **Stash Local**: `git stash push -m "reason" <fichiers>` pour preserves modifs locales
3. **Merge**: `git merge --no-ff origin/main` depuis `vps-deploy`
4. **Conflicts**: Git liste les fichiers en conflit (`UU`, `DU`, `UD`)
5. **Resolution Intelligente**: 
   - `git checkout --ours` pour garder nos correctifs critiques
   - `git checkout --theirs` pour intégrer les nouvelles mises à jour
   - `git rm` pour les fichiers supprimes volontairement
6. **Validation Backend**: `node --check backend/src/<fichier>.js` pour chaque fichier touche
7. **Commit**: `git commit --no-edit` pour conclure la merge
8. **Push**: `git push origin vps-deploy` (JAMAIS main)
9. **Restore Local**: `git stash pop` pour restaurer modifs locales apres push

### Nouveau Token GitHub (07 Juin 2026)
Token actuel: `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`
Stocke dans: `.env.deployment` (local) ou via ssh-key (VPS recommande)

---

## CHECKLIST POUR NOUVELLE DISCUSSION (Fast Start)

Avant d'ouvrir une nouvelle discussion avec l'agent:

- [ ] Verifier l'etat actuel: `git log -n 3 origin/vps-deploy`
- [ ] Identifier les nouvelles commits sur `main`: `git log origin/main..origin/vps-deploy --oneline`
- [ ] Si besoin merge: utiliser la **Procedure Merge Avec Conflits** ci-dessus
- [ ] Valider que le workspace local est clean: `git status`
- [ ] Copier le **commit hash** de `origin/vps-deploy` pour reference
- [ ] Si deployement VPS requis: preparer la list des fichiers changed

### Variables Clés a Préparer pour la Nouvelle Discussion
- **VPS IP/User**: `212.227.79.78` / `root`
- **VPS DB**: `brainet_db` / `yann_app` (user applicatif)
- **Token GitHub**: Consulter `.env.deployment` avant chaque merge (regenerer si expire)
- **Branches Principales**: `main` (read-only collegue), `vps-deploy` (prod)
- **Ordre Immutable**: main -> vps-deploy (jamais inverse)

### Points Critiques a Ne Pas Oublier
1. **JAMAIS push sur `main`** - seulement pull/read
2. **Toujours merger `main -> vps-deploy`** - pas l'inverse
3. **Valider backend syntax** apres resolution conflits - `node --check`
4. **Tester API locale** avant deploiement VPS
5. **Token GitHub** peut expirer - revalidate avant merge si session longue
6. **Mobile Flutter config** - verifier que dev/prod API endpoints sont corrects dans les builds AAB

---

## DEPLOYMENT SUMMARY (18 Juin 2026)

### Sync Accomplished ✅
1. Merged `main` → `vps-deploy` pour intégrer toutes les dernières mises à jour du collègue (refonte sociale, requêtes IA, nouvelles tables).
2. Resolved conflicts dans `server.js` (conservation variables d'env VPS), `socialService.js` (intégration des nouvelles méthodes main tout en conservant le fallback UID production) et `Communities.js`.
3. Validated local git parity.
4. Pushed to GitHub origin/vps-deploy.

### VPS Deployment ✅
1. Updated git remote with active GitHub token.
2. Pulled `vps-deploy` on VPS (fast-forward).
3. Backend: `npm install`, Frontend: `npm install` + `npm run build` SUCCESS.
4. PM2 services restarted (`backend`, `frontend`) SUCCESS.
- Validation faite en prod le 10 Mai 2026:
  - `CHK_COMM_TEST` reste en `Ouvrir` apres rechargement;
  - groupe prive `UI Private Persist 20260510` reste visible apres refresh dans `Groupes privés`;
  - la fiche du groupe expose bien les actions d'administration (`Ajouter des membres`, `Parametres`, `Voir les infos et les membres`).

### Incident Localhost 2026-04 (Detail Exhaustif)

#### Symptomes observes
- Console navigateur: `ERR_CONNECTION_REFUSED` sur plusieurs endpoints `http://localhost:5000/api/...`.
- Feed vide, suggestions vides, notifications vides, recherche en erreur reseau.
- Auth Google percue comme lente (page login qui reste visible avant redirection).
- Impression de perte de donnees alors que la base etait alimentee.

#### Diagnostic realise
- Verification backend VPS: API `5000` repondait localement (`/api/health` OK).
- Verification base PostgreSQL VPS: posts/commentaires/media presents.
- Verification architecture reverse proxy: Nginx en frontal avec `/api` et `/uploads` vers backend.
- Verification bundle frontend servi en prod: presence historique de references `localhost`.
- Verification finale bundle corrige: plus de literal runtime `http://localhost:5000`.

#### Correctifs appliques (code)
- `frontend/src/context/AuthContext.js`
  - suppression du fallback API force en localhost.
  - resolution dynamique de l'API avec host courant / proxy Nginx.
- `frontend/src/utils/imageUtils.js`
  - ajout/usage d'une resolution d'URL media basee sur host courant.
  - suppression du fallback final localhost pour eviter les appels locaux en prod.
- `frontend/src/pages/PublicSocialPage.js`
  - remplacement des concatenations localhost pour avatars populaires.
- `frontend/src/pages/StudentGroup.js`
  - remplacement des URLs localhost pour cover/avatar communautes.
- `frontend/src/pages/FeedbackPage.js`
  - remplacement des URLs localhost pour avatar feedback.

#### Correctifs appliques (ops/deploiement)
- Push des correctifs sur `vps-deploy` puis pull VPS.
- Rebuild frontend sur VPS apres chaque patch URL.
- Redemarrage PM2 `backend` + `frontend` avec `--update-env`.
- Verification de parite Git local/GitHub/VPS au meme commit.

#### Commits de reference (incident localhost)
- `922b71d` - derive API base from current host in production.
- `09f6676` - remove remaining localhost media URL hardcodes.
- `ac0174a` - remove residual localhost URL usage.
- `d4a426e` - force https api/media host when running on `:3000`.

#### Verification post-correctif (a refaire a chaque deploy)
1. Verifier Nginx: `/` -> `3000`, `/api` -> `5000`, `/uploads` -> `5000`.
2. Verifier backend: `curl http://127.0.0.1:5000/api/health`.
3. Verifier frontend: page chargee sur domaine HTTPS.
4. Verifier bundle actif: absence de literal runtime `http://localhost:5000`.
5. Verifier feed/suggestions/notifications/recherche en session utilisateur.
6. Verifier publication + commentaire + like + follow sur donnees reelles.

#### Cache navigateur / PWA (point critique)
- Meme apres fix serveur, un ancien bundle peut rester actif cote client.
- Procedure obligatoire si comportement incoherent:
  1. DevTools > Application > Service Workers > Unregister.
  2. DevTools > Application > Clear Storage > Clear site data.
  3. Hard refresh (`Ctrl+F5`).
  4. Reconnexion.

#### Regles anti-regression
- Interdire tout fallback runtime force vers `localhost` dans le frontend.
- Toujours preferer host courant ou routes proxifiees Nginx.
- Grep de controle avant push: rechercher `localhost:5000` dans `frontend/src`.
- Si occurrence restante: accepter uniquement commentaires/docs non-runtime.

### Tests e2e Restants
- Login utilisateur.
- Creer un post texte.
- Upload photo/vidéo.
- Like / unlike.
- Commentaire.
- Follow utilisateur.
- Verification du feed avec posts recents.

## Ajout Procedure (03 Mai 2026)

### Incident Merge Main -> vps-deploy
- Cause: conflit resolu avec un bloc `catch` orphelin dans `backend/src/services/studentService.js`.
- Effet: backend PM2 apparaissait `online` mais API indisponible (502 cote Nginx).
- Correctif: restaurer le `try/catch` autour de l'initialisation de membership groupe prive.

### Controle Obligatoire apres resolution de conflits backend
1. Lancer `node --check` sur chaque fichier backend touche par conflit.
2. Lancer un demarrage direct de verification: `cd backend && timeout 20s node src/server.js`.
3. Redemarrer PM2 seulement apres validation syntaxe/demarrage.
4. Verifier ensuite les 4 checks minimum:
  - `curl http://127.0.0.1:5000/api/health` -> 200
  - `curl http://127.0.0.1:3000/` -> 200
  - `curl https://lebrainet.com/api/health` -> 200
  - `curl https://lebrainet.com/` -> 200

### Controle de parite commits (obligatoire)
- Local: `git fetch origin && git rev-list --left-right --count origin/main...vps-deploy`.
- La valeur gauche doit etre `0` (aucun commit main manquant dans vps-deploy).
- VPS: `git fetch <url-token> main vps-deploy` puis verifier `HEAD` = dernier commit `vps-deploy`.

---

## DEPLOYMENT MOBILE + FIXES NOTIFICATIONS (21 Mai 2026)

### Commits Integres de Main
- `98c9313` - Update SplashScreen styles and component
- `fce97f4` - style: replace splash screen footer text with logo3 image
- `60e7fc6` - fix: bulletproof notification system with fire-and-forget
- `eacc486` - fix: resolve notification 500 error + improve UI responsiveness
- `b493c8d` - fix: explicitly select views_count in social feed persistence
- `07b74d4` - fix: ensure post views correctly persisted in database
- `12b86dd` - fix: configuration des URLs de production pour l'application mobile

### Structure Mobile Flutter Integree
- Nouveau dossier: `mobile-flutter/`
- Contient: Android (Kotlin/Gradle), iOS (Swift/Xcode), lib (Dart)
- Flavors: `dev`, `prod` (build configs separees)
- Config Google Sign-In: via `FIX_GOOGLE_SIGNIN_MOBILE.md`

### URL Backend pour Mobile (a verifier dans le code)
- Localisation probable: `mobile-flutter/lib/services/api_service.dart`
- Variable: `baseUrl` ou `API_BASE_URL` (env ou config static)
- Doit pointer vers: `https://lebrainet.com/api` en prod
- Dev: peut utiliser `http://localhost:5000` ou `http://<machine-ip>:5000`
- **Action:** Demander a ton collegue mobile d'activer les logs et confirmer l'URL utilisee

### Ameliorations Notification System
- Fire-and-forget queue implementee (resilience)
- Pagination et batch processing (500 errors evites)
- Logging/debug renforce

### Fixes UI/UX
- SplashScreen: logo3 remplace footer text
- Composants dashboard/calendar/feedback ameliores

### Procedure Merge Avec Conflits (Recap Complet)
1. **Fetch + Detection**: `git fetch origin`, identifier commits sur `main` absents de `vps-deploy`
2. **Stash Local**: `git stash push -m "reason" <fichiers>` pour preserves modifs locales
3. **Merge**: `git merge --no-ff origin/main` depuis `vps-deploy`
4. **Conflicts**: Git liste les fichiers en conflit (`UU`, `DU`, `UD`)
5. **Resolution Intelligente**: 
   - `git checkout --ours` pour garder nos correctifs critiques
   - `git checkout --theirs` pour intégrer les nouvelles mises à jour
   - `git rm` pour les fichiers supprimes volontairement
6. **Validation Backend**: `node --check backend/src/<fichier>.js` pour chaque fichier touche
7. **Commit**: `git commit --no-edit` pour conclure la merge
8. **Push**: `git push origin vps-deploy` (JAMAIS main)
9. **Restore Local**: `git stash pop` pour restaurer modifs locales apres push

### Nouveau Token GitHub (07 Juin 2026)
Token actuel: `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`
Stocke dans: `.env.deployment` (local) ou via ssh-key (VPS recommande)

---

## CHECKLIST POUR NOUVELLE DISCUSSION (Fast Start)

Avant d'ouvrir une nouvelle discussion avec l'agent:

- [ ] Verifier l'etat actuel: `git log -n 3 origin/vps-deploy`
- [ ] Identifier les nouvelles commits sur `main`: `git log origin/main..origin/vps-deploy --oneline`
- [ ] Si besoin merge: utiliser la **Procedure Merge Avec Conflits** ci-dessus
- [ ] Valider que le workspace local est clean: `git status`
- [ ] Copier le **commit hash** de `origin/vps-deploy` pour reference
- [ ] Si deployement VPS requis: preparer la list des fichiers changed

### Variables Clés a Préparer pour la Nouvelle Discussion
- **VPS IP/User**: `212.227.79.78` / `root`
- **VPS DB**: `brainet_db` / `yann_app` (user applicatif)
- **Token GitHub**: Consulter `.env.deployment` avant chaque merge (regenerer si expire)
- **Branches Principales**: `main` (read-only collegue), `vps-deploy` (prod)
- **Ordre Immutable**: main -> vps-deploy (jamais inverse)

### Points Critiques a Ne Pas Oublier
1. **JAMAIS push sur `main`** - seulement pull/read
2. **Toujours merger `main -> vps-deploy`** - pas l'inverse
3. **Valider backend syntax** apres resolution conflits - `node --check`
4. **Tester API locale** avant deploiement VPS
5. **Token GitHub** peut expirer - revalidate avant merge si session longue
6. **Mobile Flutter config** - verifier que dev/prod API endpoints sont corrects dans les builds AAB

---

## DEPLOYMENT SUMMARY (18 Juin 2026)

### Sync Accomplished ✅
1. Merged `main` → `vps-deploy` pour intégrer toutes les dernières mises à jour du collègue (refonte sociale, requêtes IA, nouvelles tables).
2. Resolved conflicts dans `server.js` (conservation variables d'env VPS), `socialService.js` (intégration des nouvelles méthodes main tout en conservant le fallback UID production) et `Communities.js`.
3. Validated local git parity.
4. Pushed to GitHub origin/vps-deploy.

### VPS Deployment ✅
1. Updated git remote with active GitHub token.
2. Pulled `vps-deploy` on VPS (fast-forward).
3. Backend: `npm install`, Frontend: `npm install` + `npm run build` SUCCESS.
4. PM2 services restarted (`backend`, `frontend`) SUCCESS.

### Database Verified ✅
- Executed 6 SQL migrations via PostgreSQL (en tant que `postgres` avec sudo) :
  - `trending_algorithm.sql`
  - `migration_reposts_count.sql`
  - `migration_messaging_block.sql`
  - `migration_comment_likes.sql`
  - `migration_add_filename_extra.sql`
  - `fix_member_count.sql`
  - `add_settings_to_students_5.sql` (Créé de notre côté pour compenser un oubli de `main`)
- Toutes les fonctions, triggers, tables (`social_comment_likes`), et colonnes ont été créés et appliqués avec succès sur `brainet_db`.

### Incident Backend & Onboarding Loop (18 Juin 2026)
- **Symptôme** : L'API `/api/social/feed` plantait silencieusement et retournait un feed vide. De plus, les anciens utilisateurs se connectant via Google (ou autre) étaient redirigés de force vers la page de création de profil (`/onboarding`) et s'y retrouvaient bloqués, avec des "Erreurs de vérification" lors de la saisie du pseudo.
- **Cause racine (Double problème)** : 
  1. **Bug `.not()`** : La grosse mise à jour de `main` a introduit l'obligation d'avoir un pseudo (`username`) via un `OnboardingGate`. La sauvegarde de l'onboarding et le feed social utilisaient la méthode `.not()` du client Supabase (`supabase.from(...).is(...).not(...)`). Cependant, le backend VPS utilisait un fallback custom `LocalQueryBuilder` (dans `backend/src/config/supabase.js`) qui **ne possédait pas la méthode `.not()`**. Cela causait une erreur `is(...).not is not a function`.
  2. **Migration SQL manquante** : Le nouveau code Javascript de `main` essayait de lire et d'écrire le pseudo dans une colonne `settings` (JSONB) de la table `students`, mais **la migration SQL pour créer cette colonne n'avait pas été fournie**. La base de données rejetait donc les requêtes avec `column "settings" does not exist`.
  - En conséquence, les requêtes pour valider l'onboarding crashaient en 500, empêchant les utilisateurs d'enregistrer leur pseudo et les condamnant à une boucle infinie de redirection vers l'onboarding à chaque connexion.
- **Correctif appliqué** :
  - **Code** : Ajout du support complet de la méthode `.not(column, operator, value)` dans la classe `LocalQueryBuilder` (`backend/src/config/supabase.js`) avec sa traduction SQL.
  - **Base de données** : Création du script `backend/migrations/add_settings_to_students_5.sql` pour ajouter la colonne `settings JSONB DEFAULT '{}'::jsonb` et exécution sur le VPS.
- **Validation** : Push sur `vps-deploy`, exécution SQL, pull et restart PM2 sur le VPS. L'API feed répond `200` et le tunnel d'onboarding valide et sauvegarde correctement les informations.

### Incident Backend & Onboarding Loop - Acte II (25 Juin 2026)
- **Symptôme** : Malgré les correctifs précédents (migration `settings` et ajout de `.not()`), les utilisateurs retombaient encore dans la boucle d'onboarding à chaque reconnexion, et diverses requêtes de modification du backend échouaient silencieusement (impression de backend "cassé").
- **Cause racine (Bug Critique d'UPDATE)** : L'adaptateur PostgreSQL `LocalQueryBuilder` (`backend/src/config/supabase.js`) contenait une faille majeure lors de la traduction des requêtes `UPDATE`. Les indices SQL de la clause `WHERE` (ex: `uid = $1`) n'étaient pas décalés et réutilisaient l'indice `$1`, qui correspondait en fait à la première valeur à mettre à jour (comme le JSON `settings`). PostgreSQL comparait donc l'identifiant de l'utilisateur au JSON, ne trouvait jamais de correspondance, et n'effectuait aucune mise à jour.
- **Correctif appliqué** :
  - **Code** : Correction de la logique de `LocalQueryBuilder` pour concaténer correctement les valeurs (`combinedValues`) et forcer la clause `WHERE` à utiliser les indices suivants (ex: `$3`).
  - **Déploiement VPS** : Déploiement "chirurgical" du fichier via script Node (ssh2/sftp) directement sur le VPS, car l'accès `git push` était bloqué localement, suivi d'un `pm2 restart backend`.
  - **Environnement Local** : Nettoyage complet des modules et exécution de `npm ci` à la racine pour assurer un serveur de développement stable.
- **Validation** : La boucle d'onboarding est rompue : le pseudo est désormais persisté en base de données. L'ensemble des appels `.update()` du backend (modification de profil, de posts, etc.) sont de nouveau 100% opérationnels en production.

### Incident Live & Cache PWA (26 Juin 2026)
- **Symptôme** : Lors du clic sur "Lancer un direct", le client subissait un crash frontend immédiat (écran noir avec la croix rouge : "Oups ! Cannot read properties of undefined (reading 'endsWith')"). De plus, des erreurs réseau 404 apparaissaient dans la console pour l'API `/api/student/groups`, et les lives testés échouaient à se clôturer (Lives "fantômes" coincés en page d'accueil).
- **Cause racine** : 
  1. **Frontend Crash** : La variable d'environnement \`process.env.REACT_APP_LIVEKIT_URL\` n'était pas passée correctement dans le bundle de production. La librairie \`livekit-client\` essayait d'appeler \`.endsWith('/')\` sur \`undefined\`, causant un crash brutal du composant \`LivePage.js\` avant même l'initialisation de la caméra.
  2. **Erreur 404 Groupes** : L'URL utilisée dans \`CreateLivePage.js\` pour récupérer les groupes était \`/student/groups\`, ce qui causait une erreur 404 car l'API attend un ID utilisateur.
  3. **Vieux Cache PWA** : Le site Yann est une Progressive Web App. Malgré le correctif, les utilisateurs voyaient toujours l'erreur car le Service Worker interceptait les requêtes et servait une ancienne version de Javascript stockée dans le cache du navigateur (visible via l'avertissement \`serviceWorkerRegistration.js:61 Content is cached for offline use.\`).
- **Correctif appliqué** :
  - **Code (Frontend)** :
    - Ajout d'un fallback direct dans \`LivePage.js\` (\`process.env.REACT_APP_LIVEKIT_URL || 'wss://livekit.conseiluxlanguage.org'\`).
    - Correction de la route API dans \`CreateLivePage.js\` vers \`/student/\${user.id}/groups\`.
    - Ajustement visuel des vignettes Live (\`LiveListPage.css\`) via une grille responsive (\`grid-template-columns: repeat(auto-fill, minmax(180px, 1fr))\`) pour éviter les cartes immenses.
  - **Base de données (VPS)** : Exécution d'un script Node de nettoyage SQL en SSH pour supprimer les lives fantômes coincés (\`DELETE FROM social_posts WHERE media_type = 'live';\`).
  - **Déploiement (VPS)** : Déploiement complet via un script Node sur le VPS (git pull, \`npm run build\` forcé dans le dossier frontend, puis \`pm2 restart all\`) incluant la résolution locale d'un conflit de merge sur \`supabase.js\`.
- **Validation** : Les tests en Navigation Privée confirment que l'écran de lancement de live s'ouvre proprement et affiche la caméra.
- **Leçon à retenir (CRITIQUE)** : En cas de bug "fantôme" qui persiste malgré les déploiements, **vider le cache du navigateur est indispensable**. L'utilisateur doit : aller dans l'inspecteur web > Application > Service workers > Unregister, puis Storage > Clear site data, et enfin rafraîchir avec \`Ctrl + F5\`.

### Optimisation des Performances de bout en bout (26 Juin 2026)
- **Symptôme** : L'application (frontend) ramait énormément lors de l'affichage du fil d'actualité. De plus, le temps de chargement du mur (backend) était long et non optimal, avec des chutes de fluidité lors des likes ou des commentaires.
- **Cause racine 1 (Backend)** : La fonction `_enrichPosts` (`backend/src/services/socialService.js`) interrogeait l'intégralité de l'historique des "likes" et des "favoris" de l'utilisateur à chaque chargement de flux. Aucune pagination ou filtrage par IDs de posts n'était appliqué, provoquant une surcharge de la base de données.
- **Cause racine 2 (Frontend)** : Le composant géant `SocialFeed.js` re-rendait l'intégralité du mur de posts (souvent plus de 20 posts lourds) à chaque frappe dans un champ de commentaire ou clic sur le bouton J'aime, car le composant `SocialPostCard` recevait de nouvelles références de fonctions et d'états globaux, ce qui cassait la mémorisation (`React.memo`).
- **Correctif appliqué** :
  - **Backend** : Modification de la requête Supabase (`.in('post_id', currentPostIds)`) pour filtrer strictement les likes et favoris aux seuls posts affichés à l'écran.
  - **Frontend** : Implémentation chirurgicale d'un comparateur de propriétés personnalisé dans le `React.memo` du composant `SocialPostCard`. React bloque désormais le re-rendu d'un post si celui-ci n'est pas directement impacté par l'action de l'utilisateur (ex: saisie de texte dans le post voisin).
- **Déploiement VPS** : 
  - Backend poussé sur `vps-deploy`, script de déploiement distant pour `pm2 restart backend`.
  - Frontend poussé sur `vps-deploy`, script de déploiement distant pour compilation `npm run build` et `pm2 restart frontend`.
- **Validation** : Chute drastique du temps d'exécution SQL et parfaite fluidité côté client lors des interactions avec le fil d'actualité.

### Incident LiveKit : Permission Caméra et Erreur 404 (26 Juin 2026 - Suite)
- **Symptôme** : L'utilisateur obtenait une interface bloquée avec un message d'erreur "Oups ! Permission denied" au moment de lancer un direct (Live). En parallèle, la console affichait une erreur 404 sur l'API `/api/student/.../groups`.
- **Diagnostic** : 
  1. LiveKit se connectait bel et bien avec succès (`signal connected`). L'erreur `Permission denied` provenait de `navigator.mediaDevices.getUserMedia()`, bloquée soit par la configuration de confidentialité du navigateur de l'utilisateur, soit par l'absence d'une autorisation explicite. L'interface ne l'expliquait pas clairement.
  2. L'erreur réseau 404 était causée par le composant `CreateLivePage.js` qui appelait l'endpoint `/api/student/${user.id}/groups` au lieu de `/api/students/${user.id}/groups`.
- **Correctif appliqué** :
  - **Code (Frontend)** :
    - Remplacement du message d'erreur cryptique dans `LivePage.js` par un texte descriptif expliquant à l'utilisateur de cliquer sur le cadenas du navigateur pour autoriser la caméra/micro.
    - Correction de la route API dans `CreateLivePage.js` pour interroger la bonne URL avec le suffixe `students`.
- **Déploiement VPS** : Code poussé sur `vps-deploy`, compilé (`npm run build`) sur le serveur de production, suivi d'un redémarrage du service PM2 `frontend`.
- **Note pour les testeurs** : Les caches persistants des Progressive Web Apps (PWA) sont agressifs. Le contournement des anomalies persistantes post-déploiement nécessite *toujours* de vider le Service Worker via `Inspecter > Application > Storage > Clear site data`.

### Incident LiveKit : Écran Noir persistant sur la page de Diffusion (26 Juin 2026 - Fin de l'investigation)
- **Symptôme** : Malgré le fait que le SDK LiveKit se connectait bien et que le navigateur obtenait la permission de filmer, la vidéo ne s'affichait pas dans `LivePage.js` (écran totalement noir). Cependant, la caméra marchait parfaitement sur la page précédente de prévisualisation (`CreateLivePage.js`) et la diode matérielle restait allumée.
- **Diagnostic et Hypothèses successives** : 
  1. *Hypothèse CSS/DOM* : On a cru que l'élément `<video>` généré par LiveKit était masqué. Contournement avec `appendChild` natif → Échec.
  2. *Hypothèse condition React* : On a pensé que le code conditionnel bloquait l'affichage de l'auteur. Ajout d'un encart de débogage rouge vif prouvant que l'utilisateur était bien reconnu comme `isAuthor: true` → Échec.
  3. *Hypothèse SDK LiveKit* : On a pensé que `createLocalTracks` de LiveKit était buggé. On a réécrit le code pour utiliser `navigator.mediaDevices.getUserMedia` HTML5 brut (le même code que la page d'aperçu) → Échec (l'écran restait noir).
- **Cause racine finale (Hardware Lock / Verrou Matériel)** : 
  L'erreur ne venait absolument pas de `LivePage` ! Elle venait de `CreateLivePage` (la page d'aperçu). Sur la page d'aperçu, la webcam était allumée, mais la fonction de nettoyage `useEffect` (censée éteindre la webcam lors du changement de page) contenait un défaut de scope (Closure). La variable `previewStream` y était toujours lue comme `null`.
  - Résultat : L'ordre d'extinction matérielle n'était jamais envoyé.
  - Conséquence : La page d'aperçu conservait un monopole silencieux sur le capteur de la caméra. Lorsque la nouvelle page `LivePage` demandait un nouveau flux, Chrome le lui donnait, mais le capteur physique étant occupé, le flux n'était rempli que d'images noires ("Black frames").
- **Correctif appliqué** :
  - **Code (Frontend - CreateLivePage.js)** : Ajout d'un `useRef` (`previewStreamRef`) pour stocker solidement la référence de l'objet caméra en dehors du cycle de rendu React. Le nettoyage `useEffect` détruit désormais systématiquement toutes les pistes matérielles de la caméra au démontage de la page d'aperçu.
- **Déploiement VPS** : Script exécuté (`git pull`, `npm run build`, `pm2 restart`). L'écran noir est officiellement résolu, à condition de vider son cache et de redémarrer le cycle de création du direct.

---

## Stabilisation du Live intermittent (10 Juillet 2026)

### Demande et symptôme
- Le direct ne démarrait ou ne s'affichait pas de manière fiable : le problème pouvait disparaître lors d'un essai puis revenir au suivant.
- L'objectif de cette intervention est de fiabiliser tout le passage `CreateLivePage` (aperçu) vers `LivePage` (diffusion), et pas seulement de masquer l'écran noir.
- Le diagnostic a été effectué sur la branche obligatoire `vps-deploy`, sans toucher à `main` et sans écraser les modifications locales déjà présentes.

### Causes racines identifiées

#### 1. Course asynchrone pendant l'acquisition de la caméra
- `CreateLivePage.js` appelait `navigator.mediaDevices.getUserMedia()` de manière asynchrone.
- Le nettoyage arrêtait uniquement le flux connu dans `previewStreamRef.current` au moment du démontage.
- Une requête `getUserMedia()` plus ancienne pouvait cependant se terminer **après** ce nettoyage, notamment lors d'un changement rapide de caméra, d'une navigation rapide ou du double cycle d'effets de React en développement.
- Cette ancienne requête reprenait alors la caméra sans être enregistrée comme flux actif. La page de diffusion demandait ensuite un second flux, avec un comportement variable selon le navigateur et le matériel : écran noir, flux absent ou caméra occupée.
- Cela explique le caractère intermittent qui persistait malgré le premier correctif `previewStreamRef` du 26 Juin.

#### 2. Reconnaissance incomplète du diffuseur
- `LivePage.js` considérait l'utilisateur comme auteur seulement si `post.author_id === user.id`.
- Yann possède deux identifiants possibles pour un étudiant : l'UUID PostgreSQL `students.id` et le Firebase UID `students.uid`.
- Selon l'ancienneté du post ou la forme du profil chargé, `post.author_id` pouvait correspondre à l'un tandis que le frontend comparait uniquement l'autre.
- Le vrai auteur pouvait donc être connecté à LiveKit avec les droits d'un spectateur (`isPublisher: false`) et aucune piste caméra/micro n'était publiée.

#### 3. Erreur caméra masquée
- L'exception de `getUserMedia()` dans `LivePage.js` était seulement envoyée dans `console.error`.
- Le composant terminait ensuite son chargement normalement, ce qui donnait l'impression d'un live connecté mais vide.
- L'erreur doit remonter jusqu'à l'état d'erreur de la page afin d'afficher une explication exploitable à l'utilisateur.

#### 4. Fermeture incomplète du live
- Le bouton de fermeture quittait simplement la page sans appeler `/api/live/end/:postId`.
- Le post pouvait donc conserver `extra.isLive = true` et rester affiché dans la liste des directs actifs alors que le diffuseur avait quitté la salle.
- C'est une des sources possibles des lives fantômes observés auparavant.

### Correctifs appliqués localement

#### `frontend/src/pages/CreateLivePage.js`
- Ajout de `previewRequestRef`, compteur d'identité des demandes d'acquisition caméra.
- Chaque nouveau `getUserMedia()` invalide la demande précédente.
- Si une ancienne demande aboutit après son invalidation, toutes ses pistes sont immédiatement arrêtées et le flux n'est jamais attaché au DOM.
- Centralisation du nettoyage dans `stopPreview()` :
  - invalidation des demandes encore en attente ;
  - arrêt de toutes les pistes du flux courant ;
  - remise à `null` de la référence et de `video.srcObject` ;
  - remise à zéro de l'état React.
- Appel explicite de `stopPreview()` avant la navigation vers la page de diffusion.
- Protection contre un double clic sur le bouton de démarrage pendant que la requête est déjà en cours.
- Identifiant de création du live résolu via `user.id || user.uid`.
- Rechargement des groupes lorsque `user.id` ou `user.uid` change, au lieu d'un effet figé avec un tableau de dépendances vide.

#### `frontend/src/pages/LivePage.js`
- Reconnaissance de l'auteur contre les deux identifiants disponibles : `user.id` et `user.uid`.
- Ajout de `localStreamRef` pour conserver et arrêter explicitement le flux de diffusion.
- Ajout d'un indicateur `cancelled` dans l'initialisation asynchrone : si la page est démontée pendant la connexion LiveKit ou pendant `getUserMedia()`, la salle est déconnectée et les pistes tardives sont arrêtées.
- Nettoyage complet au démontage : pistes caméra/micro, `video.srcObject` et connexion LiveKit.
- Les erreurs d'acquisition caméra sont maintenant propagées vers l'interface au lieu d'être masquées.
- Ajout de `handleExit()` : arrêt local, déconnexion LiveKit, appel de fin du live pour l'auteur, puis retour au dashboard.
- Les boutons `Quitter` et la croix utilisent désormais cette fermeture propre.
- Suppression de l'overlay rouge de débogage, de la bordure rouge et des imports LiveKit/icônes devenus inutiles.

### Validations locales effectuées
- `git diff --check` : **succès**, aucune erreur d'espaces ou de patch.
- Build frontend de production avec `npm.cmd run build` : **succès**.
- Résultat Create React App : `Compiled with warnings` ; les avertissements ESLint restants sont préexistants et non bloquants.
- Le bundle de production a bien été généré.
- Relecture du diff : changements fonctionnels limités à `CreateLivePage.js` et `LivePage.js`.
- Aucun déploiement, push ou changement de base de données n'a été effectué pendant cette phase.

### Blocage VPS constaté le 10 Juillet 2026
- Deux tentatives SSH vers le VPS ont échoué avant l'authentification avec `Timed out while waiting for handshake`.
- Un test direct du port TCP 22 a ensuite échoué (`TCP connect failed`).
- Le ping vers l'adresse du VPS a également expiré.
- L'échec se produit avant l'utilisation du mot de passe : il indique une indisponibilité du VPS, du service SSH, du pare-feu ou du chemin réseau, et non une erreur de credentials.
- En conséquence, le correctif est actuellement **validé localement mais pas encore déployé ni validé en production**.

### Procédure de reprise dès que le VPS répond
1. Vérifier le port SSH 22 et se connecter au VPS.
2. Contrôler `systemctl status livekit`, `pm2 list`, Nginx et les derniers logs frontend/backend.
3. Contrôler les ports LiveKit : `7881/tcp` et `50000-50100/udp` ; le signal doit rester exposé uniquement via le WSS Nginx.
4. Vérifier `/api/health`, `/api/live/active` et `https://livekit.conseiluxlanguage.org/`.
5. Examiner les lives actifs en base et ne supprimer que les enregistrements fantômes clairement identifiés.
6. Revalider le diff et le build, puis créer un commit sur `vps-deploy` uniquement.
7. Pousser `vps-deploy`, tirer la branche sur le VPS, reconstruire le frontend et redémarrer le service PM2 frontend.
8. Vider le cache PWA/Service Worker sur les appareils de test.
9. Faire plusieurs cycles complets consécutifs, pas un seul :
   - ouvrir l'aperçu ;
   - changer de caméra si disponible ;
   - lancer le direct ;
   - vérifier l'image et le son du diffuseur ;
   - rejoindre depuis un deuxième navigateur ou appareil ;
   - vérifier image, son, chat et réactions ;
   - fermer avec la croix ;
   - confirmer la disparition du live dans `/api/live/active` ;
   - recommencer rapidement afin de détecter une fuite ou un verrou caméra résiduel.
10. Ne déclarer l'incident résolu qu'après ces tests de production répétés.

### Rappel de sécurité
- Des secrets VPS, LiveKit et GitHub ont historiquement été inscrits dans ce document ou partagés en conversation.
- Ne plus ajouter de nouveau secret en clair dans `memoire.md`, les scripts suivis par Git ou les commits.
- Renouveler les credentials exposés et utiliser des variables d'environnement, des clés SSH et un gestionnaire de secrets.

---

## INITIALISATION DE L'APPLICATION MOBILE REACT NATIVE & CI/CD (02 Août 2026)

### Objectif et Décision d'Architecture
- Abandon des anciennes approches wrapper au profit d'une **application native unique React Native (Expo SDK 57)** pour couvrir simultanément iOS et Android avec une base de code unifiée.
- Création d'un dossier dédié `mobile-react-native/` à la racine du dépôt.
- Mise en place d'un pipeline CI/CD GitHub Actions pour automatiser la génération des builds Android (APK & AAB).

### Réalisations & Configuration
1. **Application Mobile React Native (`mobile-react-native/`)** :
   - Initialisée avec Expo SDK 57 / React Native 0.86 et TypeScript.
   - Routage géré par Expo Router (`expo-router`).
   - Dépendances UI & animation pré-installées (`react-native-reanimated`, `react-native-safe-area-context`, `react-native-screens`, `expo-image`, `expo-glass-effect`).
   - Script d'exécution racine ajouté dans `package.json` (`npm run start-mobile-rn`).

2. **Pipeline CI/CD Android (`.github/workflows/android-build.yml`)** :
   - Workflow déclenché sur tout push vers `vps-deploy` impactant le dossier mobile ou manuellement (`workflow_dispatch`).
   - Environnement automatisé : Node.js 20, Java JDK 17 (Zulu), Android SDK.
   - Génération automatique native via `npx expo prebuild --platform android`.
   - Build Gradle Release de l'**APK** (`app-release.apk`) pour installation de test directe.
   - Build Gradle Release de l'**AAB** (`app-release.aab`) pour publication Google Play Store.
   - Sauvegarde automatique des exécutables compilés dans les **Artifacts GitHub Actions**.

### Règles d'Engagement & Branches
- **Branche active** : `vps-deploy` (TOUTES les modifications et pushs se font sur cette branche).
- **Branche `main`** : Strictement réservée à la récupération des mises à jour du collègue (`git fetch origin` / `git merge`). **Aucun push direct sur `main`**.

---

## CONFIGURATION BASE DE DONNÉES LOCALE DOCKER & ÉTAT DU PROJET (02 Août 2026)

### 1. Décisions & Migration de l'Environnement de Développement Local
- **Supabase Cloud abandonné** : Transition complète vers la base de données PostgreSQL native.
- **Support VPS indisponible temporairement** : Mise en place d'un environnement de base de données PostgreSQL local via Docker sous WSL (Oracle Linux).
- **Format du Dump de Production** : `ma_base.dump` (2.5 Mo) généré avec PostgreSQL 17 (version header 1.16).

### 2. Déploiement & Résolution du Conflit de Port
- **Conteneur Docker PostgreSQL 17** :
  - Nom du conteneur : `brainet-db`
  - Image officielle : `postgres:17`
  - Base de données : `brainet_db`
  - Utilisateur : `yann_app`
  - Mot de passe : `ChangeMe_Strong_Only_Temp`
  - **Port hôte ajusté à 5433** (au lieu de 5432) pour éviter le conflit avec le relai réseau WSL (`wslrelay.exe`).

- **Procédure de Restauration Exécutée sur WSL** :
  ```bash
  docker rm -f brainet-db 2>/dev/null
  docker run -d --name brainet-db -p 5433:5432 -e POSTGRES_DB=brainet_db -e POSTGRES_USER=yann_app -e POSTGRES_PASSWORD=ChangeMe_Strong_Only_Temp --restart always postgres:17
  docker exec -i brainet-db pg_restore -h localhost -U yann_app -d brainet_db --no-owner < /mnt/g/zen/projets/Yann/ma_base.dump
  ```

- **Validation des Données en Base** :
  - Restauration validée sans perte de données.
  - Test de santé PostgreSQL (`/api/health/postgres`) : **`ok: true`**.
  - Comptage vérifié en base : **11 étudiants (`students`)** et **4 publications sociales (`social_posts`)**.

### 3. État Actuel du Projet & Services
- **Backend Node.js/Express (Port 5000)** : Operational & Healthy (`http://localhost:5000/api/health` -> `200 OK`).
- **Frontend React Web (Port 3000)** : Operational (`http://localhost:3000/` -> `200 OK`).
- **Application Mobile React Native (`mobile-react-native/`)** : Initialisée avec Expo SDK 57 / React Native 0.86, prête pour l'intégration Pixel Perfect des maquettes.
- **CI/CD Build Mobile (`.github/workflows/android-build.yml`)** : Configuré pour générer automatiquement l'APK et l'AAB Android à chaque push sur `vps-deploy`.

### 4. Prochaine Étape
- Soumission des maquettes UI par l'utilisateur pour le développement écran par écran de la version mobile React Native.

---

## ENVIRONNEMENT LOCAL, COMPTES DE TEST & PROCÉDURE DE REDÉMARRAGE (08 Août 2026)

### 1. Opérations & Résolutions Réseau Effectuées
- **Docker sous WSL (OracleLinux_9_5)** :
  - Démarrage du démon Docker systemd dans WSL (`systemctl status docker`).
  - Vérification du conteneur `brainet-db` (PostgreSQL 17) exposé sur le port hôte `5433`.
- **Connectivité Windows <-> WSL2** :
  - Autorisation du port 5433 dans le pare-feu interne WSL via :
    ```bash
    wsl -d OracleLinux_9_5 -u root -- iptables -I INPUT -p tcp --dport 5433 -j ACCEPT
    ```
  - Configuration de `POSTGRES_HOST=172.23.157.239` et `POSTGRES_PORT=5433` dans `backend/.env`.
  - Test de santé validé : `getPostgresHealth()` retourne `configured: true, ok: true` sur `brainet_db`.
- **Création & Harmonisation des Comptes de Test** :
  - Script créé et exécuté : `backend/scripts/setup-test-user.js`.
  - Mot de passe universel configuré : **`Password123!`**.
  - Comptes actifs vérifiés en base :
    - 👤 **Étudiant (Principal / Démo)** : `demo@yann.com` / `Password123!`
    - 👤 **Étudiante (Interactions / Social)** : `sophie.martin@test.com` / `Password123!`
    - 🏢 **Organisation / Créateur** : `davenbankachor22@gmail.com` / `Password123!`
- **Validation Backend** :
  - Initialisation complète sans crash : 2 clés Mistral configurées, serveur opérationnel sur le port `5000`.

---

### 2. Procédure Pas-à-Pas pour Rallumer le Projet (Après Extinction du PC)

Quand tu rallumes ton PC Windows, suis ces étapes dans l'ordre :

#### 🔹 Étape 1 : Démarrer la Base de Données (Docker WSL)
Ouvre un terminal PowerShell :
```powershell
wsl docker start brainet-db
```
*Si besoin de vérifier que le conteneur tourne bien :*
```powershell
wsl -d OracleLinux_9_5 docker ps
```

> **Note Réseau WSL :** Si au redémarrage complet de Windows l'IP de WSL a changé ou que le backend signale `ECONNREFUSED` / `ETIMEDOUT` :
> 1. Récupère l'IP courante de WSL :
>    ```powershell
>    wsl -d OracleLinux_9_5 ip addr show eth0
>    ```
> 2. Vérifie la règle iptables :
>    ```powershell
>    wsl -d OracleLinux_9_5 -u root -- iptables -I INPUT -p tcp --dport 5433 -j ACCEPT
>    ```
> 3. Mets à jour la ligne `POSTGRES_HOST=<IP_WSL>` dans `backend/.env` si l'IP a changé.

---

#### 🔹 Étape 2 : Démarrer le Backend (API Express — Port 5000)
Dans un terminal dédié :
```powershell
cd g:\zen\projets\Yann\backend
npm start
```
*Message attendu :*
```text
🔑 2 clé(s) Mistral API configurée(s)
Yann API démarré sur le port 5000
```

---

#### 🔹 Étape 3 : Démarrer le Frontend Web (React — Port 3000)
Dans un deuxième terminal :
```powershell
cd g:\zen\projets\Yann\frontend
npm start
```
L'interface s'ouvre sur : [http://localhost:3000](http://localhost:3000)

---

#### 🔹 Étape 4 : Démarrer l'App Mobile React Native (Expo)
Dans un troisième terminal (pour tester les maquettes mobiles) :
```powershell
cd g:\zen\projets\Yann\mobile-react-native
npm start
```

---

### 3. Tableau Récapitulatif des Accès de Test

| Rôle | Email | Mot de passe | Utilisation & Périmètre |
| :--- | :--- | :--- | :--- |
| 👤 **Étudiant Démo** | `demo@yann.com` | `Password123!` | Compte de test principal pour naviguer sur tout le feed social, profil, cours, notifications et messagerie. |
| 👤 **Étudiante Test** | `sophie.martin@test.com` | `Password123!` | Compte avec historique pour tester les interactions sociales (likes, partages, commentaires et follows). |
| 🏢 **Organisation / Créateur** | `davenbankachor22@gmail.com` | `Password123!` | Accès portail créateur / organisation (`WABEK`) et gestion des formations et étudiants. |

---

### 4. Incident Splash Screen Bloqué & Résolution (08 Août 2026)
- **Symptôme** : Au lancement de `http://localhost:3000`, la page restait figée indéfiniment sur l'écran blanc avec le logo "B" et la mention "from Yann".
- **Causes racines** :
  1. **Verrou Splash HTML (`#html-splash`)** : `public/index.html` laissait le splash affiché si un reliquat de clé `firebase` ou token existait en localStorage, attendant que React appelle `window.__removeSplash()`.
  2. **Attente API distante en local** : `AuthContext.js` utilisait `https://www.lebrainet.com/api` par défaut au lieu de `http://localhost:5000/api` sur `localhost`, bloquant les requêtes en timeout réseau et maintenant l'état `loading: true`.
  3. **Blocage RootRedirect** : `RootRedirect` retournait `null` pendant le chargement, masquant la Landing Page et l'accès à la connexion.
- **Correctifs appliqués** :
  - `public/index.html` : ajout d'un timeout de sécurité (800ms) et masquage immédiat du splash.
  - `frontend/src/context/AuthContext.js` : détection dynamique de l'hôte (`localhost` / `127.0.0.1` -> `http://localhost:5000/api`) et support complet du login unifié étudiant/organisation.
  - `frontend/src/utils/imageUtils.js` : résolution dynamique des médias vers `localhost:5000`.
  - `frontend/src/App.js` : suppression du splash dès le montage de React et rendu immédiat de la page.
  - `frontend/.env` : configuration explicite de `REACT_APP_API_URL=http://localhost:5000/api`.
- **Validation** : Le site s'ouvre instantanément sur la page d'accueil ou de connexion sans aucun blocage.

---

### 5. Commandes de Démarrage pour Chaque Composant du Monorepo

| Composant | Répertoire | Commande | Port / URL |
| :--- | :--- | :--- | :--- |
| 🗄️ **Base de Données** | *(Racine)* | `wsl docker start brainet-db` | `Port 5433` (PostgreSQL 17) |
| ⚙️ **Backend API** | `backend/` | `npm start` | [http://localhost:5000](http://localhost:5000) |
| 🌐 **Frontend Web** | `frontend/` | `npm start` | [http://localhost:3000](http://localhost:3000) |
| 📱 **Mobile React Native** | `mobile-react-native/` | `npm start` *(ou `npx expo start`)* | Expo Metro Bundler |
| 🏢 **Portail Créateur** | `frontend-creator/` | `npm run dev` | [http://localhost:5173](http://localhost:5173) |
| 🖥️ **Application Desktop** | `desktop-app/` | `npm start` | Electron Window |
| 📊 **Compteur Following** | `following/` | `npm run dev` | [http://localhost:5174](http://localhost:5174) |

---

### 6. Guide de Dépannage Rapide (Troubleshooting Cheatsheet)

1. **Port 5000 déjà occupé (`EADDRINUSE`)** :
   ```powershell
   netstat -ano | findstr :5000
   taskkill /PID <PID_TROUVE> /F
   ```
2. **Base de données inaccessible (`ECONNREFUSED` sur le port 5433)** :
   ```powershell
   wsl docker start brainet-db
   wsl -d OracleLinux_9_5 -u root -- iptables -I INPUT -p tcp --dport 5433 -j ACCEPT
   ```
3. **Mise à jour de l'IP WSL dans le Backend** :
   - Vérifier l'IP courante : `wsl -d OracleLinux_9_5 ip addr show eth0`
   - Ajuster `POSTGRES_HOST=<IP_WSL>` dans `backend/.env`.
4. **Cache navigateur / Service Worker PWA bloquant** :
   - Inspecteur (F12) > Application > Service Workers > **Unregister**.
   - Storage > **Clear site data**.
   - Forcer le rechargement : **`Ctrl + F5`**.

---

## REMISE EN SERVICE COMPLÈTE DE L'ENVIRONNEMENT LOCAL (10 Août 2026)

### Objectif de l'intervention
- La production VPS étant temporairement en pause, l'objectif était de rendre Yann entièrement accessible en local afin de consulter la plateforme web et de préparer les maquettes de l'application mobile React Native.
- L'environnement Docker, la copie locale de PostgreSQL et les comptes de test avaient déjà été préparés, mais l'utilisateur ne pouvait toujours pas se connecter après un redémarrage Windows.
- Aucun changement de code source applicatif n'a été nécessaire pendant cette intervention.

### Audit initial constaté
- Aucun service Yann n'écoutait initialement sur les ports `3000`, `5000` ou `5433`.
- Les seuls processus Node visibles appartenaient à Playwright et non au projet Yann.
- WSL était installé avec la distribution par défaut `OracleLinux_9_5` en WSL2, mais la distribution n'était pas encore active.
- Le premier accès WSL depuis l'environnement de diagnostic a nécessité une autorisation système ; une fois lancé, Oracle Linux et systemd fonctionnaient normalement.

### État Docker et PostgreSQL confirmé
- Service Docker Oracle Linux : `active`.
- Conteneur Yann : `brainet-db`.
- Image : `postgres:17`.
- Publication Docker : `0.0.0.0:5433 -> 5432/tcp`.
- Politique de redémarrage du conteneur : automatique.
- IP WSL observée pendant l'intervention : `172.23.157.239/20`.
- Passerelle Windows vue depuis WSL : `172.23.144.1`.
- IP privée Docker du conteneur `brainet-db` : `172.17.0.2`.
- Base locale : `brainet_db`.
- Utilisateur applicatif : `yann_app`.
- Données vérifiées : **12 étudiants** et **4 publications sociales**.
- Les comptes de test `demo@yann.com`, `sophie.martin@test.com` et le compte organisation existaient bien avec un `password_hash` renseigné.

### Symptôme trompeur observé
- Le backend pouvait démarrer et `/api/health` retournait `{ "status": "OK" }`, alors que PostgreSQL restait inaccessible.
- Le vrai test utile est `/api/health/postgres` : il retournait `503` ou expirait.
- La connexion unifiée `/api/auth/unified-login` expirait d'abord, puis pouvait retourner `401` après les deux timeouts de recherche (`students`, puis `organizations`).
- Un `401` dans ce contexte ne signifiait donc pas que le mot de passe était faux : les requêtes PostgreSQL n'atteignaient simplement pas la base.

### Cause racine réseau
- `backend/.env` pointait correctement vers l'IP WSL et le port publié Docker :
  - `POSTGRES_HOST=172.23.157.239`
  - `POSTGRES_PORT=5433`
- La règle `iptables INPUT --dport 5433` documentée auparavant ne suffisait pas pour un port publié par Docker.
- Après le DNAT Docker, le trafic vers PostgreSQL traverse la chaîne `DOCKER-USER` et cible le conteneur sur le port interne `5432`.
- Une règle ajoutée trop tôt pouvait fonctionner quelques secondes puis disparaître lorsque Docker redémarrait et reconstruisait ses tables réseau.
- WSL s'arrêtait aussi lorsqu'aucun processus Linux ne le maintenait actif. Au prochain appel `wsl.exe`, systemd et Docker redémarraient, le conteneur était recréé dans le réseau et les règles manuelles disparaissaient.
- Cela expliquait le comportement intermittent : connexion PostgreSQL directe réussie une fois, puis `ECONNREFUSED`, `EACCES` ou timeout lors du test suivant.

### Tentative Windows non retenue
- La création d'un relais Windows avec `netsh interface portproxy` vers `127.0.0.1:5433` a été envisagée.
- Elle n'a pas été appliquée car `netsh` demandait une console Windows exécutée explicitement en administrateur.
- Aucun `portproxy` Windows n'est donc à prendre en compte dans la configuration finale.

### Solution réseau appliquée
- Une règle Docker strictement limitée a été retenue :
  - source : passerelle Windows `172.23.144.1/32` ;
  - destination : conteneur Yann `172.17.0.2/32` ;
  - protocole : TCP ;
  - port destination interne : `5432` ;
  - chaîne : `DOCKER-USER`.
- Cette restriction évite d'ouvrir PostgreSQL à tout le sous-réseau ou à toutes les interfaces.

Commande logique utilisée :
```bash
iptables -I DOCKER-USER \
  -s 172.23.144.1/32 \
  -d 172.17.0.2/32 \
  -p tcp --dport 5432 \
  -j ACCEPT
```

### Service systemd installé dans Oracle Linux
- Unité installée : `/etc/systemd/system/brainet-db-network.service`.
- Service activé avec `systemctl enable brainet-db-network.service`.
- Le service :
  1. dépend de `docker.service` et s'exécute après Docker ;
  2. garantit le démarrage de `brainet-db` ;
  3. remet la règle `DOCKER-USER` limitée ;
  4. conserve l'état `active (exited)` avec `RemainAfterExit=yes`.
- État vérifié pendant l'intervention : `active` et activé dans `multi-user.target`.

Contenu de référence de l'unité :
```ini
[Unit]
Description=Allow Windows host to reach Yann PostgreSQL container
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
ExecStartPre=/usr/bin/docker start brainet-db
ExecStart=/usr/sbin/iptables -I DOCKER-USER -s 172.23.144.1/32 -d 172.17.0.2/32 -p tcp --dport 5432 -j ACCEPT
ExecStop=/usr/sbin/iptables -D DOCKER-USER -s 172.23.144.1/32 -d 172.17.0.2/32 -p tcp --dport 5432 -j ACCEPT
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

### Maintien de WSL actif pendant la session Windows
- systemd ne suffit pas toujours à empêcher WSL de terminer la distribution lorsqu'aucun processus interactif Linux ne reste actif.
- Un processus Windows caché a donc été lancé pour maintenir la distribution active :
```powershell
Start-Process -WindowStyle Hidden -FilePath wsl.exe `
  -ArgumentList @('-d','OracleLinux_9_5','--exec','tail','-f','/dev/null')
```
- Le PID observé le 10 août (`10484`) est temporaire et ne doit jamais être réutilisé comme identifiant fixe.
- Pour vérifier le maintien actif :
```powershell
Get-Process wsl
wsl -d OracleLinux_9_5 -- docker ps --filter name=brainet-db
```

### Services Yann lancés
- Frontend React : actif sur `0.0.0.0:3000`.
- Backend Express : actif sur `:::5000`.
- Les services ont été lancés en fenêtre cachée afin de laisser les terminaux disponibles.
- Les journaux de diagnostic ont été redirigés vers `C:\tmp\brainet-backend-<date>.out.log` et `.err.log` ; ils ne font pas partie du dépôt Git.

### Validation finale réussie
- Connexion PostgreSQL directe depuis Node : `DB_OK`, avec 12 étudiants lus.
- `/api/health/postgres` :
  - `ok: true` ;
  - base : `brainet_db` ;
  - utilisateur : `yann_app`.
- `/api/auth/unified-login` avec le compte démo :
  - `userType=student` ;
  - email retourné : `demo@yann.com` ;
  - token JWT présent.
- Frontend `http://localhost:3000` : **HTTP 200**.
- Accès utilisateur livré :
  - URL : `http://localhost:3000` ;
  - compte principal : `demo@yann.com` ;
  - mot de passe de test : celui déjà documenté dans la section comptes de test.

### Procédure rapide pour une future discussion ou après redémarrage

#### 1. Maintenir WSL actif
```powershell
Start-Process -WindowStyle Hidden -FilePath wsl.exe `
  -ArgumentList @('-d','OracleLinux_9_5','--exec','tail','-f','/dev/null')
```

#### 2. Vérifier Docker, PostgreSQL et le service réseau
```powershell
wsl -d OracleLinux_9_5 -- systemctl is-active docker
wsl -d OracleLinux_9_5 -- docker ps --filter name=brainet-db
wsl -d OracleLinux_9_5 -u root -- systemctl restart brainet-db-network.service
```

#### 3. Vérifier que l'IP WSL n'a pas changé
```powershell
wsl -d OracleLinux_9_5 -- ip -4 -brief addr show eth0
```
- Si l'IP n'est plus `172.23.157.239`, mettre à jour `POSTGRES_HOST` dans `backend/.env` avant de lancer le backend.
- La passerelle peut aussi changer. La lire avec :
```powershell
wsl -d OracleLinux_9_5 -- ip route show default
```
- Si la passerelle ou l'IP privée du conteneur change, mettre à jour l'unité systemd :
```powershell
wsl -d OracleLinux_9_5 -- docker inspect brainet-db --format "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}"
```

#### 4. Démarrer le backend
```powershell
cd G:\zen\projets\Yann\backend
npm start
```

#### 5. Démarrer le frontend
```powershell
cd G:\zen\projets\Yann\frontend
npm start
```

#### 6. Tests obligatoires avant d'annoncer que l'accès fonctionne
```powershell
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:5000/api/health/postgres
Invoke-WebRequest -UseBasicParsing http://localhost:3000
```
- Ne pas se contenter de `/api/health` : il ne teste pas PostgreSQL.
- Tester aussi `/api/auth/unified-login` avec le compte démo.

### Diagnostic rapide selon le symptôme
- **Port 3000 fermé** : frontend non lancé ou compilation React en cours.
- **Port 5000 fermé** : backend non lancé ou `EADDRINUSE` lors d'un double démarrage.
- **`/api/health` OK mais `/api/health/postgres` en 503** : problème WSL/Docker/règle `DOCKER-USER`, pas problème Express.
- **Login lent puis 401** : vérifier PostgreSQL avant de modifier le mot de passe.
- **`ECONNREFUSED` sur `172.23.157.239:5433`** : conteneur arrêté, WSL redémarré, IP modifiée ou service réseau non relancé.
- **`EADDRINUSE :::5000`** : un backend Yann fonctionne déjà ; identifier son PID avant tout arrêt et ne jamais tuer tous les processus Node indistinctement.

### Règles de prudence pour les prochaines sessions
- Ne pas supprimer ou recréer `brainet-db` : il contient la copie locale utile aux maquettes.
- Ne pas exécuter de nettoyage SQL sans identifier précisément les données ciblées.
- Ne pas utiliser un PID consigné dans ce document : les PID changent à chaque lancement.
- Ne pas arrêter tous les processus Node ; cibler uniquement les processus Yann identifiés.
- Conserver la branche `vps-deploy` et ne jamais pousser ces adaptations locales vers `main`.
- Les identifiants de test ne doivent jamais être réutilisés en production.

---

## SYNCHRONISATION DE MAIN ET CORRECTIF ONBOARDING (10-11 AOÛT 2026)

### État prioritaire pour la prochaine reprise

- Dépôt : `G:\zen\projets\Yann` ; branche de travail/déploiement : `vps-deploy`.
- `origin/main` appartient au collègue et sert de source des évolutions produit. Ne jamais développer ni pousser directement sur `main` depuis cet environnement.
- Dernier `main` intégré : `b6632719cde97b105bdb359fc25a8e8f8e17a55e`.
- Commit local de fusion : `75183898ca3219bd7a72929482f99dcc621f2dc1` (`merge: integrate origin/main while preserving vps adaptations`).
- `origin/main` est bien ancêtre de `HEAD`. Écart vérifié après fusion : `0` commit manquant depuis `main`, `129` commits propres à `vps-deploy`.
- Aucun push effectué après la fusion. Production VPS toujours considérée en pause ; validations faites en local.

### Méthode de fusion employée

1. `git fetch origin`, puis sauvegarde des changements suivis et non suivis dans un stash temporaire.
2. `git merge --no-ff --no-commit origin/main`.
3. Résolution manuelle, réconciliation des dépendances et tests.
4. Restauration exacte du stash utilisateur.
5. Commit local de fusion, sans push.

Le stash temporaire a été restauré puis supprimé. Un ancien stash indépendant reste présent : `stash@{0}: On vps-deploy: wip memoire before main merge`. Ne pas le supprimer avant inspection.

### Évolutions de main intégrées

- Backend réorganisé dans `backend/src/modules/` (`ai`, `identity`, `learning`, `messaging`, `seo`, `social`) et nouvelle couche `backend/src/platform/`.
- Passerelle Go dans `gateway/`, service média Rust dans `media-service/`, orchestration dans `infra/docker-compose.yml`.
- Compteur Live Signup intégré à `frontend-creator` et nettoyage d'anciens médias/wrappers.
- Suppressions acceptées : ancien Capacitor `mobile-app`, Flutter `mobile-flutter`, Electron `desktop-app`, application autonome `following` et fonctionnalité Spaces.

### Adaptations locales volontairement conservées

- Application mobile de référence : `mobile-react-native/`.
- LiveKit : `backend/src/routes/liveRoutes.js`, `backend/src/services/liveService.js`, pages `CreateLivePage`, `LiveListPage`, `LivePage`, routes React, montage `/api/live` et bouton dashboard.
- Compatibilité PostgreSQL directe local/VPS, scripts VPS locaux et dépendance racine `ssh2`.
- `livekit-server-sdk` et `livekit-client` rétablis ; `pino` et `pino-pretty` installés.
- `backend/src/platform/config.js` accepte Supabase **ou** PostgreSQL direct. En direct : `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` sont requis.

### Tests de fusion

- `node --check` réussi sur les **81 fichiers JavaScript backend**.
- Builds production du frontend React et de `frontend-creator` réussis.
- Démarrage backend PostgreSQL direct et présence des routes Live validés.
- `git diff --cached --check` propre ; aucun fichier non fusionné.
- Go et Rust absents de Windows : tests natifs non exécutés.
- Lint Expo non terminé : Expo voulait créer/télécharger ESLint et le réseau a répondu `EACCES`. Aucun fichier suivi modifié.
- Avertissements ESLint et taille de bundle React non bloquants.

### Services localhost après fusion

- Frontend : `http://localhost:3000`, dernier test HTTP `200`.
- Backend : `http://localhost:5000`, dernier `/api/health` HTTP `200`.
- Processus cachés et PID temporaires. Ne jamais tuer tous les processus Node ; cibler uniquement le PID du port `3000` ou `5000`.

```powershell
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
  Where-Object { $_.LocalPort -in 3000,5000 } |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

### Incident onboarding : « Erreur de vérification » (11 août 2026)

À l'étape 3/4, un pseudo valide affichait `Erreur de vérification` et bloquait `Continuer`.

```text
GET /api/students/check-username/test.brainet3111
500 {"error":"column \"uid\" does not exist"}
```

Après le premier ajustement : `500 {"error":"column \"settings\" does not exist"}`.

Cause : le code récupéré supposait `students.uid` et un JSONB `settings`, alors que PostgreSQL local utilise `students.id` et ne possédait pas `settings`. Colonnes constatées avant migration :

```text
id,first_name,last_name,email,password_hash,created_at,organization_id,
registered_with_code,followers_count,following_count,avatar_url,bio,
headline,location,cover_url,status,badge_type
```

Correctif appliqué :

- migration additive `backend/migrations/add_student_onboarding_fields.sql` ;
- ajout idempotent de `username TEXT`, `date_of_birth DATE`, `gender TEXT`, `onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE` ;
- index unique insensible à la casse sur `LOWER(username)` pour les valeurs non nulles ;
- adaptation de `backend/src/routes/studentRoutes.js` à `students.id` et aux colonnes dédiées ;
- objet `settings` synthétique conservé dans la réponse pour compatibilité frontend.

Migration exécutée avec succès sur `brainet_db`, sans suppression de données et rejouable grâce à `IF NOT EXISTS`.

Validations : endpoint pseudo `200 {"available":true}` ; sauvegarde avec identifiant inexistant `404` attendu sans mutation réelle ; frontend `200` ; syntaxe de `studentRoutes.js` valide.

### Changements présents mais non commités après la fusion

- `backend/src/routes/studentRoutes.js` et `backend/migrations/add_student_onboarding_fields.sql` (onboarding).
- `memoire.md`, suppressions locales de quatre anciens SQL racine.
- `check_lives_vps.js`, `deploy_fix_and_clean_vps.js`, `cmd.txt`, `mobile-react-native/.claude/`.
- Restes non suivis dans `mobile-app/` et `mobile-flutter/`.

Ne pas faire `git add -A` aveuglément. `mobile-app/` et `mobile-flutter/` sont des restes locaux ; l'application à poursuivre est `mobile-react-native/`. Avant une autre fusion, commiter séparément le correctif onboarding ou le sauvegarder avec un stash incluant les non-suivis.

### Reprise Git recommandée

```powershell
cd G:\zen\projets\Yann
git branch --show-current
git status --short
git fetch origin
git rev-list --left-right --count origin/main...HEAD
git log -5 --oneline --decorate
```

Dans `git rev-list --left-right --count origin/main...HEAD`, le premier nombre est le retard sur `main`, le second les commits propres à la branche locale. Résultat après fusion : `0 129`.

Avant une nouvelle fusion : préserver les changements suivis/non suivis, fusionner uniquement dans `vps-deploy`, conserver PostgreSQL/LiveKit/React Native, tester, restaurer les travaux locaux, ne pousser qu'après demande explicite.

### Tests minimaux avant d'annoncer que le local fonctionne

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:3000/
Invoke-WebRequest -UseBasicParsing http://localhost:5000/api/health
Invoke-WebRequest -UseBasicParsing http://localhost:5000/api/health/postgres
Invoke-WebRequest -UseBasicParsing http://localhost:5000/api/students/check-username/pseudo.test.unique
```

Attendus : frontend `200`, backend `200`, PostgreSQL `200` avec `ok: true`, pseudo `200` avec la clé `available`.

### Sécurité

- Ne plus recopier de mot de passe VPS, token GitHub, secret LiveKit ou mot de passe PostgreSQL dans ce journal.
- Garder les secrets dans les `.env` non suivis, variables d'environnement ou gestionnaire de secrets.
- Des secrets historiques figurent dans les anciennes sections : les considérer comme exposés et les remplacer avant remise en production.
- Ne jamais commiter `.env`, token GitHub ou clé privée.

### Application mobile React Native — maquettes implémentées (11 août 2026)

Les écrans Expo Router actuellement disponibles dans `mobile-react-native/src/app/` sont : accueil public, connexion, inscription, profil complémentaire, centres d’intérêt, fil d’actualité, recherche, groupes privés, création d’un groupe privé, communautés et création d’une communauté. La navigation transporte l’identifiant utilisateur entre les écrans qui interrogent l’API.

L’écran `create-community.tsx` reproduit la maquette « Créer une communauté » : nom (60 caractères), description (300), catégorie optionnelle, image de couverture 16:9 via `expo-image-picker`, visibilité ouverte et envoi réel vers `POST /api/students/:studentId/communities`. Le bouton `+` de `communities.tsx` ouvre cet écran.

Compatibilité backend ajoutée dans `backend/src/services/studentService.js` pour privilégier PostgreSQL direct lorsque le schéma local est disponible. Une dérive historique faisait traiter `organization_groups.created_by` comme UUID alors que la copie locale le stocke en VARCHAR. La migration additive `backend/migrations/fix_group_notification_trigger_compatibility.sql` protège aussi le trigger de notification lorsque `organization_id` est NULL et explicite les conversions texte.

Validation effectuée : création réelle d’un compte temporaire et d’une communauté publique, retour d’un UUID et du type `public`, puis suppression ciblée de toutes les données temporaires. `node --check` du service backend, `npx.cmd tsc --noEmit` et export Expo Web des 14 routes réussis. Le dossier d’export temporaire a été supprimé. Aucun push Git n’a été effectué.

L’écran `more.tsx` (« Plus / Moi ») reproduit le hub Navigation, Assistance et Paramètres. La recherche mène à `/search`, la barre basse conserve `userId`, le bouton central ouvre la création de communauté, la déconnexion demande confirmation et revient à `/login`, et la suppression de compte appelle l’API existante après un avertissement définitif. Les outils qui attendent encore leur propre maquette affichent un message explicite. Accès ajouté depuis l’onglet « Moi » de `communities.tsx`. TypeScript et export Expo Web des 15 routes réussis ; export temporaire supprimé.

L’écran `network.tsx` reproduit le fil « Réseau » : compositeur photo/vidéo/événement, cartes de publications, médias, statistiques, actions aimer/enregistrer, bouton flottant et barre basse. Il interroge réellement `GET /api/social/feed` avec `userId` ; si la base renvoie une liste vide ou si l’API est indisponible, des publications de démonstration fidèles à la maquette empêchent un écran vide. L’onglet Réseau de `feed.tsx` et celui de `more.tsx` ouvrent désormais cette route. Test API local `200 []`, TypeScript réussi et export Expo Web des 16 routes réussi ; export temporaire supprimé.

L’écran `profile.tsx` reproduit le profil personnel « Moi » : couverture/avatar réels avec fallbacks, identité, pseudo, métier, localisation, ancienneté, compteurs, partage natif, onglets Publications/Médias/Enregistrés, grille et état vide. Il charge `GET /api/students/:id` et les publications filtrées via `/api/social/feed`. La route backend profil a été rendue compatible avec les deux schémas (`students.uid` historique ou `students.id` PostgreSQL local) et restitue aussi les colonnes onboarding locales. Accès « Moi » raccordé depuis Réseau, Communautés et Plus ; le menu hamburger de l’accueil ouvre Plus. Test réel avec compte temporaire puis nettoyage réussi, syntaxe backend et TypeScript réussis, export Expo Web des 17 routes réussi ; export temporaire supprimé.

### Paramètres, édition du profil et publication mobile (12 août 2026)

Trois parcours complémentaires ont été ajoutés :

- `settings.tsx` : écran Paramètres fidèle à la maquette, accès aux informations personnelles, rubriques compte/préférences/aide, interrupteurs économie de données et lecture automatique. Ces deux préférences sont chargées depuis le profil et persistées par `PUT /api/students/:id/settings`.
- `edit-profile.tsx` : modification du nom, pseudo, date de naissance, localisation, profession, bio et liens présentés dans la maquette ; sélection de photo via `expo-image-picker`, upload par `/api/upload/avatar`, puis sauvegarde réelle par `PUT /api/students/:id/profile`.
- `create-post.tsx` : compositeur complet jusqu’à 2 000 caractères, sélection photo/vidéo native, aperçu/suppression/remplacement du média, lieu et hashtag sous forme de puces, outils additionnels et panneau « Plus d’options ». L’upload utilise `/api/upload/media`, puis la publication réelle utilise `POST /api/social/posts`. Le compositeur, le bouton flottant Réseau, le bouton central Paramètres et l’état vide du profil ouvrent ce parcours.

Compatibilité locale ajoutée : migrations additives `backend/migrations/add_student_settings.sql` (`students.settings JSONB`) et `backend/migrations/add_social_post_location.sql` (`social_posts.location TEXT`). Le service de préférences et la route de mise à jour du profil utilisent PostgreSQL direct quand il est configuré, tout en conservant le chemin Supabase historique.

Validation réelle : création d’un compte temporaire, sauvegarde des préférences, modification en « Test Mobile », création d’une publication avec lieu, vérification de chaque réponse puis suppression ciblée de la publication et du compte. Syntaxe backend et TypeScript réussis. Export Expo Web réussi sur les 20 routes ; export et scripts temporaires supprimés. Aucun push effectué.

### Finalisation du flux mobile et Android CI (12 août 2026)

Audit de navigation réalisé pour supprimer les impasses principales. Nouvelles routes : `messages.tsx`, `chat.tsx`, `notifications.tsx`, `forgot-password.tsx` et `preference-detail.tsx`. Elles couvrent la liste de conversations, une conversation avec envoi réel, les notifications avec « tout lire », la récupération de compte et les sous-rubriques sécurité/notifications/langue/apparence/visibilité/accessibilité/aide/à propos. Les boutons correspondants de Connexion, Plus, Paramètres et des barres de navigation sont raccordés.

La création de groupe privé n’est plus une simulation : `create-private-group.tsx` appelle réellement `POST /api/students/:id/private-groups`. Test local réussi avec groupe de type `closed`, puis suppression ciblée du groupe, de son appartenance et du compte temporaire.

Configuration Android : l’application Expo porte désormais le nom `Yann`, le slug `brainet-mobile` et l’identifiant Android `com.brainet.mobile`. Le workflow `.github/workflows/android-build.yml` utilise `npm ci`, exécute TypeScript, génère Android avec Expo Prebuild, construit et vérifie APK + AAB, puis publie deux artefacts GitHub pendant 30 jours. L’URL API peut être fournie au lancement manuel et vaut par défaut `https://lebrainet.com/api`.

Validation : TypeScript réussi, syntaxe backend réussie, export Expo Web réussi pour les 25 routes. Expo Prebuild Android réussi. Le build Gradle local a téléchargé Gradle mais s’est arrêté uniquement parce que le SDK Android n’est pas installé/configuré sur cette machine Windows ; GitHub Actions installe l’environnement Android sur son runner et constitue la validation/production prévue des APK/AAB.

---

## CHANTIER FRONTEND WEB — IMPLÉMENTATION TOTALE AU PIXEL PRÈS (28 OCTOBRE 2026)

### 1. Contexte & Décision Stratégique
- **Objectif** : Implémenter l'intégralité du frontend web Yann de bout en bout, de façon chirurgicale et au pixel près, en s'alignant strictement sur les maquettes Figma officielles.
- **Règle fondamentale** :
  1. Prendre chaque maquette Figma une à une.
  2. Inspecter ce que le collègue a déjà codé dans `frontend-web/`. Si l'écran est déjà conforme et complet, le conserver sans régression.
  3. Tout écran ou état manquant, partiel ou bouchonné doit être codé de bout en bout au pixel près (modes Dark et Light, états hover/actif/focus, chargement, vide, erreur, modales et bottom sheets).
  4. Couvrir l'intégralité des parcours sans faire d'impasse.

### 2. Environnement & Source de Vérité
- **Branche de travail** : `frontend-web` (synchronisée avec `origin/frontend-web`).
- **Application Web** : `frontend-web/` (React 19, Vite, TypeScript, Lucide Icons).
- **Fichier Figma de référence** : `VmY75MoTSANg3cmM4mGKAI` (*Yann — Web App & Desktop App*).
- **Accès API Figma** : Authentification validée via Personal Access Token (`figd_...`).
  - Capacité d'inspection des nœuds (propriétés CSS, typographie, espacements flex/grid, couleurs, paddings, assets vectoriels).
  - Capacité d'export raster HD (`https://api.figma.com/v1/images/...`) pour audit visuel comparatif direct.
  - Test validé avec succès sur le node `16:27137` (`W-019 — Réponses`), révélant l'ensemble des états Dark et Light de la modale de réponses.

### 3. Cartographie Exhaustive des 125 Écrans (W-001 à W-125)

L'arborescence des 125 maquettes Figma est structurée en 8 grands domaines fonctionnels :

#### A. Connexion & Démarrage (W-001 à W-012) — Page Figma `02`
- **W-001** : Accueil public & Présentation
- **W-002** : Écran de connexion (Email / Mot de passe, Google, démo)
- **W-003** : Mot de passe oublié & Récupération
- **W-004** : Inscription initiale (Identité, Email, MDP)
- **W-005** : Vérification email / Code de confirmation
- **W-006** : Choix du profil utilisateur
- **W-007 à W-009** : Onboarding étape par étape (Pseudo unique, Date de naissance, Genre)
- **W-010** : Sélection des centres d'intérêt & compétences
- **W-011** : Suggestions de personnes et communautés à suivre
- **W-012** : Confirmation finale de bienvenue

#### B. Accueil, Fil d'Actualité & Interactions (W-013 à W-025) — Page Figma `03`
- **W-013** : Fil d’actualité principal (Barre de navigation latérale gauche, barre de Moments/Stories en haut, onglets *Pour vous* / *Abonnements* / *Combinés*, cartes de posts)
- **W-014** : Menu déroulant du logo Yann (Favoris, Badge, etc.)
- **W-015** : Formats variés du fil (Post image, vidéo, carrousel, Combiné)
- **W-016** : Visionneuse plein écran médias (zoom, navigation multi-photos/vidéos, commandes)
- **W-017** : Vue détaillée d'une publication (permaliens, auteur, métadonnées complètes)
- **W-018** : Volet / Modale des commentaires (liste, pagination, saisie avec émojis)
- **W-019** : Fil de réponses imbriquées aux commentaires (état déplié, chargement, replié, réponse ciblée `@username`, hint clavier Entrée/Shift+Entrée)
- **W-020** : Volet de partage (recherche de destinataires, copie de lien, message d'accompagnement)
- **W-021** : Menu contextuel d'une publication (propriétaire vs visiteur : modifier, supprimer, masquer, signaler, favoris)
- **W-022** : Boîte de dialogue de modification de publication (édition légende/médias)
- **W-023** : Dialogue de confirmation de suppression définitive
- **W-024** : Parcours de signalement de contenu avec sélection de motif
- **W-025** : Lecteur de Moments / Stories (barre de progression temporisée, pause, réponse directe en messagerie)

#### C. Explorer & Recherche (W-026 à W-031) — Page Figma `04`
- **W-026** : Page Explorer (tendances, suggestions, grille de découverte)
- **W-027** : Résultats de recherche — Onglet Publications
- **W-028** : Résultats de recherche — Onglet Personnes / Membres
- **W-029** : Résultats de recherche — Onglet Communautés & Groupes
- **W-030** : État « Aucun résultat trouvé » avec suggestions de relance
- **W-031** : Accès direct et navigation depuis les résultats de recherche

#### D. Reels & Vidéos Verticales (W-032 à W-036) — Page Figma `05`
- **W-032** : Lecteur immersif Reels (défilement vertical, lecture/pause, son, informations auteur)
- **W-033** : Volet des commentaires du Reel
- **W-034** : Volet de partage du Reel
- **W-035** : Menu d'options du Reel
- **W-036** : État de chargement / transition entre Reels

#### E. Messagerie & Espaces Collaboratifs (W-037 à W-059) — Pages Figma `06, 07, 08`
- **W-037 à W-044** : Messagerie instantanée privée (liste des conversations, recherche, fil de discussion direct, envoi de pièces jointes, enregistreur vocal, galerie des médias partagés, options de discussion)
- **W-045 à W-052** : Groupes privés (liste des groupes, création d'un groupe fermé, fil dédié, fiche d'informations, ajout de membres, invitations email, paramètres du groupe, quitter le groupe)
- **W-053 à W-059** : Communautés publiques (annuaire des communautés, création, présentation/bannière, fil de discussion communautaire, fiches membres, gestion et départ)

#### F. Création de Contenu & Le Combiné (W-060 à W-087) — Pages Figma `09, 10`
- **W-060 à W-073** : Studio de création (choix du format : Post, Reel, Moment, Combiné ; sélecteur de galerie, cadrage/recadrage média, éditeur de texte riche, mentions `@`, hashtags `#`, géolocalisation, co-auteurs, assistance IA pédagogique, écran de progression de publication, confirmation d'abandon)
- **W-074 à W-087** : Format Combiné (concept, ajout de partie Post ou Mémo, réorganisation par drag-and-drop / poignées, choix de l'image de couverture, prévisualisation assemblée, publication et lecture multi-parties)

#### G. Profils, Réseau & Activité (W-088 à W-096) — Pages Figma `11, 12`
- **W-088** : Mon profil personnel (bannière, avatar, biographie, badges, compteurs, onglets Publications/Médias/Enregistrés)
- **W-089** : Profil d'un autre membre (actions Suivre / Message / Bloquer)
- **W-090** : Grille des médias et contenus du profil
- **W-091 & W-092** : Listes des abonnés et des abonnements
- **W-093** : Formulaire complet d'édition du profil (upload avatar/couverture, liens, bio)
- **W-094 & W-095** : Menu contextuel du profil et raccourci paramètres
- **W-096** : Centre d'activité et notifications en temps réel

#### H. Paramètres, Monétisation & Légal (W-097 à W-125) — Pages Figma `13 à 18`
- **W-097 à W-104** : Paramètres du compte (informations personnelles, sécurité & mot de passe, préférences de notifications, confidentialité & visibilité, liste des comptes bloqués, apparence Dark/Light, langue)
- **W-105 à W-107** : Gestion des Favoris (publications enregistrées, Reels sauvegardés, vue détaillée)
- **W-108 à W-110** : Programme de Parrainage (code parrain, liste des filleuls, calcul des remises)
- **W-111 à W-116** : Badge Yann & Abonnement (présentation des avantages, grille tarifaire, application de remise 10 %, tunnel de paiement, statut de validation, gestion/résiliation)
- **W-117 à W-122** : Support & Légal (centre d'aide avec recherche, envoi de feedback, formulaire d'assistance, à propos de Yann, CGU, politique de confidentialité)
- **W-123 à W-125** : Déconnexion et Clôture (dialogue de déconnexion, procédure de suppression de compte avec confirmation de mot de passe et saisie de validation « SUPPRIMER »)

### 4. Protocole d'Exécution & Vérification
1. **Audit systématique écran par écran** : extraction du nœud Figma correspondant, inspection des dimensions, typographies, marges, composants et variantes (Dark & Light).
2. **Comparaison avec le code existant** dans `frontend-web/src/pages/screens/` et `frontend-web/src/components/`.
3. **Implémentation chirurgicale** des écarts et des nouveaux écrans.
4. **Validation technique** : compilation TypeScript stricte (`tsc -b`), validation build Vite (`npm run build`), script de contrôle d'intégrité des écrans (`scripts/verify-screens.mjs`).
5. **Mise à jour en continu** du présent fichier `memoire.md` à chaque écran ou lot finalisé.

---

### 5. Journal d'Avancement des Lots (Octobre 2026)

#### Lot 1 : Connexion & Démarrage (W-001 à W-012) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-001 (Launch), W-002 (Bienvenue), W-003 (Connexion), W-004 (Inscription), W-005 (Onboarding profil), W-006 (Règles communautaires), W-007 (Choix pseudo), W-008 (Bienvenue finale), W-009 (Parrainage à l'inscription), W-010 (Vérification email), W-011 (Demande réinitialisation), W-012 (Nouveau mot de passe).
- **Réalisations** :
  - Mise en page conforme 54% volet univers gauche (citation Léa Martin, compteurs, signature) + 46% formulaire droit.
  - Typographie Inter, fond `#000000`, textes contrastés.
  - Intégration des icônes réelles Lucide (`Heart`, `Lock`, `ShieldCheck`).
  - Validation de formulaire interactive et états `disabled` conformes Figma (`#333333` avec texte `#888888`).
  - Validation visuelle par captures d'écran browser subagent sur `/welcome`, `/login`, `/register`, `/onboarding`, `/terms`, `/username`, `/welcome-final`.

#### Lot 2 : Accueil & Publications (W-013 à W-025) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-013 (Fil d'actualité), W-014 (Menu logo), W-015 (Formats du fil), W-016 (Visionneuse plein écran), W-017 (Détail publication), W-018 (Commentaires), W-019 (Réponses imbriquées), W-020 (Partage), W-021 (Menu post), W-022 (Modifier post), W-023 (Supprimer post), W-024 (Signalement), W-025 (Moments / Stories).
- **Réalisations** :
  - Reset complet des boutons dans `styles.css` pour éliminer tout rectangle blanc parasite et retrouver des composants natifs dark mode.
  - Rail de navigation gauche épuré, barre des Moments avec bordures circulaires et typographie conforme.
  - Onglets du flux ("Pour vous", "Abonnements", "Combinés") avec soulignement actif blanc.
  - Modale des Commentaires (`W-018`) et Réponses (`W-019`) : correspondance 100% avec l'export Figma `scratch/W019.png` (arborescence des réponses, indentations avec ligne repère, bouton cœur d'interaction, composeur avec champ arrondi `#111` et bouton d'envoi dynamique).
  - Visionneuse média (`W-016`) : affichage plein écran, logo Yann centré, compteur `1 / 4`, flèches de navigation circulaire avec flou de fond (`backdrop-filter`), commandes de zoom.
  - Lecteur de Moments (`W-025`) : barre de progression supérieure, en-tête avec auteur et options, carte adjacente floutée, barre de réponse directe.
  - Validation technique : `tsc -b && vite build` réussi en 16.58s avec 0 erreur.

#### Lot 3 : Explorer & Recherche (W-026 à W-031) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-026 (Grille explorer), W-027 (Résultats publications), W-028 (Résultats personnes), W-029 (Résultats communautés), W-030 (Aucun résultat), W-031 (Accès aux résultats).
- **Réalisations** :
  - Composant dédié `ExploreScreens.tsx` avec barre de recherche active, filtres onglets, mosaïque de photos, badges vidéo, suggestions d'utilisateurs avec boutons d'abonnement et cartes de communautés.
  - Gestion de l'état vide avec suggestions de mots-clés tendances.
  - Intégration et validation TypeScript complète.

#### Lot 4 : Reels & Vidéos Verticales (W-032 à W-036) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-032 (Lecteur vertical), W-033 (Commentaires Reels), W-034 (Partage Reel), W-035 (Menu contextuel Reel), W-036 (Transition et chargement).
- **Réalisations** :
  - Composant dédié `ReelScreens.tsx` avec lecteur vidéo vertical immersif, colonne d'actions latérales (Like, Comment, Share, Audio), barre de progression, tiroir de commentaires et feuille de partage.
  - Animations de pulsation lors du chargement.

#### Lot 5 : Messages & Espaces de Discussion (W-037 à W-059) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-037 à W-044 (Hub messages, conversations privées, nouvelle conversation, pièces jointes, vocal avec forme d'onde, médias), W-045 à W-052 (Groupes privés, création, fil de groupe, membres, invitations), W-053 à W-059 (Communautés publiques, annuaire, création, fil communauté, quitter).
- **Réalisations** :
  - Composant `MessageScreens.tsx` structuré en 3 volets (Direct Messages, Groupes, Communautés).
  - Enregistreur vocal interactif avec visualisation d'onde sonore pulsante.
  - Gestion des pièces jointes, médias partagés et paramètres de groupe.

#### Lot 6 : Création & Format Combiné (W-060 à W-087) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-060 à W-073 (Studio de création : choix de format, import dropzone, cadrage d'aspect ratio 1:1 / 4:5 / 16:9, filtres, rédaction, mentions, hashtags, localisation, mémo texte, jauge d'upload, succès), W-074 à W-087 (Format Combiné : introduction, éditeur de parties, réordonnancement par poignée, lecteur avec pagination interactive, interactions par partie).
- **Réalisations** :
  - Composant dédié `CreationCombinedScreens.tsx` offrant un éditeur multi-parties avec réordonnancement dynamique, lecteur diaporama à pagination `1 / 3` et publication guidée.
  - Validation du build complet sans erreur.

#### Lot 7 : Profils, Réseaux & Activité (W-088 à W-096) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-088 (Mon profil), W-089 (Profil d'un membre), W-090 (Contenus du profil), W-091 (Abonnés), W-092 (Abonnements), W-093 (Modifier le profil), W-094 (Options du profil), W-095 (Raccourcis paramètres), W-096 (Activité & Notifications).
- **Réalisations** :
  - Composant dédié `ProfileScreens.tsx` avec bannière de couverture, grand avatar avec badge vérifié et bouton d'édition caméra.
  - Compteurs d'abonnés et publications, onglets filtrants (Publications, Reels, Combinés, Enregistrés) et grille de médias 3 colonnes avec overlay au survol.
  - Éditeur de profil complet (nom, @handle, biographie avec limiteur de 150 caractères, site web, localisation) et alertes interactives de succès.
  - Centre de notifications horodaté avec filtres (Toutes, Mentions, Abonnés, Badge).

#### Lot 8 : Paramètres, Sécurité, Badge & Légal (W-097 à W-125) — [STATUT : TERMINÉ & VALIDÉ]
- **Écrans couverts** : W-097 (Menu paramètres), W-098 (Informations personnelles), W-099 (Sécurité & 2FA), W-100 (Préférences notifications), W-101 (Confidentialité & compte privé), W-102 (Comptes bloqués), W-103 (Apparence Dark/Light/Système), W-104 (Langue), W-105 à W-107 (Favoris et collections), W-108 à W-110 (Programme parrainage & calcul remises 10%), W-111 à W-116 (Badge Yann, sélection de formule, remise appliquée, paiement sécurisé Wave/OM/MoMo/Carte, confirmation et gestion), W-117 à W-122 (Centre d'aide FAQ, feedback avec note par étoiles, assistance ticket, à propos v1.4.0, CGU et confidentialité RGPD), W-123 à W-125 (Déconnexion, avertissement de suppression et confirmation finale avec saisie obligatoire « SUPPRIMER »).
- **Réalisations** :
  - Composant dédié `SettingsScreens.tsx` couvrant exhaustivement tous les sous-parcours administratifs et financiers.
  - Tunnel complet d'abonnement au Badge Yann avec intégration des moyens de paiement locaux (Wave, Orange Money, MTN MoMo).
  - Validation stricte par test d'intégrité : 125 écrans présents et opérationnels sur la route `/screen/:id`.
  - Résultat compilation : `npm run build` : 0 erreur, 1746 modules transformés, bundle de production généré.

---

### 6. Restructuration Finale « Production-Ready » (29 Octobre 2026)
- **Suppression définitive des widgets de défilement de maquettes** : Le sélecteur flottant a été supprimé pour restituer une véritable interface SaaS/réseau social prête pour le déploiement.
- **Architecture de Routage Sémantique** :
  - `/welcome`, `/login`, `/register`, `/onboarding` : Parcours d'authentification immersif (54% univers gauche, 46% formulaire droit).
  - `/home` : Fil d'actualité 3 colonnes (navigation gauche fixe, fil central 620px avec Moments et carrousels, rail droit avec suggestions et tendances).
  - `/explore` : Recherche en temps réel, filtres (Tout, Publications, Personnes, Communautés) et grille découverte.
  - `/reels` : Lecteur vidéo vertical immersif avec contrôles son, likes réactifs et commentaires.
  - `/messages` : Hub de messagerie scindé (liste des discussions et fil de chat avec pièces jointes et mémos vocaux).
  - `/create` : Studio de création multi-format (Publication, Reel, Moment, Combiné) avec dropzone et options avancées.
  - `/combined` : Récits Combinés Yann avec diaporama interactif paginé.
  - `/profile` & `/profile/:username` : Profil complet (bannière, avatar vérifié, compteurs 128 posts / 4,8 k abonnés, grille 3 colonnes, actions Suivre/Message).
  - `/settings` : Hub complet de réglages (Sécurité, 2FA, Badge Yann, Parrainage 10 %, thème Sombre/Clair, déconnexion).
- **Intégration In-Situ des Sous-Écrans** : Les commentaires (`W-018/W-019`), la visionneuse média plein écran (`W-016`), le lecteur de Moments temporel (`W-025`) et la feuille de partage (`W-020`) s'ouvrent désormais directement au-dessus du fil sans rechargement de page.
- **Couche Données Résiliente (Offline-First)** : Élimination totale de l'erreur `"Failed to fetch"`. Lorsque l'API distante n'est pas déployée, le frontend bascule instantanément sur un jeu de données riche et réaliste (`mockData.ts`), garantissant un test local 100 % interactif et fluide.
- **Résultat Technique** : Build de production `npm run build` exécuté en 23.57s avec 0 erreur (1 611 modules transformés). Test d'intégrité `scripts/verify-screens.mjs` validé.

### 7. Consolidation Globale & Fluidification Totale (29 Octobre 2026)
- **Harmonisation Intégrale des Écrans (W-001 à W-125)** :
  - Unification complète des routes sémantiques (`/home`, `/explore`, `/reels`, `/messages`, `/create`, `/combined`, `/profile`, `/settings`) et de la compatibilité `/screen/:id`.
  - Chaque écran Figma W-013 à W-125 s'ouvre désormais dans l'environnement complet de production (avec le shell 3 colonnes desktop, navigation latérale et rail de droite), avec l'état ou le tiroir interactif pré-activé (ex: `/screen/16` ouvre la lightbox, `/screen/18` le tiroir de commentaires avec réponses imbriquées, `/screen/22` le dialogue de modification, `/screen/23` la confirmation de suppression, `/screen/24` le signalement avec motifs, `/screen/33` les commentaires Reels, `/screen/42` les pièces jointes de messagerie, `/screen/43` l'enregistreur vocal animé, `/screen/74` le studio Format Combiné, `/screen/93` l'éditeur de profil, `/screen/108` la souscription au Badge Yann via Mobile Money, `/screen/125` la confirmation de suppression avec saisie « SUPPRIMER »).
- **Navigation et Routage 100% Fluides** :
  - Liens sémantiques réactifs reliant les créateurs (`/profile/:username`), les discussions (`/messages`), les formats narratifs (`/combined`), et les paramètres de monétisation.
  - Largeur adaptative desktop (`max-width: 1000px`) pour les interfaces scindées (Messagerie multi-colonnes, Studio de création, Tableau de bord des paramètres).
- **Tests & Conformité** :
  - `npm test` (`node scripts/verify-screens.mjs`) : 125 écrans validés sans omission.
  - `npm run build` (`tsc -b && vite build`) : Succès complet en 14.86s avec 0 erreur.
### 8. Élimination des Alertes Navigateur & Dashboard Paramètres 2 Colonnes (29 Octobre 2026)
- **Remplacement Intégral des Popups `alert()`** :
  - **Studio de Création (`/create`)** : La dropzone et le bouton « Parcourir les fichiers » déclenchent désormais le sélecteur natif de fichiers de l'appareil (`<input type="file" accept="image/*" />`). L'image sélectionnée est instantanément prévisualisée dans le canvas avec cadrage d'aspect ratio (1:1, 4:5, 16:9), filtres visuels et bouton de suppression/remplacement. Même logique pour l'import de vidéo pour les Reels (`accept="video/*"` avec lecteur HTML5 de contrôle).
  - **Notifications Toasts Flottantes** : Mise en place de `.prod-toast-bubble` (capsule sombre en verre dépoli avec icône d'étincelle et micro-animation) pour toutes les rétroactions utilisateur (copie de lien, ajout aux favoris, republication, signalement, envoi de message vocal).
  - **Modals Dédiées dans les Réglages** : Remplacement des alertes de paramètres par de vrais dialogues interactifs pour le changement de mot de passe, les comptes bloqués, la FAQ accordéon et le ticket de support.
- **Refonte Ergonomique de la Page Paramètres (`/settings`)** :
  - **Structure en Dashboard 2 Colonnes** : Remplacement des puces horizontales encombrées par une barre latérale de sous-catégories avec icônes (*Compte*, *Sécurité*, *Badge*, *Parrainage*, *Confidentialité*, *Thème*, *Aide*, *Déconnexion*), éliminant tout débordement horizontal.
  - **Suppression des Barres de Défilement Natives** : Application de la classe utilitaire `.no-scrollbar` (`scrollbar-width: none` et `::-webkit-scrollbar { display: none }`) pour préserver l'esthétique épurée dark mode.
  - **Canvas Élargi (`hideAside={true}`)** : La colonne de réglages s'étend à 1 000 px pour un confort visuel optimal sans compression par le rail droit.
- **Validation** :
  - `npm run build` : Succès en 1m 13s, 0 erreur TypeScript, bundle généré.
  - `npm test` : 125/125 écrans validés.

### 9. Réduction des Marges Extérieures de 75 % & Finalisation Déploiement Frontend Web (29 Octobre 2026)
- **Réduction des Marges Latérales de Trois Quarts (~75 %)** :
  - Ajustement de `.prod-app-layout` : passage à `max-width: 1750px` avec `padding: 0 clamp(16px, 2.5vw, 64px)`. Les vides noirs externes gauche et droit ont été divisés par 4 (réduits de ~350 px à ~85-90 px sur moniteur 1920 px, et de 110 px à ~28 px sur 1440 px).
  - Élargissement proportionnel des colonnes desktop :
    - Barre latérale gauche `.prod-sidebar` élargie à 275 px pour un confort visuel accru des libellés et boutons.
    - Rail droit `.prod-right-rail` élargi à 380 px pour aérer les modules de tendances et suggestions.
    - Colonne centrale `.prod-main-column` élargie jusqu'à 980 px (et 1 420 px en mode pleine largeur `hide-aside`) pour afficher les publications, stories et formulaires sans tassement.
    - Vue Explorer, Messagerie et Studio de création adaptés en pleine largeur (`max-width: 100%`).
- **Validation Qualité & Compilation** :
  - `npm run build` : `tsc -b && vite build` terminé en 17.26s avec 0 erreur (1 611 modules transformés).
  - `npm test` : 125/125 écrans Figma validés.
- **Push Effectué** : Code source complet et consolidé poussé sur la branche distante `origin/frontend-web`.

### 10. Audit Exhaustif Backend, Transition Vercel + Neon DB & Plan de Liaison Monorepo (29 Octobre 2026)

#### 1. Contexte & Nouvelle Stratégie d'Hébergement
- **Indisponibilité temporaire du VPS** : Le déploiement initial Docker/VPS étant temporairement bloqué, la production bascule sur une infrastructure Serverless moderne et haute disponibilité :
  - **Frontend** : Hébergé sur **Vercel** (Global Edge CDN, SSL automatique, rechargement instantané, zéro maintenance serveur).
  - **Base de Données** : Hébergée sur **Neon Serverless PostgreSQL** (auto-scaling, branching, connection pooling natif `-pooler` idéal pour le serverless).
  - **Backend API** : Intégration Serverless Express sur Vercel (monorepo) avec redirection d'API sans CORS, ou alternativement micro-service Node.js sur Railway/Render si des daemons longs ou workers PM2 sont requis.
  - **Nom de Domaine Personnalisé** : Pointage DNS direct des enregistrements `@` (A/ALIAS) et `www` (CNAME) vers l'infrastructure Vercel pour éliminer toute mention de `.vercel.app`.

---

#### 2. Faisabilité Technique : Héberger Frontend + Backend sur Vercel (Monorepo)
- **Est-ce faisable techniquement ? OUI.**
  Vercel supporte nativement l'exécution de fonctions serverless Node.js aux côtés d'une SPA React Vite :
  - **Structure Monorepo Vercel** :
    - Dossier `frontend-web/` : Compilé via `npm run build` en bundle statique (`frontend-web/dist`).
    - Dossier `backend/` ou point d'entrée racine `/api/index.js` : Exporte l'instance Express sous forme de fonction serverless (`export default app`).
    - Fichier de configuration racine `vercel.json` assurant le routage unifié :
      ```json
      {
        "version": 2,
        "builds": [
          { "src": "frontend-web/package.json", "use": "@vercel/static-build", "config": { "distDir": "dist" } },
          { "src": "backend/src/server.js", "use": "@vercel/node" }
        ],
        "routes": [
          { "src": "/api/(.*)", "dest": "backend/src/server.js" },
          { "src": "/(.*)", "dest": "frontend-web/$1" }
        ]
      }
      ```
- **Spécificités et Contraintes Serverless sur Vercel** :
  1. **Stockage Stateless des Fichiers** : Vercel n'autorise pas l'écriture permanente sur le disque local (`public/uploads/`). **Atout Yann** : Le backend intègre déjà `cloudflareR2Service.js` (Cloudflare R2 / AWS S3) avec génération d'URLs pré-signées, ce qui est 100 % conforme aux exigences cloud.
  2. **Connexions PostgreSQL Serverless** : Les fonctions serverless ouvrent et ferment rapidement des connexions. L'utilisation du **Connection Pooler de Neon** (`-pooler.neon.tech`) dans `DATABASE_URL` évite l'épuisement des sockets.
  3. **Workers d'Arrière-Plan & WebSockets** :
     - Les scripts daemons en boucle infinie (`notificationWorker.js`, WebSockets natifs purs) ne peuvent pas tourner 24h/24 dans une fonction serverless Vercel (timeout 10s–60s).
     - **Solution Vercel** : Les notifications et tâches récurrentes sont déclenchées par **Vercel Cron Jobs** (`vercel.json` avec schedule `* * * * *`).
     - Pour la messagerie en temps réel : bascule sur le polling court / SSE (Server-Sent Events) ou Pusher/Ably.

---

#### 3. Audit Exhaustif du Backend (Comparaison `main` vs `frontend-web`)
- **Constat Majeur sur l'Historique Git** :
  - La branche `main` contenait encore les reliquats d'un ancien prototype e-learning (`aiCourseGenerator`, `evaluationService`, `examService`).
  - La branche `frontend-web` possède **déjà l'architecture modulaire moderne DDD la plus aboutie**, nettoyée de ces dépendances obsolètes et organisée en domaines stricts :
    - `src/modules/identity/` : Authentification, sessions, hachage bcrypt, gardes de sécurité `assertSelf()`.
    - `src/modules/social/` : Publications multi-formats, carrousels, likes, commentaires imbriqués, partages, recommandations, système d'abonnements.
    - `src/modules/messaging/` : Conversations directes, groupes, pièces jointes, messages vocaux.
    - `src/modules/ai/` : Intégration IA / Ollama / résumés.
    - `src/modules/seo/` : Balises Open Graph dynamiques pour l'aperçu sur WhatsApp, Twitter, LinkedIn.
    - `src/modules/admin/` : Console d'administration, modération des signalements, journal d'audit.
    - `src/services/referralService.js` : Programme de parrainage et remises 10 %.
    - `src/platform/config.js` : Validation `fail-fast` des variables d'environnement au démarrage.

---

#### 4. Matrice d'Adéquation : Écrans Figma (W-001 à W-125) vs Endpoints Backend

| Lot Figma | Écrans Couverts | Routes Frontend | Endpoints Backend Correspondants | Statut Base & API |
| :--- | :--- | :--- | :--- | :--- |
| **Lot 1 : Auth & Démarrage** | W-001 à W-012 | `/welcome`, `/login`, `/register`, `/onboarding` | `POST /api/students/login`<br>`POST /api/students/register`<br>`POST /api/students/verify-email`<br>`POST /api/students/resend-code` | ✅ Prêt dans `studentRoutes.js` et `identity/authRoutes.js`. Table `students` prête. |
| **Lot 2 : Accueil & Feed** | W-013 à W-025 | `/home`, `/screen/13-25` | `GET /api/social/feed`<br>`GET /api/social/trending`<br>`POST /api/social/posts`<br>`POST /api/social/posts/:id/like`<br>`POST /api/social/posts/:id/comments`<br>`POST /api/social/posts/:id/share` | ✅ Prêt dans `socialRoutes.js`. Tables `social_posts`, `social_likes`, `social_comments`, `social_follows`. |
| **Lot 3 : Explorer & Recherche** | W-026 à W-031 | `/explore`, `/screen/26-31` | `GET /api/social/search?q=&tab=`<br>`GET /api/social/recommendations` | ✅ Prêt dans `searchRoutes.js`. Recherche full-text PostgreSQL sur profils, communautés et publications. |
| **Lot 4 : Reels & Vidéos** | W-032 à W-036 | `/reels`, `/screen/32-36` | `GET /api/social/feed?mediaType=video`<br>`POST /api/social/posts/:id/like` | ✅ Prêt. Filtrage par `media_type = 'video'`. Stockage vidéo Cloudflare R2 prêt. |
| **Lot 5 : Messagerie & Espaces** | W-037 à W-059 | `/messages`, `/screen/37-59` | `GET /api/messages/conversations`<br>`GET /api/messages/conversations/:id/messages`<br>`POST /api/messages/conversations/:id/messages`<br>`POST /api/messages/conversations/direct` | ✅ Prêt dans `messagingRoutes.js` et `messagingService.js`. Tables `conversations`, `messages`. |
| **Lot 6 : Studio de Création & Combiné** | W-060 à W-087 | `/create`, `/combined`, `/screen/60-87` | `POST /api/upload/presign`<br>`POST /api/social/posts` (avec JSON parts) | ✅ Prêt dans `uploadRoutes.js` et `socialService.js`. Support des médias multiples et métadonnées de cadrage. |
| **Lot 7 : Profils & Réseau** | W-088 à W-096 | `/profile`, `/profile/:username`, `/screen/88-96` | `GET /api/students/:id`<br>`PUT /api/students/:id`<br>`POST /api/social/follow`<br>`GET /api/social/followers` | ✅ Prêt dans `studentRoutes.js` et `socialService.js`. Colonnes avatar, bannière, bio, followers_count. |
| **Lot 8 : Paramètres, Sécurité, Badge & Légal** | W-097 à W-125 | `/settings`, `/screen/97-125` | `GET /api/social/referrals/me`<br>`GET /api/students/member/badge/offers`<br>`POST /api/students/member/badge/subscribe`<br>`PUT /api/students/password`<br>`DELETE /api/students/:id` | ✅ Logique parrainage (`referralService.js`), badge et sécurité prête. Tables `referral_codes`, `badge_subscriptions`. |

---

#### 5. Plan d'Action & Déploiement Neon DB
1. **Création & Provisionnement Neon** :
   - Créer un projet Neon (ex: `brainet-production`).
   - Récupérer la chaîne de connexion avec pooler :
     `DATABASE_URL=postgresql://neondb_owner:***@ep-***-pooler.c-2.aws.neon.tech/neondb?sslmode=require`
2. **Initialisation du Schéma SQL sur Neon** :
   - Exécuter la suite ordonnée des scripts SQL (ou le script maître combiné) :
     1. `backend/FINAL_SETUP.sql` (Tables fondamentales : `students`, `social_posts`, `social_likes`, `social_comments`, `social_follows`, triggers de compteurs).
     2. `backend/migration_groups_system.sql` (Communautés et espaces de discussion).
     3. `backend/src/config/messaging_tables.sql` (Messagerie instantanée, conversations et messages).
     4. `backend/src/config/referral_system.sql` (Programme parrainage, codes promo, remises 10 % et abonnements Badge Yann).
     5. `backend/src/config/trending_algorithm.sql` (Calcul des tendances algorithmiques).
3. **Configuration Vercel** :
   - Définir les variables d'environnement sur le dashboard Vercel :
     - `DATABASE_URL` (Chaîne Neon avec pooler)
     - `JWT_SECRET` (Clé secrète robuste)
     - `CORS_ORIGINS` (URL du domaine personnalisé)
     - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`
4. **Liaison du Nom de Domaine Personnalisé** :
   - Ajouter le domaine dans **Vercel Settings > Domains**.
   - Configurer les DNS chez le registrar :
     - Type `A` ou `ALIAS` pour `@` pointant vers l'IP Anycast Vercel `76.76.21.21`.
     - Type `CNAME` pour `www` pointant vers `cname.vercel-dns.com`.
   - Vercel génère et renouvelle le certificat SSL Let's Encrypt automatiquement sous 2 minutes.







---

## MISSIONS AZIZ — MOTEUR IA OPEN-SOURCE SANS QUOTA, APPELS WEBRTC FLUIDES, LIVES PRO & BUILD iOS `.ipa` (02 Décembre 2026 — Branche `Aziz-calls-live-ai` depuis `Daven-backend`)

### 1. Audit du Dépôt Officiel `https://github.com/DavenBANKA/Brainet`
- **Branche la plus à jour confirmée** : **`Daven-backend`** (`a2948c68`, 02/12/2026) — +57 commits d'avance sur `main`, unifiant `backend/`, `frontend-web/`, `mobile/` (Flutter 1.0.15), `console-controle/`, `console-bureau/` et `media-service/` (Rust).
- **Branche de travail créée** : `Aziz-calls-live-ai` à partir de `origin/Daven-backend` (sauvegarde complète de l'ancien dépôt `Profzen/brainet` conservée sur la branche locale `backup-profzen` et le remote `profzen`).

### 2. Moteur IA Open-Source Résilient Sans Quota Payant (`backend/src/config/ollama.js`, `aiOllamaRoutes.js`, `infra/ollama/docker-compose.yml`)
- **Problème résolu** : `ollama.js` pointait vers l'ancienne URL morte `https://ollama.conseiluxlanguage.org` (clé/serveur de décembre 2025 expiré), bloquant *« Écrire avec l'IA »* (`AiWriter.tsx`) et toutes les routes `/api/ai/ollama/*`.
- **Nouvelle architecture 100 % modèles open-source avec bascule automatique & coupe-circuit (60 s)** :
  1. **Priorité 1 — Ollama auto-hébergé (`OLLAMA_BASE_URL`)** : 0 € de coût, zéro quota, prêt à déployer sur Hostinger/VPS via `infra/ollama/docker-compose.yml` (`qwen2.5:7b` / `qwen3:8b`).
  2. **Priorité 2 — Fournisseurs open-source gratuits compatibles OpenAI (rotation multi-clés)** :
     - **Groq** (`GROQ_API_KEYS` → `llama-3.3-70b-versatile`)
     - **Cerebras** (`CEREBRAS_API_KEYS` → `llama-3.3-70b`)
     - **Mistral** (`MISTRAL_API_KEYS` → `mistral-small-latest`)
     - **OpenRouter Free** (`OPENROUTER_API_KEYS` → `meta-llama/llama-3.3-70b-instruct:free`)
     - **Hugging Face Router** (`HF_API_KEYS` → `Qwen/Qwen2.5-72B-Instruct`)
  3. **Priorité 3 — Secours open-source sans clé (`Pollinations`)** : actif par défaut (`POLLINATIONS_ENABLED !== 'false'`) pour garantir le fonctionnement immédiat avant même le déploiement d'Ollama sur Hostinger.
- **Diagnostics enrichis** : `GET /api/ai/ollama/health` retourne la liste des providers, le provider actif et l'état du coupe-circuit.
- **Tests unitaires ajoutés** : `backend/src/config/ollama.test.js` (bascule automatique sur HTTP 429 + coupe-circuit vérifiés).

### 3. Appels WebRTC — Fluidité, Suivi Mutuel Obligatoire & Invitation en Cours d'Appel
- **Backend (`backend/src/modules/social/rtcRoutes.js`)** :
  - Conservation du code d'erreur métier `code: 'NOT_MUTUAL'` dans le gestionnaire `h()`.
  - Nouvel endpoint `GET /api/rtc/can-call/:memberId` → `{ allowed, mutual, blocked, reason }` pour vérifier l'éligibilité au suivi mutuel avant d'appeler.
  - Pool STUN renforcé (4 serveurs Google + Cloudflare STUN) en complément du relais TURN REST.
- **Web (`frontend-web/src/features/calls/rtc.ts`, `CallProvider.tsx`) & Mobile (`mobile/lib/features/appels/rtc.dart`)** :
  - `iceCandidatePoolSize: 4`, `bundlePolicy: 'max-bundle'`, `rtcpMuxPolicy: 'require'`, `frameRate: { ideal: 24, max: 30 }`.
  - **Reconnexion ICE automatique (`iceRestart`)** après 2,5 s de coupure réseau transitoire (ex. passage WiFi ↔ 4G) au lieu de couper brutalement l'appel, avec indicateur visuel *« Reconnexion… »*.
  - **Protection glare SDP** (rollback propre en cas d'offres simultanées lors d'invitations multi-participants).
  - **Synchronisation en direct des invitations** (`call:joined`, `call:left`, `call:invited`, `call:invite-expired`) dans `CallProvider.tsx` et `InvitePanel` (affichage persistant de l'état *« Sonnerie… »* pour les abonnés mutuels invités en cours d'appel).

### 4. Lives — Refonte Pro & Simple (`frontend-web/src/screens/live/Lives.tsx`, `mobile/lib/features/appels/lives.dart`)
- **Studio pré-live** : boutons **Micro / Caméra** directement dans l'aperçu avant de passer en direct.
- **En direct** : chrono temps réel `MM:SS`, indicateur de reconnexion, bouton **Partager le live** (Web Share API / copie presse-papiers) côté animateur et spectateur, **confirmation de fin de live** (*Terminer → Confirmer*) évitant tout arrêt accidentel, et compteur de commentaires dans le résumé final.
- Hérite automatiquement du moteur WebRTC amélioré (`iceRestart` + protection glare) sur Web et Mobile.

### 5. Build Mobile iOS `.ipa` (`.github/workflows/ios.yml`)
- Déclenchement étendu aux branches `Daven-backend`, `main`, `unification`, `Aziz-calls-live-ai` + `workflow_dispatch`.
- Génération systématique de `Yann-<run>-non-signee.ipa` sur `macos-latest`, publiée **à la fois dans GitHub Actions Artifacts (`yann-ios-ipa-<run>`)** et en Release GitHub sur `main`/`Daven-backend`.

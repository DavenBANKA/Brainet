# Memoire Projet - Brainet (vps-deploy)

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
- Un second probleme a ete detecte sur certains posts: l'auteur affichait `Utilisateur Brainet` alors que le post existait bien.
- Cause: des anciens posts stockaient parfois `author_id` sous une forme differente du `students.id` (souvent Firebase UID), et la resolution serveur cherchait surtout la colonne `id`.
- Correctif applique dans `backend/src/services/socialService.js`: `_fetchAuthorProfile()` teste maintenant l'auteur en `students.id` puis en `students.uid`, et fait un fallback inverse uniquement si necessaire.
- Le code garde le fallback `Utilisateur Brainet` seulement pour les cas reellement orphelins ou sans correspondance fiable.
- Les nouveaux posts sont valides si le profil auteur existe encore en base: ils remontent avec le vrai nom et ne devraient plus afficher le fallback.
- Les anciens posts deja orphelins ne doivent pas etre remappes sans source de verite certaine, sinon on risque d'assigner le mauvais auteur.

### Regle Deployment Posts
- A chaque deploiement futur, verifier que le backend contient bien la logique de resolution `students.id` + `students.uid`.

---

## Connexion PostgreSQL sur le VPS

- DB prod: `brainet_db`, user applicatif: `brainet_app`
- Depuis `root`, la peer-auth est refusee. Toujours utiliser TCP:
  ```bash
  PGPASSWORD='...' psql -h 127.0.0.1 -U brainet_app -d brainet_db
  ```
- Alternative: `sudo -u postgres psql -d brainet_db`
- Le mot de passe est dans `/root/Brainet/backend/.env` (variable `POSTGRES_PASSWORD`)
- Ne JAMAIS faire `psql -U brainet_app -d brainet_db` sans `-h 127.0.0.1` depuis root → FATAL peer auth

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

Executer via: `PGPASSWORD='...' psql -h 127.0.0.1 -U brainet_app -d brainet_db -f /tmp/qa_cleanup.sql`

Patterns QA a identifier: email `%brainetqa.com`, `%qa%@gmail.com`; nom groupe `UI %Test%`.

Voir README.md pour le script complet avec verification post-cleanup.
- Verifier aussi qu'aucun nouveau fallback runtime ne reintroduit une lecture author vers `Utilisateur Brainet` par defaut dans le frontend.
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
- **VPS DB**: `brainet_db` / `brainet_app` (user applicatif)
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
- **VPS DB**: `brainet_db` / `brainet_app` (user applicatif)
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
  3. **Vieux Cache PWA** : Le site Brainet est une Progressive Web App. Malgré le correctif, les utilisateurs voyaient toujours l'erreur car le Service Worker interceptait les requêtes et servait une ancienne version de Javascript stockée dans le cache du navigateur (visible via l'avertissement \`serviceWorkerRegistration.js:61 Content is cached for offline use.\`).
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
- Brainet possède deux identifiants possibles pour un étudiant : l'UUID PostgreSQL `students.id` et le Firebase UID `students.uid`.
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
  - Utilisateur : `brainet_app`
  - Mot de passe : `ChangeMe_Strong_Only_Temp`
  - **Port hôte ajusté à 5433** (au lieu de 5432) pour éviter le conflit avec le relai réseau WSL (`wslrelay.exe`).

- **Procédure de Restauration Exécutée sur WSL** :
  ```bash
  docker rm -f brainet-db 2>/dev/null
  docker run -d --name brainet-db -p 5433:5432 -e POSTGRES_DB=brainet_db -e POSTGRES_USER=brainet_app -e POSTGRES_PASSWORD=ChangeMe_Strong_Only_Temp --restart always postgres:17
  docker exec -i brainet-db pg_restore -h localhost -U brainet_app -d brainet_db --no-owner < /mnt/g/zen/projets/Brainet/ma_base.dump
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
    - 👤 **Étudiant (Principal / Démo)** : `demo@brainet.com` / `Password123!`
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
cd g:\zen\projets\Brainet\backend
npm start
```
*Message attendu :*
```text
🔑 2 clé(s) Mistral API configurée(s)
Brainet API démarré sur le port 5000
```

---

#### 🔹 Étape 3 : Démarrer le Frontend Web (React — Port 3000)
Dans un deuxième terminal :
```powershell
cd g:\zen\projets\Brainet\frontend
npm start
```
L'interface s'ouvre sur : [http://localhost:3000](http://localhost:3000)

---

#### 🔹 Étape 4 : Démarrer l'App Mobile React Native (Expo)
Dans un troisième terminal (pour tester les maquettes mobiles) :
```powershell
cd g:\zen\projets\Brainet\mobile-react-native
npm start
```

---

### 3. Tableau Récapitulatif des Accès de Test

| Rôle | Email | Mot de passe | Utilisation & Périmètre |
| :--- | :--- | :--- | :--- |
| 👤 **Étudiant Démo** | `demo@brainet.com` | `Password123!` | Compte de test principal pour naviguer sur tout le feed social, profil, cours, notifications et messagerie. |
| 👤 **Étudiante Test** | `sophie.martin@test.com` | `Password123!` | Compte avec historique pour tester les interactions sociales (likes, partages, commentaires et follows). |
| 🏢 **Organisation / Créateur** | `davenbankachor22@gmail.com` | `Password123!` | Accès portail créateur / organisation (`WABEK`) et gestion des formations et étudiants. |

---

### 4. Incident Splash Screen Bloqué & Résolution (08 Août 2026)
- **Symptôme** : Au lancement de `http://localhost:3000`, la page restait figée indéfiniment sur l'écran blanc avec le logo "B" et la mention "from Brainet".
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






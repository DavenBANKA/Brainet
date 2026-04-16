# Memoire Projet - Brainet (vps-deploy)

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

### Tests e2e Restants
- Login utilisateur.
- Creer un post texte.
- Upload photo/vidéo.
- Like / unlike.
- Commentaire.
- Follow utilisateur.
- Verification du feed avec posts recents.

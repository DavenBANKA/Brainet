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

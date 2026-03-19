# Rapport

Salut,

Je te fais un point clair pour qu on travaille proprement a partir de maintenant.

## Etat actuel

- J ai finalise la migration backend en PostgreSQL only.
- J ai deployee la version stable en production.
- La prod est validee (API OK, PostgreSQL OK).
- J ai deja integre tes dernieres mises a jour dans ma branche de deploiement, en preservant le backend PostgreSQL only.

## Ce que je te demande maintenant

- Merci de me donner les droits Admin ou Maintain sur ce repo.
- J ai besoin de ces droits pour creer GitHub Actions, Secrets et Deploy keys.

## Regle de travail backend

- Le backend doit rester PostgreSQL only.
- Il ne dois pas y avoir de retour a Supabase dans les routes et services backend.
- Si tu ajoutes une feature, elle doit etre compatible PostgreSQL uniquement.

## Workflow Git a suivre

- Je veux que la fusion se fasse dans ce sens: vps-deploy vers main, pas l inverse.
- Apres cette fusion, je veux que toute l equipe reparte de main.

## Ce que tu dois faire localement avant push

1. Mettre a jour tes refs distantes

   git fetch origin

2. Te placer sur main

   git checkout main
   git pull origin main

3. Travailler sur une branche feature depuis main

   git checkout -b feature/nom-feature

4. Developper, tester, puis pousser

   git add .
   git commit -m "feat: ..."
   git push origin feature/nom-feature

5. Ouvrir une PR vers main

- Tu es responsable de valider les PR vers main.
- Tu valides une PR seulement si le backend reste PostgreSQL only.

## Regle equipe pour les branches et PR

- Je te demande de travailler toi aussi sur des branches feature, pas directement sur main.
- Chaque developpeur doit avoir sa propre branche de travail.
- Chaque developpeur ouvre une PR vers main.
- Aucune modification ne va directement sur main sans PR.
- La validation des PR vers main est centralisee par toi.
- Si une PR reintroduit du code Supabase dans le backend, elle doit etre refusee.

## Variables d environnement en local (dev)

Utilise un .env local coherent PostgreSQL:

NODE_ENV=development
PORT=5000
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
POSTGRES_DB=brainet_db
POSTGRES_USER=brainet_app
POSTGRES_PASSWORD=ton_mot_de_passe_local
POSTGRES_SSL=false
POSTGRES_POOL_MAX=10
POSTGRES_IDLE_TIMEOUT_MS=30000
DATABASE_URL=postgresql://brainet_app:ton_mot_de_passe_local@127.0.0.1:5432/brainet_db
JWT_SECRET=une_cle_locale_forte
MISTRAL_API_KEYS=ta_cle_1,ta_cle_2
ENABLE_AI_BACKGROUND_JOBS=true

## Important pour les tests en dev

- Meme en dev, les jobs IA restent actives.
- Si tu vois des erreurs 429 Mistral, c est un probleme de quota API, pas un probleme PostgreSQL.

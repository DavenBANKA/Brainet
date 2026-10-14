# Architecture du backend Brainet

Le dépôt fournit les services du réseau social indépendamment de son interface utilisateur.

## Services

- **Core API Node.js** : Express ; modules identity, social, messaging, ai et seo ; authentification Firebase/JWT ; accès Supabase/PostgreSQL ; stockage Cloudflare R2 ; notifications push.
- **Passerelle Go** : proxy HTTP, événements serveur du compteur de création des comptes et limitation de débit.
- **Service média Rust** : images, vidéos, audio, PDF, filigranes, compression et images Open Graph.

## Modules de l'API

| Module | Responsabilité |
| --- | --- |
| identity | Authentification, organisations, administration, système |
| social | Publications, interactions, recherche, favoris, recommandations, graphe social, annonces, feedback et métriques |
| messaging | Conversations et messages privés |
| ai | Outils sociaux Ollama |
| seo | Prévisualisations de contenus publics |

Le serveur expose aussi les routes membres, uploads, push et informations publiques. Les noms historiques de tables et rôles sont conservés pour les comptes membres.

## Exécution

Utiliser `npm run setup` puis `npm run dev` à la racine, ou Docker Compose : `docker compose -f infra/docker-compose.yml up --build`.

Configurer les secrets dans `backend/.env`, jamais dans les sources. La nouvelle interface appelle la passerelle ou l'API depuis une origine configurée dans `CORS_ORIGINS`. L'API ne sert aucun build d'interface utilisateur.

## Vérifications

`npm test` et `npm run lint` depuis la racine exécutent les vérifications du backend. Le pipeline CI vérifie aussi Go et Rust. Les migrations SQL historiques doivent être adaptées à l'état réel de la base avant exécution ; le nettoyage du dépôt ne migre pas Supabase.

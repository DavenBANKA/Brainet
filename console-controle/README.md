# Brainet — Console contrôle

Console d'administration distincte de l'application membre. Elle est conçue pour tablette et poste de travail, en thème sombre unique, et consomme les routes existantes sous `/api/admin`.

## Démarrer

```bash
npm install
npm run dev
```

Définir `VITE_BRAINET_API_URL` dans `.env` si l'API n'est pas servie sur `http://localhost:3000/api`.

## Parcours inclus

- accès administrateur, récupération et réauthentification ;
- gestion des accès (`/acces`) : droits de chaque rôle, comptes administratifs, journal des actions sensibles ;
- accueil métrique, flux public, analyses, modération et gestion ;
- recherche globale, audit, préférences et profil ;
- vues de chargement, absence de données, erreurs et mode agrandi.

Les données sensibles restent dans l'API : la console ne demande jamais le contenu des messages privés.

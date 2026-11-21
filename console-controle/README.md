# Brainet — Console d'administration

Console distincte de l'application membre, reproduite d'après le Figma « Brainet-Administration-design » (toile 1366 × 1024, thème sombre unique, français). Elle consomme les routes `/api/admin`.

## Démarrer

```bash
npm install
cp .env.example .env   # VITE_BRAINET_API_URL=http://localhost:3000/api
npm run dev
```

`VITE_DEMO=1` affiche les valeurs de la maquette sans serveur, pour la revue visuelle. Ce module n'est pas inclus dans un build de production : sans serveur, la console affiche un état d'erreur et jamais de fausses données.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/access/` | A001–A012 : lancement, connexion, code de vérification, récupération et nouveau mot de passe, session expirée, accès refusé, compte indisponible, choix d'espace, première connexion |
| `src/console/Shell.tsx` | Rail, barre du bas, menu du profil, recherche, mode agrandi, perte de connexion (A022), confirmation d'identité (A023) |
| `src/console/Home.tsx` | Accueil A024–A035 |
| `src/console/Live.tsx` | Flux en direct A036–A051 |
| `src/console/Analytics.tsx` | Analyses A052–A072 (15 domaines, définis dans `analyticsConfig.ts`) |
| `src/console/Pages.tsx` | Écrans sans maquette dédiée, harmonisés : modération, gestion, comptes administrateurs, journal, paramètres, profil, documents |
| `public/brand/figma/` | Icônes exportées du Figma |

Sous 1366 × 1024 (1194 × 834, 1024 × 768), la toile est réduite proportionnellement (`useCanvasScale`).

## Sécurité côté serveur

Les variables `ADMIN_CONSOLE_URL`, `ADMIN_MFA_REQUIRED`, `RESEND_API_KEY` et `MAIL_FROM` sont documentées dans `backend/.env.example`. Le serveur applique aussi les règles suivantes :

- sessions révocables de 12 h, ou 7 jours avec « Rester connecté » ;
- blocage après 5 échecs en 15 minutes ;
- code à 6 chiffres valable 10 minutes ;
- lien de récupération valable 30 minutes ;
- confirmation d'identité (HTTP 428) avant toute action sensible.

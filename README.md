# 🧠 Brainet Monorepo

> **Plateforme sociale moderne & écosystème multi-plateformes (Web, Mobile & Console Admin).**  
> Branche active : `develop`

---

## 🏗️ Structure du Monorepo

```text
Brainet/
├── backend/                       # 🟢 API Commune Node.js (Identity, Social, Chat, Cloudflare R2, Neon)
│   ├── src/                       # Modules DDD : identity, social, messaging, ai, admin, seo
│   ├── migrations/                # Scripts SQL Neon DB (00_master_neon_init.sql)
│   └── package.json
│
├── frontend/                      # 🔵 Toutes les applications frontend
│   ├── web/                       # 🌐 App Web React 19 + Vite (125 écrans Figma validés)
│   ├── mobile/                    # 📱 App Mobile Native (Android & iOS)
│   └── admin-console/             # 🖥️ Console de Modération & Contrôle Tablette (React + Vite)
│
├── infra/                         # ⚙️ Infrastructure & Déploiement
│   ├── gateway/                   # Passerelle réseau (Go)
│   ├── media-service/             # Encodage & watermarking vidéo (Rust)
│   └── scripts/                   # Scripts de déploiement et maintenance
│
├── docs/                          # 📚 Documentation
├── vercel.json                    # Routage Monorepo Vercel (Web + API Serverless)
├── package.json                   # Scripts racine unifiés
└── memoire.md                     # Historique exhaustif, audits et validation
```

---

## ⚡ Démarrage Rapide

### 1. Installation des dépendances
```bash
# Frontend Web
npm --prefix frontend/web install

# Backend
npm --prefix backend install
```

### 2. Lancement en Développement Local
Depuis la racine du projet :
```bash
# Lancer l'application Web (http://localhost:5173)
npm run dev:web

# Lancer l'API Backend (http://localhost:3000 ou 5000)
npm run dev:backend

# Lancer la Console Admin Tablette
npm run dev:admin
```

### 3. Tests & Builds de Production
```bash
# Vérifier la présence et l'intégrité des 125 écrans Web
npm run test:web

# Compiler le bundle de production Web
npm run build:web

# Exécuter les 22 tests unitaires et d'intégration du Backend
npm run test:backend

# Tout tester en une seule commande
npm test
```

---

## 🗄️ Base de Données (Neon Serverless PostgreSQL)

La base de données est configurée pour **Neon Serverless PostgreSQL**.

1. Connectez-vous à votre console Neon : [https://console.neon.tech](https://console.neon.tech)
2. Créez un projet `brainet-production`.
3. Dans l'onglet **SQL Editor**, collez et exécutez le script maître :
   👉 [`backend/migrations/00_master_neon_init.sql`](./backend/migrations/00_master_neon_init.sql)
4. Récupérez la chaîne de connexion avec pooler :
   `DATABASE_URL=postgresql://user:password@ep-xyz-pooler.c-2.aws.neon.tech/neondb?sslmode=require`
   et renseignez-la dans votre `backend/.env` et sur Vercel.

Consultez le guide complet dans [`backend/migrations/README.md`](./backend/migrations/README.md).

---

## 🚀 Déploiement sur Vercel & Nom de Domaine

Le projet intègre [`vercel.json`](./vercel.json) à la racine :
* Les requêtes `/api/*` sont automatiquement routées vers la fonction serverless du `backend`.
* Toutes les autres requêtes servent l'application statique `frontend/web`.
* Zéro problème de CORS grâce au nom de domaine partagé.

### Configuration du Domaine Personnalisé
1. Dans le tableau de bord Vercel : **Settings > Domains** > Ajouter votre domaine.
2. Chez votre registrar DNS :
   * Enregistrement **A** : `@` pointant vers `76.76.21.21`.
   * Enregistrement **CNAME** : `www` pointant vers `cname.vercel-dns.com`.
3. Le certificat SSL HTTPS est généré automatiquement par Vercel.

---

## 📖 Historique & Audits

L'ensemble de l'historique technique, les 8 lots Figma, les audits backend et les correctifs sont archivés dans [`memoire.md`](./memoire.md).

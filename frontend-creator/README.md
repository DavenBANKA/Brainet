# 🎯 Intelli - Frontend Super Admin (Créateur)

Application React dédiée au super administrateur (créateur) de la plateforme Intelli pour gérer les entreprises, les notifications et les revenus.

---

## 📋 Table des Matières

- [Fonctionnalités](#fonctionnalités)
- [Installation](#installation)
- [Configuration](#configuration)
- [Utilisation](#utilisation)
- [Structure](#structure)
- [Pages](#pages)
- [API](#api)

---

## ✨ Fonctionnalités

### 🔐 Authentification
- Connexion sécurisée avec email et mot de passe
- Token JWT stocké dans localStorage
- Déconnexion avec nettoyage du token

### 📊 Dashboard
- **Statistiques en temps réel** :
  - Nombre d'entreprises actives
  - Nombre d'entreprises en attente d'approbation
  - Nombre total d'étudiants inscrits
  - Revenus mensuels (entreprises actives × 100€)
- **Calcul des revenus** :
  - Formule affichée : X entreprises × 100€/mois = Y€/mois
  - Revenus annuels estimés
- **Notifications en attente** :
  - Liste des nouvelles demandes d'inscription
  - Détails de chaque entreprise (nom, email, téléphone, adresse, SIRET)
  - Actions : Approuver ou Rejeter
  - Mise à jour en temps réel après action

### 🏢 Gestion des Entreprises
- **Liste complète** avec filtres :
  - Toutes les entreprises
  - Actives uniquement
  - En attente uniquement
- **Barre de recherche** (nom ou email)
- **Affichage en cartes** avec :
  - Nom et email
  - Statut (actif, en attente, suspendu, rejeté)
  - Code d'accès
  - Nombre d'étudiants
  - Date d'inscription

### 🔔 Notifications
- Liste des demandes en attente
- Détails complets de chaque entreprise
- Actions rapides (Approuver/Rejeter)
- Compteur de notifications non lues

### 💰 Revenus
- **Analyse mensuelle** :
  - Revenus du mois en cours
  - Revenus du mois précédent
  - Variation en pourcentage
- **Analyse annuelle** :
  - Revenus de l'année en cours
  - Revenus de l'année précédente
  - Variation en pourcentage
- **Tableau récapitulatif** :
  - Revenus par mois
  - Total général
- **Calcul détaillé** :
  - Nombre d'entreprises actives
  - Prix par entreprise (100€/mois)
  - Total mensuel et annuel

---

## 🚀 Installation

### Prérequis
- Node.js (v16 ou supérieur)
- npm ou yarn
- Backend Intelli en cours d'exécution (port 3000)

### Étapes

1. **Installer les dépendances** :
```bash
cd frontend-creator
npm install
```

2. **Configurer l'URL de l'API** :

Créer un fichier `.env` à la racine de `frontend-creator/` :
```env
REACT_APP_API_URL=http://localhost:3000/api
```

3. **Démarrer l'application** :
```bash
npm start
```

L'application sera accessible sur `http://localhost:3002`

---

## ⚙️ Configuration

### Variables d'environnement

Créer un fichier `.env` :
```env
# URL de l'API backend
REACT_APP_API_URL=http://localhost:3000/api

# Port de l'application (optionnel)
PORT=3002
```

### Configuration Axios

Le fichier `src/context/AuthContext.js` configure automatiquement Axios :
- Base URL : `REACT_APP_API_URL` ou `http://localhost:3000/api`
- Headers : `Authorization: Bearer {token}` ajouté automatiquement
- Gestion des erreurs 401 (déconnexion automatique)

---

## 📖 Utilisation

### 1. Première Connexion

#### Créer le Super Admin (Backend)
```bash
cd backend
node create_super_admin.js
```

Identifiants par défaut :
- **Email** : `admin@intelli.com`
- **Mot de passe** : `admin123`

#### Se Connecter
1. Aller sur `http://localhost:3002/login`
2. Entrer email et mot de passe
3. Cliquer sur "Se connecter"
4. Redirection automatique vers le dashboard

### 2. Approuver une Entreprise

#### Depuis le Dashboard
1. Voir la section "Demandes en attente"
2. Lire les détails de l'entreprise
3. Cliquer sur "Approuver" (bouton vert)
4. Confirmation : "Entreprise approuvée avec succès !"
5. La notification disparaît
6. L'entreprise peut maintenant se connecter

#### Depuis la Page Notifications
1. Aller sur "Notifications" dans le menu
2. Voir toutes les demandes en attente
3. Cliquer sur "Approuver" pour l'entreprise souhaitée

### 3. Rejeter une Entreprise

1. Cliquer sur "Rejeter" (bouton rouge)
2. Confirmer dans la popup
3. L'entreprise ne pourra pas se connecter

### 4. Voir les Entreprises

1. Aller sur "Entreprises" dans le menu
2. Utiliser les filtres :
   - **Toutes** : Toutes les entreprises
   - **Actives** : Seulement les entreprises approuvées
   - **En attente** : Seulement les demandes non traitées
3. Utiliser la barre de recherche pour filtrer par nom ou email

### 5. Analyser les Revenus

1. Aller sur "Revenus" dans le menu
2. Voir les statistiques :
   - Revenus du mois en cours
   - Revenus de l'année en cours
   - Comparaison avec les périodes précédentes
3. Consulter le tableau récapitulatif par mois

---

## 📁 Structure

```
frontend-creator/
├── public/
│   └── index.html              # Page HTML principale
├── src/
│   ├── components/
│   │   ├── Layout.js           # Layout avec sidebar
│   │   └── Layout.css          # Styles du layout
│   ├── context/
│   │   └── AuthContext.js      # Contexte d'authentification
│   ├── pages/
│   │   ├── Login.js            # Page de connexion
│   │   ├── Login.css           # Styles de connexion
│   │   ├── Dashboard.js        # Dashboard principal
│   │   ├── Dashboard.css       # Styles du dashboard
│   │   ├── Organizations.js    # Liste des entreprises
│   │   ├── Notifications.js    # Liste des notifications
│   │   └── Revenue.js          # Analyse des revenus
│   ├── App.js                  # Composant principal
│   ├── index.js                # Point d'entrée
│   └── index.css               # Styles globaux
├── package.json                # Dépendances
├── .env                        # Variables d'environnement
└── README.md                   # Ce fichier
```

---

## 📄 Pages

### 🔐 Login (`/login`)
- Formulaire de connexion
- Validation des champs
- Gestion des erreurs
- Redirection après connexion

### 📊 Dashboard (`/`)
- 4 cartes de statistiques
- Calcul des revenus en temps réel
- Liste des notifications en attente
- Actions rapides (Approuver/Rejeter)

### 🏢 Organizations (`/organizations`)
- Liste de toutes les entreprises
- Filtres par statut
- Barre de recherche
- Affichage en grille de cartes
- Informations détaillées

### 🔔 Notifications (`/notifications`)
- Liste des demandes en attente
- Détails complets
- Actions (Approuver/Rejeter)
- Mise à jour en temps réel

### 💰 Revenue (`/revenue`)
- Statistiques mensuelles et annuelles
- Comparaison avec périodes précédentes
- Tableau récapitulatif
- Calcul détaillé

---

## 🔌 API

### Endpoints Utilisés

#### Authentification
```http
POST /api/admin/login
Body: { email, password }
Response: { admin, token }
```

#### Statistiques
```http
GET /api/admin/stats
Response: {
  active_organizations: number,
  pending_organizations: number,
  total_students: number,
  monthly_revenue: number
}
```

#### Notifications
```http
GET /api/admin/notifications
Response: { notifications: [...] }

PUT /api/admin/notifications/:id/read
Response: { notification }
```

#### Entreprises
```http
GET /api/admin/organizations?status=active
Response: { organizations: [...] }

PUT /api/admin/organizations/:id/approve
Body: { adminId }
Response: { organization }

PUT /api/admin/organizations/:id/reject
Response: { organization }

PUT /api/admin/organizations/:id/suspend
Response: { organization }

PUT /api/admin/organizations/:id/reactivate
Response: { organization }
```

#### Revenus
```http
GET /api/admin/revenue/monthly
Response: { "2026-01": 500, "2026-02": 600, ... }
```

---

## 🎨 Design

### Style
- **Sobre et premium** : Design minimaliste et professionnel
- **Gradient violet** : `#667eea` → `#764ba2`
- **Boutons oval-shaped** : `border-radius: 50px`
- **Cartes avec ombres** : Effet de profondeur
- **Animations fluides** : Transitions et hover effects

### Couleurs
- **Primaire** : Gradient violet (#667eea → #764ba2)
- **Succès** : Vert (#43e97b → #38f9d7)
- **Danger** : Rouge (#f5576c)
- **Info** : Bleu (#4facfe → #00f2fe)
- **Texte** : Noir (#1a1a1a) et Gris (#666)
- **Fond** : Blanc (#fff) et Gris clair (#f8f9fa)

### Responsive
- **Desktop** : Sidebar fixe, grilles 4 colonnes
- **Tablet** : Sidebar cachée, grilles 2 colonnes
- **Mobile** : Sidebar plein écran, grilles 1 colonne

---

## 🔒 Sécurité

### Token JWT
- Stocké dans `localStorage` sous la clé `admin_token`
- Ajouté automatiquement dans les headers : `Authorization: Bearer {token}`
- Durée de validité : 30 jours
- Déconnexion automatique si token invalide (401)

### Rôle
- Seul le rôle `super_admin` peut accéder à cette application
- Vérifié côté backend sur chaque requête

---

## 🐛 Dépannage

### L'application ne démarre pas
```bash
# Vérifier que les dépendances sont installées
npm install

# Vérifier le port (3002 par défaut)
# Si occupé, changer dans .env
PORT=3003 npm start
```

### Erreur de connexion à l'API
```bash
# Vérifier que le backend est démarré
cd backend
npm start

# Vérifier l'URL dans .env
REACT_APP_API_URL=http://localhost:3000/api
```

### Token invalide
```bash
# Se déconnecter et se reconnecter
# Ou vider le localStorage
localStorage.clear()
```

### Les statistiques ne s'affichent pas
```bash
# Vérifier que la migration SQL est exécutée
# Vérifier que les vues existent dans Supabase
# Vérifier les logs du backend
```

---

## 📝 Scripts Disponibles

```bash
# Démarrer en mode développement
npm start

# Créer un build de production
npm run build

# Lancer les tests (si configurés)
npm test

# Éjecter la configuration (non recommandé)
npm run eject
```

---

## 🚀 Déploiement

### Build de Production
```bash
npm run build
```

Le dossier `build/` contient l'application optimisée prête pour le déploiement.

### Déployer sur Vercel
```bash
npm install -g vercel
vercel
```

### Déployer sur Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod
```

---

## 📞 Support

Pour toute question ou problème :
1. Consulter la documentation backend : `backend/B2B_SETUP_GUIDE.md`
2. Vérifier les logs du backend
3. Vérifier la console du navigateur (F12)

---

## 📄 Licence

Propriétaire - Intelli © 2026

---

**Version** : 1.0.0  
**Date** : 23 janvier 2026  
**Statut** : Production Ready ✅

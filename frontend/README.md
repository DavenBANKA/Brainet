# Frontend - Plateforme de Formation

## 🎨 Structure créée

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── DashboardLayout.js      # Layout avec sidebar
│   │   └── DashboardLayout.css
│   ├── context/
│   │   └── AuthContext.js          # Gestion authentification
│   ├── pages/
│   │   ├── Login.js                # Page de connexion
│   │   ├── Register.js             # Page d'inscription
│   │   ├── ChooseCourse.js         # Choix de formation
│   │   ├── Dashboard.js            # Dashboard principal
│   │   ├── MyCourses.js            # Mes cours
│   │   ├── CourseTypes.js          # Types de cours
│   │   └── Settings.js             # Paramètres
│   ├── App.js
│   ├── index.js
│   └── index.css
└── package.json
```

## 🚀 Installation

```bash
cd frontend
npm install
npm start
```

L'application sera disponible sur `http://localhost:3000`

## 📋 Fonctionnalités

### ✅ Authentification
- Inscription (prénom, nom, email, mot de passe)
- Connexion
- Déconnexion
- Protection des routes

### ✅ Dashboard
- Vue d'ensemble des cours
- Statistiques (jours restants, progression, etc.)
- Cartes professionnelles
- Graphiques et métriques

### ✅ Mes Cours
- Liste des cours en cours
- Détails de chaque module
- Progression jour par jour
- Accès aux exercices et quiz

### ✅ Types de Cours
- Suggestions de cours
- Descriptions détaillées
- Catégories
- Possibilité de s'inscrire

### ✅ Paramètres
- Profil utilisateur
- Préférences
- Sécurité

## 🎨 Design

- **Sidebar gauche** : Navigation principale
- **Header** : Informations utilisateur
- **Contenu** : Pages dynamiques
- **Responsive** : Adapté mobile/tablette/desktop
- **Thème** : Professionnel et moderne

## 🔗 Connexion au Backend

Le frontend se connecte automatiquement au backend sur `http://localhost:3000/api`

Assurez-vous que le backend est démarré avant de lancer le frontend.

## 📦 Dépendances

- **React** : Framework UI
- **React Router** : Navigation
- **Axios** : Requêtes HTTP
- **Lucide React** : Icônes modernes

## 🎯 Prochaines étapes

1. Installer les dépendances : `npm install`
2. Démarrer le frontend : `npm start`
3. Créer un compte
4. Choisir une formation
5. Accéder au dashboard

Le frontend est prêt et connecté au backend !

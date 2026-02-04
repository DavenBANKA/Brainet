# Frontend - Plateforme de Formation

## ðŸŽ¨ Structure crÉ©É©e

```
frontend/
”œ”€”€ public/
”‚   ”””€”€ index.html
”œ”€”€ src/
”‚   ”œ”€”€ components/
”‚   ”‚   ”œ”€”€ DashboardLayout.js      # Layout avec sidebar
”‚   ”‚   ”””€”€ DashboardLayout.css
”‚   ”œ”€”€ context/
”‚   ”‚   ”””€”€ AuthContext.js          # Gestion authentification
”‚   ”œ”€”€ pages/
”‚   ”‚   ”œ”€”€ Login.js                # Page de connexion
”‚   ”‚   ”œ”€”€ Register.js             # Page d'inscription
”‚   ”‚   ”œ”€”€ ChooseCourse.js         # Choix de formation
”‚   ”‚   ”œ”€”€ Dashboard.js            # Dashboard principal
”‚   ”‚   ”œ”€”€ MyCourses.js            # Mes cours
”‚   ”‚   ”œ”€”€ CourseTypes.js          # Types de cours
”‚   ”‚   ”””€”€ Settings.js             # ParamÉ¨tres
”‚   ”œ”€”€ App.js
”‚   ”œ”€”€ index.js
”‚   ”””€”€ index.css
”””€”€ package.json
```

## ðŸš€ Installation

```bash
cd frontend
npm install
npm start
```

L'application sera disponible sur `http://localhost:3000`

## ðŸ“‹ FonctionnalitÉ©s

### œ… Authentification
- Inscription (prÉ©nom, nom, email, mot de passe)
- Connexion
- DÉ©connexion
- Protection des routes

### œ… Dashboard
- Vue d'ensemble des cours
- Statistiques (jours restants, progression, etc.)
- Cartes professionnelles
- Graphiques et mÉ©triques

### œ… Mes Cours
- Liste des cours en cours
- DÉ©tails de chaque module
- Progression jour par jour
- AccÉ¨s aux exercices et quiz

### œ… Types de Cours
- Suggestions de cours
- Descriptions dÉ©taillÉ©es
- CatÉ©gories
- PossibilitÉ© de s'inscrire

### œ… ParamÉ¨tres
- Profil utilisateur
- PrÉ©fÉ©rences
- SÉ©curitÉ©

## ðŸŽ¨ Design

- **Sidebar gauche** : Navigation principale
- **Header** : Informations utilisateur
- **Contenu** : Pages dynamiques
- **Responsive** : AdaptÉ© mobile/tablette/desktop
- **ThÉ¨me** : Professionnel et moderne

## ðŸ”— Connexion au Backend

Le frontend se connecte automatiquement au backend sur `http://localhost:3000/api`

Assurez-vous que le backend est dÉ©marrÉ© avant de lancer le frontend.

## ðŸ“¦ DÉ©pendances

- **React** : Framework UI
- **React Router** : Navigation
- **Axios** : RequÉªtes HTTP
- **Lucide React** : IcÉ´nes modernes

## ðŸŽ¯ Prochaines É©tapes

1. Installer les dÉ©pendances : `npm install`
2. DÉ©marrer le frontend : `npm start`
3. CrÉ©er un compte
4. Choisir une formation
5. AccÉ©der au dashboard

Le frontend est prÉªt et connectÉ© au backend !

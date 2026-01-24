# 🚀 Guide de Démarrage Rapide - Système Intelli B2B

Guide complet pour démarrer l'ensemble du système Intelli en 10 minutes.

---

## 📋 Prérequis

- Node.js (v16 ou supérieur)
- npm ou yarn
- Compte Supabase configuré
- Clé API Google Gemini

---

## ⚡ Installation en 5 Étapes

### 1️⃣ Configuration Backend

```bash
# Aller dans le dossier backend
cd backend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
# Copier .env.example vers .env et remplir les valeurs
cp .env.example .env

# Éditer .env avec vos clés
# SUPABASE_URL=...
# SUPABASE_KEY=...
# GEMINI_API_KEY=...
# JWT_SECRET=...
```

### 2️⃣ Initialiser la Base de Données

```bash
# Dans Supabase SQL Editor, exécuter dans l'ordre :
# 1. supabase_schema.sql
# 2. migration_auth.sql
# 3. migration_b2b_system.sql
# 4. certificates_schema.sql
# 5. evaluation_results_schema.sql
# 6. daily_featured_courses_schema.sql
```

### 3️⃣ Créer le Super Admin

```bash
# Dans le dossier backend
node create_super_admin.js

# Identifiants créés :
# Email: admin@intelli.com
# Password: admin123
```

### 4️⃣ Démarrer le Backend

```bash
# Dans le dossier backend
npm start

# Backend démarré sur http://localhost:3000
```

### 5️⃣ Démarrer les Frontends

#### Frontend Principal (Étudiants + Entreprises)
```bash
# Dans un nouveau terminal
cd frontend
npm install
npm start

# Frontend démarré sur http://localhost:3001
```

#### Frontend Creator (Super Admin)
```bash
# Dans un nouveau terminal
cd frontend-creator
npm install
npm start

# Frontend creator démarré sur http://localhost:3002
```

---

## 🎯 Accès aux Applications

### 🎓 Frontend Étudiant
- **URL** : http://localhost:3001
- **Pages** :
  - `/register` - Inscription avec code d'accès
  - `/login` - Connexion
  - `/choose-course` - Choix du cours
  - `/dashboard` - Tableau de bord
  - `/my-courses` - Mes cours

### 🏢 Frontend Entreprise
- **URL** : http://localhost:3001/organization
- **Pages** :
  - `/organization/register` - Inscription entreprise
  - `/organization/login` - Connexion entreprise
  - `/organization/dashboard` - Dashboard avec code d'accès
  - `/organization/students` - Liste des étudiants
  - `/organization/profile` - Profil entreprise

### 👨‍💼 Frontend Creator (Super Admin)
- **URL** : http://localhost:3002
- **Identifiants** : admin@intelli.com / admin123
- **Pages** :
  - `/` - Dashboard avec statistiques
  - `/organizations` - Liste des entreprises
  - `/notifications` - Demandes en attente
  - `/revenue` - Analyse des revenus

---

## 🔄 Flux de Test Complet

### Étape 1 : Inscription Entreprise
1. Aller sur http://localhost:3001/organization/register
2. Remplir le formulaire :
   - Nom : "Test Company"
   - Email : "test@company.com"
   - Mot de passe : "test123"
   - Téléphone : "+228 91596788"
   - Adresse : "123 Test Street"
   - SIRET : "12345678901234"
3. Cliquer sur "S'inscrire"
4. Voir le message : "En attente d'approbation"

### Étape 2 : Approuver l'Entreprise
1. Aller sur http://localhost:3002/login
2. Se connecter avec admin@intelli.com / admin123
3. Voir la notification "Nouvelle demande : Test Company"
4. Cliquer sur "Approuver" (bouton vert)
5. Voir le message "Entreprise approuvée avec succès !"

### Étape 3 : Connexion Entreprise
1. Aller sur http://localhost:3001/organization/login
2. Se connecter avec test@company.com / test123
3. Voir le dashboard avec le code d'accès (ex: A7K9-M2P5-X8Q3)
4. Cliquer sur "Copier" pour copier le code

### Étape 4 : Inscription Étudiant
1. Aller sur http://localhost:3001/register
2. Coller le code dans le champ "Code d'accès"
3. Cliquer sur "Valider"
4. Voir le message "Code valide ! Vous allez rejoindre Test Company"
5. Remplir le formulaire :
   - Prénom : "John"
   - Nom : "Doe"
   - Email : "john@example.com"
   - Mot de passe : "john123"
6. Cliquer sur "S'inscrire"
7. Redirection vers /choose-course

### Étape 5 : Vérification
1. Retourner sur http://localhost:3001/organization/students
2. Voir John Doe dans la liste des étudiants
3. Retourner sur http://localhost:3002
4. Voir les statistiques mises à jour :
   - 1 entreprise active
   - 1 étudiant inscrit
   - 100€ de revenus mensuels

---

## 🛠️ Commandes Utiles

### Backend
```bash
# Démarrer le serveur
npm start

# Démarrer le worker (génération modules)
npm run worker

# Créer un super admin
node create_super_admin.js

# Tester l'API
# Utiliser les fichiers .http dans VSCode avec l'extension REST Client
```

### Frontend Principal
```bash
# Démarrer en développement
npm start

# Build de production
npm run build

# Lancer les tests
npm test
```

### Frontend Creator
```bash
# Démarrer en développement
npm start

# Build de production
npm run build
```

---

## 🐛 Dépannage

### Backend ne démarre pas
```bash
# Vérifier les variables d'environnement
cat backend/.env

# Vérifier que Supabase est accessible
# Vérifier que la clé Gemini est valide
```

### Frontend ne se connecte pas au backend
```bash
# Vérifier que le backend est démarré
curl http://localhost:3000/api/health

# Vérifier le proxy dans package.json
# "proxy": "http://localhost:3000"
```

### Erreur "Code invalide"
```bash
# Vérifier que l'entreprise est approuvée (status = 'active')
# Vérifier que le code existe dans la table organizations
```

### Token invalide
```bash
# Vider le localStorage dans la console du navigateur
localStorage.clear()

# Se reconnecter
```

---

## 📊 Ports Utilisés

| Application | Port | URL |
|------------|------|-----|
| Backend | 3000 | http://localhost:3000 |
| Frontend Principal | 3001 | http://localhost:3001 |
| Frontend Creator | 3002 | http://localhost:3002 |

---

## 📚 Documentation Complète

- **Backend** : `backend/README.md`
- **Frontend** : `frontend/README.md`
- **Frontend Creator** : `frontend-creator/README.md`
- **Système B2B** : `backend/B2B_SETUP_GUIDE.md`
- **Résumé Complet** : `SYSTEM_COMPLETE_SUMMARY.md`

---

## ✅ Checklist de Vérification

- [ ] Backend démarré (port 3000)
- [ ] Frontend principal démarré (port 3001)
- [ ] Frontend creator démarré (port 3002)
- [ ] Super admin créé
- [ ] Migration SQL exécutée
- [ ] Entreprise test créée
- [ ] Entreprise approuvée
- [ ] Étudiant test inscrit
- [ ] Code d'accès fonctionne
- [ ] Statistiques affichées

---

## 🎉 Félicitations !

Votre système Intelli B2B est maintenant opérationnel !

### Prochaines Étapes
1. Personnaliser les styles et couleurs
2. Configurer l'envoi d'emails
3. Intégrer Stripe pour les paiements
4. Déployer en production

---

**Temps d'installation** : ~10 minutes  
**Difficulté** : Facile  
**Support** : Consulter la documentation complète

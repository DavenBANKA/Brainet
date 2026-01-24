# 🚀 Installation Rapide - Frontend Creator

Guide d'installation en 5 minutes pour le dashboard super admin Intelli.

---

## ⚡ Installation Express

### 1. Installer les dépendances
```bash
cd frontend-creator
npm install
```

### 2. Vérifier la configuration
Le fichier `.env` est déjà configuré :
```env
REACT_APP_API_URL=http://localhost:3000/api
PORT=3002
```

### 3. Démarrer l'application
```bash
npm start
```

L'application sera accessible sur **http://localhost:3002**

---

## 🔐 Première Connexion

### Créer le Super Admin (si pas encore fait)

Dans le terminal backend :
```bash
cd backend
node create_super_admin.js
```

### Identifiants par défaut
- **Email** : `admin@intelli.com`
- **Mot de passe** : `admin123`

### Se connecter
1. Aller sur http://localhost:3002/login
2. Entrer les identifiants
3. Cliquer sur "Se connecter"

---

## ✅ Vérification

### Backend doit être démarré
```bash
cd backend
npm start
# Port: 3000
```

### Frontend principal (optionnel)
```bash
cd frontend
npm start
# Port: 3001
```

### Frontend creator
```bash
cd frontend-creator
npm start
# Port: 3002
```

---

## 🎯 Utilisation Rapide

### Approuver une entreprise
1. Dashboard → Section "Demandes en attente"
2. Cliquer sur "Approuver" (bouton vert)
3. L'entreprise peut maintenant se connecter

### Voir les statistiques
- Dashboard → Cartes de stats
- Revenus → Analyse détaillée

### Gérer les entreprises
- Entreprises → Liste complète
- Filtres : Toutes / Actives / En attente
- Recherche par nom ou email

---

## 🐛 Problèmes Courants

### Port 3002 déjà utilisé
```bash
# Changer le port dans .env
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
# Ou vider le localStorage dans la console du navigateur
localStorage.clear()
```

---

## 📚 Documentation Complète

Pour plus de détails, consulter `README.md`

---

**Temps d'installation** : ~5 minutes  
**Prérequis** : Node.js, Backend démarré  
**Port** : 3002

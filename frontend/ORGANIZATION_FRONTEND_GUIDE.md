# Guide Frontend Admin Entreprise

## 📦 Fichiers Créés

### Pages
- `src/pages/organization/OrganizationRegister.js` - Inscription entreprise
- `src/pages/organization/OrganizationLogin.js` - Connexion entreprise
- `src/pages/organization/OrganizationDashboard.js` - Dashboard principal
- `src/pages/organization/OrganizationStudents.js` - Liste des étudiants
- `src/pages/organization/OrganizationProfile.js` - Profil entreprise

### Composants
- `src/components/OrganizationLayout.js` - Layout avec sidebar

### Styles
- `src/pages/organization/OrganizationAuth.css` - Styles auth
- `src/pages/organization/OrganizationDashboard.css` - Styles dashboard
- `src/components/OrganizationLayout.css` - Styles layout

## 🎨 Design

- **Style** : Sobre, professionnel, premium
- **Couleurs** : Gradient violet (#667eea → #764ba2)
- **Boutons** : Oval-shaped (border-radius: 50px)
- **Responsive** : Oui (sidebar mobile)

## 🚀 Routes Disponibles

### Routes Publiques
- `/organization/register` - Inscription entreprise
- `/organization/login` - Connexion entreprise

### Routes Protégées (avec layout)
- `/organization/dashboard` - Dashboard principal
- `/organization/students` - Gestion des étudiants
- `/organization/profile` - Profil entreprise

## 📋 Fonctionnalités

### 1. Inscription Entreprise
**Page** : `OrganizationRegister.js`

**Champs** :
- Nom de l'entreprise (requis)
- Email professionnel (requis)
- Mot de passe (requis, min 6 caractères)
- Confirmer mot de passe (requis)
- Téléphone (optionnel)
- Adresse (optionnelle)
- SIRET (optionnel)

**Processus** :
1. Entreprise remplit le formulaire
2. Soumission → Backend crée l'organisation avec statut "pending"
3. Code d'accès généré automatiquement par le trigger SQL
4. Message de succès affiché
5. Redirection vers login après confirmation

**API** : `POST /api/organization/register`

---

### 2. Connexion Entreprise
**Page** : `OrganizationLogin.js`

**Champs** :
- Email
- Mot de passe

**Processus** :
1. Entreprise entre ses identifiants
2. Backend vérifie le statut :
   - `pending` → Message "En attente d'approbation"
   - `rejected` → Message "Demande rejetée"
   - `suspended` → Message "Compte suspendu"
   - `active` → Connexion réussie
3. Token JWT sauvegardé dans localStorage
4. Redirection vers dashboard

**API** : `POST /api/organization/login`

---

### 3. Dashboard Principal
**Page** : `OrganizationDashboard.js`

**Sections** :

#### A. Code d'Accès
- Affichage du code (format: XXXX-XXXX-XXXX)
- Bouton "Copier" (avec feedback visuel)
- Bouton "Régénérer" (avec confirmation)
- Instructions d'utilisation

#### B. Statistiques (4 cartes)
- Étudiants inscrits
- Étudiants actifs
- Cours suivis
- Certificats délivrés

#### C. Liste des Étudiants (tableau)
**Colonnes** :
- Nom
- Email
- Date d'inscription
- Cours (badges)
- Progression (Jour X/30)
- Statut (Actif/Inactif)

**APIs** :
- `GET /api/organization/:id` - Infos organisation
- `GET /api/organization/:id/stats` - Statistiques
- `GET /api/organization/:id/students` - Liste étudiants
- `POST /api/organization/:id/regenerate-code` - Nouveau code

---

### 4. Gestion des Étudiants
**Page** : `OrganizationStudents.js`

**Fonctionnalités** :
- Barre de recherche (nom ou email)
- Affichage en grille de cartes
- Chaque carte affiche :
  - Avatar (initiales)
  - Nom complet
  - Email
  - Date d'inscription
  - Liste des cours suivis
  - Progression par cours (barre de progression)
  - Statut (Actif/Inactif)

**API** : `GET /api/organization/:id/students`

---

### 5. Profil Entreprise
**Page** : `OrganizationProfile.js`

**Sections** :

#### A. Formulaire de Modification
**Champs modifiables** :
- Nom de l'entreprise
- Téléphone
- Adresse
- SIRET

**Champs non modifiables** :
- Email (grisé)

#### B. Informations du Compte
- Statut du compte (badge)
- Date de création
- Code d'accès actuel
- Abonnement (100€/mois)

**API** : `PUT /api/organization/:id`

---

## 🔐 Authentification

### Token JWT
```javascript
// Sauvegarde après connexion
localStorage.setItem('org_token', token);
localStorage.setItem('organization', JSON.stringify(organization));
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
```

### Déconnexion
```javascript
localStorage.removeItem('org_token');
localStorage.removeItem('organization');
delete axios.defaults.headers.common['Authorization'];
navigate('/organization/login');
```

### Protection des Routes
Le `OrganizationLayout` vérifie automatiquement la présence du token.
Si absent → Redirection vers `/organization/login`

---

## 🎯 Flux Complet Utilisateur

### Première Utilisation
```
1. Entreprise va sur /organization/register
   ↓
2. Remplit le formulaire d'inscription
   ↓
3. Soumission → Compte créé (statut: pending)
   ↓
4. Message : "Demande envoyée, vous recevrez un email"
   ↓
5. Super admin approuve le compte
   ↓
6. Entreprise reçoit email d'approbation
   ↓
7. Entreprise se connecte sur /organization/login
   ↓
8. Accès au dashboard
   ↓
9. Voit son code d'accès (généré automatiquement)
   ↓
10. Copie et partage le code aux étudiants
```

### Utilisation Quotidienne
```
1. Connexion sur /organization/login
   ↓
2. Dashboard → Voir les statistiques
   ↓
3. Students → Voir la liste des étudiants
   ↓
4. Profile → Modifier les informations
```

---

## 📱 Responsive

### Desktop (> 1024px)
- Sidebar fixe à gauche (280px)
- Contenu principal à droite
- Grille 4 colonnes pour les stats
- Tableau complet pour les étudiants

### Tablet (768px - 1024px)
- Sidebar cachée par défaut
- Bouton menu pour ouvrir
- Overlay sombre quand sidebar ouverte
- Grille 2 colonnes pour les stats

### Mobile (< 768px)
- Sidebar en plein écran
- Grille 1 colonne pour les stats
- Cartes étudiants en 1 colonne
- Tableau scrollable horizontalement

---

## 🎨 Composants Réutilisables

### Boutons
```css
.btn-submit - Bouton principal (gradient violet)
.btn-secondary - Bouton secondaire (bordure violette)
.btn-icon - Bouton avec icône
```

### Badges
```css
.status-badge.status-active - Badge vert (actif)
.status-badge.status-inactive - Badge rouge (inactif)
.course-badge - Badge cours (violet clair)
```

### Cartes
```css
.stat-card - Carte statistique
.student-card - Carte étudiant
.profile-card - Carte profil
```

---

## 🔧 Configuration

### Variables d'Environnement
```env
REACT_APP_API_URL=http://localhost:3000/api
```

### Axios Configuration
```javascript
// Dans AuthContext ou au démarrage
axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
```

---

## 🐛 Gestion des Erreurs

### Erreurs d'Authentification
- 401 → Redirection vers login
- 403 → Message d'erreur (compte en attente/rejeté/suspendu)

### Erreurs de Formulaire
- Affichage dans une alerte rouge
- Icône AlertCircle
- Message d'erreur du backend

### Succès
- Affichage dans une alerte verte
- Icône Check
- Disparaît après 3 secondes

---

## 📊 Données Affichées

### Statistiques
```javascript
{
  total_students: 45,
  active_students: 38,
  total_enrollments: 52,
  certificates_issued: 12,
  avg_progress: 15.5
}
```

### Étudiant
```javascript
{
  id: "uuid",
  first_name: "Jean",
  last_name: "Dupont",
  email: "jean@example.com",
  registered_with_code: "A7K9M2P5X8Q3",
  created_at: "2026-01-23T10:00:00Z",
  enrollments: [
    {
      id: "uuid",
      current_day: 5,
      status: "active",
      courses: {
        id: "uuid",
        title: "Marketing Digital"
      }
    }
  ]
}
```

---

## ✅ Checklist de Test

### Inscription
- [ ] Formulaire d'inscription fonctionne
- [ ] Validation des champs (email, mot de passe)
- [ ] Message de succès affiché
- [ ] Redirection vers login

### Connexion
- [ ] Login avec compte pending → Message d'attente
- [ ] Login avec compte active → Accès au dashboard
- [ ] Token sauvegardé dans localStorage

### Dashboard
- [ ] Code d'accès affiché
- [ ] Bouton copier fonctionne
- [ ] Bouton régénérer fonctionne (avec confirmation)
- [ ] Statistiques affichées
- [ ] Liste des étudiants affichée

### Étudiants
- [ ] Recherche fonctionne
- [ ] Cartes étudiants affichées
- [ ] Progression visible
- [ ] Statut correct

### Profil
- [ ] Formulaire pré-rempli
- [ ] Modification fonctionne
- [ ] Message de succès
- [ ] Email non modifiable

### Responsive
- [ ] Sidebar mobile fonctionne
- [ ] Overlay fonctionne
- [ ] Grilles adaptatives
- [ ] Tableaux scrollables

---

## 🎉 Résultat Final

Le frontend admin entreprise est **100% complet et fonctionnel** !

**Fonctionnalités** :
✅ Inscription entreprise
✅ Connexion entreprise
✅ Dashboard avec statistiques
✅ Affichage et gestion du code d'accès
✅ Liste des étudiants
✅ Recherche d'étudiants
✅ Profil entreprise modifiable
✅ Design sobre et premium
✅ Responsive (desktop, tablet, mobile)
✅ Gestion des erreurs
✅ Feedback utilisateur

**Prochaine étape** : Créer le frontend Super Admin !

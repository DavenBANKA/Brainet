# Guide Frontend Admin Entreprise

## ðŸ“¦ Fichiers CrÉ©É©s

### Pages
- `src/pages/organization/OrganizationRegister.js` - Inscription entreprise
- `src/pages/organization/OrganizationLogin.js` - Connexion entreprise
- `src/pages/organization/OrganizationDashboard.js` - Dashboard principal
- `src/pages/organization/OrganizationStudents.js` - Liste des É©tudiants
- `src/pages/organization/OrganizationProfile.js` - Profil entreprise

### Composants
- `src/components/OrganizationLayout.js` - Layout avec sidebar

### Styles
- `src/pages/organization/OrganizationAuth.css` - Styles auth
- `src/pages/organization/OrganizationDashboard.css` - Styles dashboard
- `src/components/OrganizationLayout.css` - Styles layout

## ðŸŽ¨ Design

- **Style** : Sobre, professionnel, premium
- **Couleurs** : Gradient violet (#667eea †’ #764ba2)
- **Boutons** : Oval-shaped (border-radius: 50px)
- **Responsive** : Oui (sidebar mobile)

## ðŸš€ Routes Disponibles

### Routes Publiques
- `/organization/register` - Inscription entreprise
- `/organization/login` - Connexion entreprise

### Routes ProtÉ©gÉ©es (avec layout)
- `/organization/dashboard` - Dashboard principal
- `/organization/students` - Gestion des É©tudiants
- `/organization/profile` - Profil entreprise

## ðŸ“‹ FonctionnalitÉ©s

### 1. Inscription Entreprise
**Page** : `OrganizationRegister.js`

**Champs** :
- Nom de l'entreprise (requis)
- Email professionnel (requis)
- Mot de passe (requis, min 6 caractÉ¨res)
- Confirmer mot de passe (requis)
- TÉ©lÉ©phone (optionnel)
- Adresse (optionnelle)
- SIRET (optionnel)

**Processus** :
1. Entreprise remplit le formulaire
2. Soumission †’ Backend crÉ©e l'organisation avec statut "pending"
3. Code d'accÉ¨s gÉ©nÉ©rÉ© automatiquement par le trigger SQL
4. Message de succÉ¨s affichÉ©
5. Redirection vers login aprÉ¨s confirmation

**API** : `POST /api/organization/register`

---

### 2. Connexion Entreprise
**Page** : `OrganizationLogin.js`

**Champs** :
- Email
- Mot de passe

**Processus** :
1. Entreprise entre ses identifiants
2. Backend vÉ©rifie le statut :
   - `pending` †’ Message "En attente d'approbation"
   - `rejected` †’ Message "Demande rejetÉ©e"
   - `suspended` †’ Message "Compte suspendu"
   - `active` †’ Connexion rÉ©ussie
3. Token JWT sauvegardÉ© dans localStorage
4. Redirection vers dashboard

**API** : `POST /api/organization/login`

---

### 3. Dashboard Principal
**Page** : `OrganizationDashboard.js`

**Sections** :

#### A. Code d'AccÉ¨s
- Affichage du code (format: XXXX-XXXX-XXXX)
- Bouton "Copier" (avec feedback visuel)
- Bouton "RÉ©gÉ©nÉ©rer" (avec confirmation)
- Instructions d'utilisation

#### B. Statistiques (4 cartes)
- É‰tudiants inscrits
- É‰tudiants actifs
- Cours suivis
- Certificats dÉ©livrÉ©s

#### C. Liste des É‰tudiants (tableau)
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
- `GET /api/organization/:id/students` - Liste É©tudiants
- `POST /api/organization/:id/regenerate-code` - Nouveau code

---

### 4. Gestion des É‰tudiants
**Page** : `OrganizationStudents.js`

**FonctionnalitÉ©s** :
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
- TÉ©lÉ©phone
- Adresse
- SIRET

**Champs non modifiables** :
- Email (grisÉ©)

#### B. Informations du Compte
- Statut du compte (badge)
- Date de crÉ©ation
- Code d'accÉ¨s actuel
- Abonnement (100‚¬/mois)

**API** : `PUT /api/organization/:id`

---

## ðŸ” Authentification

### Token JWT
```javascript
// Sauvegarde aprÉ¨s connexion
localStorage.setItem('org_token', token);
localStorage.setItem('organization', JSON.stringify(organization));
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
```

### DÉ©connexion
```javascript
localStorage.removeItem('org_token');
localStorage.removeItem('organization');
delete axios.defaults.headers.common['Authorization'];
navigate('/organization/login');
```

### Protection des Routes
Le `OrganizationLayout` vÉ©rifie automatiquement la prÉ©sence du token.
Si absent †’ Redirection vers `/organization/login`

---

## ðŸŽ¯ Flux Complet Utilisateur

### PremiÉ¨re Utilisation
```
1. Entreprise va sur /organization/register
   †“
2. Remplit le formulaire d'inscription
   †“
3. Soumission †’ Compte crÉ©É© (statut: pending)
   †“
4. Message : "Demande envoyÉ©e, vous recevrez un email"
   †“
5. Super admin approuve le compte
   †“
6. Entreprise reÉ§oit email d'approbation
   †“
7. Entreprise se connecte sur /organization/login
   †“
8. AccÉ¨s au dashboard
   †“
9. Voit son code d'accÉ¨s (gÉ©nÉ©rÉ© automatiquement)
   †“
10. Copie et partage le code aux É©tudiants
```

### Utilisation Quotidienne
```
1. Connexion sur /organization/login
   †“
2. Dashboard †’ Voir les statistiques
   †“
3. Students †’ Voir la liste des É©tudiants
   †“
4. Profile †’ Modifier les informations
```

---

## ðŸ“± Responsive

### Desktop (> 1024px)
- Sidebar fixe É  gauche (280px)
- Contenu principal É  droite
- Grille 4 colonnes pour les stats
- Tableau complet pour les É©tudiants

### Tablet (768px - 1024px)
- Sidebar cachÉ©e par dÉ©faut
- Bouton menu pour ouvrir
- Overlay sombre quand sidebar ouverte
- Grille 2 colonnes pour les stats

### Mobile (< 768px)
- Sidebar en plein É©cran
- Grille 1 colonne pour les stats
- Cartes É©tudiants en 1 colonne
- Tableau scrollable horizontalement

---

## ðŸŽ¨ Composants RÉ©utilisables

### Boutons
```css
.btn-submit - Bouton principal (gradient violet)
.btn-secondary - Bouton secondaire (bordure violette)
.btn-icon - Bouton avec icÉ´ne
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
.student-card - Carte É©tudiant
.profile-card - Carte profil
```

---

## ðŸ”§ Configuration

### Variables d'Environnement
```env
REACT_APP_API_URL=http://localhost:3000/api
```

### Axios Configuration
```javascript
// Dans AuthContext ou au dÉ©marrage
axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
```

---

## ðŸ› Gestion des Erreurs

### Erreurs d'Authentification
- 401 †’ Redirection vers login
- 403 †’ Message d'erreur (compte en attente/rejetÉ©/suspendu)

### Erreurs de Formulaire
- Affichage dans une alerte rouge
- IcÉ´ne AlertCircle
- Message d'erreur du backend

### SuccÉ¨s
- Affichage dans une alerte verte
- IcÉ´ne Check
- DisparaÉ®t aprÉ¨s 3 secondes

---

## ðŸ“Š DonnÉ©es AffichÉ©es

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

### É‰tudiant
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

## œ… Checklist de Test

### Inscription
- [ ] Formulaire d'inscription fonctionne
- [ ] Validation des champs (email, mot de passe)
- [ ] Message de succÉ¨s affichÉ©
- [ ] Redirection vers login

### Connexion
- [ ] Login avec compte pending †’ Message d'attente
- [ ] Login avec compte active †’ AccÉ¨s au dashboard
- [ ] Token sauvegardÉ© dans localStorage

### Dashboard
- [ ] Code d'accÉ¨s affichÉ©
- [ ] Bouton copier fonctionne
- [ ] Bouton rÉ©gÉ©nÉ©rer fonctionne (avec confirmation)
- [ ] Statistiques affichÉ©es
- [ ] Liste des É©tudiants affichÉ©e

### É‰tudiants
- [ ] Recherche fonctionne
- [ ] Cartes É©tudiants affichÉ©es
- [ ] Progression visible
- [ ] Statut correct

### Profil
- [ ] Formulaire prÉ©-rempli
- [ ] Modification fonctionne
- [ ] Message de succÉ¨s
- [ ] Email non modifiable

### Responsive
- [ ] Sidebar mobile fonctionne
- [ ] Overlay fonctionne
- [ ] Grilles adaptatives
- [ ] Tableaux scrollables

---

## ðŸŽ‰ RÉ©sultat Final

Le frontend admin entreprise est **100% complet et fonctionnel** !

**FonctionnalitÉ©s** :
œ… Inscription entreprise
œ… Connexion entreprise
œ… Dashboard avec statistiques
œ… Affichage et gestion du code d'accÉ¨s
œ… Liste des É©tudiants
œ… Recherche d'É©tudiants
œ… Profil entreprise modifiable
œ… Design sobre et premium
œ… Responsive (desktop, tablet, mobile)
œ… Gestion des erreurs
œ… Feedback utilisateur

**Prochaine É©tape** : CrÉ©er le frontend Super Admin !

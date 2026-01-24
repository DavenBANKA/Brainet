# Guide de Configuration du Système B2B Intelli

## 🎯 Vue d'Ensemble

Ce guide explique comment configurer et utiliser le système B2B d'Intelli.

## 📋 Prérequis

- Node.js installé
- Supabase configuré
- Backend démarré (`npm start`)

## 🚀 Étape 1 : Exécuter la Migration SQL

1. Ouvrez Supabase SQL Editor
2. Copiez le contenu de `migration_b2b_system.sql`
3. Exécutez le script
4. Vérifiez que toutes les tables sont créées :
   - `super_admins`
   - `organizations`
   - `admin_notifications`
   - `payments`
   - Colonnes ajoutées à `students` : `organization_id`, `registered_with_code`

## 🔐 Étape 2 : Créer le Premier Super Admin

```bash
cd backend
node create_super_admin.js
```

Cela créera un super admin avec :
- **Email** : `admin@intelli.com`
- **Mot de passe** : `admin123`

⚠️ **IMPORTANT** : Changez ce mot de passe en production !

## 🧪 Étape 3 : Tester le Système

Utilisez le fichier `test_b2b_system.http` pour tester toutes les fonctionnalités.

### Test Rapide

1. **Inscription Entreprise**
```http
POST http://localhost:3000/api/organization/register
Content-Type: application/json

{
  "name": "École Test",
  "email": "test@example.com",
  "password": "password123",
  "phone": "+228 91596788"
}
```

2. **Connexion Super Admin**
```http
POST http://localhost:3000/api/admin/login
Content-Type: application/json

{
  "email": "admin@intelli.com",
  "password": "admin123"
}
```

3. **Voir les Notifications**
```http
GET http://localhost:3000/api/admin/notifications
Authorization: Bearer {adminToken}
```

4. **Approuver l'Entreprise**
```http
PUT http://localhost:3000/api/admin/organizations/{orgId}/approve
Authorization: Bearer {adminToken}
Content-Type: application/json

{
  "adminId": "{adminId}"
}
```

5. **Connexion Entreprise**
```http
POST http://localhost:3000/api/organization/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "password123"
}
```

6. **Récupérer le Code d'Accès**
```http
GET http://localhost:3000/api/organization/{orgId}
Authorization: Bearer {orgToken}
```

7. **Inscription Étudiant avec Code**
```http
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "firstName": "Jean",
  "lastName": "Dupont",
  "email": "etudiant@example.com",
  "password": "password123",
  "accessCode": "XXXX-XXXX-XXXX"
}
```

## 📊 Architecture des Endpoints

### Super Admin (`/api/admin`)
- `POST /login` - Connexion
- `GET /organizations` - Liste des entreprises
- `GET /organizations?status=pending` - Entreprises en attente
- `PUT /organizations/:id/approve` - Approuver
- `PUT /organizations/:id/reject` - Rejeter
- `PUT /organizations/:id/suspend` - Suspendre
- `PUT /organizations/:id/reactivate` - Réactiver
- `GET /notifications` - Notifications non lues
- `PUT /notifications/:id/read` - Marquer comme lu
- `GET /stats` - Statistiques globales
- `GET /revenue/monthly` - Revenus mensuels

### Organisation (`/api/organization`)
- `POST /register` - Inscription
- `POST /login` - Connexion
- `GET /:id` - Informations
- `GET /:id/students` - Liste des étudiants
- `GET /:id/stats` - Statistiques
- `POST /:id/regenerate-code` - Nouveau code
- `PUT /:id` - Mettre à jour le profil

### Étudiant (`/api/auth`)
- `POST /validate-code` - Valider un code
- `POST /register` - Inscription (avec code)
- `POST /login` - Connexion
- `POST /choose-course` - Choisir un cours

## 🔄 Flux Complet

```
1. ENTREPRISE s'inscrit
   ↓
2. Notification envoyée au CRÉATEUR
   ↓
3. CRÉATEUR approuve l'entreprise
   ↓
4. ENTREPRISE reçoit email d'approbation
   ↓
5. ENTREPRISE se connecte
   ↓
6. ENTREPRISE récupère son code d'accès (auto-généré)
   ↓
7. ENTREPRISE partage le code à ses étudiants
   ↓
8. ÉTUDIANT valide le code
   ↓
9. ÉTUDIANT s'inscrit avec le code
   ↓
10. ÉTUDIANT est automatiquement lié à l'entreprise
   ↓
11. ENTREPRISE voit l'étudiant dans sa liste
```

## 🎫 Format du Code d'Accès

- **Format** : `XXXX-XXXX-XXXX` (12 caractères)
- **Exemple** : `A7K9-M2P5-X8Q3`
- **Caractères** : Lettres majuscules et chiffres (sans O, 0, I, 1)
- **Génération** : Automatique lors de la création de l'organisation
- **Unicité** : Garanti par trigger PostgreSQL

## 📈 Statistiques Disponibles

### Pour le Super Admin
- Nombre total d'entreprises
- Entreprises actives/en attente/suspendues
- Nombre total d'étudiants
- Revenus du mois
- Revenus totaux
- Graphique des revenus par mois

### Pour l'Entreprise
- Nombre d'étudiants inscrits
- Étudiants actifs
- Cours suivis
- Certificats délivrés
- Progression moyenne

## 🔐 Sécurité

### Tokens JWT
Chaque type d'utilisateur a un rôle dans son token :
- `role: 'super_admin'` - Super administrateur
- `role: 'organization'` - Entreprise
- `role: 'student'` - Étudiant

### Middlewares de Protection
```javascript
// Protéger une route pour super admin uniquement
router.get('/admin-only', authenticateToken, requireSuperAdmin, handler);

// Protéger une route pour organisation uniquement
router.get('/org-only', authenticateToken, requireOrganization, handler);

// Protéger une route pour étudiant uniquement
router.get('/student-only', authenticateToken, requireStudent, handler);
```

## 💰 Facturation (À Implémenter)

Le système est prêt pour l'intégration Stripe :
- Table `payments` créée
- Champs `subscription_status` dans `organizations`
- Endpoints de statistiques prêts

### Prochaines Étapes
1. Intégrer Stripe
2. Créer les webhooks Stripe
3. Gérer les abonnements mensuels (100€/mois)
4. Envoyer les factures par email
5. Gérer les impayés (suspension automatique)

## 📧 Emails (À Implémenter)

Emails à envoyer :
- ✉️ Entreprise approuvée
- ✉️ Entreprise rejetée
- ✉️ Nouvel étudiant inscrit
- ✉️ Rappel de paiement
- ✉️ Paiement reçu

## 🐛 Dépannage

### Erreur : "Table organizations does not exist"
→ Exécutez la migration SQL

### Erreur : "Super admin not found"
→ Exécutez `node create_super_admin.js`

### Erreur : "Code d'accès invalide"
→ Vérifiez que l'entreprise est approuvée (status = 'active')

### Erreur : "Token invalide"
→ Reconnectez-vous pour obtenir un nouveau token

## 📝 Notes Importantes

1. **Migration SQL** : Doit être exécutée AVANT de démarrer le backend
2. **Super Admin** : Créez-le avec le script `create_super_admin.js`
3. **Codes d'Accès** : Générés automatiquement, pas besoin de les créer manuellement
4. **Étudiants** : DOIVENT avoir un code d'accès valide pour s'inscrire
5. **Organisations** : DOIVENT être approuvées pour que leurs codes fonctionnent

## 🎉 C'est Prêt !

Le système B2B est maintenant opérationnel. Vous pouvez :
- ✅ Créer des entreprises
- ✅ Approuver/Rejeter des entreprises
- ✅ Générer des codes d'accès
- ✅ Inscrire des étudiants avec codes
- ✅ Voir les statistiques
- ✅ Gérer les organisations

Prochaine étape : Créer les frontends (Dashboard Créateur et Dashboard Entreprise) !

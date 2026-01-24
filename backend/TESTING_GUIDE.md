# 🧪 Guide de Test du Backend Intelli

Ce guide explique comment tester l'ensemble du backend Intelli, incluant le système B2B2C complet.

---

## 📋 Prérequis

### 1. Backend démarré
```bash
cd backend
npm start
# Serveur sur http://localhost:3000
```

### 2. Super Admin créé
```bash
cd backend
node create_super_admin.js
# Email: admin@intelli.com
# Password: admin123
```

### 3. Base de données configurée
- Migration SQL exécutée (`migration_b2b_system.sql`)
- Supabase accessible
- Tables créées

---

## 🎯 Méthodes de Test

### Méthode 1 : Tests Manuels (REST Client)

#### Installation
1. Installer l'extension **REST Client** dans VSCode
2. Ouvrir le fichier `test_complete_backend.http`

#### Utilisation
1. Ouvrir `backend/test_complete_backend.http`
2. Cliquer sur "Send Request" au-dessus de chaque requête
3. Copier les tokens et IDs au fur et à mesure
4. Remplacer les variables `{{}}` par les vraies valeurs

#### Avantages
- ✅ Contrôle total sur chaque requête
- ✅ Voir les réponses détaillées
- ✅ Tester des cas spécifiques
- ✅ Déboguer facilement

---

### Méthode 2 : Tests Automatisés (Script Node.js)

#### Installation
```bash
cd backend
npm install axios
```

#### Utilisation
```bash
cd backend
node test_backend_automated.js
```

#### Avantages
- ✅ Teste tout automatiquement
- ✅ Résultats colorés et clairs
- ✅ Rapide (2-3 minutes)
- ✅ Détecte les erreurs automatiquement

#### Sortie Attendue
```
============================================================
🚀 DÉMARRAGE DES TESTS DU BACKEND INTELLI
============================================================

------------------------------------------------------------
1️⃣  TESTS SUPER ADMIN
------------------------------------------------------------
🧪 Test: Connexion super admin...
✅ Connexion super admin réussie
ℹ️  Token: eyJhbGciOiJIUzI1NiIs...
🧪 Test: Récupération des statistiques globales...
✅ Statistiques récupérées
ℹ️  Entreprises actives: 0
ℹ️  Entreprises en attente: 0
ℹ️  Étudiants: 0

------------------------------------------------------------
2️⃣  TESTS ORGANISATION
------------------------------------------------------------
🧪 Test: Inscription d'une nouvelle organisation...
✅ Organisation inscrite avec succès
ℹ️  ID: 123e4567-e89b-12d3-a456-426614174000
ℹ️  Statut: pending
🧪 Test: Tentative de connexion (devrait échouer - pending)...
✅ Connexion refusée comme prévu (statut pending)
🧪 Test: Approbation de l'organisation par le super admin...
✅ Organisation approuvée
🧪 Test: Connexion de l'organisation (après approbation)...
✅ Connexion organisation réussie
ℹ️  Code d'accès: A7K9-M2P5-X8Q3

[... suite des tests ...]

============================================================
📊 RÉSUMÉ DES TESTS
============================================================
✅ Super Admin: Connexion, stats, approbation
✅ Organisation: Inscription, approbation, connexion, code
✅ Code d'accès: Validation, génération automatique
✅ Étudiant: Inscription avec code, connexion, cours
✅ Cours: Choix, génération module, progression
✅ Sécurité: Tokens, rôles, accès protégés
============================================================

🎉 TOUS LES TESTS SONT TERMINÉS !
```

---

## 📝 Tests Couverts

### 1. Super Admin (6 tests)
- ✅ Connexion avec email/password
- ✅ Récupération des statistiques globales
- ✅ Liste de toutes les organisations
- ✅ Filtrage par statut (active, pending)
- ✅ Notifications non lues
- ✅ Revenus mensuels

### 2. Organisation (8 tests)
- ✅ Inscription (statut pending)
- ✅ Connexion refusée avant approbation
- ✅ Approbation par super admin
- ✅ Connexion après approbation
- ✅ Récupération des infos
- ✅ Récupération des étudiants
- ✅ Mise à jour du profil
- ✅ Régénération du code d'accès

### 3. Code d'Accès (3 tests)
- ✅ Validation d'un code valide
- ✅ Rejet d'un code invalide
- ✅ Génération automatique à l'inscription

### 4. Étudiant (7 tests)
- ✅ Inscription avec code valide
- ✅ Inscription refusée sans code
- ✅ Connexion avec email/password
- ✅ Récupération des cours disponibles
- ✅ Choix d'un cours (génération module jour 1)
- ✅ Récupération des cours inscrits
- ✅ Progression automatique

### 5. Cours et Modules (5 tests)
- ✅ Liste des cours disponibles
- ✅ Génération du module jour 1 (15-25s)
- ✅ Récupération des modules
- ✅ Accès aux modules débloqués
- ✅ Soumission de quiz

### 6. Sécurité (5 tests)
- ✅ Accès refusé sans token
- ✅ Accès refusé avec token invalide
- ✅ Étudiant ne peut pas accéder aux routes admin
- ✅ Organisation ne peut pas accéder aux routes admin
- ✅ Étudiant ne peut pas accéder aux routes organisation

### 7. Intégration (3 tests)
- ✅ Organisation voit ses étudiants
- ✅ Stats organisation mises à jour
- ✅ Stats globales mises à jour

---

## 🔍 Tests Détaillés par Endpoint

### Super Admin

#### POST /api/admin/login
```json
{
  "email": "admin@intelli.com",
  "password": "admin123"
}
```
**Réponse attendue** : 200 OK avec token et infos admin

#### GET /api/admin/stats
**Headers** : `Authorization: Bearer {adminToken}`  
**Réponse attendue** : 200 OK avec statistiques globales

#### GET /api/admin/organizations
**Headers** : `Authorization: Bearer {adminToken}`  
**Réponse attendue** : 200 OK avec liste des organisations

#### PUT /api/admin/organizations/:id/approve
**Headers** : `Authorization: Bearer {adminToken}`  
**Body** : `{ "adminId": "..." }`  
**Réponse attendue** : 200 OK, statut changé à "active"

---

### Organisation

#### POST /api/organization/register
```json
{
  "name": "Test Company",
  "email": "test@company.com",
  "password": "test123",
  "phone": "+228 91596788",
  "address": "123 Test Street",
  "siret": "12345678901234"
}
```
**Réponse attendue** : 201 Created avec infos organisation (statut: pending)

#### POST /api/organization/login
```json
{
  "email": "test@company.com",
  "password": "test123"
}
```
**Réponse attendue** :
- 403 Forbidden si statut = pending
- 200 OK avec token si statut = active

#### GET /api/organization/:id/students
**Headers** : `Authorization: Bearer {orgToken}`  
**Réponse attendue** : 200 OK avec liste des étudiants

---

### Code d'Accès

#### POST /api/auth/validate-code
```json
{
  "accessCode": "A7K9-M2P5-X8Q3"
}
```
**Réponse attendue** :
- 200 OK avec infos organisation si code valide
- 404 Not Found si code invalide

---

### Étudiant

#### POST /api/auth/register
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "john123",
  "accessCode": "A7K9-M2P5-X8Q3"
}
```
**Réponse attendue** :
- 201 Created avec token si code valide
- 400 Bad Request si code manquant
- 404 Not Found si code invalide

#### POST /api/onboarding/choose-course
**Headers** : `Authorization: Bearer {studentToken}`
```json
{
  "subject": "JavaScript",
  "level": "débutant"
}
```
**Réponse attendue** : 201 Created avec cours et inscription (15-25s)

---

## ⏱️ Temps d'Exécution

| Test | Temps |
|------|-------|
| Connexion super admin | ~200ms |
| Inscription organisation | ~300ms |
| Approbation organisation | ~200ms |
| Validation code | ~100ms |
| Inscription étudiant | ~300ms |
| **Choix de cours** | **15-25 secondes** ⚠️ |
| Autres requêtes | ~100-300ms |

**Total** : ~2-3 minutes pour tous les tests

---

## 🐛 Dépannage

### Erreur : "Cannot connect to server"
```bash
# Vérifier que le backend est démarré
cd backend
npm start
```

### Erreur : "Super admin not found"
```bash
# Créer le super admin
cd backend
node create_super_admin.js
```

### Erreur : "Table does not exist"
```bash
# Exécuter les migrations SQL dans Supabase
# 1. migration_b2b_system.sql
# 2. Vérifier que les tables existent
```

### Erreur : "Token expired"
```bash
# Relancer les tests depuis le début
# Les tokens JWT expirent après 30 jours
```

### Timeout lors de la génération du cours
```bash
# C'est normal, la génération prend 15-25 secondes
# Augmenter le timeout dans le script si nécessaire
```

---

## 📊 Résultats Attendus

### ✅ Tous les tests passent
- Super admin peut se connecter et gérer
- Organisation peut s'inscrire et être approuvée
- Code d'accès est généré automatiquement
- Étudiant peut s'inscrire avec code
- Cours est généré avec contenu détaillé
- Sécurité fonctionne (tokens, rôles)

### ❌ Si des tests échouent
1. Vérifier les logs du backend
2. Vérifier la base de données
3. Vérifier les variables d'environnement
4. Consulter la documentation

---

## 📚 Fichiers de Test

| Fichier | Description | Usage |
|---------|-------------|-------|
| `test_complete_backend.http` | Tests manuels REST Client | VSCode + REST Client |
| `test_backend_automated.js` | Tests automatisés Node.js | `node test_backend_automated.js` |
| `test_b2b_system.http` | Tests spécifiques B2B | VSCode + REST Client |
| `test_auth.http` | Tests authentification | VSCode + REST Client |
| `test_onboarding.http` | Tests onboarding | VSCode + REST Client |

---

## 🎯 Checklist de Test

Avant de déployer en production :

- [ ] Tous les tests automatisés passent
- [ ] Super admin peut se connecter
- [ ] Organisation peut s'inscrire
- [ ] Organisation peut être approuvée
- [ ] Code d'accès est généré
- [ ] Étudiant peut s'inscrire avec code
- [ ] Étudiant ne peut pas s'inscrire sans code
- [ ] Cours est généré correctement
- [ ] Module jour 1 contient du contenu détaillé
- [ ] Sécurité fonctionne (pas d'accès croisé)
- [ ] Stats sont mises à jour correctement
- [ ] Revenus sont calculés correctement

---

## 📞 Support

En cas de problème :
1. Consulter les logs du backend
2. Vérifier `backend/README.md`
3. Consulter `backend/B2B_SETUP_GUIDE.md`
4. Vérifier la configuration Supabase

---

**Version** : 1.0.0  
**Date** : 23 janvier 2026  
**Statut** : Production Ready ✅

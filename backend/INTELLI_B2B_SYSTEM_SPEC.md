# Spécification Système B2B Intelli

## 🎯 Vue d'Ensemble

**Intelli = Plateforme B2B avec validation manuelle**
- Seules les **entreprises** peuvent créer un compte
- Les **étudiants** utilisent un code d'accès de 12 caractères
- Le **créateur** (toi) valide manuellement chaque entreprise
- Prix fixe : **100€/mois par entreprise**

## 👥 Les 3 Types d'Utilisateurs

### 1. CRÉATEUR (Super Admin - TOI)
**Accès** : Dashboard Super Admin
**Peut** :
- Voir toutes les entreprises inscrites
- Approuver/Rejeter les demandes d'inscription
- Voir les revenus mensuels totaux
- Suspendre/Réactiver des entreprises
- Voir les statistiques globales

**Ne peut PAS** :
- Gérer les étudiants directement
- Créer du contenu

### 2. ENTREPRISE (Client B2B)
**Accès** : Dashboard Entreprise
**Peut** :
- Générer des codes d'accès (12 caractères)
- Voir la liste de ses étudiants
- Voir les statistiques de ses étudiants
- Gérer son profil entreprise

**Ne peut PAS** :
- Voir les autres entreprises
- Gérer les étudiants d'autres entreprises
- Accéder au dashboard créateur

### 3. ÉTUDIANT (Utilisateur Final)
**Accès** : Interface d'apprentissage
**Peut** :
- Suivre ses cours
- Voir sa progression
- Obtenir des certificats

**Ne peut PAS** :
- Voir les autres étudiants
- Accéder aux dashboards admin

## 🔐 Système d'Authentification

### 2 Types d'Authentification Séparés

#### Type 1 : Authentification ENTREPRISE
**URL** : `/entreprise/login` ou `/entreprise/register`
**Champs** :
- Nom de l'entreprise
- Email entreprise
- Mot de passe
- Téléphone
- Adresse
- SIRET/Numéro d'entreprise

**Processus** :
1. Entreprise remplit le formulaire
2. Compte créé avec statut "pending"
3. Notification envoyée au créateur
4. Créateur approuve/rejette
5. Si approuvé : entreprise peut se connecter
6. Si rejeté : compte supprimé

#### Type 2 : Authentification ÉTUDIANT
**URL** : `/etudiant/login` ou `/etudiant/register`
**Champs** :
- Code d'accès (12 caractères) - OBLIGATOIRE
- Prénom
- Nom
- Email
- Mot de passe

**Processus** :
1. Étudiant entre le code d'accès
2. Système vérifie que le code existe et est valide
3. Étudiant remplit ses informations
4. Compte créé et lié automatiquement à l'entreprise
5. Accès immédiat (pas de validation)

## 🎫 Système de Codes d'Accès

### Génération du Code
**Format** : 12 caractères alphanumériques
**Exemple** : `A7K9-M2P5-X8Q3`
**Caractéristiques** :
- Unique par entreprise
- Peut être utilisé plusieurs fois (illimité)
- Peut être désactivé par l'entreprise
- Expire jamais (sauf désactivation manuelle)

### Utilisation du Code
```
Étudiant entre : A7K9-M2P5-X8Q3
↓
Système vérifie :
- Code existe ? ✓
- Code actif ? ✓
- Entreprise approuvée ? ✓
↓
Étudiant peut créer son compte
```

### Gestion des Codes (Dashboard Entreprise)
**Actions possibles** :
- Générer un nouveau code
- Voir le code actuel
- Désactiver le code actuel
- Voir combien d'étudiants utilisent ce code
- Copier le code pour le partager

## 📋 Processus Complet

### Étape 1 : Entreprise S'inscrit
1. Entreprise va sur `/entreprise/register`
2. Remplit le formulaire d'inscription
3. Clique sur "Créer mon compte"
4. Message : "Votre demande a été envoyée. Vous recevrez un email une fois approuvé."
5. Statut du compte : `pending`

### Étape 2 : Créateur Reçoit Notification
**Dans le Dashboard Créateur** :
- Badge de notification (nombre de demandes en attente)
- Liste des entreprises en attente
- Pour chaque entreprise :
  - Nom
  - Email
  - Téléphone
  - Date de demande
  - Boutons : "Approuver" / "Rejeter"

### Étape 3 : Créateur Approuve
1. Créateur clique sur "Approuver"
2. Statut passe à `active`
3. Email automatique envoyé à l'entreprise :
   ```
   Sujet : Votre compte Intelli a été approuvé !
   
   Bonjour [Nom Entreprise],
   
   Votre compte Intelli a été approuvé.
   Vous pouvez maintenant vous connecter et commencer à utiliser la plateforme.
   
   Lien de connexion : https://intelli.com/entreprise/login
   
   Prix : 100€/mois
   Premier paiement dû le : [Date]
   ```

### Étape 4 : Entreprise Se Connecte
1. Entreprise reçoit l'email
2. Se connecte sur `/entreprise/login`
3. Accède à son dashboard entreprise
4. Voit un message : "Générez votre code d'accès pour inviter vos étudiants"

### Étape 5 : Entreprise Génère Code
1. Clique sur "Générer un code d'accès"
2. Code généré : `A7K9-M2P5-X8Q3`
3. Entreprise copie le code
4. Partage le code à ses étudiants (email, SMS, affiche, etc.)

### Étape 6 : Étudiant S'inscrit
1. Étudiant reçoit le code de son entreprise
2. Va sur `/etudiant/register`
3. Entre le code : `A7K9-M2P5-X8Q3`
4. Système affiche : "Code valide ! Vous allez rejoindre [Nom Entreprise]"
5. Étudiant remplit ses informations
6. Compte créé immédiatement
7. Accès direct à la plateforme

### Étape 7 : Entreprise Voit Ses Étudiants
**Dans le Dashboard Entreprise** :
- Liste de tous les étudiants inscrits
- Pour chaque étudiant :
  - Nom complet
  - Email
  - Date d'inscription
  - Progression (%)
  - Cours suivis
  - Statut (actif/inactif)

## 🖥️ Les 3 Frontends

### Frontend 1 : CRÉATEUR (Super Admin)
**URL** : `admin.intelli.com` ou `/admin`
**Pages** :
- Login créateur
- Dashboard avec statistiques globales
- Liste des entreprises (toutes)
- Demandes en attente (avec notifications)
- Revenus mensuels
- Statistiques globales

**Statistiques Affichées** :
- Nombre total d'entreprises
- Nombre d'entreprises actives
- Nombre d'entreprises en attente
- Nombre total d'étudiants
- Revenus du mois en cours
- Revenus totaux
- Graphique des revenus par mois

### Frontend 2 : ENTREPRISE
**URL** : `entreprise.intelli.com` ou `/entreprise`
**Pages** :
- Login/Register entreprise
- Dashboard entreprise
- Génération de code d'accès
- Liste des étudiants
- Statistiques des étudiants
- Profil entreprise
- Facturation

**Dashboard Entreprise** :
```
┌─────────────────────────────────────────┐
│  Bienvenue [Nom Entreprise]             │
├─────────────────────────────────────────┤
│  Code d'accès actuel                    │
│  ┌─────────────────────────────────┐   │
│  │  A7K9-M2P5-X8Q3                 │   │
│  │  [Copier] [Régénérer]           │   │
│  └─────────────────────────────────┘   │
├─────────────────────────────────────────┤
│  Statistiques                           │
│  • Étudiants inscrits : 45              │
│  • Étudiants actifs : 38                │
│  • Cours complétés : 12                 │
│  • Certificats délivrés : 8             │
├─────────────────────────────────────────┤
│  Liste des étudiants                    │
│  [Tableau avec tous les étudiants]      │
└─────────────────────────────────────────┘
```

### Frontend 3 : ÉTUDIANT (Existant)
**URL** : `intelli.com` ou `/etudiant`
**Pages** : (Déjà existantes)
- Login/Register étudiant (avec code d'accès)
- Dashboard étudiant
- Mes cours
- Progression
- Certificats

## 💰 Système de Facturation

### Prix Fixe
**100€/mois par entreprise**
- Pas de limite d'étudiants
- Toutes les fonctionnalités incluses
- Support inclus

### Facturation Automatique
**Méthode** : Stripe
**Processus** :
1. Entreprise approuvée
2. Email avec lien de paiement Stripe
3. Entreprise entre sa carte bancaire
4. Prélèvement automatique chaque mois
5. Facture envoyée par email

### Gestion des Impayés
```
Si paiement échoue :
- Jour 1 : Email de rappel
- Jour 3 : 2ème email de rappel
- Jour 7 : Compte suspendu (étudiants ne peuvent plus se connecter)
- Jour 30 : Compte désactivé
```

## 📊 Dashboard Créateur - Détails

### Vue d'Ensemble
```
┌─────────────────────────────────────────────────────┐
│  Dashboard Super Admin                              │
├─────────────────────────────────────────────────────┤
│  Statistiques Globales                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│  │ 25       │  │ 1,250    │  │ 2,500€   │         │
│  │Entreprises│  │Étudiants │  │Ce mois   │         │
│  └──────────┘  └──────────┘  └──────────┘         │
├─────────────────────────────────────────────────────┤
│  Demandes en Attente (3) 🔔                         │
│  ┌─────────────────────────────────────────────┐   │
│  │ École ABC - contact@abc.com                 │   │
│  │ Demandé le : 23/01/2026                     │   │
│  │ [Approuver] [Rejeter] [Voir détails]       │   │
│  └─────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│  Entreprises Actives                                │
│  [Tableau avec toutes les entreprises]              │
├─────────────────────────────────────────────────────┤
│  Revenus Mensuels                                   │
│  [Graphique des revenus par mois]                   │
└─────────────────────────────────────────────────────┘
```

### Tableau des Entreprises
**Colonnes** :
- Nom entreprise
- Email
- Date d'inscription
- Statut (pending/active/suspended)
- Nombre d'étudiants
- Dernier paiement
- Actions (Voir/Suspendre/Supprimer)

### Calcul des Revenus
```
Revenus du mois = Nombre d'entreprises actives × 100€

Exemple :
- 25 entreprises actives
- 25 × 100€ = 2,500€/mois
- 2,500€ × 12 = 30,000€/an
```

## 🗄️ Structure Base de Données

### Nouvelles Tables Nécessaires

#### Table : `organizations` (Entreprises)
```
- id (UUID)
- name (Nom entreprise)
- email
- password_hash
- phone
- address
- siret
- status (pending/active/suspended/rejected)
- access_code (12 caractères)
- created_at
- approved_at
- approved_by (ID du créateur)
```

#### Table : `super_admins` (Créateurs)
```
- id (UUID)
- email
- password_hash
- name
- created_at
```

#### Table : `organization_notifications` (Notifications)
```
- id (UUID)
- organization_id
- type (pending_approval/approved/rejected)
- read (boolean)
- created_at
```

#### Modification Table : `students`
```
Ajouter :
- organization_id (UUID) - OBLIGATOIRE
- registered_with_code (12 caractères utilisé)
```

## 🔔 Système de Notifications

### Pour le Créateur
**Notifications** :
- Nouvelle demande d'entreprise
- Paiement reçu
- Paiement échoué
- Entreprise atteint 100 étudiants

### Pour l'Entreprise
**Notifications** :
- Compte approuvé
- Nouvel étudiant inscrit
- Paiement effectué
- Paiement échoué
- Rappel de paiement

### Pour l'Étudiant
**Notifications** :
- Compte créé
- Nouveau cours disponible
- Certificat obtenu

## 🚀 Flux Complet Résumé

```
1. ENTREPRISE s'inscrit
   ↓
2. CRÉATEUR reçoit notification
   ↓
3. CRÉATEUR approuve
   ↓
4. ENTREPRISE reçoit email d'approbation
   ↓
5. ENTREPRISE se connecte
   ↓
6. ENTREPRISE génère code d'accès (A7K9-M2P5-X8Q3)
   ↓
7. ENTREPRISE partage le code à ses étudiants
   ↓
8. ÉTUDIANT s'inscrit avec le code
   ↓
9. ÉTUDIANT accède à la plateforme
   ↓
10. ENTREPRISE voit l'étudiant dans sa liste
```

## ✅ Avantages de ce Système

### Pour TOI (Créateur)
✅ Contrôle total sur qui utilise la plateforme
✅ Revenus prévisibles (100€ × nombre d'entreprises)
✅ Pas de gestion des étudiants individuels
✅ Validation manuelle = qualité des clients

### Pour ENTREPRISES
✅ Processus simple (1 code pour tous les étudiants)
✅ Gestion facile de leurs étudiants
✅ Prix fixe prévisible
✅ Pas de limite d'étudiants

### Pour ÉTUDIANTS
✅ Inscription simple (juste un code)
✅ Accès immédiat
✅ Pas de validation manuelle
✅ Lié automatiquement à leur entreprise

## 📝 Prochaines Étapes d'Implémentation

### Phase 1 : Base de Données
1. Créer table `organizations`
2. Créer table `super_admins`
3. Créer table `organization_notifications`
4. Modifier table `students` (ajouter organization_id)

### Phase 2 : Backend
1. Routes d'authentification entreprise
2. Routes d'authentification créateur
3. Système de génération de codes
4. Système de validation de codes
5. Système de notifications

### Phase 3 : Frontend Créateur
1. Login créateur
2. Dashboard avec statistiques
3. Liste des demandes en attente
4. Gestion des entreprises

### Phase 4 : Frontend Entreprise
1. Login/Register entreprise
2. Dashboard entreprise
3. Génération de code
4. Liste des étudiants

### Phase 5 : Modification Frontend Étudiant
1. Ajouter champ "Code d'accès" au register
2. Validation du code
3. Affichage du nom de l'entreprise

### Phase 6 : Facturation
1. Intégration Stripe
2. Gestion des abonnements
3. Gestion des impayés

## 🎯 Résumé Ultra-Simple

**3 utilisateurs, 3 dashboards, 1 système de codes**

1. **CRÉATEUR** → Approuve les entreprises, voit les revenus
2. **ENTREPRISE** → Génère un code, voit ses étudiants
3. **ÉTUDIANT** → Utilise le code, accède aux cours

**Prix** : 100€/mois par entreprise
**Validation** : Manuelle par le créateur
**Code** : 12 caractères, illimité, réutilisable

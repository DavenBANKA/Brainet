# Système d'Authentification

## 🔐 Nouveau flux d'inscription

### Étape 1 : Créer un compte

L'utilisateur arrive sur la plateforme et crée son compte avec :
- **Prénom**
- **Nom**
- **Email**
- **Mot de passe** (minimum 6 caractères)

```http
POST /api/auth/register
{
  "firstName": "Marie",
  "lastName": "Dubois",
  "email": "marie@example.com",
  "password": "motdepasse123"
}
```

**Réponse :**
```json
{
  "message": "Compte créé avec succès",
  "student": {
    "id": "uuid",
    "firstName": "Marie",
    "lastName": "Dubois",
    "email": "marie@example.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "next_step": "Choisissez votre formation : POST /api/auth/choose-course"
}
```

### Étape 2 : Choisir une formation

Après la création du compte, l'utilisateur choisit sa formation :

```http
POST /api/auth/choose-course
{
  "studentId": "uuid",
  "subject": "Python pour débutants",
  "level": "débutant"
}
```

**Le système génère automatiquement :**
- 30 modules quotidiens
- 4 évaluations hebdomadaires
- 1 examen final

**Réponse :**
```json
{
  "message": "Bienvenue Marie ! Votre formation en 'Python pour débutants' commence maintenant.",
  "student": { ... },
  "course": { ... },
  "enrollment": { ... },
  "next_step": "Accédez à votre premier module : GET /api/modules/enrollment/{id}/daily"
}
```

### Connexion (utilisateurs existants)

```http
POST /api/auth/login
{
  "email": "marie@example.com",
  "password": "motdepasse123"
}
```

**Réponse :**
```json
{
  "message": "Connexion réussie",
  "student": { ... },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "has_active_course": true,
  "enrollments": [...]
}
```

## 🔑 Authentification JWT

### Token JWT

Après l'inscription ou la connexion, un token JWT est généré et valide pendant **30 jours**.

### Utiliser le token

Pour accéder aux endpoints protégés, incluez le token dans le header :

```http
GET /api/modules/enrollment/{id}/daily
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 🗄️ Base de données

### Table `students` (mise à jour)

```sql
CREATE TABLE students (
  id UUID PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Changements :**
- `name` → `first_name` + `last_name`
- Ajout de `password_hash` (mot de passe hashé avec bcrypt)

## 🔒 Sécurité

### Hashing des mots de passe

Les mots de passe sont hashés avec **bcrypt** (10 rounds) avant d'être stockés.

```javascript
const passwordHash = await bcrypt.hash(password, 10);
```

### Validation

- Email unique
- Mot de passe minimum 6 caractères
- Tous les champs requis

### Token JWT

- Signé avec un secret (JWT_SECRET dans .env)
- Expire après 30 jours
- Contient : studentId, email

## 📝 Endpoints d'authentification

### POST /api/auth/register
Créer un nouveau compte

**Body :**
```json
{
  "firstName": "string",
  "lastName": "string",
  "email": "string",
  "password": "string"
}
```

### POST /api/auth/login
Se connecter

**Body :**
```json
{
  "email": "string",
  "password": "string"
}
```

### POST /api/auth/choose-course
Choisir une formation (après inscription/connexion)

**Body :**
```json
{
  "studentId": "uuid",
  "subject": "string",
  "level": "débutant|intermédiaire|avancé"
}
```

## 🎯 Flux complet

```
1. Utilisateur arrive sur la plateforme
   ↓
2. Créer un compte (POST /api/auth/register)
   → Reçoit un token JWT
   ↓
3. Choisir une formation (POST /api/auth/choose-course)
   → Le système génère le cours complet
   ↓
4. Commencer la formation (GET /api/modules/enrollment/{id}/daily)
   → Utiliser le token JWT dans le header
```

## 🔄 Migration de la base de données

Si vous avez déjà des données, exécutez cette migration :

```sql
-- Ajouter les nouvelles colonnes
ALTER TABLE students ADD COLUMN first_name TEXT;
ALTER TABLE students ADD COLUMN last_name TEXT;
ALTER TABLE students ADD COLUMN password_hash TEXT;

-- Migrer les données existantes (exemple)
UPDATE students SET 
  first_name = split_part(name, ' ', 1),
  last_name = split_part(name, ' ', 2),
  password_hash = '$2b$10$defaulthash'; -- Mot de passe temporaire

-- Supprimer l'ancienne colonne
ALTER TABLE students DROP COLUMN name;

-- Rendre les colonnes NOT NULL
ALTER TABLE students ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE students ALTER COLUMN last_name SET NOT NULL;
ALTER TABLE students ALTER COLUMN password_hash SET NOT NULL;
```

## 🚀 Configuration

Ajoutez dans `.env` :

```env
JWT_SECRET=votre_secret_jwt_super_securise_changez_moi_en_production
```

**Important :** Changez le JWT_SECRET en production !

## 📦 Dépendances

```bash
npm install bcrypt jsonwebtoken
```

- **bcrypt** : Hashing des mots de passe
- **jsonwebtoken** : Génération et vérification des tokens JWT

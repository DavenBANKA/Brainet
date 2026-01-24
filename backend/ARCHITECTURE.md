# Architecture du Système de Formation

## 🎯 Concept Principal

Lorsqu'un étudiant s'inscrit et choisit un sujet, le système génère **automatiquement et immédiatement** un cours complet de 30 jours avec :
- **30 modules quotidiens** (leçon + exercices + QCM/Quiz)
- **4 évaluations hebdomadaires** (jours 7, 14, 21, 28) - Récap de la semaine
- **1 examen final** - Récap de tout le programme

## 📦 Structure d'un Module Quotidien

Chaque jour, l'étudiant accède à un module complet contenant :

### 1. Contenu de cours
- 5-8 étapes détaillées et progressives
- Explications théoriques
- Exemples pratiques
- Démonstrations

### 2. Exercices pratiques
- 2-3 exercices d'application
- Chaque exercice a une solution
- Permet de mettre en pratique les concepts

### 3. QCM/Quiz quotidien
- 5 questions (QCM + questions ouvertes)
- Validation des acquis du jour
- Correction automatique
- Note calculée immédiatement

## 📊 Structure de la Base de Données

### Table `daily_modules`
```sql
{
  "id": "uuid",
  "course_id": "uuid",
  "day_number": 1,
  "title": "Introduction à Python",
  "content": {
    "steps": [
      "Étape 1 : Comprendre Python",
      "Étape 2 : Installer Python",
      ...
    ]
  },
  "exercises": [
    {
      "title": "Exercice 1",
      "description": "Créer votre premier programme",
      "solution": "print('Hello World')"
    }
  ],
  "daily_quiz": {
    "questions": [
      {
        "type": "qcm",
        "question": "Qu'est-ce que Python ?",
        "options": ["Langage", "Framework", "DB", "OS"],
        "correct_answer": "Langage"
      }
    ]
  },
  "estimated_duration": 120
}
```

### Table `daily_quiz_submissions`
Stocke les réponses aux quiz quotidiens :
```sql
{
  "enrollment_id": "uuid",
  "module_id": "uuid",
  "answers": ["Langage", "Réponse 2", ...],
  "grade": 80.0,
  "submitted_at": "2026-01-16T10:30:00Z"
}
```

### Table `evaluations`
Évaluations hebdomadaires (récap de la semaine) :
```sql
{
  "course_id": "uuid",
  "day_number": 7,
  "week_number": 1,
  "title": "Évaluation Semaine 1",
  "questions": [...],
  "correct_answers": [...]
}
```

### Table `final_exams`
Examen final (récap de tout le programme) :
```sql
{
  "course_id": "uuid",
  "title": "Examen Final - Python",
  "questions": [...],
  "correct_answers": [...]
}
```

## 🔄 Flux Complet

### 1. Inscription (POST /api/onboarding/complete-onboarding)

```json
{
  "name": "Marie Dubois",
  "email": "marie@example.com",
  "subject": "Python pour la Data Science",
  "level": "débutant"
}
```

**Ce qui se passe :**
1. Création du compte étudiant
2. **Génération automatique du cours complet** :
   - 30 modules (chacun avec leçon + exercices + quiz)
   - 4 évaluations hebdomadaires
   - 1 examen final
3. Sauvegarde dans la base de données
4. Inscription de l'étudiant
5. **L'étudiant peut commencer immédiatement**

### 2. Jour 1 - Premier module (GET /api/modules/enrollment/{id}/daily)

**Réponse :**
```json
{
  "module": {
    "day_number": 1,
    "title": "Introduction à Python",
    "content": {
      "steps": [
        "Étape 1 : Comprendre Python et ses applications",
        "Étape 2 : Installer Python sur votre machine",
        "Étape 3 : Écrire votre premier programme",
        "Étape 4 : Découvrir les variables",
        "Étape 5 : Synthèse et points clés"
      ]
    },
    "exercises": [
      {
        "title": "Exercice 1 : Hello World",
        "description": "Créez un programme qui affiche 'Hello World'",
        "solution": "print('Hello World')"
      },
      {
        "title": "Exercice 2 : Variables",
        "description": "Créez 3 variables de types différents",
        "solution": "name = 'Marie'\nage = 25\nis_student = True"
      }
    ],
    "daily_quiz": {
      "questions": [
        {
          "type": "qcm",
          "question": "Qu'est-ce que Python ?",
          "options": ["Langage de programmation", "Framework", "Base de données", "OS"],
          "correct_answer": "Langage de programmation"
        },
        {
          "type": "qcm",
          "question": "Comment afficher du texte en Python ?",
          "options": ["print()", "echo()", "console.log()", "display()"],
          "correct_answer": "print()"
        },
        {
          "type": "open",
          "question": "Expliquez ce qu'est une variable",
          "correct_answer": "Une variable est un conteneur pour stocker des données"
        }
      ]
    },
    "estimated_duration": 120
  },
  "current_day": 1,
  "total_days": 30,
  "is_evaluation_day": false
}
```

### 3. Soumettre le quiz quotidien (POST /api/modules/quiz/submit)

```json
{
  "enrollmentId": "uuid",
  "moduleId": "uuid",
  "answers": [
    "Langage de programmation",
    "print()",
    "Une variable stocke des données"
  ]
}
```

**Réponse :**
```json
{
  "grade": 100.0,
  "total_questions": 3,
  "correct_answers": 3,
  "percentage": 100.0
}
```

### 4. Marquer le module comme complété (POST /api/modules/enrollment/{id}/complete)

L'étudiant passe automatiquement au jour 2.

### 5. Jour 7 - Évaluation hebdomadaire

**Récupérer le module du jour 7 :**
```http
GET /api/modules/enrollment/{id}/daily
```

**Réponse :**
```json
{
  "module": { ... },
  "current_day": 7,
  "is_evaluation_day": true
}
```

**Récupérer l'évaluation :**
```http
GET /api/evaluations/course/{courseId}/day/7
```

**Réponse :**
```json
{
  "day_number": 7,
  "week_number": 1,
  "title": "Évaluation Semaine 1 - Récap",
  "questions": [
    {
      "type": "qcm",
      "question": "Récap : Quel est le concept principal de la semaine 1 ?",
      "options": ["Les bases de Python", "Les classes", "Les modules", "Les tests"]
    },
    {
      "type": "open",
      "question": "Résumez ce que vous avez appris cette semaine"
    }
  ]
}
```

### 6. Jour 31 - Révision

Pas de nouveau module. L'étudiant révise tous les modules précédents.

### 7. Examen final (POST /api/exams/submit)

```json
{
  "enrollmentId": "uuid",
  "finalExamId": "uuid",
  "answers": [...]
}
```

**Si note ≥ 80% :**
- Certificat généré automatiquement
- Statut : "completed"

## 📁 Structure des Fichiers

```
backend/
├── src/
│   ├── config/
│   │   └── supabase.js
│   ├── routes/
│   │   ├── onboardingRoutes.js    # Inscription
│   │   ├── moduleRoutes.js        # Modules quotidiens
│   │   ├── evaluationRoutes.js    # Évaluations hebdomadaires
│   │   ├── examRoutes.js          # Examen final
│   │   ├── certificateRoutes.js   # Certificats
│   │   ├── courseRoutes.js        # Gestion des cours
│   │   └── studentRoutes.js       # Gestion des étudiants
│   ├── services/
│   │   ├── aiCourseGenerator.js   # Génération IA des cours
│   │   ├── moduleService.js       # Logique des modules
│   │   ├── evaluationService.js   # Logique des évaluations
│   │   ├── examService.js         # Logique de l'examen
│   │   ├── certificateService.js  # Logique des certificats
│   │   ├── courseService.js       # Logique des cours
│   │   └── studentService.js      # Logique des étudiants
│   └── server.js
├── supabase_schema.sql
├── package.json
└── README.md
```

## 🎯 Points Clés

### ✅ Génération Automatique Complète
- Dès l'inscription, tout le cours est généré
- 30 modules + 4 évaluations + 1 examen
- L'étudiant peut commencer immédiatement

### ✅ Module Quotidien Complet
- Leçon (5-8 étapes)
- Exercices pratiques (2-3 exercices)
- Quiz de validation (5 questions)
- Tout en un seul module

### ✅ Évaluations Hebdomadaires
- Jours 7, 14, 21, 28
- Récapitulatif de la semaine écoulée
- 10-15 questions variées

### ✅ Examen Final
- Récapitulatif de tout le programme
- 20-30 questions
- Certificat si note ≥ 80%

### ✅ Progression Automatique
- L'étudiant avance jour par jour
- Pas de retour en arrière
- Suivi de la progression

## 🚀 API Endpoints

### Inscription
- `POST /api/onboarding/complete-onboarding` - Inscription complète

### Modules Quotidiens
- `GET /api/modules/enrollment/{id}/daily` - Module du jour
- `POST /api/modules/enrollment/{id}/complete` - Marquer comme complété
- `POST /api/modules/quiz/submit` - Soumettre le quiz quotidien

### Évaluations
- `GET /api/evaluations/course/{id}/day/{day}` - Récupérer une évaluation
- `POST /api/evaluations/submit` - Soumettre une évaluation

### Examen Final
- `GET /api/exams/course/{id}` - Récupérer l'examen
- `POST /api/exams/submit` - Soumettre l'examen

### Certificats
- `GET /api/certificates/enrollment/{id}` - Récupérer le certificat

## 🤖 Intégration IA

Pour une génération de qualité, intégrez une vraie IA (OpenAI, Claude, Gemini) dans `aiCourseGenerator.js`.

Voir `INTEGRATION_IA.md` pour les détails.

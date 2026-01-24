# API Plateforme de Formation Personnalisée

API backend Node.js pour gérer un système de formation de 30 jours avec évaluations automatiques et génération de certificats.

## 🎯 Concept

L'étudiant crée son compte, choisit le sujet qu'il veut apprendre, et le système génère automatiquement un cours personnalisé de 30 jours avec leçons, évaluations et examen final.

## 🚀 Installation

```bash
npm install
```

## ⚙️ Configuration

1. Créer un fichier `.env` à partir de `.env.example`
2. Configurer vos identifiants Supabase :
   - `SUPABASE_URL` : URL de votre projet Supabase
   - `SUPABASE_KEY` : Clé API Supabase

3. Exécuter le schéma SQL dans Supabase :
   - Ouvrir le SQL Editor dans Supabase
   - Copier le contenu de `supabase_schema.sql`
   - Exécuter le script

## 🏃 Démarrage

```bash
# Mode développement (avec auto-reload)
npm run dev

# Mode production
npm start
```

L'API sera disponible sur `http://localhost:3000`

## 📚 Endpoints API

### 🎯 Inscription (Onboarding)

- `POST /api/onboarding/complete-onboarding` - Inscription complète + génération automatique du cours
- `POST /api/onboarding/register` - Créer un compte étudiant
- `POST /api/onboarding/choose-course` - Choisir un cours et génération automatique

### Modules Quotidiens

- `GET /api/modules/enrollment/:enrollmentId/daily` - Récupérer le module du jour (leçon + exercices + quiz)
- `POST /api/modules/enrollment/:enrollmentId/complete` - Marquer un module comme complété
- `POST /api/modules/quiz/submit` - Soumettre le quiz quotidien
- `GET /api/modules/course/:courseId` - Récupérer tous les modules d'un cours

### Évaluations Hebdomadaires

- `GET /api/evaluations/course/:courseId/day/:dayNumber` - Récupérer une évaluation (jours 7, 14, 21, 28)
- `POST /api/evaluations/submit` - Soumettre une évaluation
- `GET /api/evaluations/enrollment/:enrollmentId/submissions` - Récupérer les soumissions

### Examen Final

- `GET /api/exams/course/:courseId` - Récupérer l'examen final
- `POST /api/exams/submit` - Soumettre l'examen final

### Certificats

- `GET /api/certificates/enrollment/:enrollmentId` - Récupérer le certificat
- `GET /api/certificates/student/:studentId` - Récupérer tous les certificats d'un étudiant

## 📋 Format JSON pour créer un cours

```json
{
  "course_id": "uuid-du-cours",
  "course_info": {
    "title": "Titre du cours",
    "description": "Description du cours"
  },
  "lessons": [
    {
      "day_number": 1,
      "title": "Introduction",
      "steps": [
        "Étape 1 : Comprendre les bases",
        "Étape 2 : Pratiquer les concepts",
        "Étape 3 : Exercices pratiques"
      ],
      "estimated_duration": 120
    }
  ],
  "evaluations": [
    {
      "day_number": 7,
      "questions": [
        {
          "type": "qcm",
          "question": "Quelle est la bonne réponse ?",
          "options": ["A", "B", "C", "D"]
        },
        {
          "type": "open",
          "question": "Expliquez le concept..."
        }
      ],
      "correct_answers": ["A", "Réponse attendue..."]
    }
  ],
  "final_exam": {
    "questions": [...],
    "correct_answers": [...]
  }
}
```

## 🎯 Fonctionnalités

- ✅ Parcours de 30 jours avec leçons quotidiennes
- ✅ Progression automatique jour par jour
- ✅ Évaluations tous les 7 jours (jours 7, 14, 21, 28)
- ✅ Calcul automatique des notes
- ✅ Jour 31 : révision complète
- ✅ Examen final après révision
- ✅ Génération automatique de certificat si note ≥ 80%
- ✅ Stockage JSON dans Supabase
- ✅ Pas de retour en arrière si un jour est raté

## 🔄 Flux de travail

1. Créer un étudiant
2. Créer un cours avec toutes les leçons
3. Inscrire l'étudiant au cours
4. L'étudiant accède à sa leçon quotidienne
5. Marquer la leçon comme complétée
6. Tous les 7 jours : passer une évaluation
7. Jour 31 : révision
8. Passer l'examen final
9. Si note ≥ 80% : certificat généré automatiquement

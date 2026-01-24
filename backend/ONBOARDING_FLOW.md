# Flux d'Inscription et de Formation

## 📋 Parcours de l'étudiant

### 1️⃣ Création de compte
L'étudiant arrive sur la plateforme et crée son compte avec :
- Nom
- Email

### 2️⃣ Choix du cours
L'étudiant indique ce qu'il veut apprendre :
- **Sujet** : "Python", "Marketing Digital", "Design UI/UX", etc.
- **Niveau** : débutant, intermédiaire, avancé (optionnel)

### 3️⃣ Génération automatique du cours
Le système génère automatiquement :
- ✅ 30 leçons quotidiennes personnalisées
- ✅ 4 évaluations (jours 7, 14, 21, 28)
- ✅ 1 examen final
- ✅ Inscription automatique de l'étudiant

### 4️⃣ Formation quotidienne
Chaque jour, l'étudiant :
- Accède à sa leçon du jour (2h de contenu)
- Suit les étapes détaillées
- Marque la leçon comme complétée
- Passe automatiquement au jour suivant

### 5️⃣ Évaluations périodiques
Tous les 7 jours :
- L'étudiant passe une évaluation
- Le système calcule automatiquement la note
- Les réponses correctes sont fournies

### 6️⃣ Révision (Jour 31)
- Journée complète de révision
- Accès à toutes les leçons précédentes

### 7️⃣ Examen final
- Examen complet sur les 30 jours
- Calcul automatique de la note finale

### 8️⃣ Certificat
Si note finale ≥ 80% :
- ✅ Certificat généré automatiquement
- ✅ Nom de l'étudiant
- ✅ Titre du cours
- ✅ Note finale
- ✅ Date d'émission

## 🚀 API Endpoints

### Inscription complète (recommandé)
```http
POST /api/onboarding/complete-onboarding
{
  "name": "Marie Dubois",
  "email": "marie@example.com",
  "subject": "Python pour la Data Science",
  "level": "débutant"
}
```

**Réponse :**
```json
{
  "message": "Bienvenue Marie Dubois ! Votre formation en 'Python pour la Data Science' commence maintenant.",
  "student": {
    "id": "uuid",
    "name": "Marie Dubois",
    "email": "marie@example.com"
  },
  "course": {
    "id": "uuid",
    "title": "Formation complète en Python pour la Data Science",
    "duration_days": 30
  },
  "enrollment": {
    "id": "uuid",
    "start_date": "2026-01-16",
    "current_day": 1,
    "status": "active"
  },
  "next_step": "Accédez à votre première leçon : GET /api/lessons/enrollment/{id}/daily"
}
```

### Inscription en 2 étapes

**Étape 1 : Créer le compte**
```http
POST /api/onboarding/register
{
  "name": "Jean Martin",
  "email": "jean@example.com"
}
```

**Étape 2 : Choisir le cours**
```http
POST /api/onboarding/choose-course
{
  "studentId": "uuid",
  "subject": "Développement Web avec React",
  "level": "intermédiaire"
}
```

## 📚 Exemples de sujets de cours

- JavaScript Moderne
- Python pour la Data Science
- Développement Web avec React
- Marketing Digital et SEO
- Design UI/UX avec Figma
- Intelligence Artificielle et Machine Learning
- Photographie Professionnelle
- Gestion de Projet Agile
- Comptabilité pour Entrepreneurs
- Cuisine Française
- ... N'importe quel sujet !

## 🔄 Progression quotidienne

### Récupérer la leçon du jour
```http
GET /api/lessons/enrollment/{enrollmentId}/daily
```

**Réponse :**
```json
{
  "enrollment": {
    "current_day": 1,
    "status": "active"
  },
  "lesson": {
    "day_number": 1,
    "title": "Introduction à Python",
    "steps": [
      "Étape 1 : Installer Python",
      "Étape 2 : Premier programme",
      ...
    ],
    "estimated_duration": 120
  },
  "current_day": 1,
  "total_days": 30
}
```

### Marquer la leçon comme complétée
```http
POST /api/lessons/enrollment/{enrollmentId}/complete
```

L'étudiant passe automatiquement au jour suivant.

## 📊 Évaluations

### Récupérer une évaluation (jours 7, 14, 21, 28)
```http
GET /api/evaluations/course/{courseId}/day/7
```

### Soumettre une évaluation
```http
POST /api/evaluations/submit
{
  "enrollmentId": "uuid",
  "evaluationId": "uuid",
  "answers": ["Réponse 1", "Réponse 2", ...]
}
```

**Réponse :**
```json
{
  "grade": 85.5,
  "total_questions": 5,
  "correct_answers": ["...", "..."]
}
```

## 🎓 Examen final et certificat

### Soumettre l'examen final
```http
POST /api/exams/submit
{
  "enrollmentId": "uuid",
  "finalExamId": "uuid",
  "answers": [...]
}
```

### Récupérer le certificat
```http
GET /api/certificates/enrollment/{enrollmentId}
```

**Si note ≥ 80% :**
```json
{
  "id": "uuid",
  "student_name": "Marie Dubois",
  "course_title": "Formation complète en Python pour la Data Science",
  "grade": 87.5,
  "issued_at": "2026-02-15T10:30:00Z"
}
```

**Si note < 80% :**
```json
{
  "message": "Certificat non disponible. Note finale < 80%"
}
```

## 🎨 Intégration Frontend

### Exemple de flux React/Vue/Angular

```javascript
// 1. Inscription
const response = await fetch('/api/onboarding/complete-onboarding', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Marie Dubois',
    email: 'marie@example.com',
    subject: 'Python pour la Data Science',
    level: 'débutant'
  })
});

const { student, course, enrollment } = await response.json();

// 2. Récupérer la leçon du jour
const lessonResponse = await fetch(
  `/api/lessons/enrollment/${enrollment.id}/daily`
);
const { lesson } = await lessonResponse.json();

// 3. Afficher la leçon à l'étudiant
displayLesson(lesson);

// 4. Marquer comme complétée
await fetch(`/api/lessons/enrollment/${enrollment.id}/complete`, {
  method: 'POST'
});
```

## 🔧 Personnalisation

Le système génère automatiquement le contenu, mais vous pouvez :
- Intégrer une vraie IA (OpenAI, Claude, etc.) dans `aiCourseGenerator.js`
- Personnaliser les prompts de génération
- Ajouter des niveaux de difficulté
- Adapter la durée des leçons
- Modifier les critères de certification

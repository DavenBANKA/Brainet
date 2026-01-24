# Intégration d'une IA pour la génération de cours

Le système utilise actuellement un générateur de cours basique (fallback). Pour une génération de contenu de qualité, vous pouvez intégrer une vraie IA.

## 🤖 Options d'intégration

### Option 1 : OpenAI (GPT-4)

```bash
npm install openai
```

**Configuration dans `.env` :**
```env
OPENAI_API_KEY=your_openai_api_key
```

**Modifier `src/services/aiCourseGenerator.js` :**

```javascript
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async generateLesson(subject, dayNumber, level) {
  const prompt = `Génère une leçon détaillée pour le jour ${dayNumber} d'un cours de 30 jours sur "${subject}" pour un niveau ${level}.
  
La leçon doit contenir :
- Un titre clair et engageant
- 5 à 8 étapes détaillées et progressives
- Chaque étape doit être explicative et pratique
- Durée estimée : environ 120 minutes

Réponds UNIQUEMENT en JSON valide avec cette structure :
{
  "day_number": ${dayNumber},
  "title": "Titre de la leçon",
  "steps": ["Étape 1...", "Étape 2...", ...],
  "estimated_duration": 120
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: "Tu es un expert pédagogique qui crée des cours structurés et progressifs. Tu réponds toujours en JSON valide."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.7,
    response_format: { type: "json_object" }
  });

  return JSON.parse(response.choices[0].message.content);
}
```

### Option 2 : Anthropic (Claude)

```bash
npm install @anthropic-ai/sdk
```

**Configuration dans `.env` :**
```env
ANTHROPIC_API_KEY=your_anthropic_api_key
```

**Modifier `src/services/aiCourseGenerator.js` :**

```javascript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

async generateLesson(subject, dayNumber, level) {
  const prompt = `Génère une leçon détaillée pour le jour ${dayNumber} d'un cours de 30 jours sur "${subject}" pour un niveau ${level}.
  
Réponds UNIQUEMENT en JSON valide avec cette structure :
{
  "day_number": ${dayNumber},
  "title": "Titre de la leçon",
  "steps": ["Étape 1...", "Étape 2...", ...],
  "estimated_duration": 120
}`;

  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: prompt
      }
    ]
  });

  return JSON.parse(message.content[0].text);
}
```

### Option 3 : Google Gemini

```bash
npm install @google/generative-ai
```

**Configuration dans `.env` :**
```env
GEMINI_API_KEY=your_gemini_api_key
```

**Modifier `src/services/aiCourseGenerator.js` :**

```javascript
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async generateLesson(subject, dayNumber, level) {
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Génère une leçon détaillée pour le jour ${dayNumber} d'un cours de 30 jours sur "${subject}" pour un niveau ${level}.
  
Réponds UNIQUEMENT en JSON valide avec cette structure :
{
  "day_number": ${dayNumber},
  "title": "Titre de la leçon",
  "steps": ["Étape 1...", "Étape 2...", ...],
  "estimated_duration": 120
}`;

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();
  
  return JSON.parse(text);
}
```

### Option 4 : Mistral AI

```bash
npm install @mistralai/mistralai
```

**Configuration dans `.env` :**
```env
MISTRAL_API_KEY=your_mistral_api_key
```

## 🎨 Prompts optimisés

### Pour les leçons

```javascript
const lessonPrompt = `Tu es un expert pédagogique créant un cours de 30 jours sur "${subject}".

Contexte :
- Jour : ${dayNumber}/30
- Niveau : ${level}
- Durée : 2 heures d'apprentissage

Crée une leçon progressive avec :
1. Un titre engageant et clair
2. 6-8 étapes détaillées qui :
   - Expliquent les concepts clairement
   - Incluent des exemples concrets
   - Proposent des exercices pratiques
   - Progressent du simple au complexe

Réponds en JSON :
{
  "day_number": ${dayNumber},
  "title": "...",
  "steps": ["...", "...", ...],
  "estimated_duration": 120
}`;
```

### Pour les évaluations

```javascript
const evaluationPrompt = `Crée une évaluation pour le jour ${dayNumber} d'un cours sur "${subject}".

L'évaluation doit :
- Couvrir les ${dayNumber} leçons précédentes
- Contenir 5-8 questions variées (QCM et ouvertes)
- Tester la compréhension, pas la mémorisation
- Être progressive (facile → difficile)

Format JSON :
{
  "day_number": ${dayNumber},
  "questions": [
    {
      "type": "qcm",
      "question": "...",
      "options": ["A", "B", "C", "D"]
    },
    {
      "type": "open",
      "question": "..."
    }
  ],
  "correct_answers": ["...", "..."]
}`;
```

### Pour l'examen final

```javascript
const finalExamPrompt = `Crée un examen final complet pour un cours de 30 jours sur "${subject}".

L'examen doit :
- Couvrir tous les concepts clés des 30 jours
- Contenir 15-20 questions variées
- Tester la maîtrise globale du sujet
- Inclure des questions de synthèse

Format JSON :
{
  "questions": [...],
  "correct_answers": [...]
}`;
```

## ⚡ Optimisations

### Génération en parallèle

```javascript
async generateCourse(subject, studentLevel) {
  // Générer toutes les leçons en parallèle
  const lessonPromises = [];
  for (let day = 1; day <= 30; day++) {
    lessonPromises.push(this.generateLesson(subject, day, studentLevel));
  }
  
  const lessons = await Promise.all(lessonPromises);
  
  // Générer les évaluations en parallèle
  const evaluationPromises = [7, 14, 21, 28].map(day =>
    this.generateEvaluation(subject, day, lessons.slice(0, day))
  );
  
  const evaluations = await Promise.all(evaluationPromises);
  
  // Générer l'examen final
  const final_exam = await this.generateFinalExam(subject, lessons);
  
  return { lessons, evaluations, final_exam };
}
```

### Cache des cours générés

```javascript
// Éviter de régénérer le même cours
const courseCache = new Map();

async generateCourse(subject, level) {
  const cacheKey = `${subject}-${level}`;
  
  if (courseCache.has(cacheKey)) {
    return courseCache.get(cacheKey);
  }
  
  const course = await this.generateCourseWithAI(subject, level);
  courseCache.set(cacheKey, course);
  
  return course;
}
```

## 💰 Coûts estimés

### OpenAI GPT-4
- ~$0.03 par leçon
- ~$0.05 par évaluation
- ~$0.10 pour l'examen final
- **Total par cours : ~$1.50**

### Claude 3.5 Sonnet
- ~$0.015 par leçon
- ~$0.025 par évaluation
- ~$0.05 pour l'examen final
- **Total par cours : ~$0.75**

### Gemini Pro
- Gratuit jusqu'à 60 requêtes/minute
- **Total par cours : Gratuit**

## 🔧 Configuration recommandée

```javascript
// src/services/aiCourseGenerator.js
import dotenv from 'dotenv';
dotenv.config();

const AI_PROVIDER = process.env.AI_PROVIDER || 'fallback'; // 'openai', 'claude', 'gemini', 'fallback'

export const aiCourseGenerator = {
  async generateLesson(subject, dayNumber, level) {
    switch (AI_PROVIDER) {
      case 'openai':
        return this.generateLessonWithOpenAI(subject, dayNumber, level);
      case 'claude':
        return this.generateLessonWithClaude(subject, dayNumber, level);
      case 'gemini':
        return this.generateLessonWithGemini(subject, dayNumber, level);
      default:
        return this.generateLessonFallback(subject, dayNumber);
    }
  }
};
```

**Dans `.env` :**
```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
```

## 🚀 Déploiement

Pour la production, utilisez une vraie IA pour générer du contenu de qualité. Le fallback actuel est uniquement pour le développement et les tests.

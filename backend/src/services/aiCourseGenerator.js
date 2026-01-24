// Service de génération de cours avec IA (Gemini)
import { callGeminiWithRotation } from '../config/gemini.js';

export const aiCourseGenerator = {
  // Générer un cours complet de 30 jours dès l'inscription
  async generateCompleteCourse(subject, studentLevel = 'débutant') {
    const courseId = crypto.randomUUID();
    
    console.log(`🎓 Génération du cours complet "${subject}" (30 jours)...`);
    
    // Structure du cours
    const courseStructure = {
      course_id: courseId,
      course_info: {
        title: `Formation complète en ${subject}`,
        description: `Cours de 30 jours pour maîtriser ${subject}`,
        subject: subject,
        level: studentLevel
      },
      modules: [], // 30 modules (1 par jour)
      evaluations: [], // 4 évaluations (jours 7, 14, 21, 28)
      final_exam: null // Examen final
    };

    // Générer les 30 modules quotidiens
    console.log('📚 Génération des 30 modules quotidiens...');
    for (let day = 1; day <= 30; day++) {
      try {
        const module = await this.generateDailyModule(subject, day, studentLevel);
        courseStructure.modules.push(module);
        console.log(`✅ Module jour ${day} généré`);
      } catch (error) {
        console.error(`❌ Erreur module jour ${day}, utilisation du fallback`);
        courseStructure.modules.push(this.generateModuleFallback(subject, day));
      }
    }

    // Générer les évaluations hebdomadaires (récap des modules)
    console.log('📝 Génération des 4 évaluations hebdomadaires...');
    for (const day of [7, 14, 21, 28]) {
      try {
        const evaluation = await this.generateWeeklyEvaluation(
          subject,
          day,
          courseStructure.modules.slice(0, day)
        );
        courseStructure.evaluations.push(evaluation);
        console.log(`✅ Évaluation semaine ${day/7} générée`);
      } catch (error) {
        console.error(`❌ Erreur évaluation jour ${day}, utilisation du fallback`);
        courseStructure.evaluations.push(this.generateEvaluationFallback(subject, day));
      }
    }

    // Générer l'examen final (récap de tout le programme)
    console.log('🎓 Génération de l\'examen final...');
    try {
      courseStructure.final_exam = await this.generateFinalExam(
        subject,
        courseStructure.modules
      );
      console.log('✅ Examen final généré');
    } catch (error) {
      console.error('❌ Erreur examen final, utilisation du fallback');
      courseStructure.final_exam = this.generateFinalExamFallback(subject);
    }

    console.log('🎉 Cours complet généré avec succès !');
    return courseStructure;
  },

  // Générer un module quotidien complet (leçon + exercices + QCM/Quiz)
  async generateDailyModule(subject, dayNumber, level) {
    const weekNumber = Math.ceil(dayNumber / 7);
    
    const prompt = `Tu es un expert pédagogique. Génère un module d'apprentissage complet pour le jour ${dayNumber} d'un cours de 30 jours sur "${subject}" (niveau ${level}).

IMPORTANT : Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après.

Le module doit contenir :
1. Un titre engageant et spécifique
2. 5-8 étapes de cours TRÈS DÉTAILLÉES (chaque étape doit contenir AU MINIMUM 8-12 paragraphes complets)
3. 2-3 exercices pratiques avec solutions complètes
4. Un quiz de 5 questions QCM (toutes avec 4 options de réponse)

CRUCIAL : Chaque étape doit être un COURS COMPLET ET DÉTAILLÉ avec :

**Introduction (3-4 paragraphes)** :
- Présentation du concept avec contexte
- Pourquoi c'est important
- Ce que l'étudiant va apprendre
- Prérequis si nécessaire

**Explications détaillées (4-5 paragraphes)** :
- Définition précise du concept
- Comment ça fonctionne en profondeur
- Les différentes variantes ou approches
- Comparaison avec d'autres concepts similaires
- Explication des termes techniques

**Exemples concrets (3-4 paragraphes + code)** :
- Exemple simple pour commencer
- Exemple intermédiaire
- Exemple avancé
- Code commenté ligne par ligne
- Explication de chaque partie du code

**Cas d'usage pratiques (3-4 paragraphes)** :
- Quand utiliser ce concept
- Dans quels projets réels
- Exemples d'applications concrètes
- Scénarios d'utilisation courants

**Bonnes pratiques (3-4 paragraphes)** :
- Les meilleures façons d'utiliser ce concept
- Les erreurs courantes à éviter
- Les pièges et comment les contourner
- Conseils d'experts
- Optimisations possibles

**Résumé (2 paragraphes)** :
- Récapitulatif des points clés
- Ce qu'il faut retenir absolument

CHAQUE ÉTAPE DOIT FAIRE AU MINIMUM 1000 MOTS (environ 15-20 paragraphes).
SOIS TRÈS VERBEUX ET DÉTAILLÉ. N'hésite pas à répéter et à expliquer plusieurs fois les concepts importants.

Format JSON EXACT à respecter :
{
  "day_number": ${dayNumber},
  "title": "Titre spécifique du module",
  "content": {
    "steps": [
      "Étape 1 : [Titre de l'étape]\\n\\nIntroduction :\\n[3-4 paragraphes d'introduction détaillée du concept avec contexte, importance, objectifs d'apprentissage et prérequis]\\n\\nExplications détaillées :\\n[4-5 paragraphes avec définitions précises, fonctionnement en profondeur, variantes, comparaisons et explications des termes techniques]\\n\\nExemples concrets :\\n[3-4 paragraphes avec exemples progressifs (simple, intermédiaire, avancé) et code commenté ligne par ligne]\\n\\n[Code d'exemple avec commentaires détaillés]\\n\\nCas d'usage pratiques :\\n[3-4 paragraphes sur quand utiliser ce concept, dans quels projets, applications concrètes et scénarios courants]\\n\\nBonnes pratiques :\\n[3-4 paragraphes sur les meilleures façons d'utiliser, erreurs à éviter, pièges, conseils d'experts et optimisations]\\n\\nRésumé :\\n[2 paragraphes récapitulatifs des points clés et ce qu'il faut absolument retenir]",
      "Étape 2 : [Même structure TRÈS détaillée avec 15-20 paragraphes]",
      "Étape 3 : [Même structure TRÈS détaillée avec 15-20 paragraphes]",
      "Étape 4 : [Même structure TRÈS détaillée avec 15-20 paragraphes]",
      "Étape 5 : [Même structure TRÈS détaillée avec 15-20 paragraphes]"
    ]
  },
  "exercises": [
    {
      "title": "Exercice 1 : Titre de l'exercice",
      "description": "Description détaillée de ce qu'il faut faire",
      "solution": "Solution complète de l'exercice"
    },
    {
      "title": "Exercice 2 : Titre de l'exercice",
      "description": "Description détaillée de ce qu'il faut faire",
      "solution": "Solution complète de l'exercice"
    }
  ],
  "daily_quiz": {
    "questions": [
      {
        "type": "qcm",
        "question": "Question QCM 1 ?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option correcte"
      },
      {
        "type": "qcm",
        "question": "Question QCM 2 ?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option correcte"
      },
      {
        "type": "qcm",
        "question": "Question QCM 3 ?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option correcte"
      },
      {
        "type": "qcm",
        "question": "Question QCM 4 ?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option correcte"
      },
      {
        "type": "qcm",
        "question": "Question QCM 5 ?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correct_answer": "Option correcte"
      }
    ]
  },
  "estimated_duration": 120
}`;

    try {
      const result = await callGeminiWithRotation(prompt, {
        model: "gemini-flash-lite-latest",
        temperature: 0.7,
        maxOutputTokens: 16384 // Augmenté pour permettre du contenu beaucoup plus long
      });
      
      return result;
    } catch (error) {
      console.error(`Erreur génération module jour ${dayNumber}:`, error.message);
      return this.generateModuleFallback(subject, dayNumber);
    }
  },

  // Générer une évaluation hebdomadaire (récap de la semaine)
  async generateWeeklyEvaluation(subject, dayNumber, previousModules) {
    const weekNumber = dayNumber / 7;
    const modulesContext = previousModules
      .slice(-7)
      .map(m => `- Jour ${m.day_number}: ${m.title}`)
      .join('\n');
    
    const prompt = `Tu es un expert pédagogique. Génère une évaluation hebdomadaire (semaine ${weekNumber}) pour un cours sur "${subject}".

IMPORTANT : Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après.

Cette évaluation est un RÉCAPITULATIF des modules de la semaine :
${modulesContext}

L'évaluation doit :
- Couvrir tous les concepts des modules de la semaine
- Contenir EXACTEMENT 10 questions (6 QCM + 4 questions ouvertes)
- Tester la compréhension globale de la semaine
- Être progressive (facile → difficile)

Format JSON EXACT à respecter :
{
  "day_number": ${dayNumber},
  "week_number": ${weekNumber},
  "title": "Évaluation Semaine ${weekNumber} - ${subject}",
  "questions": [
    {
      "type": "qcm",
      "question": "Question ?",
      "options": ["Option A", "Option B", "Option C", "Option D"]
    },
    {
      "type": "open",
      "question": "Question ouverte ?"
    }
  ],
  "correct_answers": ["Réponse 1", "Réponse 2", ...]
}

IMPORTANT : Exactement 10 questions (6 QCM + 4 ouvertes)`;

    try {
      const result = await callGeminiWithRotation(prompt, {
        model: "gemini-flash-lite-latest",
        temperature: 0.7,
        maxOutputTokens: 3072
      });
      
      return result;
    } catch (error) {
      console.error(`Erreur génération évaluation jour ${dayNumber}:`, error.message);
      return this.generateEvaluationFallback(subject, dayNumber);
    }
  },

  // Générer l'examen final (récap de tout le programme)
  async generateFinalExam(subject, allModules) {
    const modulesContext = allModules
      .map(m => `- Jour ${m.day_number}: ${m.title}`)
      .join('\n');
    
    const prompt = `Tu es un expert pédagogique. Génère un examen final complet pour un cours de 30 jours sur "${subject}".

IMPORTANT : Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après.

Cet examen est un RÉCAPITULATIF COMPLET de tout le programme :
${modulesContext}

L'examen doit :
- Couvrir TOUS les concepts des 30 jours de formation
- Contenir EXACTEMENT 30 questions (20 QCM + 10 questions ouvertes)
- Tester la maîtrise globale du sujet
- Inclure des questions de synthèse
- Être équilibré entre tous les modules

Format JSON EXACT à respecter :
{
  "title": "Examen Final - ${subject}",
  "questions": [
    {
      "type": "qcm",
      "question": "Question ?",
      "options": ["Option A", "Option B", "Option C", "Option D"]
    },
    {
      "type": "open",
      "question": "Question de synthèse ?"
    }
  ],
  "correct_answers": ["Réponse 1", "Réponse 2", ...]
}

IMPORTANT : Exactement 30 questions (20 QCM + 10 ouvertes)`;

    try {
      const result = await callGeminiWithRotation(prompt, {
        model: "gemini-flash-lite-latest",
        temperature: 0.7,
        maxOutputTokens: 4096
      });
      
      return result;
    } catch (error) {
      console.error('Erreur génération examen final:', error.message);
      return this.generateFinalExamFallback(subject);
    }
  },

  // Fallback : génération basique d'un module sans IA
  generateModuleFallback(subject, dayNumber) {
    const weekNumber = Math.ceil(dayNumber / 7);
    const dayInWeek = ((dayNumber - 1) % 7) + 1;

    return {
      day_number: dayNumber,
      title: `${subject} - Semaine ${weekNumber}, Jour ${dayInWeek}`,
      content: {
        steps: [
          `Introduction aux concepts du jour ${dayNumber}`,
          `Comprendre les fondamentaux de cette partie de ${subject}`,
          `Étudier les exemples pratiques et cas d'usage`,
          `Approfondir avec des démonstrations`,
          `Synthèse et points clés à retenir`
        ]
      },
      exercises: [
        {
          title: `Exercice pratique ${dayNumber}.1`,
          description: `Appliquez les concepts appris aujourd'hui sur ${subject}`,
          solution: `Solution de l'exercice ${dayNumber}.1`
        },
        {
          title: `Exercice pratique ${dayNumber}.2`,
          description: `Mettez en pratique vos nouvelles compétences`,
          solution: `Solution de l'exercice ${dayNumber}.2`
        }
      ],
      daily_quiz: {
        questions: [
          {
            type: "qcm",
            question: `Quel est le concept principal du jour ${dayNumber} ?`,
            options: [
              "Concept A",
              "Concept B",
              "Concept C",
              "Concept D"
            ],
            correct_answer: "Concept A"
          },
          {
            type: "qcm",
            question: `Comment appliquer ${subject} dans ce contexte ?`,
            options: [
              "Méthode 1",
              "Méthode 2",
              "Méthode 3",
              "Méthode 4"
            ],
            correct_answer: "Méthode 1"
          },
          {
            type: "qcm",
            question: `Quelle est la meilleure pratique pour ${subject} ?`,
            options: [
              "Pratiquer régulièrement",
              "Lire uniquement",
              "Mémoriser",
              "Ignorer les exercices"
            ],
            correct_answer: "Pratiquer régulièrement"
          },
          {
            type: "open",
            question: `Expliquez en quelques mots ce que vous avez appris aujourd'hui.`,
            correct_answer: "Réponse libre basée sur le contenu du jour"
          },
          {
            type: "open",
            question: `Donnez un exemple d'application pratique.`,
            correct_answer: "Réponse libre avec exemple concret"
          }
        ]
      },
      estimated_duration: 120
    };
  },

  generateEvaluationFallback(subject, dayNumber) {
    const weekNumber = dayNumber / 7;
    
    return {
      day_number: dayNumber,
      week_number: weekNumber,
      title: `Évaluation Semaine ${weekNumber} - ${subject}`,
      questions: [
        {
          type: "qcm",
          question: `Quel est le concept principal de la semaine ${weekNumber} ?`,
          options: [
            "Les fondamentaux",
            "Les concepts avancés",
            "Les applications pratiques",
            "La théorie pure"
          ]
        },
        {
          type: "qcm",
          question: `Comment appliquer ${subject} dans un contexte réel ?`,
          options: [
            "Pratiquer régulièrement",
            "Lire uniquement",
            "Regarder des vidéos",
            "Mémoriser par cœur"
          ]
        },
        {
          type: "open",
          question: `Résumez les concepts clés appris cette semaine sur ${subject}.`
        },
        {
          type: "qcm",
          question: `Quelle est la meilleure méthode pour progresser en ${subject} ?`,
          options: [
            "Combiner théorie et pratique",
            "Théorie uniquement",
            "Pratique uniquement",
            "Aucune des réponses"
          ]
        },
        {
          type: "open",
          question: `Donnez un exemple concret d'application de ce que vous avez appris cette semaine.`
        },
        {
          type: "qcm",
          question: `Quel module de la semaine vous a semblé le plus important ?`,
          options: [
            `Module ${dayNumber - 6}`,
            `Module ${dayNumber - 3}`,
            `Module ${dayNumber}`,
            "Tous également"
          ]
        }
      ],
      correct_answers: [
        "Les fondamentaux",
        "Pratiquer régulièrement",
        "Réponse libre basée sur les modules de la semaine",
        "Combiner théorie et pratique",
        "Réponse libre avec exemple concret",
        "Tous également"
      ]
    };
  },

  generateFinalExamFallback(subject) {
    return {
      questions: [
        {
          type: "qcm",
          question: `Qu'avez-vous appris de plus important durant cette formation en ${subject} ?`,
          options: [
            "Les concepts fondamentaux",
            "Les techniques avancées",
            "Les applications pratiques",
            "Tout ce qui précède"
          ]
        },
        {
          type: "qcm",
          question: `Comment évaluez-vous votre progression en ${subject} ?`,
          options: [
            "Excellente",
            "Bonne",
            "Moyenne",
            "À améliorer"
          ]
        },
        {
          type: "open",
          question: `Décrivez le projet ou l'application que vous pourriez créer avec vos nouvelles compétences en ${subject}.`
        },
        {
          type: "qcm",
          question: `Quelle est la prochaine étape après cette formation ?`,
          options: [
            "Pratiquer davantage",
            "Suivre une formation avancée",
            "Créer des projets personnels",
            "Toutes ces réponses"
          ]
        },
        {
          type: "open",
          question: `Quels sont les trois concepts les plus importants que vous retiendrez de ${subject} ?`
        }
      ],
      correct_answers: [
        "Tout ce qui précède",
        "Excellente",
        "Réponse libre avec description de projet",
        "Toutes ces réponses",
        "Réponse libre avec 3 concepts clés"
      ]
    };
  }
};

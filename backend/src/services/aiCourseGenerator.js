// Service de gÉ©nÉ©ration de cours avec IA (Mistral uniquement)
import { callMistralWithRotation } from '../config/mistral.js';

export const aiCourseGenerator = {
  // GÉ©nÉ©rer un cours complet de 30 jours dÉ¨s l'inscription
  async generateCompleteCourse(subject, studentLevel = 'dÉ©butant') {
    const courseId = crypto.randomUUID();

    console.log(`ðŸŽ“ GÉ©nÉ©ration du cours complet "${subject}" (30 jours)...`);

    // Structure du cours
    const courseStructure = {
      course_id: courseId,
      course_info: {
        title: `Formation complÉ¨te en ${subject}`,
        description: `Cours de 30 jours pour maÉ®triser ${subject}`,
        subject: subject,
        level: studentLevel
      },
      modules: [], // 30 modules (1 par jour)
      evaluations: [], // 4 É©valuations (jours 7, 14, 21, 28)
      final_exam: null // Examen final
    };

    // GÉ©nÉ©rer les 30 modules quotidiens
    console.log('ðŸ“š GÉ©nÉ©ration des 30 modules quotidiens...');
    for (let day = 1; day <= 30; day++) {
      try {
        const module = await this.generateDailyModule(subject, day, studentLevel);
        courseStructure.modules.push(module);
        console.log(`œ… Module jour ${day} gÉ©nÉ©rÉ©`);
      } catch (error) {
        console.error(`Œ Erreur module jour ${day}, utilisation du fallback`);
        courseStructure.modules.push(this.generateModuleFallback(subject, day));
      }
    }

    // GÉ©nÉ©rer les É©valuations hebdomadaires (rÉ©cap des modules)
    console.log('ðŸ“ GÉ©nÉ©ration des 4 É©valuations hebdomadaires...');
    for (const day of [7, 14, 21, 28]) {
      try {
        const evaluation = await this.generateWeeklyEvaluation(
          subject,
          day,
          courseStructure.modules.slice(0, day)
        );
        courseStructure.evaluations.push(evaluation);
        console.log(`œ… É‰valuation semaine ${day / 7} gÉ©nÉ©rÉ©e`);
      } catch (error) {
        console.error(`Œ Erreur É©valuation jour ${day}, utilisation du fallback`);
        courseStructure.evaluations.push(this.generateEvaluationFallback(subject, day));
      }
    }

    // GÉ©nÉ©rer l'examen final (rÉ©cap de tout le programme)
    console.log('ðŸŽ“ GÉ©nÉ©ration de l\'examen final...');
    try {
      courseStructure.final_exam = await this.generateFinalExam(
        subject,
        courseStructure.modules
      );
      console.log('œ… Examen final gÉ©nÉ©rÉ©');
    } catch (error) {
      console.error('Œ Erreur examen final, utilisation du fallback');
      courseStructure.final_exam = this.generateFinalExamFallback(subject);
    }

    console.log('ðŸŽ‰ Cours complet gÉ©nÉ©rÉ© avec succÉ¨s !');
    return courseStructure;
  },

  // Générer un module quotidien complet avec Mistral (leçon + exercices + QCM/Quiz)
  async generateDailyModule(subject, dayNumber, level) {
    const prompt = `Tu es un expert pédagogique de haut niveau. Génère un module d'apprentissage complet pour le jour ${dayNumber} d'un cours de 30 jours sur "${subject}" (niveau ${level}).

IMPORTANT : Réponds UNIQUEMENT avec un JSON valide, sans texte avant ou après.

Le module doit contenir :
1. Un titre engageant et spécifique
2. EXACTEMENT 7 étapes de cours DÉTAILLÉES (chaque étape doit faire entre 150 et 500 mots)
3. 3 exercices pratiques avec solutions complètes
4. Un quiz de 5 questions QCM (toutes avec 4 options de réponse)

CRUCIAL : Chaque étape doit être riche en contenu :
- Introduction du concept
- Explications approfondies avec exemples concrets
- Code ou démonstration pratique (si pertinent)
- Points clés à retenir

Format JSON EXACT à respecter :
{
  "day_number": ${dayNumber},
  "title": "Titre spécifique du module",
  "content": {
    "steps": [
      "Étape 1 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 2 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 3 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 4 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 5 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 6 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]",
      "Étape 7 : [Titre]\\n\\n[Contenu détaillé 150-500 mots]"
    ]
  },
  "exercises": [
    {
      "title": "Exercice 1 : Titre",
      "description": "Description détaillée",
      "solution": "Solution complète"
    },
    {
      "title": "Exercice 2 : Titre",
      "description": "Description détaillée",
      "solution": "Solution complète"
    },
    {
      "title": "Exercice 3 : Titre",
      "description": "Description détaillée",
      "solution": "Solution complète"
    }
  ],
  "daily_quiz": {
    "questions": [
      {"type": "qcm", "question": "Question 1 ?", "options": ["A", "B", "C", "D"], "correct_answer": "Réponse"},
      {"type": "qcm", "question": "Question 2 ?", "options": ["A", "B", "C", "D"], "correct_answer": "Réponse"},
      {"type": "qcm", "question": "Question 3 ?", "options": ["A", "B", "C", "D"], "correct_answer": "Réponse"},
      {"type": "qcm", "question": "Question 4 ?", "options": ["A", "B", "C", "D"], "correct_answer": "Réponse"},
      {"type": "qcm", "question": "Question 5 ?", "options": ["A", "B", "C", "D"], "correct_answer": "Réponse"}
    ]
  },
  "estimated_duration": 120
}`;

    try {
      const result = await callMistralWithRotation(prompt, {
        model: 'open-mixtral-8x7b',
        temperature: 0.7,
        maxTokens: 8000
      });

      console.log(`✅ Module complet généré avec Mistral pour jour ${dayNumber}`);
      return result;
    } catch (error) {
      console.error(`❌ Erreur Mistral pour jour ${dayNumber}:`, error.message);
      return this.generateModuleFallback(subject, dayNumber);
    }
  },

  // GÉ©nÉ©rer une É©valuation hebdomadaire avec Mistral (rÉ©cap de la semaine)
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
      const result = await callMistralWithRotation(prompt, {
        model: 'open-mixtral-8x7b',
        temperature: 0.7,
        maxTokens: 4000
      });

      console.log(`œ… É‰valuation gÉ©nÉ©rÉ©e avec Mistral pour jour ${dayNumber}`);
      return result;
    } catch (error) {
      console.error(`Œ Erreur Mistral É©valuation jour ${dayNumber}:`, error.message);
      return this.generateEvaluationFallback(subject, dayNumber);
    }
  },

  // GÉ©nÉ©rer l'examen final avec Mistral (rÉ©cap de tout le programme)
  async generateFinalExam(subject, allModules) {
    const modulesContext = allModules
      .map(m => `- Jour ${m.day_number}: ${m.title}`)
      .join('\n');

    const prompt = `Tu es un expert pédagogique de haut niveau. Génère un examen final complet pour un cours de 30 jours sur "${subject}".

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
      const result = await callMistralWithRotation(prompt, {
        model: 'open-mixtral-8x7b',
        temperature: 0.7,
        maxTokens: 6000
      });

      console.log('œ… Examen final gÉ©nÉ©rÉ© avec Mistral');
      return result;
    } catch (error) {
      console.error('Œ Erreur Mistral examen final:', error.message);
      return this.generateFinalExamFallback(subject);
    }
  },

  // Fallback : gÉ©nÉ©ration basique d'un module sans IA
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
          `É‰tudier les exemples pratiques et cas d'usage`,
          `Approfondir avec des dÉ©monstrations`,
          `SynthÉ¨se et points clÉ©s É  retenir`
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
          description: `Mettez en pratique vos nouvelles compÉ©tences`,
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
              "MÉ©thode 1",
              "MÉ©thode 2",
              "MÉ©thode 3",
              "MÉ©thode 4"
            ],
            correct_answer: "MÉ©thode 1"
          },
          {
            type: "qcm",
            question: `Quelle est la meilleure pratique pour ${subject} ?`,
            options: [
              "Pratiquer rÉ©guliÉ¨rement",
              "Lire uniquement",
              "MÉ©moriser",
              "Ignorer les exercices"
            ],
            correct_answer: "Pratiquer rÉ©guliÉ¨rement"
          },
          {
            type: "open",
            question: `Expliquez en quelques mots ce que vous avez appris aujourd'hui.`,
            correct_answer: "RÉ©ponse libre basÉ©e sur le contenu du jour"
          },
          {
            type: "open",
            question: `Donnez un exemple d'application pratique.`,
            correct_answer: "RÉ©ponse libre avec exemple concret"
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
      title: `É‰valuation Semaine ${weekNumber} - ${subject}`,
      questions: [
        {
          type: "qcm",
          question: `Quel est le concept principal de la semaine ${weekNumber} ?`,
          options: [
            "Les fondamentaux",
            "Les concepts avancÉ©s",
            "Les applications pratiques",
            "La thÉ©orie pure"
          ]
        },
        {
          type: "qcm",
          question: `Comment appliquer ${subject} dans un contexte rÉ©el ?`,
          options: [
            "Pratiquer rÉ©guliÉ¨rement",
            "Lire uniquement",
            "Regarder des vidÉ©os",
            "MÉ©moriser par cÅ“ur"
          ]
        },
        {
          type: "open",
          question: `RÉ©sumez les concepts clÉ©s appris cette semaine sur ${subject}.`
        },
        {
          type: "qcm",
          question: `Quelle est la meilleure mÉ©thode pour progresser en ${subject} ?`,
          options: [
            "Combiner thÉ©orie et pratique",
            "ThÉ©orie uniquement",
            "Pratique uniquement",
            "Aucune des rÉ©ponses"
          ]
        },
        {
          type: "open",
          question: `Donnez un exemple concret d'application de ce que vous avez appris cette semaine.`
        },
        {
          type: "qcm",
          question: `Quel module de la semaine vous a semblÉ© le plus important ?`,
          options: [
            `Module ${dayNumber - 6}`,
            `Module ${dayNumber - 3}`,
            `Module ${dayNumber}`,
            "Tous É©galement"
          ]
        }
      ],
      correct_answers: [
        "Les fondamentaux",
        "Pratiquer rÉ©guliÉ¨rement",
        "RÉ©ponse libre basÉ©e sur les modules de la semaine",
        "Combiner thÉ©orie et pratique",
        "RÉ©ponse libre avec exemple concret",
        "Tous É©galement"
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
            "Les techniques avancÉ©es",
            "Les applications pratiques",
            "Tout ce qui prÉ©cÉ¨de"
          ]
        },
        {
          type: "qcm",
          question: `Comment É©valuez-vous votre progression en ${subject} ?`,
          options: [
            "Excellente",
            "Bonne",
            "Moyenne",
            "É€ amÉ©liorer"
          ]
        },
        {
          type: "open",
          question: `DÉ©crivez le projet ou l'application que vous pourriez crÉ©er avec vos nouvelles compÉ©tences en ${subject}.`
        },
        {
          type: "qcm",
          question: `Quelle est la prochaine É©tape aprÉ¨s cette formation ?`,
          options: [
            "Pratiquer davantage",
            "Suivre une formation avancÉ©e",
            "CrÉ©er des projets personnels",
            "Toutes ces rÉ©ponses"
          ]
        },
        {
          type: "open",
          question: `Quels sont les trois concepts les plus importants que vous retiendrez de ${subject} ?`
        }
      ],
      correct_answers: [
        "Tout ce qui prÉ©cÉ¨de",
        "Excellente",
        "RÉ©ponse libre avec description de projet",
        "Toutes ces rÉ©ponses",
        "RÉ©ponse libre avec 3 concepts clÉ©s"
      ]
    };
  },

  // GÉ©nÉ©rer un cursus accÉ©lÉ©rÉ© pour un groupe d'entreprise (15 jours)
  async generateGroupCourse(topic, difficulty) {
    console.log(`ðŸš€ GÉ©nÉ©ration du cours de groupe: ${topic} (Niveau ${difficulty})`);

    // GÉ©nÉ©ration de la structure de base (15 jours)
    const courseStructure = {
      course_id: crypto.randomUUID(),
      course_info: {
        title: `Cursus Pro : ${topic}`,
        description: `Formation intensive conÉ§ue pour les É©quipes d'entreprise. Niveau ${difficulty}.`,
        subject: topic,
        level: difficulty
      },
      modules: [],
      evaluations: [],
      final_exam: null
    };

    // Pour l'instant, on gÉ©nÉ¨re 5 modules clÉ©s pour aller plus vite (simulation 'fast track')
    // Dans une version complÉ¨te, on ferait les 15 jours
    const modulesToGenerate = 5;

    for (let i = 1; i <= modulesToGenerate; i++) {
      try {
        const module = await this.generateDailyModule(topic, i, difficulty);
        // On É©tale ces 5 modules sur les 15 jours pour le planning
        module.day_number = i * 3; // Jour 3, 6, 9, 12, 15
        courseStructure.modules.push(module);
        console.log(`œ… Module pro ${i} gÉ©nÉ©rÉ©`);
      } catch (error) {
        console.error(`Œ Erreur module pro ${i}:`, error.message);
        courseStructure.modules.push(this.generateModuleFallback(topic, i * 3));
      }
    }

    // É‰valuation finale
    try {
      courseStructure.final_exam = await this.generateFinalExam(topic, courseStructure.modules);
    } catch (error) {
      courseStructure.final_exam = this.generateFinalExamFallback(topic);
    }

    return courseStructure;
  }
};

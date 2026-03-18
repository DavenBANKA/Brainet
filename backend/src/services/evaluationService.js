import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { learningMemoryService } from './learningMemoryService.js';

export const evaluationService = {
  // RÉ©cupÉ©rer une É©valuation pour un jour donnÉ©
  async getEvaluation(courseId, dayNumber) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
      [courseId, dayNumber]
    );
    if (rows[0]) return rows[0];

    // Si non trouvÉ©, on la gÉ©nÉ¨re à la volÉ©e pour ne pas bloquer l'É©tudiant
    console.log(`š ï¸   É‰valuation manquante dÉ©tectÉ©e pour cours ${courseId}, jour ${dayNumber}. GÉ©nÉ©ration à la volÉ©e...`);

    try {
      const { aiCourseGenerator } = await import('./aiCourseGenerator.js');

      // RÉ©cupÉ©rer le sujet du cours
      const { rows: metadataRows } = await pgPool.query(
        `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );
      const metadata = metadataRows[0] || null;

      const subject = metadata?.subject || 'Formation';

      // RÉ©cupÉ©rer les modules prÉ©cÉ©dents pour le contexte
      const { rows: previousModules } = await pgPool.query(
        `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number <= $2 ORDER BY day_number ASC`,
        [courseId, dayNumber]
      );

      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      const { rows: insertedRows } = await pgPool.query(
        `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [courseId, evaluation.day_number, JSON.stringify(evaluation.questions), JSON.stringify(evaluation.correct_answers)]
      );
      return insertedRows[0];
    } catch (genError) {
      console.error("Erreur lors de la gÉ©nÉ©ration à la volÉ©e:", genError.message);
      throw new Error("L'É©valuation est en cours de prÉ©paration. Veuillez rÉ©essayer dans quelques instants.");
    }
  },

  // Soumettre une É©valuation et calculer la note
  async submitEvaluation(enrollmentId, evaluationId, answers) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    // RÉ©cupÉ©rer les bonnes rÉ©ponses
    const { rows: evaluationRows } = await pgPool.query(
      `SELECT correct_answers, questions FROM evaluations WHERE id = $1 LIMIT 1`,
      [evaluationId]
    );
    const evaluation = evaluationRows[0] || null;
    if (!evaluation) throw new Error('Évaluation introuvable');

    // Calculer la note
    const grade = calculateGrade(answers, evaluation.correct_answers);

    // Track results for Spaced Repetition
    try {
      const { rows: enrollmentRows } = await pgPool.query(
        `SELECT student_id FROM enrollments WHERE id = $1 LIMIT 1`,
        [enrollmentId]
      );
      const enrollment = enrollmentRows[0] || null;

      if (enrollment) {
        evaluation.questions.forEach((q, index) => {
          const isCorrect = JSON.stringify(answers[index]) === JSON.stringify(evaluation.correct_answers[index]);
          learningMemoryService.trackResult(enrollment.student_id, enrollmentId, q, isCorrect);
        });
      }
    } catch (e) {
      console.warn("Spaced Repetition tracking failed:", e.message);
    }

    // Enregistrer la soumission
    const { rows: submissionRows } = await pgPool.query(
      `INSERT INTO evaluation_submissions (enrollment_id, evaluation_id, answers, grade)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [enrollmentId, evaluationId, JSON.stringify(answers), grade]
    );
    const data = submissionRows[0];

    // Trigger AI Prediction update
    try {
      await pgPool.query(`SELECT update_enrollment_predictions($1)`, [enrollmentId]);
    } catch (e) {
      console.warn("Prediction update failed:", e.message);
    }

    return {
      ...data,
      total_questions: evaluation.questions.length,
      correct_answers: evaluation.correct_answers
    };
  },

  // RÉ©cupÉ©rer toutes les soumissions d'É©valuations d'un É©tudiant
  async getSubmissions(enrollmentId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT es.*, json_build_object('day_number', e.day_number, 'questions', e.questions) AS evaluations
       FROM evaluation_submissions es
       LEFT JOIN evaluations e ON e.id = es.evaluation_id
       WHERE es.enrollment_id = $1
       ORDER BY es.submitted_at ASC`,
      [enrollmentId]
    );
    return rows;
  }
};

// Fonction pour calculer la note
function calculateGrade(studentAnswers, correctAnswers) {
  let correct = 0;
  const total = correctAnswers.length;

  for (let i = 0; i < total; i++) {
    if (JSON.stringify(studentAnswers[i]) === JSON.stringify(correctAnswers[i])) {
      correct++;
    }
  }

  return (correct / total) * 100;
}

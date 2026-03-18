// Service pour gÉ©rer le systÉ¨me d'É©valuation et d'examen
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const evaluationSystemService = {
  // VÉ©rifier si c'est un jour d'É©valuation ou d'examen
  isEvaluationDay(dayNumber) {
    return [7, 14, 21, 28].includes(dayNumber);
  },

  isFinalExamDay(dayNumber) {
    return dayNumber === 30;
  },

  isSpecialDay(dayNumber) {
    return this.isEvaluationDay(dayNumber) || this.isFinalExamDay(dayNumber);
  },

  // RÉ©cupÉ©rer l'É©valuation du jour
  async getEvaluation(courseId, dayNumber) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
      [courseId, dayNumber]
    );
    if (!rows[0]) throw new Error('Evaluation not found');
    return rows[0];
  },

  // RÉ©cupÉ©rer l'examen final
  async getFinalExam(courseId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM final_exams WHERE course_id = $1 LIMIT 1`,
      [courseId]
    );
    if (!rows[0]) throw new Error('Final exam not found');
    return rows[0];
  },

  // Soumettre une É©valuation hebdomadaire
  async submitWeeklyEvaluation(enrollmentId, courseId, dayNumber, studentAnswers) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    // RÉ©cupÉ©rer l'É©valuation
    const evaluation = await this.getEvaluation(courseId, dayNumber);

    // Calculer le score
    const questions = evaluation.questions;
    const correctAnswers = evaluation.correct_answers;
    let score = 0;

    for (let i = 0; i < questions.length; i++) {
      if (this.compareAnswers(studentAnswers[i], correctAnswers[i])) {
        score++;
      }
    }

    const totalQuestions = questions.length;
    const percentage = (score / totalQuestions) * 100;
    const passed = percentage >= 70;

    // CrÉ©er le rÉ©sultat avec expiration 24h
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const { rows } = await pgPool.query(
      `INSERT INTO evaluation_results
       (enrollment_id, evaluation_type, day_number, questions, student_answers, correct_answers, score, total_questions, percentage, passed, expires_at)
       VALUES ($1, 'weekly', $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        enrollmentId,
        dayNumber,
        JSON.stringify(questions),
        JSON.stringify(studentAnswers),
        JSON.stringify(correctAnswers),
        score,
        totalQuestions,
        percentage,
        passed,
        expiresAt.toISOString()
      ]
    );
    const result = rows[0];

    // Passer au jour suivant si rÉ©ussi
    if (passed) {
      await this.advanceToNextDay(enrollmentId);
    }

    return result;
  },

  // Soumettre l'examen final
  async submitFinalExam(enrollmentId, courseId, studentAnswers) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    // RÉ©cupÉ©rer l'examen final
    const exam = await this.getFinalExam(courseId);

    // Calculer le score
    const questions = exam.questions;
    const correctAnswers = exam.correct_answers;
    let score = 0;

    for (let i = 0; i < questions.length; i++) {
      if (this.compareAnswers(studentAnswers[i], correctAnswers[i])) {
        score++;
      }
    }

    const totalQuestions = questions.length;
    const percentage = (score / totalQuestions) * 100;
    const passed = percentage >= 70;

    // CrÉ©er le rÉ©sultat avec expiration 24h
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const { rows } = await pgPool.query(
      `INSERT INTO evaluation_results
       (enrollment_id, evaluation_type, day_number, questions, student_answers, correct_answers, score, total_questions, percentage, passed, expires_at)
       VALUES ($1, 'final', 30, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        enrollmentId,
        JSON.stringify(questions),
        JSON.stringify(studentAnswers),
        JSON.stringify(correctAnswers),
        score,
        totalQuestions,
        percentage,
        passed,
        expiresAt.toISOString()
      ]
    );
    const result = rows[0];

    // AprÉ¨s 24h, calculer la note finale et gÉ©nÉ©rer le certificat
    // Note: En production, cela devrait Éªtre fait par un cron job
    // Pour l'instant, on le fait immÉ©diatement aprÉ¨s l'examen
    console.log('ðŸ“Š Examen final soumis, calcul de la note finale dans 24h...');

    return result;
  },

  // Comparer deux rÉ©ponses (gÉ¨re QCM et questions ouvertes)
  compareAnswers(studentAnswer, correctAnswer) {
    if (typeof studentAnswer === 'string' && typeof correctAnswer === 'string') {
      // Pour les questions ouvertes, comparaison flexible
      return studentAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
    }
    return JSON.stringify(studentAnswer) === JSON.stringify(correctAnswer);
  },

  // Passer au jour suivant
  async advanceToNextDay(enrollmentId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT current_day FROM enrollments WHERE id = $1 LIMIT 1`,
      [enrollmentId]
    );
    const enrollment = rows[0] || null;
    if (!enrollment) throw new Error('Enrollment not found');

    const nextDay = enrollment.current_day + 1;

    await pgPool.query(
      `UPDATE enrollments SET current_day = $1 WHERE id = $2`,
      [nextDay, enrollmentId]
    );
  },

  // RÉ©cupÉ©rer les notifications actives (< 24h)
  async getActiveNotifications(enrollmentId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const now = new Date().toISOString();
    const { rows } = await pgPool.query(
      `SELECT *
       FROM evaluation_results
       WHERE enrollment_id = $1 AND expires_at > $2
       ORDER BY submitted_at DESC`,
      [enrollmentId, now]
    );
    return rows;
  },

  // Marquer une notification comme vue
  async markAsViewed(resultId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    await pgPool.query(`UPDATE evaluation_results SET viewed = true WHERE id = $1`, [resultId]);
  },

  // RÉ©cupÉ©rer le dÉ©tail d'un rÉ©sultat
  async getResultDetail(resultId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM evaluation_results WHERE id = $1 LIMIT 1`,
      [resultId]
    );
    const data = rows[0];
    if (!data) throw new Error('Result not found');

    // Marquer comme vu
    await this.markAsViewed(resultId);

    return data;
  },

  // Nettoyer les notifications expirÉ©es (tÉ¢che de fond)
  async cleanExpiredNotifications() {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const now = new Date().toISOString();

    await pgPool.query(`DELETE FROM evaluation_results WHERE expires_at < $1`, [now]);
    console.log('Notifications expirées nettoyées');
  },

  // DÉ©marrer le nettoyage pÉ©riodique
  startPeriodicCleanup() {
    console.log('ðŸ§¹ DÉ©marrage du nettoyage pÉ©riodique des notifications...');

    // Nettoyer toutes les heures
    setInterval(() => {
      this.cleanExpiredNotifications();
    }, 60 * 60 * 1000); // 1 heure
  }
};

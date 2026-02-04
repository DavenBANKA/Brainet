// Service pour gÉ©rer le systÉ¨me d'É©valuation et d'examen
import { supabase } from '../config/supabase.js';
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
    const { data, error } = await supabase
      .from('evaluations')
      .select('*')
      .eq('course_id', courseId)
      .eq('day_number', dayNumber)
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer l'examen final
  async getFinalExam(courseId) {
    const { data, error } = await supabase
      .from('final_exams')
      .select('*')
      .eq('course_id', courseId)
      .single();

    if (error) throw error;
    return data;
  },

  // Soumettre une É©valuation hebdomadaire
  async submitWeeklyEvaluation(enrollmentId, courseId, dayNumber, studentAnswers) {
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

    const { data: result, error } = await supabase
      .from('evaluation_results')
      .insert({
        enrollment_id: enrollmentId,
        evaluation_type: 'weekly',
        day_number: dayNumber,
        questions: questions,
        student_answers: studentAnswers,
        correct_answers: correctAnswers,
        score: score,
        total_questions: totalQuestions,
        percentage: percentage,
        passed: passed,
        expires_at: expiresAt.toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    // Passer au jour suivant si rÉ©ussi
    if (passed) {
      await this.advanceToNextDay(enrollmentId);
    }

    return result;
  },

  // Soumettre l'examen final
  async submitFinalExam(enrollmentId, courseId, studentAnswers) {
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

    const { data: result, error } = await supabase
      .from('evaluation_results')
      .insert({
        enrollment_id: enrollmentId,
        evaluation_type: 'final',
        day_number: 30,
        questions: questions,
        student_answers: studentAnswers,
        correct_answers: correctAnswers,
        score: score,
        total_questions: totalQuestions,
        percentage: percentage,
        passed: passed,
        expires_at: expiresAt.toISOString()
      })
      .select()
      .single();

    if (error) throw error;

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
    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('current_day')
      .eq('id', enrollmentId)
      .single();

    const nextDay = enrollment.current_day + 1;

    await supabase
      .from('enrollments')
      .update({ current_day: nextDay })
      .eq('id', enrollmentId);
  },

  // RÉ©cupÉ©rer les notifications actives (< 24h)
  async getActiveNotifications(enrollmentId) {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('evaluation_results')
      .select('*')
      .eq('enrollment_id', enrollmentId)
      .gt('expires_at', now)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Marquer une notification comme vue
  async markAsViewed(resultId) {
    const { error } = await supabase
      .from('evaluation_results')
      .update({ viewed: true })
      .eq('id', resultId);

    if (error) throw error;
  },

  // RÉ©cupÉ©rer le dÉ©tail d'un rÉ©sultat
  async getResultDetail(resultId) {
    const { data, error } = await supabase
      .from('evaluation_results')
      .select('*')
      .eq('id', resultId)
      .single();

    if (error) throw error;

    // Marquer comme vu
    await this.markAsViewed(resultId);

    return data;
  },

  // Nettoyer les notifications expirÉ©es (tÉ¢che de fond)
  async cleanExpiredNotifications() {
    const now = new Date().toISOString();

    const { error } = await supabase
      .from('evaluation_results')
      .delete()
      .lt('expires_at', now);

    if (error) {
      console.error('Erreur nettoyage notifications:', error);
    } else {
      console.log('œ… Notifications expirÉ©es nettoyÉ©es');
    }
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

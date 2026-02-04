import { supabase } from '../config/supabase.js';
import { learningMemoryService } from './learningMemoryService.js';

export const evaluationService = {
  // RÉ©cupÉ©rer une É©valuation pour un jour donnÉ©
  async getEvaluation(courseId, dayNumber) {
    const { data, error } = await supabase
      .from('evaluations')
      .select('*')
      .eq('course_id', courseId)
      .eq('day_number', dayNumber)
      .maybeSingle();

    if (data) return data;

    // Si non trouvÉ©, on la gÉ©nÉ¨re à la volÉ©e pour ne pas bloquer l'É©tudiant
    console.log(`š ï¸   É‰valuation manquante dÉ©tectÉ©e pour cours ${courseId}, jour ${dayNumber}. GÉ©nÉ©ration à la volÉ©e...`);

    try {
      const { aiCourseGenerator } = await import('./aiCourseGenerator.js');

      // RÉ©cupÉ©rer le sujet du cours
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const subject = metadata?.subject || 'Formation';

      // RÉ©cupÉ©rer les modules prÉ©cÉ©dents pour le contexte
      const { data: previousModules } = await supabase
        .from('daily_modules')
        .select('*')
        .eq('course_id', courseId)
        .lte('day_number', dayNumber)
        .order('day_number', { ascending: true });

      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      const { data: newEval, error: insertError } = await supabase
        .from('evaluations')
        .insert({
          course_id: courseId,
          day_number: evaluation.day_number,
          questions: evaluation.questions,
          correct_answers: evaluation.correct_answers
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return newEval;
    } catch (genError) {
      console.error("Erreur lors de la gÉ©nÉ©ration à la volÉ©e:", genError.message);
      throw new Error("L'É©valuation est en cours de prÉ©paration. Veuillez rÉ©essayer dans quelques instants.");
    }
  },

  // Soumettre une É©valuation et calculer la note
  async submitEvaluation(enrollmentId, evaluationId, answers) {
    // RÉ©cupÉ©rer les bonnes rÉ©ponses
    const { data: evaluation, error: evalError } = await supabase
      .from('evaluations')
      .select('correct_answers, questions')
      .eq('id', evaluationId)
      .single();

    if (evalError) throw evalError;

    // Calculer la note
    const grade = calculateGrade(answers, evaluation.correct_answers);

    // Track results for Spaced Repetition
    try {
      const { data: enrollment } = await supabase
        .from('enrollments')
        .select('student_id')
        .eq('id', enrollmentId)
        .single();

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
    const { data, error } = await supabase
      .from('evaluation_submissions')
      .insert({
        enrollment_id: enrollmentId,
        evaluation_id: evaluationId,
        answers: answers,
        grade: grade
      })
      .select()
      .single();

    if (error) throw error;

    // Trigger AI Prediction update
    try {
      await supabase.rpc('update_enrollment_predictions', { eid: enrollmentId });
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
    const { data, error } = await supabase
      .from('evaluation_submissions')
      .select(`
        *,
        evaluations (day_number, questions)
      `)
      .eq('enrollment_id', enrollmentId)
      .order('submitted_at', { ascending: true });

    if (error) throw error;
    return data;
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

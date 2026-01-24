import { supabase } from '../config/supabase.js';

export const evaluationService = {
  // Récupérer une évaluation pour un jour donné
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

  // Soumettre une évaluation et calculer la note
  async submitEvaluation(enrollmentId, evaluationId, answers) {
    // Récupérer les bonnes réponses
    const { data: evaluation, error: evalError } = await supabase
      .from('evaluations')
      .select('correct_answers, questions')
      .eq('id', evaluationId)
      .single();

    if (evalError) throw evalError;

    // Calculer la note
    const grade = calculateGrade(answers, evaluation.correct_answers);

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

    return {
      ...data,
      total_questions: evaluation.questions.length,
      correct_answers: evaluation.correct_answers
    };
  },

  // Récupérer toutes les soumissions d'évaluations d'un étudiant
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

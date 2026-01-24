import { supabase } from '../config/supabase.js';

export const moduleService = {
  // Récupérer le module du jour pour un étudiant
  async getDailyModule(enrollmentId) {
    // Récupérer l'inscription
    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('id', enrollmentId)
      .single();

    if (enrollError) throw enrollError;

    const currentDay = enrollment.current_day;

    // Récupérer le module du jour
    const { data: module, error: moduleError } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', enrollment.course_id)
      .eq('day_number', currentDay)
      .single();

    if (moduleError) throw moduleError;

    // Vérifier si c'est un jour d'évaluation
    const isEvaluationDay = [7, 14, 21, 28].includes(currentDay);

    return {
      enrollment,
      module,
      current_day: currentDay,
      total_days: enrollment.courses.duration_days,
      is_evaluation_day: isEvaluationDay
    };
  },

  // Marquer un module comme complété et passer au jour suivant
  async completeModule(enrollmentId) {
    const { data: enrollment, error: getError } = await supabase
      .from('enrollments')
      .select('current_day, courses(duration_days)')
      .eq('id', enrollmentId)
      .single();

    if (getError) throw getError;

    const nextDay = enrollment.current_day + 1;
    const maxDays = enrollment.courses.duration_days;

    // Si on dépasse 30 jours, on passe en révision (jour 31)
    const newStatus = nextDay > maxDays ? 'revision' : 'active';

    const { data, error } = await supabase
      .from('enrollments')
      .update({
        current_day: nextDay,
        status: newStatus
      })
      .eq('id', enrollmentId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Soumettre le quiz quotidien et calculer la note
  async submitDailyQuiz(enrollmentId, moduleId, answers) {
    // Récupérer le module pour avoir les bonnes réponses
    const { data: module, error: moduleError } = await supabase
      .from('daily_modules')
      .select('daily_quiz')
      .eq('id', moduleId)
      .single();

    if (moduleError) throw moduleError;

    // Calculer la note
    const questions = module.daily_quiz.questions;
    let correct = 0;
    
    for (let i = 0; i < questions.length; i++) {
      if (JSON.stringify(answers[i]) === JSON.stringify(questions[i].correct_answer)) {
        correct++;
      }
    }

    const grade = (correct / questions.length) * 100;

    // Enregistrer la soumission
    const { data, error } = await supabase
      .from('daily_quiz_submissions')
      .insert({
        enrollment_id: enrollmentId,
        module_id: moduleId,
        answers: answers,
        grade: grade
      })
      .select()
      .single();

    if (error) throw error;

    return {
      ...data,
      total_questions: questions.length,
      correct_answers: correct,
      percentage: grade
    };
  },

  // Récupérer tous les modules d'un cours
  async getAllModules(courseId) {
    const { data, error } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', courseId)
      .order('day_number', { ascending: true });

    if (error) throw error;
    return data;
  },

  // Récupérer un module par son ID
  async getModuleById(moduleId) {
    const { data, error } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('id', moduleId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Module non trouvé
      }
      throw error;
    }
    return data;
  },

  // Soumettre le quiz d'un module spécifique
  async submitModuleQuiz(moduleId, answers) {
    // Récupérer le module pour avoir les bonnes réponses
    const { data: module, error: moduleError } = await supabase
      .from('daily_modules')
      .select('daily_quiz')
      .eq('id', moduleId)
      .single();

    if (moduleError) throw moduleError;

    // Calculer la note
    const questions = module.daily_quiz.questions;
    let correct = 0;
    
    for (let i = 0; i < questions.length; i++) {
      if (answers[i] === questions[i].correct_answer) {
        correct++;
      }
    }

    const percentage = Math.round((correct / questions.length) * 100);
    const passed = percentage >= 80;

    return {
      score: correct,
      total: questions.length,
      percentage: percentage,
      passed: passed
    };
  }
};

import { supabase } from '../config/supabase.js';

export const moduleService = {
  // RÉ©cupÉ©rer le module du jour pour un É©tudiant (Gére Modules, Évaluations et Examens)
  async getDailyModule(enrollmentId) {
    // 1. RÉ©cupÉ©rer l'inscription
    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('id', enrollmentId)
      .single();

    if (enrollError) throw enrollError;

    const currentDay = enrollment.current_day;
    const evaluationDays = [7, 14, 21, 28];
    const isEvaluationDay = evaluationDays.includes(currentDay);
    const isExamDay = currentDay >= 30;

    // 2. Si c'est un jour d'Évaluation, chercher l'évaluation
    if (isEvaluationDay) {
      const { data: evaluation, error: evalError } = await supabase
        .from('evaluations')
        .select('*')
        .eq('course_id', enrollment.course_id)
        .eq('day_number', currentDay)
        .maybeSingle();

      return {
        enrollment,
        evaluation,
        is_evaluation_day: true,
        is_exam_day: false,
        current_day: currentDay,
        total_days: enrollment.courses.duration_days
      };
    }

    // 3. Si c'est l'examen final (Jour 30+)
    if (isExamDay) {
      const { data: exam, error: examError } = await supabase
        .from('final_exams')
        .select('*')
        .eq('course_id', enrollment.course_id)
        .maybeSingle();

      return {
        enrollment,
        exam,
        is_evaluation_day: false,
        is_exam_day: true,
        current_day: currentDay,
        total_days: enrollment.courses.duration_days
      };
    }

    // 4. Sinon, RÉ©cupÉ©rer le module du jour
    const { data: module, error: moduleError } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', enrollment.course_id)
      .eq('day_number', currentDay)
      .maybeSingle();

    return {
      enrollment,
      module,
      current_day: currentDay,
      total_days: enrollment.courses.duration_days,
      is_evaluation_day: false,
      is_exam_day: false
    };
  },

  // Marquer un module comme complÉ©tÉ© et passer au jour suivant
  async completeModule(enrollmentId) {
    const { data: enrollment, error: getError } = await supabase
      .from('enrollments')
      .select('current_day, courses(duration_days)')
      .eq('id', enrollmentId)
      .single();

    if (getError) throw getError;

    const nextDay = enrollment.current_day + 1;
    const maxDays = enrollment.courses.duration_days;

    // Si on dÉ©passe 30 jours, on passe en rÉ©vision (jour 31)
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
    // RÉ©cupÉ©rer le module pour avoir les bonnes rÉ©ponses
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

  // RÉ©cupÉ©rer tous les modules d'un cours
  async getAllModules(courseId) {
    const { data, error } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('course_id', courseId)
      .order('day_number', { ascending: true });

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer un module par son ID
  async getModuleById(moduleId) {
    // VÉ©rifier si c'est un UUID valide pour É©viter les erreurs de cast SQL
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(moduleId)) {
      console.warn(`[ModuleService] ID de module invalide fourni : ${moduleId}`);
      return null;
    }

    const { data, error } = await supabase
      .from('daily_modules')
      .select('*')
      .eq('id', moduleId)
      .maybeSingle();

    if (error) {
      console.error(`[ModuleService] Erreur rÉ©cupÉ©ration module ${moduleId}:`, error.message);
      throw error;
    }
    return data;
  },

  // Soumettre le quiz d'un module spÉ©cifique
  async submitModuleQuiz(moduleId, answers) {
    // RÉ©cupÉ©rer le module pour avoir les bonnes rÉ©ponses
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

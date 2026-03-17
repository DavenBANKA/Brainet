import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const moduleService = {
  // RÉ©cupÉ©rer le module du jour pour un É©tudiant (Gére Modules, Évaluations et Examens)
  async getDailyModule(enrollmentId) {
    // 1. RÉ©cupÉ©rer l'inscription
    let enrollment = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT e.*, row_to_json(c.*) AS courses
           FROM enrollments e
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE e.id = $1
           LIMIT 1`,
          [enrollmentId]
        );
        enrollment = rows[0] || null;
      } catch (pgError) {
        console.warn('PG getDailyModule enrollment failed:', pgError.message);
      }
    }
    if (!enrollment) {
      const { data, error: enrollError } = await supabase
        .from('enrollments')
        .select('*, courses(*)')
        .eq('id', enrollmentId)
        .single();

      if (enrollError) throw enrollError;
      enrollment = data;
    }

    const currentDay = enrollment.current_day;
    const evaluationDays = [7, 14, 21, 28];
    const isEvaluationDay = evaluationDays.includes(currentDay);
    const isExamDay = currentDay >= 30;

    // 2. Si c'est un jour d'Évaluation, chercher l'évaluation
    if (isEvaluationDay) {
      let evaluation = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT * FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
            [enrollment.course_id, currentDay]
          );
          evaluation = rows[0] || null;
        } catch (pgError) {
          console.warn('PG getDailyModule evaluation failed:', pgError.message);
        }
      }
      if (!evaluation) {
        const { data } = await supabase
          .from('evaluations')
          .select('*')
          .eq('course_id', enrollment.course_id)
          .eq('day_number', currentDay)
          .maybeSingle();
        evaluation = data;
      }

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
      let exam = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT * FROM final_exams WHERE course_id = $1 LIMIT 1`,
            [enrollment.course_id]
          );
          exam = rows[0] || null;
        } catch (pgError) {
          console.warn('PG getDailyModule exam failed:', pgError.message);
        }
      }
      if (!exam) {
        const { data } = await supabase
          .from('final_exams')
          .select('*')
          .eq('course_id', enrollment.course_id)
          .maybeSingle();
        exam = data;
      }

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
    let module = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
          [enrollment.course_id, currentDay]
        );
        module = rows[0] || null;
      } catch (pgError) {
        console.warn('PG getDailyModule module failed:', pgError.message);
      }
    }
    if (!module) {
      const { data } = await supabase
        .from('daily_modules')
        .select('*')
        .eq('course_id', enrollment.course_id)
        .eq('day_number', currentDay)
        .maybeSingle();
      module = data;
    }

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
    let enrollment = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT e.current_day, json_build_object('duration_days', c.duration_days) AS courses
           FROM enrollments e
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE e.id = $1
           LIMIT 1`,
          [enrollmentId]
        );
        enrollment = rows[0] || null;
      } catch (pgError) {
        console.warn('PG completeModule enrollment failed:', pgError.message);
      }
    }
    if (!enrollment) {
      const { data, error: getError } = await supabase
        .from('enrollments')
        .select('current_day, courses(duration_days)')
        .eq('id', enrollmentId)
        .single();

      if (getError) throw getError;
      enrollment = data;
    }

    const nextDay = enrollment.current_day + 1;
    const maxDays = enrollment.courses.duration_days;

    // Si on dÉ©passe 30 jours, on passe en rÉ©vision (jour 31)
    const newStatus = nextDay > maxDays ? 'revision' : 'active';

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE enrollments SET current_day = $1, status = $2 WHERE id = $3 RETURNING *`,
          [nextDay, newStatus, enrollmentId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG completeModule update failed:', pgError.message);
      }
    }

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
    let module = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT daily_quiz FROM daily_modules WHERE id = $1 LIMIT 1`,
          [moduleId]
        );
        module = rows[0] || null;
      } catch (pgError) {
        console.warn('PG submitDailyQuiz module fetch failed:', pgError.message);
      }
    }
    if (!module) {
      const { data, error: moduleError } = await supabase
        .from('daily_modules')
        .select('daily_quiz')
        .eq('id', moduleId)
        .single();

      if (moduleError) throw moduleError;
      module = data;
    }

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
    let data = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO daily_quiz_submissions (enrollment_id, module_id, answers, grade)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [enrollmentId, moduleId, JSON.stringify(answers), grade]
        );
        data = rows[0];
      } catch (pgError) {
        console.warn('PG submitDailyQuiz insert failed:', pgError.message);
      }
    }
    if (!data) {
      const { data: supaData, error } = await supabase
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
      data = supaData;
    }

    return {
      ...data,
      total_questions: questions.length,
      correct_answers: correct,
      percentage: grade
    };
  },

  // RÉ©cupÉ©rer tous les modules d'un cours
  async getAllModules(courseId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`,
          [courseId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getAllModules failed:', pgError.message);
      }
    }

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
    if (!moduleId) return null;

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM daily_modules WHERE id = $1 LIMIT 1`,
          [moduleId]
        );
        return rows[0] || null;
      } catch (pgError) {
        console.warn(`[ModuleService] PG getModuleById ${moduleId} failed:`, pgError.message);
      }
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
    let module = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT daily_quiz FROM daily_modules WHERE id = $1 LIMIT 1`,
          [moduleId]
        );
        module = rows[0] || null;
      } catch (pgError) {
        console.warn('PG submitModuleQuiz module fetch failed:', pgError.message);
      }
    }
    if (!module) {
      const { data, error: moduleError } = await supabase
        .from('daily_modules')
        .select('daily_quiz')
        .eq('id', moduleId)
        .single();

      if (moduleError) throw moduleError;
      module = data;
    }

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

import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { learningMemoryService } from './learningMemoryService.js';

export const evaluationService = {
  // RÉ©cupÉ©rer une É©valuation pour un jour donnÉ©
  async getEvaluation(courseId, dayNumber) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
          [courseId, dayNumber]
        );
        if (rows[0]) return rows[0];
      } catch (pgError) {
        console.warn('PG getEvaluation fetch failed:', pgError.message);
      }
    }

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
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows: metadataRows } = await pgPool.query(
            `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
            [courseId]
          );
          metadata = metadataRows[0] || null;
        } catch (pgError) {
          console.warn('PG getEvaluation metadata failed:', pgError.message);
        }
      }
      if (!metadata) {
        const { data: supaMetadata } = await supabase
          .from('course_metadata')
          .select('subject')
          .eq('course_id', courseId)
          .single();
        metadata = supaMetadata;
      }

      const subject = metadata?.subject || 'Formation';

      // RÉ©cupÉ©rer les modules prÉ©cÉ©dents pour le contexte
      let previousModules = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows: moduleRows } = await pgPool.query(
            `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number <= $2 ORDER BY day_number ASC`,
            [courseId, dayNumber]
          );
          previousModules = moduleRows;
        } catch (pgError) {
          console.warn('PG getEvaluation modules failed:', pgError.message);
        }
      }
      if (!previousModules) {
        const { data: supaModules } = await supabase
          .from('daily_modules')
          .select('*')
          .eq('course_id', courseId)
          .lte('day_number', dayNumber)
          .order('day_number', { ascending: true });
        previousModules = supaModules;
      }

      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows: insertedRows } = await pgPool.query(
            `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [courseId, evaluation.day_number, JSON.stringify(evaluation.questions), JSON.stringify(evaluation.correct_answers)]
          );
          return insertedRows[0];
        } catch (pgError) {
          console.warn('PG getEvaluation insert failed:', pgError.message);
        }
      }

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
    let evaluation = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT correct_answers, questions FROM evaluations WHERE id = $1 LIMIT 1`,
          [evaluationId]
        );
        evaluation = rows[0] || null;
      } catch (pgError) {
        console.warn('PG submitEvaluation get evaluation failed:', pgError.message);
      }
    }

    if (!evaluation) {
      const { data: supaEvaluation, error: evalError } = await supabase
        .from('evaluations')
        .select('correct_answers, questions')
        .eq('id', evaluationId)
        .single();

      if (evalError) throw evalError;
      evaluation = supaEvaluation;
    }

    // Calculer la note
    const grade = calculateGrade(answers, evaluation.correct_answers);

    // Track results for Spaced Repetition
    try {
      let enrollment = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT student_id FROM enrollments WHERE id = $1 LIMIT 1`,
            [enrollmentId]
          );
          enrollment = rows[0] || null;
        } catch (pgError) {
          console.warn('PG submitEvaluation enrollment fetch failed:', pgError.message);
        }
      }
      if (!enrollment) {
        const { data: supaEnrollment } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('id', enrollmentId)
          .single();
        enrollment = supaEnrollment;
      }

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
    let data = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO evaluation_submissions (enrollment_id, evaluation_id, answers, grade)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [enrollmentId, evaluationId, JSON.stringify(answers), grade]
        );
        data = rows[0];
      } catch (pgError) {
        console.warn('PG submitEvaluation insert failed:', pgError.message);
      }
    }

    if (!data) {
      const { data: supaData, error } = await supabase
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
      data = supaData;
    }

    // Trigger AI Prediction update
    try {
      if (isPostgresConfigured() && pgPool) {
        await pgPool.query(`SELECT update_enrollment_predictions($1)`, [enrollmentId]);
      } else {
        await supabase.rpc('update_enrollment_predictions', { eid: enrollmentId });
      }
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
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT es.*, json_build_object('day_number', e.day_number, 'questions', e.questions) AS evaluations
           FROM evaluation_submissions es
           LEFT JOIN evaluations e ON e.id = es.evaluation_id
           WHERE es.enrollment_id = $1
           ORDER BY es.submitted_at ASC`,
          [enrollmentId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getSubmissions failed:', pgError.message);
      }
    }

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

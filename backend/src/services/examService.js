import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const examService = {
  // RÉ©cupÉ©rer l'examen final d'un cours
  async getFinalExam(courseId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM final_exams WHERE course_id = $1 LIMIT 1`,
          [courseId]
        );
        if (rows[0]) return rows[0];
      } catch (pgError) {
        console.warn('PG getFinalExam fetch failed:', pgError.message);
      }
    }

    const { data } = await supabase
      .from('final_exams')
      .select('*')
      .eq('course_id', courseId)
      .maybeSingle();

    if (data) return data;

    // Si non trouvÉ©, on le gÉ©nÉ¨re à la volÉ©e
    console.log(`ðŸŽ“ Examen final manquant pour cours ${courseId}. GÉ©nÉ©ration à la volÉ©e...`);

    try {
      const { aiCourseGenerator } = await import('./aiCourseGenerator.js');

      // RÉ©cupÉ©rer le sujet et les modules
      let metadata = null;
      let allModules = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const [metaRes, modulesRes] = await Promise.all([
            pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId]),
            pgPool.query(`SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`, [courseId])
          ]);
          metadata = metaRes.rows[0] || null;
          allModules = modulesRes.rows;
        } catch (pgError) {
          console.warn('PG getFinalExam context fetch failed:', pgError.message);
        }
      }
      if (!metadata) {
        const { data } = await supabase
          .from('course_metadata')
          .select('subject')
          .eq('course_id', courseId)
          .single();
        metadata = data;
      }
      if (!allModules) {
        const { data } = await supabase
          .from('daily_modules')
          .select('*')
          .eq('course_id', courseId)
          .order('day_number', { ascending: true });
        allModules = data;
      }

      const finalExam = await aiCourseGenerator.generateFinalExam(
        metadata?.subject || 'Formation',
        allModules || []
      );

      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `INSERT INTO final_exams (course_id, questions, correct_answers)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [courseId, JSON.stringify(finalExam.questions), JSON.stringify(finalExam.correct_answers)]
          );
          return rows[0];
        } catch (pgError) {
          console.warn('PG getFinalExam insert failed:', pgError.message);
        }
      }

      const { data: newExam, error: insertError } = await supabase
        .from('final_exams')
        .insert({
          course_id: courseId,
          questions: finalExam.questions,
          correct_answers: finalExam.correct_answers
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return newExam;
    } catch (genError) {
      console.error("Erreur gÉ©nÉ©ration examen à la volÉ©e:", genError.message);
      throw new Error("L'examen final est en cours de prÉ©paration. Veuillez rÉ©essayer dans un instant.");
    }
  },

  // Soumettre l'examen final et calculer la note
  async submitFinalExam(enrollmentId, finalExamId, answers) {
    // RÉ©cupÉ©rer les bonnes rÉ©ponses
    let exam = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT correct_answers, questions FROM final_exams WHERE id = $1 LIMIT 1`,
          [finalExamId]
        );
        exam = rows[0] || null;
      } catch (pgError) {
        console.warn('PG submitFinalExam exam fetch failed:', pgError.message);
      }
    }
    if (!exam) {
      const { data, error: examError } = await supabase
        .from('final_exams')
        .select('correct_answers, questions')
        .eq('id', finalExamId)
        .single();

      if (examError) throw examError;
      exam = data;
    }

    // Calculer la note
    const grade = calculateGrade(answers, exam.correct_answers);

    // Enregistrer la soumission
    let submission = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO final_exam_submissions (enrollment_id, final_exam_id, answers, grade)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [enrollmentId, finalExamId, JSON.stringify(answers), grade]
        );
        submission = rows[0];
      } catch (pgError) {
        console.warn('PG submitFinalExam insert failed:', pgError.message);
      }
    }
    if (!submission) {
      const { data, error: subError } = await supabase
        .from('final_exam_submissions')
        .insert({
          enrollment_id: enrollmentId,
          final_exam_id: finalExamId,
          answers: answers,
          grade: grade
        })
        .select()
        .single();

      if (subError) throw subError;
      submission = data;
    }

    // Mettre É  jour la note finale dans l'inscription
    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(
          `UPDATE enrollments SET final_grade = $1, status = 'completed' WHERE id = $2`,
          [grade, enrollmentId]
        );
      } catch (pgError) {
        console.warn('PG submitFinalExam enrollment update failed:', pgError.message);
        const { error: updateError } = await supabase
          .from('enrollments')
          .update({
            final_grade: grade,
            status: 'completed'
          })
          .eq('id', enrollmentId);

        if (updateError) throw updateError;
      }
    } else {
      const { error: updateError } = await supabase
        .from('enrollments')
        .update({
          final_grade: grade,
          status: 'completed'
        })
        .eq('id', enrollmentId);

      if (updateError) throw updateError;
    }

    // Si la note est >= 80%, gÉ©nÉ©rer un certificat
    if (grade >= 80) {
      await generateCertificate(enrollmentId, grade);
    }

    return {
      ...submission,
      total_questions: exam.questions.length,
      passed: grade >= 80
    };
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

// Fonction pour gÉ©nÉ©rer un certificat
async function generateCertificate(enrollmentId, grade) {
  // RÉ©cupÉ©rer les informations de l'inscription
  let enrollment = null;
  if (isPostgresConfigured() && pgPool) {
    try {
      const { rows } = await pgPool.query(
        `SELECT e.*,
                json_build_object('first_name', s.first_name, 'last_name', s.last_name) AS students,
                json_build_object('title', c.title) AS courses
         FROM enrollments e
         LEFT JOIN students s ON s.id = e.student_id
         LEFT JOIN courses c ON c.id = e.course_id
         WHERE e.id = $1
         LIMIT 1`,
        [enrollmentId]
      );
      enrollment = rows[0] || null;
    } catch (pgError) {
      console.warn('PG generateCertificate enrollment fetch failed:', pgError.message);
    }
  }
  if (!enrollment) {
    const { data, error: enrollError } = await supabase
      .from('enrollments')
      .select(`
        *,
        students (first_name, last_name),
        courses (title)
      `)
      .eq('id', enrollmentId)
      .single();

    if (enrollError) throw enrollError;
    enrollment = data;
  }

  // CrÉ©er le certificat
  if (isPostgresConfigured() && pgPool) {
    try {
      const { rows } = await pgPool.query(
        `INSERT INTO certificates (enrollment_id, student_name, course_title, grade, issued_at)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING *`,
        [
          enrollmentId,
          `${enrollment.students.first_name} ${enrollment.students.last_name}`,
          enrollment.courses.title,
          grade
        ]
      );
      return rows[0];
    } catch (pgError) {
      console.warn('PG generateCertificate insert failed:', pgError.message);
    }
  }

  const { data, error } = await supabase
    .from('certificates')
    .insert({
      enrollment_id: enrollmentId,
      student_name: `${enrollment.students.first_name} ${enrollment.students.last_name}`,
      course_title: enrollment.courses.title,
      grade: grade,
      issued_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

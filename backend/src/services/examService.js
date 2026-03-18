import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const examService = {
  // RÉ©cupÉ©rer l'examen final d'un cours
  async getFinalExam(courseId) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    const { rows } = await pgPool.query(
      `SELECT * FROM final_exams WHERE course_id = $1 LIMIT 1`,
      [courseId]
    );
    if (rows[0]) return rows[0];

    // Si non trouvÉ©, on le gÉ©nÉ¨re à la volÉ©e
    console.log(`ðŸŽ“ Examen final manquant pour cours ${courseId}. GÉ©nÉ©ration à la volÉ©e...`);

    try {
      const { aiCourseGenerator } = await import('./aiCourseGenerator.js');

      // RÉ©cupÉ©rer le sujet et les modules
      const [metaRes, modulesRes] = await Promise.all([
        pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId]),
        pgPool.query(`SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`, [courseId])
      ]);
      const metadata = metaRes.rows[0] || null;
      const allModules = modulesRes.rows;

      const finalExam = await aiCourseGenerator.generateFinalExam(
        metadata?.subject || 'Formation',
        allModules || []
      );

      const { rows: insertedRows } = await pgPool.query(
        `INSERT INTO final_exams (course_id, questions, correct_answers)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [courseId, JSON.stringify(finalExam.questions), JSON.stringify(finalExam.correct_answers)]
      );
      return insertedRows[0];
    } catch (genError) {
      console.error("Erreur gÉ©nÉ©ration examen à la volÉ©e:", genError.message);
      throw new Error("L'examen final est en cours de prÉ©paration. Veuillez rÉ©essayer dans un instant.");
    }
  },

  // Soumettre l'examen final et calculer la note
  async submitFinalExam(enrollmentId, finalExamId, answers) {
    if (!isPostgresConfigured() || !pgPool) {
      throw new Error('PostgreSQL not configured');
    }

    // RÉ©cupÉ©rer les bonnes rÉ©ponses
    const { rows: examRows } = await pgPool.query(
      `SELECT correct_answers, questions FROM final_exams WHERE id = $1 LIMIT 1`,
      [finalExamId]
    );
    const exam = examRows[0] || null;
    if (!exam) throw new Error('Examen final introuvable');

    // Calculer la note
    const grade = calculateGrade(answers, exam.correct_answers);

    // Enregistrer la soumission
    const { rows: submissionRows } = await pgPool.query(
      `INSERT INTO final_exam_submissions (enrollment_id, final_exam_id, answers, grade)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [enrollmentId, finalExamId, JSON.stringify(answers), grade]
    );
    const submission = submissionRows[0];

    // Mettre É  jour la note finale dans l'inscription
    await pgPool.query(
      `UPDATE enrollments SET final_grade = $1, status = 'completed' WHERE id = $2`,
      [grade, enrollmentId]
    );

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
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL not configured');
  }

  // RÉ©cupÉ©rer les informations de l'inscription
  const { rows: enrollmentRows } = await pgPool.query(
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
  const enrollment = enrollmentRows[0] || null;
  if (!enrollment) throw new Error('Inscription introuvable');

  // CrÉ©er le certificat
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
}

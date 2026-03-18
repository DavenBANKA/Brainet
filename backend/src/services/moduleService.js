import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

const normalizeQuiz = (dailyQuiz) => {
  if (!dailyQuiz) return null;
  if (typeof dailyQuiz === 'string') {
    try {
      return JSON.parse(dailyQuiz);
    } catch {
      return null;
    }
  }
  return dailyQuiz;
};

export const moduleService = {
  async getDailyModule(enrollmentId) {
    ensurePostgres();

    const { rows: enrollmentRows } = await pgPool.query(
      `SELECT e.*, row_to_json(c.*) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.id = $1
       LIMIT 1`,
      [enrollmentId]
    );

    const enrollment = enrollmentRows[0] || null;
    if (!enrollment) return null;

    const currentDay = enrollment.current_day;
    const evaluationDays = [7, 14, 21, 28];
    const isEvaluationDay = evaluationDays.includes(currentDay);
    const isExamDay = currentDay >= 30;

    if (isEvaluationDay) {
      const { rows } = await pgPool.query(
        `SELECT * FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
        [enrollment.course_id, currentDay]
      );

      return {
        enrollment,
        evaluation: rows[0] || null,
        is_evaluation_day: true,
        is_exam_day: false,
        current_day: currentDay,
        total_days: enrollment.courses?.duration_days
      };
    }

    if (isExamDay) {
      const { rows } = await pgPool.query(
        `SELECT * FROM final_exams WHERE course_id = $1 LIMIT 1`,
        [enrollment.course_id]
      );

      return {
        enrollment,
        exam: rows[0] || null,
        is_evaluation_day: false,
        is_exam_day: true,
        current_day: currentDay,
        total_days: enrollment.courses?.duration_days
      };
    }

    const { rows: moduleRows } = await pgPool.query(
      `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
      [enrollment.course_id, currentDay]
    );

    return {
      enrollment,
      module: moduleRows[0] || null,
      current_day: currentDay,
      total_days: enrollment.courses?.duration_days,
      is_evaluation_day: false,
      is_exam_day: false
    };
  },

  async completeModule(enrollmentId) {
    ensurePostgres();

    const { rows: enrollmentRows } = await pgPool.query(
      `SELECT e.current_day, json_build_object('duration_days', c.duration_days) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.id = $1
       LIMIT 1`,
      [enrollmentId]
    );

    const enrollment = enrollmentRows[0] || null;
    if (!enrollment) return null;

    const nextDay = enrollment.current_day + 1;
    const maxDays = enrollment.courses?.duration_days || 30;
    const newStatus = nextDay > maxDays ? 'revision' : 'active';

    const { rows } = await pgPool.query(
      `UPDATE enrollments SET current_day = $1, status = $2 WHERE id = $3 RETURNING *`,
      [nextDay, newStatus, enrollmentId]
    );

    return rows[0] || null;
  },

  async submitDailyQuiz(enrollmentId, moduleId, answers) {
    ensurePostgres();

    const { rows: moduleRows } = await pgPool.query(
      `SELECT daily_quiz FROM daily_modules WHERE id = $1 LIMIT 1`,
      [moduleId]
    );

    const module = moduleRows[0] || null;
    if (!module) throw new Error('Module introuvable');

    const dailyQuiz = normalizeQuiz(module.daily_quiz);
    const questions = dailyQuiz?.questions || [];
    let correct = 0;

    for (let i = 0; i < questions.length; i++) {
      if (JSON.stringify(answers[i]) === JSON.stringify(questions[i].correct_answer)) {
        correct++;
      }
    }

    const grade = questions.length > 0 ? (correct / questions.length) * 100 : 0;

    const { rows } = await pgPool.query(
      `INSERT INTO daily_quiz_submissions (enrollment_id, module_id, answers, grade)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [enrollmentId, moduleId, JSON.stringify(answers), grade]
    );

    const submission = rows[0] || null;
    return {
      ...submission,
      total_questions: questions.length,
      correct_answers: correct,
      percentage: grade
    };
  },

  async getAllModules(courseId) {
    ensurePostgres();
    const { rows } = await pgPool.query(
      `SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`,
      [courseId]
    );
    return rows;
  },

  async getModuleById(moduleId) {
    if (!moduleId) return null;
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT * FROM daily_modules WHERE id = $1 LIMIT 1`,
      [moduleId]
    );

    return rows[0] || null;
  },

  async submitModuleQuiz(moduleId, answers) {
    ensurePostgres();

    const { rows: moduleRows } = await pgPool.query(
      `SELECT daily_quiz FROM daily_modules WHERE id = $1 LIMIT 1`,
      [moduleId]
    );

    const module = moduleRows[0] || null;
    if (!module) throw new Error('Module introuvable');

    const dailyQuiz = normalizeQuiz(module.daily_quiz);
    const questions = dailyQuiz?.questions || [];

    let correct = 0;
    for (let i = 0; i < questions.length; i++) {
      if (answers[i] === questions[i].correct_answer) {
        correct++;
      }
    }

    const percentage = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    return {
      score: correct,
      total: questions.length,
      percentage,
      passed: percentage >= 80
    };
  }
};

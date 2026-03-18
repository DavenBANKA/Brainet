import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { aiCourseGenerator } from './aiCourseGenerator.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

export const progressiveModuleGenerator = {
  async checkAndGenerateModules() {
    console.log('Verification des modules a generer...');

    try {
      ensurePostgres();

      const { rows: enrollments } = await pgPool.query(
        `SELECT e.*, row_to_json(c.*) AS courses
         FROM enrollments e
         LEFT JOIN courses c ON c.id = e.course_id
         WHERE e.status = 'active'`
      );

      for (const enrollment of enrollments) {
        const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
        const today = new Date();
        const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
        const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

        let activeEnrollment = enrollment;

        if (actualCurrentDay !== enrollment.current_day) {
          console.log(
            `Mise a jour du jour pour l'inscription ${enrollment.id}: ${enrollment.current_day} -> ${actualCurrentDay}`
          );

          const { rows: updatedRows } = await pgPool.query(
            `UPDATE enrollments SET current_day = $1 WHERE id = $2 RETURNING *`,
            [actualCurrentDay, enrollment.id]
          );

          if (updatedRows[0]) {
            activeEnrollment = { ...updatedRows[0], courses: enrollment.courses };
          }
        }

        await this.generateMissingModulesForEnrollment(activeEnrollment);
      }

      console.log('Verification terminee');
    } catch (error) {
      console.error('Erreur lors de la verification des modules:', error);
    }
  },

  async generateMissingModulesForEnrollment(enrollment) {
    ensurePostgres();

    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;
    const evaluationDays = [7, 14, 21, 28];
    const daysToGenerate = [currentDay, currentDay + 1, currentDay + 2];

    for (const dayNumber of daysToGenerate) {
      if (dayNumber > 30) continue;

      if (evaluationDays.includes(dayNumber)) {
        console.log(`Jour ${dayNumber}: evaluation (pas de module)`);
        continue;
      }

      const { rows } = await pgPool.query(
        `SELECT id FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
        [courseId, dayNumber]
      );
      const existingModule = rows[0] || null;

      if (!existingModule) {
        console.log(`Generation du module jour ${dayNumber} pour le cours ${courseId}...`);
        await this.generateSingleModule(courseId, dayNumber, enrollment);
      }
    }

    await this.generateMissingEvaluations(enrollment);
  },

  async generateSingleModule(courseId, dayNumber) {
    ensurePostgres();

    try {
      const { rows: metaRows } = await pgPool.query(
        `SELECT subject, level FROM course_metadata WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );
      const metadata = metaRows[0] || null;

      const subject = metadata?.subject || 'Formation generale';
      const level = metadata?.level || 'debutant';

      const module = await aiCourseGenerator.generateDailyModule(subject, dayNumber, level);

      await pgPool.query(
        `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          courseId,
          module.day_number,
          module.title,
          module.content,
          JSON.stringify(module.exercises),
          JSON.stringify(module.daily_quiz),
          module.estimated_duration || 120
        ]
      );

      console.log(`Module jour ${dayNumber} genere avec succes`);
    } catch (error) {
      console.error(`Erreur generation module jour ${dayNumber}:`, error);

      const { rows: metaRows } = await pgPool.query(
        `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );
      const metadata = metaRows[0] || null;

      const fallbackModule = aiCourseGenerator.generateModuleFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

      await pgPool.query(
        `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          courseId,
          fallbackModule.day_number,
          fallbackModule.title,
          fallbackModule.content,
          JSON.stringify(fallbackModule.exercises),
          JSON.stringify(fallbackModule.daily_quiz),
          fallbackModule.estimated_duration
        ]
      );

      console.log(`Module jour ${dayNumber} cree avec fallback`);
    }
  },

  async generateMissingEvaluations(enrollment) {
    ensurePostgres();

    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;
    const evaluationDays = [7, 14, 21, 28];

    for (const evalDay of evaluationDays) {
      if (currentDay >= evalDay - 1) {
        const { rows } = await pgPool.query(
          `SELECT id FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
          [courseId, evalDay]
        );

        if (!rows[0]) {
          console.log(`Generation de l'evaluation jour ${evalDay}...`);
          await this.generateSingleEvaluation(courseId, evalDay);
        }
      }
    }

    if (currentDay >= 28) {
      const { rows } = await pgPool.query(
        `SELECT id FROM final_exams WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );

      if (!rows[0]) {
        console.log('Generation de l\'examen final...');
        await this.generateFinalExam(courseId);
      }
    }
  },

  async generateSingleEvaluation(courseId, dayNumber) {
    ensurePostgres();

    try {
      const [modulesRes, metaRes] = await Promise.all([
        pgPool.query(
          `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number <= $2 ORDER BY day_number ASC`,
          [courseId, dayNumber]
        ),
        pgPool.query(`SELECT subject, level FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId])
      ]);

      const previousModules = modulesRes.rows;
      const metadata = metaRes.rows[0] || null;
      const subject = metadata?.subject || 'Formation';

      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      await pgPool.query(
        `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
         VALUES ($1, $2, $3, $4)`,
        [
          courseId,
          evaluation.day_number,
          JSON.stringify(evaluation.questions),
          JSON.stringify(evaluation.correct_answers)
        ]
      );

      console.log(`Evaluation jour ${dayNumber} generee`);
    } catch (error) {
      console.error(`Erreur generation evaluation jour ${dayNumber}:`, error);

      const { rows: metaRows } = await pgPool.query(
        `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );
      const metadata = metaRows[0] || null;

      const fallbackEval = aiCourseGenerator.generateEvaluationFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

      await pgPool.query(
        `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
         VALUES ($1, $2, $3, $4)`,
        [
          courseId,
          fallbackEval.day_number,
          JSON.stringify(fallbackEval.questions),
          JSON.stringify(fallbackEval.correct_answers)
        ]
      );
    }
  },

  async generateFinalExam(courseId) {
    ensurePostgres();

    try {
      const [modulesRes, metaRes] = await Promise.all([
        pgPool.query(`SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`, [courseId]),
        pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId])
      ]);

      const allModules = modulesRes.rows;
      const metadata = metaRes.rows[0] || null;
      const subject = metadata?.subject || 'Formation';

      const finalExam = await aiCourseGenerator.generateFinalExam(subject, allModules || []);

      await pgPool.query(
        `INSERT INTO final_exams (course_id, questions, correct_answers)
         VALUES ($1, $2, $3)`,
        [courseId, JSON.stringify(finalExam.questions), JSON.stringify(finalExam.correct_answers)]
      );

      console.log('Examen final genere');
    } catch (error) {
      console.error('Erreur generation examen final:', error);

      const { rows: metaRows } = await pgPool.query(
        `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
        [courseId]
      );
      const metadata = metaRows[0] || null;

      const fallbackExam = aiCourseGenerator.generateFinalExamFallback(metadata?.subject || 'Formation');

      await pgPool.query(
        `INSERT INTO final_exams (course_id, questions, correct_answers)
         VALUES ($1, $2, $3)`,
        [courseId, JSON.stringify(fallbackExam.questions), JSON.stringify(fallbackExam.correct_answers)]
      );
    }
  },

  startPeriodicCheck() {
    console.log('Demarrage de la generation progressive des modules (jour par jour)...');

    this.checkAndGenerateModules();

    setInterval(() => {
      this.checkAndGenerateModules();
    }, 30 * 60 * 1000);

    setInterval(() => {
      this.checkUrgentModules();
    }, 5 * 60 * 1000);
  },

  async checkUrgentModules() {
    try {
      ensurePostgres();

      const { rows: enrollments } = await pgPool.query(
        `SELECT e.*, row_to_json(c.*) AS courses
         FROM enrollments e
         LEFT JOIN courses c ON c.id = e.course_id
         WHERE e.status = 'active'`
      );

      const evaluationDays = [7, 14, 21, 28];

      for (const enrollment of enrollments || []) {
        const currentDay = enrollment.current_day;
        const courseId = enrollment.course_id;

        for (const day of [currentDay, currentDay + 1]) {
          if (day > 30) continue;

          if (evaluationDays.includes(day)) {
            const { rows } = await pgPool.query(
              `SELECT id FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
              [courseId, day]
            );

            if (!rows[0]) {
              console.log(`Evaluation urgente manquante: jour ${day} pour cours ${courseId}`);
              await this.generateSingleEvaluation(courseId, day);
            }
          } else if (day === 30) {
            const { rows } = await pgPool.query(
              `SELECT id FROM final_exams WHERE course_id = $1 LIMIT 1`,
              [courseId]
            );

            if (!rows[0]) {
              console.log(`Examen final urgent manquant pour cours ${courseId}`);
              await this.generateFinalExam(courseId);
            }
          } else {
            const { rows } = await pgPool.query(
              `SELECT id FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
              [courseId, day]
            );

            if (!rows[0]) {
              console.log(`Lecon urgente manquante: jour ${day} pour cours ${courseId}`);
              await this.generateSingleModule(courseId, day, enrollment);
            }
          }
        }
      }
    } catch (error) {
      console.error('Erreur verification modules urgents:', error);
    }
  }
};

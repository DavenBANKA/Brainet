import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

export const courseService = {
  // Creer un cours complet avec modules, evaluations et examen final
  async createCourse(courseData) {
    ensurePostgres();

    const { course_id, modules, evaluations, final_exam, course_info } = courseData;
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      const { rows: courseRows } = await client.query(
        `INSERT INTO courses (id, title, description, duration_days)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [course_id, course_info.title, course_info.description, 30]
      );
      const course = courseRows[0];

      await client.query(
        `INSERT INTO course_metadata (course_id, subject, level)
         VALUES ($1, $2, $3)`,
        [course.id, course_info.subject, course_info.level]
      );

      for (const module of modules) {
        await client.query(
          `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            course.id,
            module.day_number,
            module.title,
            module.content,
            JSON.stringify(module.exercises),
            JSON.stringify(module.daily_quiz),
            module.estimated_duration
          ]
        );
      }

      for (const evaluation of evaluations) {
        await client.query(
          `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
           VALUES ($1, $2, $3, $4)`,
          [
            course.id,
            evaluation.day_number,
            JSON.stringify(evaluation.questions),
            JSON.stringify(evaluation.correct_answers)
          ]
        );
      }

      await client.query(
        `INSERT INTO final_exams (course_id, questions, correct_answers)
         VALUES ($1, $2, $3)`,
        [course.id, JSON.stringify(final_exam.questions), JSON.stringify(final_exam.correct_answers)]
      );

      await client.query('COMMIT');
      return course;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async getCourse(courseId) {
    ensurePostgres();
    const { rows } = await pgPool.query(`SELECT * FROM courses WHERE id = $1 LIMIT 1`, [courseId]);
    return rows[0] || null;
  },

  async getAllCourses() {
    ensurePostgres();
    const { rows } = await pgPool.query(`SELECT * FROM courses ORDER BY created_at DESC`);
    return rows;
  },

  // Log an interest to personalize recommendations
  async logInterest(userId, subject) {
    if (!userId || !subject) return;

    try {
      ensurePostgres();
      await pgPool.query(
        `INSERT INTO user_interests (user_id, subject, weight, last_updated)
         VALUES ($1, $2, 1, NOW())
         ON CONFLICT (user_id, subject)
         DO UPDATE SET weight = user_interests.weight + 1, last_updated = NOW()`,
        [userId, subject]
      );
    } catch (e) {
      console.warn('Log interest failed:', e.message);
    }
  },

  // Get Personalized Recommendations (Hybrid: Content + Collaborative)
  async getPersonalizedRecommendations(userId) {
    try {
      ensurePostgres();

      // 1. Preparation
      const { rows: myEnrollments } = await pgPool.query(
        `SELECT course_id FROM enrollments WHERE student_id = $1`,
        [userId]
      );
      const enrolledIds = myEnrollments?.map(e => String(e.course_id)) || [];

      // 2. Collaborative filtering
      let collaborativeRecs = [];
      if (enrolledIds.length > 0) {
        const { rows: similarUsers } = await pgPool.query(
          `SELECT DISTINCT student_id
           FROM enrollments
           WHERE course_id = ANY($1::uuid[])
             AND student_id <> $2
           LIMIT 50`,
          [enrolledIds, userId]
        );

        const similarUserIds = [...new Set(similarUsers?.map(u => u.student_id) || [])];

        if (similarUserIds.length > 0) {
          const { rows: socialEnrollments } = await pgPool.query(
            `SELECT course_id FROM enrollments WHERE student_id = ANY($1::uuid[]) LIMIT 100`,
            [similarUserIds]
          );

          if (socialEnrollments && socialEnrollments.length > 0) {
            const candidateIds = socialEnrollments
              .map(e => e.course_id)
              .filter(id => !enrolledIds.includes(String(id)));

            if (candidateIds.length > 0) {
              const { rows: courses } = await pgPool.query(
                `SELECT * FROM courses WHERE id = ANY($1::uuid[])`,
                [candidateIds]
              );

              const counts = {};
              socialEnrollments.forEach(se => {
                const c = courses.find(cx => String(cx.id) === String(se.course_id));
                if (c) {
                  if (!counts[c.id]) counts[c.id] = { ...c, weight: 0 };
                  counts[c.id].weight += 1;
                }
              });

              collaborativeRecs = Object.values(counts)
                .sort((a, b) => b.weight - a.weight)
                .slice(0, 5);
            }
          }
        }
      }

      // 3. Content-based filtering
      const { rows: interests } = await pgPool.query(
        `SELECT subject, weight FROM user_interests WHERE user_id = $1 ORDER BY weight DESC`,
        [userId]
      );
      const topSubjects = interests?.map(i => i.subject) || [];

      let contentRecs = [];
      if (topSubjects.length > 0) {
        const { rows: metas } = await pgPool.query(
          `SELECT course_id
           FROM course_metadata
           WHERE subject = ANY($1::text[])
           LIMIT 20`,
          [topSubjects.slice(0, 5)]
        );

        const metaCourseIds = metas?.map(m => m.course_id).filter(id => !enrolledIds.includes(String(id))) || [];

        if (metaCourseIds.length > 0) {
          const { rows: courses } = await pgPool.query(
            `SELECT * FROM courses WHERE id = ANY($1::uuid[]) LIMIT 10`,
            [metaCourseIds]
          );
          contentRecs = courses || [];
        }
      }

      // 4. Hybrid merge
      const finalRecs = [...collaborativeRecs];
      contentRecs.forEach(cr => {
        if (!finalRecs.find(f => String(f.id) === String(cr.id))) {
          finalRecs.push(cr);
        }
      });

      // 5. Fallback trending
      if (finalRecs.length < 5) {
        const { rows: recent } = await pgPool.query(
          `SELECT *
           FROM courses
           WHERE is_published = true
           ORDER BY created_at DESC
           LIMIT 10`
        );

        recent?.forEach(c => {
          if (!finalRecs.find(f => String(f.id) === String(c.id)) && !enrolledIds.includes(String(c.id))) {
            finalRecs.push(c);
          }
        });
      }

      return finalRecs.slice(0, 4);
    } catch (e) {
      console.error('Hybrid Recommendations failed:', e);
      return [];
    }
  }
};

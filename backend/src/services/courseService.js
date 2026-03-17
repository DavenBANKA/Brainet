import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const courseService = {
  // CrÉ©er un cours complet avec modules, É©valuations et examen final
  async createCourse(courseData) {
    const { course_id, modules, evaluations, final_exam, course_info } = courseData;

    if (isPostgresConfigured() && pgPool) {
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
      } catch (pgError) {
        await client.query('ROLLBACK');
        console.warn('PG createCourse failed:', pgError.message);
      } finally {
        client.release();
      }
    }

    // CrÉ©er le cours
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert({
        id: course_id,
        title: course_info.title,
        description: course_info.description,
        duration_days: 30
      })
      .select()
      .single();

    if (courseError) throw courseError;

    // Stocker les mÉ©tadonnÉ©es
    const { error: metaError } = await supabase
      .from('course_metadata')
      .insert({
        course_id: course.id,
        subject: course_info.subject,
        level: course_info.level
      });

    if (metaError) throw metaError;

    // InsÉ©rer tous les modules quotidiens
    const modulesToInsert = modules.map(module => ({
      course_id: course.id,
      day_number: module.day_number,
      title: module.title,
      content: module.content,
      exercises: module.exercises,
      daily_quiz: module.daily_quiz,
      estimated_duration: module.estimated_duration
    }));

    const { error: modulesError } = await supabase
      .from('daily_modules')
      .insert(modulesToInsert);

    if (modulesError) throw modulesError;

    // InsÉ©rer les É©valuations hebdomadaires (jours 7, 14, 21, 28)
    const evaluationsToInsert = evaluations.map(evaluation => ({
      course_id: course.id,
      day_number: evaluation.day_number,
      questions: evaluation.questions,
      correct_answers: evaluation.correct_answers
    }));

    const { error: evalsError } = await supabase
      .from('evaluations')
      .insert(evaluationsToInsert);

    if (evalsError) throw evalsError;

    // InsÉ©rer l'examen final
    const { error: examError } = await supabase
      .from('final_exams')
      .insert({
        course_id: course.id,
        questions: final_exam.questions,
        correct_answers: final_exam.correct_answers
      });

    if (examError) throw examError;

    return course;
  },

  // RÉ©cupÉ©rer un cours complet
  async getCourse(courseId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM courses WHERE id = $1 LIMIT 1`, [courseId]);
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getCourse failed:', pgError.message);
      }
    }

    const { data: course, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) throw error;
    return course;
  },

  // RÉ©cupÉ©rer tous les cours
  async getAllCourses() {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM courses ORDER BY created_at DESC`);
        return rows;
      } catch (pgError) {
        console.warn('PG getAllCourses failed:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Log an interest to personalize recommendations
  async logInterest(userId, subject) {
    if (!userId || !subject) return;
    try {
      if (isPostgresConfigured() && pgPool) {
        await pgPool.query(
          `INSERT INTO user_interests (user_id, subject, weight, last_updated)
           VALUES ($1, $2, 1, NOW())
           ON CONFLICT (user_id, subject)
           DO UPDATE SET weight = user_interests.weight + 1, last_updated = NOW()`,
          [userId, subject]
        );
      } else {
        await supabase.rpc('log_user_interest', { uid: userId, subj: subject });
      }
    } catch (e) {
      console.warn("Log interest failed:", e.message);
    }
  },

  // Get Personalized Recommendations (Hybrid: Content + Collaborative)
  async getPersonalizedRecommendations(userId) {
    try {
      // --- 1. PREPARATION ---
      let myEnrollments = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT course_id FROM enrollments WHERE student_id = $1`,
            [userId]
          );
          myEnrollments = rows;
        } catch (pgError) {
          console.warn('PG getPersonalizedRecommendations enrollments failed:', pgError.message);
        }
      }
      if (!myEnrollments) {
        const { data } = await supabase
          .from('enrollments')
          .select('course_id')
          .eq('student_id', userId);
        myEnrollments = data;
      }

      const enrolledIds = myEnrollments?.map(e => String(e.course_id)) || [];

      // --- 2. COLLABORATIVE FILTERING (Social Proof) ---
      // "Users who followed your courses also followed..."
      let collaborativeRecs = [];
      if (enrolledIds.length > 0) {
        // Find users who have at least one common course
        let similarUsers = null;
        if (isPostgresConfigured() && pgPool) {
          try {
            const { rows } = await pgPool.query(
              `SELECT DISTINCT student_id
               FROM enrollments
               WHERE course_id = ANY($1::uuid[])
                 AND student_id <> $2
               LIMIT 50`,
              [enrolledIds, userId]
            );
            similarUsers = rows;
          } catch (pgError) {
            console.warn('PG similar users failed:', pgError.message);
          }
        }
        if (!similarUsers) {
          const { data } = await supabase
            .from('enrollments')
            .select('student_id')
            .in('course_id', enrolledIds)
            .neq('student_id', userId)
            .limit(50);
          similarUsers = data;
        }

        const similarUserIds = [...new Set(similarUsers?.map(u => u.student_id) || [])];

        if (similarUserIds.length > 0) {
          // Get courses taken by those similar users
          let socialEnrollments = null;
          if (isPostgresConfigured() && pgPool) {
            try {
              const { rows } = await pgPool.query(
                `SELECT course_id FROM enrollments WHERE student_id = ANY($1::uuid[]) LIMIT 100`,
                [similarUserIds]
              );
              socialEnrollments = rows;
            } catch (pgError) {
              console.warn('PG social enrollments failed:', pgError.message);
            }
          }
          if (!socialEnrollments) {
            const { data } = await supabase
              .from('enrollments')
              .select('course_id')
              .in('student_id', similarUserIds)
              .limit(100);
            socialEnrollments = data;
          }

          if (socialEnrollments && socialEnrollments.length > 0) {
            const candidateIds = socialEnrollments
              .map(e => e.course_id)
              .filter(id => !enrolledIds.includes(String(id)));

            if (candidateIds.length > 0) {
              // Manual fetch of course details
              let courses = null;
              if (isPostgresConfigured() && pgPool) {
                try {
                  const { rows } = await pgPool.query(
                    `SELECT * FROM courses WHERE id = ANY($1::uuid[])`,
                    [candidateIds]
                  );
                  courses = rows;
                } catch (pgError) {
                  console.warn('PG collaborative courses failed:', pgError.message);
                }
              }
              if (!courses) {
                const { data } = await supabase
                  .from('courses')
                  .select('*')
                  .in('id', candidateIds);
                courses = data;
              }

              if (courses) {
                // Count occurrences to weight them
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
      }

      // --- 3. CONTENT-BASED FILTERING (Interests) ---
      let interests = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT subject, weight FROM user_interests WHERE user_id = $1 ORDER BY weight DESC`,
            [userId]
          );
          interests = rows;
        } catch (pgError) {
          console.warn('PG interests failed:', pgError.message);
        }
      }
      if (!interests) {
        const { data } = await supabase
          .from('user_interests')
          .select('subject, weight')
          .eq('user_id', userId)
          .order('weight', { ascending: false });
        interests = data;
      }

      const topSubjects = interests?.map(i => i.subject) || [];

      let contentRecs = [];
      if (topSubjects.length > 0) {
        let metas = null;
        if (isPostgresConfigured() && pgPool) {
          try {
            const { rows } = await pgPool.query(
              `SELECT course_id
               FROM course_metadata
               WHERE subject = ANY($1::text[])
               LIMIT 20`,
              [topSubjects.slice(0, 5)]
            );
            metas = rows;
          } catch (pgError) {
            console.warn('PG metadata interests failed:', pgError.message);
          }
        }
        if (!metas) {
          const { data } = await supabase
            .from('course_metadata')
            .select('course_id')
            .in('subject', topSubjects.slice(0, 5))
            .limit(20);
          metas = data;
        }

        const metaCourseIds = metas?.map(m => m.course_id).filter(id => !enrolledIds.includes(String(id))) || [];

        if (metaCourseIds.length > 0) {
          let courses = null;
          if (isPostgresConfigured() && pgPool) {
            try {
              const { rows } = await pgPool.query(
                `SELECT * FROM courses WHERE id = ANY($1::uuid[]) LIMIT 10`,
                [metaCourseIds]
              );
              courses = rows;
            } catch (pgError) {
              console.warn('PG content courses failed:', pgError.message);
            }
          }
          if (!courses) {
            const { data } = await supabase
              .from('courses')
              .select('*')
              .in('id', metaCourseIds)
              .limit(10);
            courses = data;
          }

          contentRecs = courses || [];
        }
      }

      // --- 4. HYBRID MERGE ---
      let finalRecs = [...collaborativeRecs];

      contentRecs.forEach(cr => {
        if (!finalRecs.find(f => String(f.id) === String(cr.id))) {
          finalRecs.push(cr);
        }
      });

      // --- 5. FALLBACK (Trending) ---
      // If we still don't have enough, or if user is new, show latest courses
      if (finalRecs.length < 5) {
        // Since NOT IN syntax can be tricky with empty arrays in Supabase sometimes, we check locally
        let recent = null;
        if (isPostgresConfigured() && pgPool) {
          try {
            const { rows } = await pgPool.query(
              `SELECT *
               FROM courses
               WHERE is_published = true
               ORDER BY created_at DESC
               LIMIT 10`
            );
            recent = rows;
          } catch (pgError) {
            console.warn('PG recent courses failed:', pgError.message);
          }
        }
        if (!recent) {
          const { data } = await supabase
            .from('courses')
            .select('*')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
            .limit(10);
          recent = data;
        }

        recent?.forEach(c => {
          if (!finalRecs.find(f => String(f.id) === String(c.id)) && !enrolledIds.includes(String(c.id))) {
            finalRecs.push(c);
          }
        });
      }

      return finalRecs.slice(0, 4); // Limit to 4 cards for UI
    } catch (e) {
      console.error("Hybrid Recommendations failed:", e);
      // Return empty array instead of crashing so UI can handle it or show skeletons
      return [];
    }
  }
};

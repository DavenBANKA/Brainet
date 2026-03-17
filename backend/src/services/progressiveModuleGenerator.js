// Service de gÉ©nÉ©ration progressive des modules en arriÉ¨re-plan
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const progressiveModuleGenerator = {
  // VÉ©rifier et gÉ©nÉ©rer les modules manquants pour tous les É©tudiants actifs
  async checkAndGenerateModules() {
    console.log('ðŸ”„ VÉ©rification des modules É  gÉ©nÉ©rer...');

    try {
      // RÉ©cupÉ©rer toutes les inscriptions actives
      let enrollments = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT e.*, row_to_json(c.*) AS courses
             FROM enrollments e
             LEFT JOIN courses c ON c.id = e.course_id
             WHERE e.status = 'active'`
          );
          enrollments = rows;
        } catch (pgError) {
          console.warn('PG checkAndGenerateModules enrollments failed:', pgError.message);
        }
      }
      if (!enrollments) {
        const { data, error } = await supabase
          .from('enrollments')
          .select('*, courses(*), course_metadata:courses(course_metadata(*))')
          .eq('status', 'active');

        if (error) throw error;
        enrollments = data;
      }

      for (const enrollment of enrollments) {
        // 1. Mettre à jour la progression d'abord (current_day)
        const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
        const today = new Date();
        const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
        const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

        let activeEnrollment = enrollment;

        if (actualCurrentDay !== enrollment.current_day) {
          console.log(`📈 Mise à jour du jour pour l'inscription ${enrollment.id}: ${enrollment.current_day} -> ${actualCurrentDay}`);
          let updatedEnrollment = null;
          if (isPostgresConfigured() && pgPool) {
            try {
              const { rows } = await pgPool.query(
                `UPDATE enrollments SET current_day = $1 WHERE id = $2 RETURNING *`,
                [actualCurrentDay, enrollment.id]
              );
              updatedEnrollment = rows[0] ? { ...rows[0], courses: enrollment.courses } : null;
            } catch (pgError) {
              console.warn('PG checkAndGenerateModules update day failed:', pgError.message);
            }
          }
          if (!updatedEnrollment) {
            const { data } = await supabase
              .from('enrollments')
              .update({ current_day: actualCurrentDay })
              .eq('id', enrollment.id)
              .select('*, courses(*)')
              .single();
            updatedEnrollment = data;
          }

          if (updatedEnrollment) {
            activeEnrollment = updatedEnrollment;
          }
        }

        // 2. Générer les modules basés sur le jour à jour
        await this.generateMissingModulesForEnrollment(activeEnrollment);
      }

      console.log('œ… VÉ©rification terminÉ©e');
    } catch (error) {
      console.error('Œ Erreur lors de la vÉ©rification des modules:', error);
    }
  },

  // GÉ©nÉ©rer les modules manquants pour une inscription spÉ©cifique
  async generateMissingModulesForEnrollment(enrollment) {
    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;

    // Jours spÉ©ciaux (pas de modules, seulement É©valuations)
    const evaluationDays = [7, 14, 21, 28];

    // GÉ©nÉ©rer seulement le jour actuel + 2 jours d'avance (pour anticiper)
    const daysToGenerate = [currentDay, currentDay + 1, currentDay + 2];

    for (const dayNumber of daysToGenerate) {
      if (dayNumber > 30) continue; // Ne pas dÉ©passer 30 jours

      // Ne pas gÉ©nÉ©rer de module pour les jours d'É©valuation
      if (evaluationDays.includes(dayNumber)) {
        console.log(`­ï¸  Jour ${dayNumber} : É‰valuation (pas de module)`);
        continue;
      }

      // VÉ©rifier si le module existe dÉ©jÉ 
      let existingModule = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT id FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
            [courseId, dayNumber]
          );
          existingModule = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateMissingModulesForEnrollment existing module failed:', pgError.message);
        }
      }
      if (!existingModule) {
        const { data } = await supabase
          .from('daily_modules')
          .select('id')
          .eq('course_id', courseId)
          .eq('day_number', dayNumber)
          .single();
        existingModule = data;
      }

      if (!existingModule) {
        console.log(`ðŸ“š GÉ©nÉ©ration du module jour ${dayNumber} pour le cours ${courseId}...`);
        await this.generateSingleModule(courseId, dayNumber, enrollment);
      }
    }

    // GÉ©nÉ©rer les É©valuations si nÉ©cessaire
    await this.generateMissingEvaluations(enrollment);
  },

  // GÉ©nÉ©rer un seul module
  async generateSingleModule(courseId, dayNumber, enrollment) {
    try {
      // RÉ©cupÉ©rer les mÉ©tadonnÉ©es du cours
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT subject, level FROM course_metadata WHERE course_id = $1 LIMIT 1`,
            [courseId]
          );
          metadata = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateSingleModule metadata failed:', pgError.message);
        }
      }
      if (!metadata) {
        const { data } = await supabase
          .from('course_metadata')
          .select('subject, level')
          .eq('course_id', courseId)
          .single();
        metadata = data;
      }

      const subject = metadata?.subject || 'Formation gÉ©nÉ©rale';
      const level = metadata?.level || 'dÉ©butant';

      // GÉ©nÉ©rer le module avec l'IA
      const module = await aiCourseGenerator.generateDailyModule(
        subject,
        dayNumber,
        level
      );

      // InsÉ©rer dans la base de donnÉ©es
      if (isPostgresConfigured() && pgPool) {
        try {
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
        } catch (pgError) {
          console.warn('PG generateSingleModule insert failed:', pgError.message);
          const { error } = await supabase
            .from('daily_modules')
            .insert({
              course_id: courseId,
              day_number: module.day_number,
              title: module.title,
              content: module.content,
              exercises: module.exercises,
              daily_quiz: module.daily_quiz,
              estimated_duration: module.estimated_duration || 120
            });
          if (error) throw error;
        }
      } else {
        const { error } = await supabase
          .from('daily_modules')
          .insert({
            course_id: courseId,
            day_number: module.day_number,
            title: module.title,
            content: module.content,
            exercises: module.exercises,
            daily_quiz: module.daily_quiz,
            estimated_duration: module.estimated_duration || 120
          });
        if (error) throw error;
      }

      console.log(`œ… Module jour ${dayNumber} gÉ©nÉ©rÉ© avec succÉ¨s`);
    } catch (error) {
      console.error(`Œ Erreur gÉ©nÉ©ration module jour ${dayNumber}:`, error);

      // Utiliser le fallback en cas d'erreur
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`,
            [courseId]
          );
          metadata = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateSingleModule fallback metadata failed:', pgError.message);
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

      const fallbackModule = aiCourseGenerator.generateModuleFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

      if (isPostgresConfigured() && pgPool) {
        try {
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
        } catch (pgError) {
          console.warn('PG generateSingleModule fallback insert failed:', pgError.message);
          await supabase
            .from('daily_modules')
            .insert({
              course_id: courseId,
              day_number: fallbackModule.day_number,
              title: fallbackModule.title,
              content: fallbackModule.content,
              exercises: fallbackModule.exercises,
              daily_quiz: fallbackModule.daily_quiz,
              estimated_duration: fallbackModule.estimated_duration
            });
        }
      } else {
        await supabase
          .from('daily_modules')
          .insert({
            course_id: courseId,
            day_number: fallbackModule.day_number,
            title: fallbackModule.title,
            content: fallbackModule.content,
            exercises: fallbackModule.exercises,
            daily_quiz: fallbackModule.daily_quiz,
            estimated_duration: fallbackModule.estimated_duration
          });
      }

      console.log(`š ï¸  Module jour ${dayNumber} crÉ©É© avec fallback`);
    }
  },

  // GÉ©nÉ©rer les É©valuations manquantes
  async generateMissingEvaluations(enrollment) {
    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;
    const evaluationDays = [7, 14, 21, 28];

    for (const evalDay of evaluationDays) {
      // GÉ©nÉ©rer l'É©valuation si on a atteint ou dÉ©passÉ© ce jour
      if (currentDay >= evalDay - 1) {
        let existingEval = null;
        if (isPostgresConfigured() && pgPool) {
          try {
            const { rows } = await pgPool.query(
              `SELECT id FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
              [courseId, evalDay]
            );
            existingEval = rows[0] || null;
          } catch (pgError) {
            console.warn('PG generateMissingEvaluations existing eval failed:', pgError.message);
          }
        }
        if (!existingEval) {
          const { data } = await supabase
            .from('evaluations')
            .select('id')
            .eq('course_id', courseId)
            .eq('day_number', evalDay)
            .single();
          existingEval = data;
        }

        if (!existingEval) {
          console.log(`ðŸ“ GÉ©nÉ©ration de l'É©valuation jour ${evalDay}...`);
          await this.generateSingleEvaluation(courseId, evalDay);
        }
      }
    }

    // GÉ©nÉ©rer l'examen final si on approche du jour 30
    if (currentDay >= 28) {
      let existingExam = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT id FROM final_exams WHERE course_id = $1 LIMIT 1`,
            [courseId]
          );
          existingExam = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateMissingEvaluations existing exam failed:', pgError.message);
        }
      }
      if (!existingExam) {
        const { data } = await supabase
          .from('final_exams')
          .select('id')
          .eq('course_id', courseId)
          .single();
        existingExam = data;
      }

      if (!existingExam) {
        console.log('ðŸŽ“ GÉ©nÉ©ration de l\'examen final...');
        await this.generateFinalExam(courseId);
      }
    }
  },

  // GÉ©nÉ©rer une É©valuation
  async generateSingleEvaluation(courseId, dayNumber) {
    try {
      // RÉ©cupÉ©rer les modules prÉ©cÉ©dents
      let previousModules = null;
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const [modulesRes, metaRes] = await Promise.all([
            pgPool.query(
              `SELECT * FROM daily_modules WHERE course_id = $1 AND day_number <= $2 ORDER BY day_number ASC`,
              [courseId, dayNumber]
            ),
            pgPool.query(`SELECT subject, level FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId])
          ]);
          previousModules = modulesRes.rows;
          metadata = metaRes.rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateSingleEvaluation context fetch failed:', pgError.message);
        }
      }
      if (!previousModules) {
        const { data } = await supabase
          .from('daily_modules')
          .select('*')
          .eq('course_id', courseId)
          .lte('day_number', dayNumber)
          .order('day_number', { ascending: true });
        previousModules = data;
      }
      if (!metadata) {
        const { data } = await supabase
          .from('course_metadata')
          .select('subject, level')
          .eq('course_id', courseId)
          .single();
        metadata = data;
      }

      const subject = metadata?.subject || 'Formation';

      // GÉ©nÉ©rer l'É©valuation
      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      // InsÉ©rer dans la base de donnÉ©es
      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
             VALUES ($1, $2, $3, $4)`,
            [courseId, evaluation.day_number, JSON.stringify(evaluation.questions), JSON.stringify(evaluation.correct_answers)]
          );
        } catch (pgError) {
          console.warn('PG generateSingleEvaluation insert failed:', pgError.message);
          await supabase
            .from('evaluations')
            .insert({
              course_id: courseId,
              day_number: evaluation.day_number,
              questions: evaluation.questions,
              correct_answers: evaluation.correct_answers
            });
        }
      } else {
        await supabase
          .from('evaluations')
          .insert({
            course_id: courseId,
            day_number: evaluation.day_number,
            questions: evaluation.questions,
            correct_answers: evaluation.correct_answers
          });
      }

      console.log(`œ… É‰valuation jour ${dayNumber} gÉ©nÉ©rÉ©e`);
    } catch (error) {
      console.error(`Œ Erreur gÉ©nÉ©ration É©valuation jour ${dayNumber}:`, error);

      // Fallback
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId]);
          metadata = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateSingleEvaluation fallback metadata failed:', pgError.message);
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

      const fallbackEval = aiCourseGenerator.generateEvaluationFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO evaluations (course_id, day_number, questions, correct_answers)
             VALUES ($1, $2, $3, $4)`,
            [courseId, fallbackEval.day_number, JSON.stringify(fallbackEval.questions), JSON.stringify(fallbackEval.correct_answers)]
          );
        } catch (pgError) {
          console.warn('PG generateSingleEvaluation fallback insert failed:', pgError.message);
          await supabase
            .from('evaluations')
            .insert({
              course_id: courseId,
              day_number: fallbackEval.day_number,
              questions: fallbackEval.questions,
              correct_answers: fallbackEval.correct_answers
            });
        }
      } else {
        await supabase
          .from('evaluations')
          .insert({
            course_id: courseId,
            day_number: fallbackEval.day_number,
            questions: fallbackEval.questions,
            correct_answers: fallbackEval.correct_answers
          });
      }
    }
  },

  // GÉ©nÉ©rer l'examen final
  async generateFinalExam(courseId) {
    try {
      let allModules = null;
      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const [modulesRes, metaRes] = await Promise.all([
            pgPool.query(`SELECT * FROM daily_modules WHERE course_id = $1 ORDER BY day_number ASC`, [courseId]),
            pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId])
          ]);
          allModules = modulesRes.rows;
          metadata = metaRes.rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateFinalExam context fetch failed:', pgError.message);
        }
      }
      if (!allModules) {
        const { data } = await supabase
          .from('daily_modules')
          .select('*')
          .eq('course_id', courseId)
          .order('day_number', { ascending: true });
        allModules = data;
      }
      if (!metadata) {
        const { data } = await supabase
          .from('course_metadata')
          .select('subject')
          .eq('course_id', courseId)
          .single();
        metadata = data;
      }

      const subject = metadata?.subject || 'Formation';

      const finalExam = await aiCourseGenerator.generateFinalExam(
        subject,
        allModules || []
      );

      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO final_exams (course_id, questions, correct_answers)
             VALUES ($1, $2, $3)`,
            [courseId, JSON.stringify(finalExam.questions), JSON.stringify(finalExam.correct_answers)]
          );
        } catch (pgError) {
          console.warn('PG generateFinalExam insert failed:', pgError.message);
          await supabase
            .from('final_exams')
            .insert({
              course_id: courseId,
              questions: finalExam.questions,
              correct_answers: finalExam.correct_answers
            });
        }
      } else {
        await supabase
          .from('final_exams')
          .insert({
            course_id: courseId,
            questions: finalExam.questions,
            correct_answers: finalExam.correct_answers
          });
      }

      console.log('œ… Examen final gÉ©nÉ©rÉ©');
    } catch (error) {
      console.error('Œ Erreur gÉ©nÉ©ration examen final:', error);

      let metadata = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(`SELECT subject FROM course_metadata WHERE course_id = $1 LIMIT 1`, [courseId]);
          metadata = rows[0] || null;
        } catch (pgError) {
          console.warn('PG generateFinalExam fallback metadata failed:', pgError.message);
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

      const fallbackExam = aiCourseGenerator.generateFinalExamFallback(
        metadata?.subject || 'Formation'
      );

      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO final_exams (course_id, questions, correct_answers)
             VALUES ($1, $2, $3)`,
            [courseId, JSON.stringify(fallbackExam.questions), JSON.stringify(fallbackExam.correct_answers)]
          );
        } catch (pgError) {
          console.warn('PG generateFinalExam fallback insert failed:', pgError.message);
          await supabase
            .from('final_exams')
            .insert({
              course_id: courseId,
              questions: fallbackExam.questions,
              correct_answers: fallbackExam.correct_answers
            });
        }
      } else {
        await supabase
          .from('final_exams')
          .insert({
            course_id: courseId,
            questions: fallbackExam.questions,
            correct_answers: fallbackExam.correct_answers
          });
      }
    }
  },

  // DÉ©marrer la vÉ©rification pÉ©riodique
  startPeriodicCheck() {
    console.log('ðŸš€ DÉ©marrage de la gÉ©nÉ©ration progressive des modules (jour par jour)...');

    // VÉ©rification immÉ©diate au dÉ©marrage
    this.checkAndGenerateModules();

    // VÉ©rification toutes les 30 minutes (fond)
    setInterval(() => {
      this.checkAndGenerateModules();
    }, 30 * 60 * 1000);

    // VÉ©rification toutes les 5 minutes pour les modules urgents
    setInterval(() => {
      this.checkUrgentModules();
    }, 5 * 60 * 1000);
  },

  // VÉ©rifier les modules et É©valuations urgentes (jour actuel et suivant)
  async checkUrgentModules() {
    try {
      let enrollments = null;
      if (isPostgresConfigured() && pgPool) {
        try {
          const { rows } = await pgPool.query(
            `SELECT e.*, row_to_json(c.*) AS courses
             FROM enrollments e
             LEFT JOIN courses c ON c.id = e.course_id
             WHERE e.status = 'active'`
          );
          enrollments = rows;
        } catch (pgError) {
          console.warn('PG checkUrgentModules enrollments failed:', pgError.message);
        }
      }
      if (!enrollments) {
        const { data } = await supabase
          .from('enrollments')
          .select('*, courses(*)')
          .eq('status', 'active');
        enrollments = data;
      }

      const evaluationDays = [7, 14, 21, 28];

      for (const enrollment of enrollments || []) {
        const currentDay = enrollment.current_day;
        const courseId = enrollment.course_id;

        // VÉ©rifier jour actuel et suivant
        for (const day of [currentDay, currentDay + 1]) {
          if (day > 30) continue;

          if (evaluationDays.includes(day)) {
            // VÉ©rifier l'É©valuation
            const { data: evaluation } = await supabase
              .from('evaluations')
              .select('id')
              .eq('course_id', courseId)
              .eq('day_number', day)
              .maybeSingle();
            let evaluationPg = null;
            if (isPostgresConfigured() && pgPool) {
              try {
                const { rows } = await pgPool.query(
                  `SELECT id FROM evaluations WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
                  [courseId, day]
                );
                evaluationPg = rows[0] || null;
              } catch (pgError) {
                console.warn('PG checkUrgentModules evaluation fetch failed:', pgError.message);
              }
            }

            if (!evaluationPg && !evaluation) {
              console.log(`š ï¸   É‰valuation urgente manquante : jour ${day} pour cours ${courseId}`);
              await this.generateSingleEvaluation(courseId, day);
            }
          } else if (day === 30) {
            // VÉ©rifier l'examen final
            const { data: exam } = await supabase
              .from('final_exams')
              .select('id')
              .eq('course_id', courseId)
              .maybeSingle();
            let examPg = null;
            if (isPostgresConfigured() && pgPool) {
              try {
                const { rows } = await pgPool.query(
                  `SELECT id FROM final_exams WHERE course_id = $1 LIMIT 1`,
                  [courseId]
                );
                examPg = rows[0] || null;
              } catch (pgError) {
                console.warn('PG checkUrgentModules final exam fetch failed:', pgError.message);
              }
            }

            if (!examPg && !exam) {
              console.log(`š ï¸   Examen final urgent manquant pour cours ${courseId}`);
              await this.generateFinalExam(courseId);
            }
          } else {
            // VÉ©rifier le module standard
            const { data: module } = await supabase
              .from('daily_modules')
              .select('id')
              .eq('course_id', courseId)
              .eq('day_number', day)
              .maybeSingle();
            let modulePg = null;
            if (isPostgresConfigured() && pgPool) {
              try {
                const { rows } = await pgPool.query(
                  `SELECT id FROM daily_modules WHERE course_id = $1 AND day_number = $2 LIMIT 1`,
                  [courseId, day]
                );
                modulePg = rows[0] || null;
              } catch (pgError) {
                console.warn('PG checkUrgentModules module fetch failed:', pgError.message);
              }
            }

            if (!modulePg && !module) {
              console.log(`š ï¸   LeÉ§on urgente manquante : jour ${day} pour cours ${courseId}`);
              await this.generateSingleModule(courseId, day, enrollment);
            }
          }
        }
      }
    } catch (error) {
      console.error(' Œ Erreur vÉ©rification modules urgents:', error);
    }
  }
};

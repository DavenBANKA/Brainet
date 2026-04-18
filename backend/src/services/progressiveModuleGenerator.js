// Service de gÉ©nÉ©ration progressive des modules en arriÉ¨re-plan
import { supabase } from '../config/supabase.js';
import { withBrainetOrganization } from '../config/brainetOrg.js';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const progressiveModuleGenerator = {
  // VÉ©rifier et gÉ©nÉ©rer les modules manquants pour tous les É©tudiants actifs
  async checkAndGenerateModules() {
    console.log('ðŸ”„ VÉ©rification des modules É  gÉ©nÉ©rer...');

    try {
      // RÉ©cupÉ©rer toutes les inscriptions actives
      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select('*, courses(*), course_metadata:courses(course_metadata(*))')
        .eq('status', 'active');

      if (error) throw error;

      for (const enrollment of enrollments) {
        // 1. Mettre à jour la progression d'abord (current_day)
        const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
        const today = new Date();
        const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24)) + 1;
        const actualCurrentDay = Math.min(daysSinceEnrollment, 30);

        let activeEnrollment = enrollment;

        if (actualCurrentDay !== enrollment.current_day) {
          console.log(`📈 Mise à jour du jour pour l'inscription ${enrollment.id}: ${enrollment.current_day} -> ${actualCurrentDay}`);
          const { data: updatedEnrollment } = await supabase
            .from('enrollments')
            .update({ current_day: actualCurrentDay })
            .eq('id', enrollment.id)
            .select('*, courses(*)')
            .single();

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
      const { data: existingModule } = await supabase
        .from('daily_modules')
        .select('id')
        .eq('course_id', courseId)
        .eq('day_number', dayNumber)
        .single();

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
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject, level')
        .eq('course_id', courseId)
        .single();

      const subject = metadata?.subject || 'Formation gÉ©nÉ©rale';
      const level = metadata?.level || 'dÉ©butant';

      // GÉ©nÉ©rer le module avec l'IA
      const module = await aiCourseGenerator.generateDailyModule(
        subject,
        dayNumber,
        level
      );

      // InsÉ©rer dans la base de donnÉ©es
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

      console.log(`œ… Module jour ${dayNumber} gÉ©nÉ©rÉ© avec succÉ¨s`);
    } catch (error) {
      console.error(`Œ Erreur gÉ©nÉ©ration module jour ${dayNumber}:`, error);

      // Utiliser le fallback en cas d'erreur
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const fallbackModule = aiCourseGenerator.generateModuleFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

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
        const { data: existingEval } = await supabase
          .from('evaluations')
          .select('id')
          .eq('course_id', courseId)
          .eq('day_number', evalDay)
          .single();

        if (!existingEval) {
          console.log(`ðŸ“ GÉ©nÉ©ration de l'É©valuation jour ${evalDay}...`);
          await this.generateSingleEvaluation(courseId, evalDay);
        }
      }
    }

    // GÉ©nÉ©rer l'examen final si on approche du jour 30
    if (currentDay >= 28) {
      const { data: existingExam } = await supabase
        .from('final_exams')
        .select('id')
        .eq('course_id', courseId)
        .single();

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
      const { data: previousModules } = await supabase
        .from('daily_modules')
        .select('*')
        .eq('course_id', courseId)
        .lte('day_number', dayNumber)
        .order('day_number', { ascending: true });

      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject, level')
        .eq('course_id', courseId)
        .single();

      const subject = metadata?.subject || 'Formation';

      // GÉ©nÉ©rer l'É©valuation
      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      // InsÉ©rer dans la base de donnÉ©es
      await supabase
        .from('evaluations')
        .insert({
          course_id: courseId,
          day_number: evaluation.day_number,
          questions: evaluation.questions,
          correct_answers: evaluation.correct_answers
        });

      console.log(`œ… É‰valuation jour ${dayNumber} gÉ©nÉ©rÉ©e`);
    } catch (error) {
      console.error(`Œ Erreur gÉ©nÉ©ration É©valuation jour ${dayNumber}:`, error);

      // Fallback
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const fallbackEval = aiCourseGenerator.generateEvaluationFallback(
        metadata?.subject || 'Formation',
        dayNumber
      );

      await supabase
        .from('evaluations')
        .insert({
          course_id: courseId,
          day_number: fallbackEval.day_number,
          questions: fallbackEval.questions,
          correct_answers: fallbackEval.correct_answers
        });
    }
  },

  // GÉ©nÉ©rer l'examen final
  async generateFinalExam(courseId) {
    try {
      const { data: allModules } = await supabase
        .from('daily_modules')
        .select('*')
        .eq('course_id', courseId)
        .order('day_number', { ascending: true });

      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const subject = metadata?.subject || 'Formation';

      const finalExam = await aiCourseGenerator.generateFinalExam(
        subject,
        allModules || []
      );

      await supabase
        .from('final_exams')
        .insert(
          withBrainetOrganization({
            course_id: courseId,
            questions: finalExam.questions,
            correct_answers: finalExam.correct_answers
          })
        );

      console.log('œ… Examen final gÉ©nÉ©rÉ©');
    } catch (error) {
      console.error('Œ Erreur gÉ©nÉ©ration examen final:', error);

      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject')
        .eq('course_id', courseId)
        .single();

      const fallbackExam = aiCourseGenerator.generateFinalExamFallback(
        metadata?.subject || 'Formation'
      );

      await supabase
        .from('final_exams')
        .insert(
          withBrainetOrganization({
            course_id: courseId,
            questions: fallbackExam.questions,
            correct_answers: fallbackExam.correct_answers
          })
        );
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
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('*, courses(*)')
        .eq('status', 'active');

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

            if (!evaluation) {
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

            if (!exam) {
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

            if (!module) {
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

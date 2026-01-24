// Service de génération progressive des modules en arrière-plan
import { supabase } from '../config/supabase.js';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const progressiveModuleGenerator = {
  // Vérifier et générer les modules manquants pour tous les étudiants actifs
  async checkAndGenerateModules() {
    console.log('🔄 Vérification des modules à générer...');

    try {
      // Récupérer toutes les inscriptions actives
      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select('*, courses(*), course_metadata:courses(course_metadata(*))')
        .eq('status', 'active');

      if (error) throw error;

      for (const enrollment of enrollments) {
        await this.generateMissingModulesForEnrollment(enrollment);
      }

      console.log('✅ Vérification terminée');
    } catch (error) {
      console.error('❌ Erreur lors de la vérification des modules:', error);
    }
  },

  // Générer les modules manquants pour une inscription spécifique
  async generateMissingModulesForEnrollment(enrollment) {
    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;
    
    // Jours spéciaux (pas de modules, seulement évaluations)
    const evaluationDays = [7, 14, 21, 28];
    
    // Générer seulement le jour actuel + 2 jours d'avance (pour anticiper)
    const daysToGenerate = [currentDay, currentDay + 1, currentDay + 2];

    for (const dayNumber of daysToGenerate) {
      if (dayNumber > 30) continue; // Ne pas dépasser 30 jours
      
      // Ne pas générer de module pour les jours d'évaluation
      if (evaluationDays.includes(dayNumber)) {
        console.log(`⏭️  Jour ${dayNumber} : Évaluation (pas de module)`);
        continue;
      }

      // Vérifier si le module existe déjà
      const { data: existingModule } = await supabase
        .from('daily_modules')
        .select('id')
        .eq('course_id', courseId)
        .eq('day_number', dayNumber)
        .single();

      if (!existingModule) {
        console.log(`📚 Génération du module jour ${dayNumber} pour le cours ${courseId}...`);
        await this.generateSingleModule(courseId, dayNumber, enrollment);
      }
    }

    // Générer les évaluations si nécessaire
    await this.generateMissingEvaluations(enrollment);
  },

  // Générer un seul module
  async generateSingleModule(courseId, dayNumber, enrollment) {
    try {
      // Récupérer les métadonnées du cours
      const { data: metadata } = await supabase
        .from('course_metadata')
        .select('subject, level')
        .eq('course_id', courseId)
        .single();

      const subject = metadata?.subject || 'Formation générale';
      const level = metadata?.level || 'débutant';

      // Générer le module avec l'IA
      const module = await aiCourseGenerator.generateDailyModule(
        subject,
        dayNumber,
        level
      );

      // Insérer dans la base de données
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

      console.log(`✅ Module jour ${dayNumber} généré avec succès`);
    } catch (error) {
      console.error(`❌ Erreur génération module jour ${dayNumber}:`, error);
      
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

      console.log(`⚠️  Module jour ${dayNumber} créé avec fallback`);
    }
  },

  // Générer les évaluations manquantes
  async generateMissingEvaluations(enrollment) {
    const currentDay = enrollment.current_day;
    const courseId = enrollment.course_id;
    const evaluationDays = [7, 14, 21, 28];

    for (const evalDay of evaluationDays) {
      // Générer l'évaluation si on a atteint ou dépassé ce jour
      if (currentDay >= evalDay - 1) {
        const { data: existingEval } = await supabase
          .from('evaluations')
          .select('id')
          .eq('course_id', courseId)
          .eq('day_number', evalDay)
          .single();

        if (!existingEval) {
          console.log(`📝 Génération de l'évaluation jour ${evalDay}...`);
          await this.generateSingleEvaluation(courseId, evalDay);
        }
      }
    }

    // Générer l'examen final si on approche du jour 30
    if (currentDay >= 28) {
      const { data: existingExam } = await supabase
        .from('final_exams')
        .select('id')
        .eq('course_id', courseId)
        .single();

      if (!existingExam) {
        console.log('🎓 Génération de l\'examen final...');
        await this.generateFinalExam(courseId);
      }
    }
  },

  // Générer une évaluation
  async generateSingleEvaluation(courseId, dayNumber) {
    try {
      // Récupérer les modules précédents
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

      // Générer l'évaluation
      const evaluation = await aiCourseGenerator.generateWeeklyEvaluation(
        subject,
        dayNumber,
        previousModules || []
      );

      // Insérer dans la base de données
      await supabase
        .from('evaluations')
        .insert({
          course_id: courseId,
          day_number: evaluation.day_number,
          questions: evaluation.questions,
          correct_answers: evaluation.correct_answers
        });

      console.log(`✅ Évaluation jour ${dayNumber} générée`);
    } catch (error) {
      console.error(`❌ Erreur génération évaluation jour ${dayNumber}:`, error);
      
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

  // Générer l'examen final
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
        .insert({
          course_id: courseId,
          questions: finalExam.questions,
          correct_answers: finalExam.correct_answers
        });

      console.log('✅ Examen final généré');
    } catch (error) {
      console.error('❌ Erreur génération examen final:', error);
      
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
        .insert({
          course_id: courseId,
          questions: fallbackExam.questions,
          correct_answers: fallbackExam.correct_answers
        });
    }
  },

  // Démarrer la vérification périodique
  startPeriodicCheck() {
    console.log('🚀 Démarrage de la génération progressive des modules (jour par jour)...');
    
    // Vérification immédiate au démarrage
    this.checkAndGenerateModules();

    // Vérification toutes les 30 minutes pour générer les modules du jour
    setInterval(() => {
      this.checkAndGenerateModules();
    }, 30 * 60 * 1000); // 30 minutes

    // Vérification toutes les 5 minutes pour les modules urgents (jour actuel)
    setInterval(() => {
      this.checkUrgentModules();
    }, 5 * 60 * 1000); // 5 minutes
  },

  // Vérifier les modules urgents (jour actuel et suivant)
  async checkUrgentModules() {
    try {
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('*, courses(*)')
        .eq('status', 'active');

      for (const enrollment of enrollments || []) {
        const currentDay = enrollment.current_day;
        const courseId = enrollment.course_id;

        // Vérifier jour actuel et suivant
        for (const day of [currentDay, currentDay + 1]) {
          if (day > 30) continue;

          const { data: module } = await supabase
            .from('daily_modules')
            .select('id')
            .eq('course_id', courseId)
            .eq('day_number', day)
            .single();

          if (!module) {
            console.log(`⚠️  Module urgent manquant : jour ${day} pour cours ${courseId}`);
            await this.generateSingleModule(courseId, day, enrollment);
          }
        }
      }
    } catch (error) {
      console.error('❌ Erreur vérification modules urgents:', error);
    }
  }
};

import express from 'express';
import { studentService } from '../services/studentService.js';
import { courseService } from '../services/courseService.js';
import { aiCourseGenerator } from '../services/aiCourseGenerator.js';
import { supabase } from '../config/supabase.js';
import crypto from 'crypto';

const router = express.Router();

// Étape 1 : Créer un compte étudiant
router.post('/register', async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({ 
        error: 'Le nom et l\'email sont requis' 
      });
    }

    const student = await studentService.createStudent({ name, email });
    
    res.status(201).json({
      message: 'Compte créé avec succès',
      student: {
        id: student.id,
        name: student.name,
        email: student.email
      }
    });
  } catch (error) {
    if (error.code === '23505') { // Duplicate email
      return res.status(409).json({ 
        error: 'Cet email est déjà utilisé' 
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// Étape 2 : L'étudiant choisit son cours (génération rapide des premiers modules)
router.post('/choose-course', async (req, res) => {
  try {
    const { studentId, subject, level } = req.body;

    if (!studentId || !subject) {
      return res.status(400).json({ 
        error: 'L\'ID étudiant et le sujet sont requis' 
      });
    }

    // Vérifier que l'étudiant existe
    const student = await studentService.getStudent(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }

    // Créer le cours avec seulement les métadonnées
    const courseId = crypto.randomUUID();
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert({
        id: courseId,
        title: `Formation complète en ${subject}`,
        description: `Cours de 30 jours pour maîtriser ${subject}`,
        duration_days: 30
      })
      .select()
      .single();

    if (courseError) throw courseError;

    // Stocker les métadonnées
    await supabase
      .from('course_metadata')
      .insert({
        course_id: course.id,
        subject: subject,
        level: level || 'débutant'
      });

    // Inscrire l'étudiant au cours
    const enrollment = await studentService.enrollStudent(
      studentId,
      course.id,
      new Date().toISOString().split('T')[0]
    );

    // Générer les 3 premiers modules immédiatement
    console.log(`📚 Génération des 3 premiers modules pour "${subject}"...`);
    for (let day = 1; day <= 3; day++) {
      try {
        const module = await aiCourseGenerator.generateDailyModule(subject, day, level || 'débutant');
        await supabase
          .from('daily_modules')
          .insert({
            course_id: course.id,
            day_number: module.day_number,
            title: module.title,
            content: module.content,
            exercises: module.exercises,
            daily_quiz: module.daily_quiz,
            estimated_duration: module.estimated_duration || 120
          });
        console.log(`✅ Module jour ${day} généré`);
      } catch (error) {
        console.error(`❌ Erreur module jour ${day}, utilisation du fallback`);
        const fallback = aiCourseGenerator.generateModuleFallback(subject, day);
        await supabase
          .from('daily_modules')
          .insert({
            course_id: course.id,
            day_number: fallback.day_number,
            title: fallback.title,
            content: fallback.content,
            exercises: fallback.exercises,
            daily_quiz: fallback.daily_quiz,
            estimated_duration: fallback.estimated_duration
          });
      }
    }

    res.status(201).json({
      message: `Cours "${subject}" créé et inscription réussie ! Les modules suivants seront générés automatiquement.`,
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        duration_days: course.duration_days
      },
      enrollment: {
        id: enrollment.id,
        start_date: enrollment.start_date,
        current_day: enrollment.current_day,
        status: enrollment.status
      },
      next_step: 'Commencez votre première leçon dès maintenant !'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Flux complet : inscription + choix de cours en une seule requête
router.post('/complete-onboarding', async (req, res) => {
  try {
    const { name, email, subject, level } = req.body;

    if (!name || !email || !subject) {
      return res.status(400).json({ 
        error: 'Le nom, l\'email et le sujet sont requis' 
      });
    }

    // 1. Créer le compte étudiant
    let student;
    try {
      student = await studentService.createStudent({ name, email });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ 
          error: 'Cet email est déjà utilisé' 
        });
      }
      throw error;
    }

    // 2. Générer SEULEMENT le premier module (génération progressive)
    console.log(`🎓 Génération du premier module pour "${subject}" (${student.name})...`);
    
    // Créer le cours avec métadonnées
    const courseId = crypto.randomUUID();
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert({
        id: courseId,
        title: `Formation complète en ${subject}`,
        description: `Cours de 30 jours pour maîtriser ${subject}`,
        duration_days: 30,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (courseError) throw courseError;

    // Ajouter les métadonnées du cours
    await supabase
      .from('course_metadata')
      .insert({
        course_id: courseId,
        subject: subject,
        level: level || 'débutant'
      });

    // Générer UNIQUEMENT le module du jour 1
    console.log('📚 Génération du module jour 1...');
    const firstModule = await aiCourseGenerator.generateDailyModule(
      subject,
      1,
      level || 'débutant'
    );

    // Insérer le premier module
    await supabase
      .from('daily_modules')
      .insert({
        course_id: courseId,
        day_number: firstModule.day_number,
        title: firstModule.title,
        content: firstModule.content,
        exercises: firstModule.exercises,
        daily_quiz: firstModule.daily_quiz,
        estimated_duration: firstModule.estimated_duration || 120
      });

    console.log('✅ Premier module généré ! Les autres seront générés progressivement.');

    // 3. Inscrire l'étudiant au cours
    const enrollment = await studentService.enrollStudent(
      student.id,
      course.id,
      new Date().toISOString().split('T')[0]
    );

    res.status(201).json({
      message: `Bienvenue ${student.name} ! Votre formation en "${subject}" commence maintenant.`,
      student: {
        id: student.id,
        name: student.name,
        email: student.email
      },
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        duration_days: course.duration_days
      },
      enrollment: {
        id: enrollment.id,
        start_date: enrollment.start_date,
        current_day: enrollment.current_day,
        status: enrollment.status
      },
      next_step: `Accédez à votre premier module : GET /api/modules/enrollment/${enrollment.id}/daily`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

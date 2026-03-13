import express from 'express';
import { studentService } from '../services/studentService.js';
import { courseService } from '../services/courseService.js';
import { aiCourseGenerator } from '../services/aiCourseGenerator.js';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import crypto from 'crypto';

const router = express.Router();

// É‰tape 1 : CrÉ©er un compte É©tudiant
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
      message: 'Compte crÉ©É© avec succÉ¨s',
      student: {
        id: student.id,
        name: student.name,
        email: student.email
      }
    });
  } catch (error) {
    if (error.code === '23505') { // Duplicate email
      return res.status(409).json({ 
        error: 'Cet email est dÉ©jÉ  utilisÉ©' 
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// É‰tape 2 : L'É©tudiant choisit son cours (gÉ©nÉ©ration rapide des premiers modules)
router.post('/choose-course', async (req, res) => {
  try {
    const { studentId, subject, level } = req.body;

    if (!studentId || !subject) {
      return res.status(400).json({ 
        error: 'L\'ID É©tudiant et le sujet sont requis' 
      });
    }

    // VÉ©rifier que l'É©tudiant existe
    const student = await studentService.getStudent(studentId);
    if (!student) {
      return res.status(404).json({ error: 'É‰tudiant non trouvÉ©' });
    }

    // CrÉ©er le cours avec seulement les mÉ©tadonnÉ©es
    const courseId = crypto.randomUUID();
    let course;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO courses (id, title, description, duration_days) VALUES ($1, $2, $3, $4) RETURNING *`,
          [courseId, `Formation complète en ${subject}`, `Cours de 30 jours pour maîtriser ${subject}`, 30]
        );
        course = rows[0];
        await pgPool.query(
          `INSERT INTO course_metadata (course_id, subject, level) VALUES ($1, $2, $3)`,
          [courseId, subject, level || 'débutant']
        );
      } catch (pgError) {
        console.warn('PG error creating course (choose-course):', pgError.message);
        const { data, error: courseError } = await supabase.from('courses').insert({ id: courseId, title: `Formation complète en ${subject}`, description: `Cours de 30 jours pour maîtriser ${subject}`, duration_days: 30 }).select().single();
        if (courseError) throw courseError;
        course = data;
        await supabase.from('course_metadata').insert({ course_id: courseId, subject, level: level || 'débutant' });
      }
    } else {
      const { data, error: courseError } = await supabase.from('courses').insert({ id: courseId, title: `Formation complète en ${subject}`, description: `Cours de 30 jours pour maîtriser ${subject}`, duration_days: 30 }).select().single();
      if (courseError) throw courseError;
      course = data;
      await supabase.from('course_metadata').insert({ course_id: courseId, subject, level: level || 'débutant' });
    }

    // Inscrire l'É©tudiant au cours
    const enrollment = await studentService.enrollStudent(
      studentId,
      course.id,
      new Date().toISOString().split('T')[0]
    );

    // GÉ©nÉ©rer les 3 premiers modules immÉ©diatement
    console.log(`ðŸ“š GÉ©nÉ©ration des 3 premiers modules pour "${subject}"...`);
    for (let day = 1; day <= 3; day++) {
      try {
        const module = await aiCourseGenerator.generateDailyModule(subject, day, level || 'dÉ©butant');
        if (isPostgresConfigured() && pgPool) {
          try {
            await pgPool.query(
              `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [course.id, module.day_number, module.title, JSON.stringify(module.content), JSON.stringify(module.exercises), JSON.stringify(module.daily_quiz), module.estimated_duration || 120]
            );
          } catch (pgErr) {
            await supabase.from('daily_modules').insert({ course_id: course.id, day_number: module.day_number, title: module.title, content: module.content, exercises: module.exercises, daily_quiz: module.daily_quiz, estimated_duration: module.estimated_duration || 120 });
          }
        } else {
          await supabase.from('daily_modules').insert({ course_id: course.id, day_number: module.day_number, title: module.title, content: module.content, exercises: module.exercises, daily_quiz: module.daily_quiz, estimated_duration: module.estimated_duration || 120 });
        }
        console.log(`œ… Module jour ${day} gÉ©nÉ©rÉ©`);
      } catch (error) {
        console.error(`Œ Erreur module jour ${day}, utilisation du fallback`);
        const fallback = aiCourseGenerator.generateModuleFallback(subject, day);
        if (isPostgresConfigured() && pgPool) {
          try {
            await pgPool.query(
              `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [course.id, fallback.day_number, fallback.title, JSON.stringify(fallback.content), JSON.stringify(fallback.exercises), JSON.stringify(fallback.daily_quiz), fallback.estimated_duration]
            );
          } catch (pgErr) {
            await supabase.from('daily_modules').insert({ course_id: course.id, day_number: fallback.day_number, title: fallback.title, content: fallback.content, exercises: fallback.exercises, daily_quiz: fallback.daily_quiz, estimated_duration: fallback.estimated_duration });
          }
        } else {
          await supabase.from('daily_modules').insert({ course_id: course.id, day_number: fallback.day_number, title: fallback.title, content: fallback.content, exercises: fallback.exercises, daily_quiz: fallback.daily_quiz, estimated_duration: fallback.estimated_duration });
        }
      }
    }

    res.status(201).json({
      message: `Cours "${subject}" crÉ©É© et inscription rÉ©ussie ! Les modules suivants seront gÉ©nÉ©rÉ©s automatiquement.`,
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
      next_step: 'Commencez votre premiÉ¨re leÉ§on dÉ¨s maintenant !'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Flux complet : inscription + choix de cours en une seule requÉªte
router.post('/complete-onboarding', async (req, res) => {
  try {
    const { name, email, subject, level } = req.body;

    if (!name || !email || !subject) {
      return res.status(400).json({ 
        error: 'Le nom, l\'email et le sujet sont requis' 
      });
    }

    // 1. CrÉ©er le compte É©tudiant
    let student;
    try {
      student = await studentService.createStudent({ name, email });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ 
          error: 'Cet email est dÉ©jÉ  utilisÉ©' 
        });
      }
      throw error;
    }

    // 2. GÉ©nÉ©rer SEULEMENT le premier module (gÉ©nÉ©ration progressive)
    console.log(`ðŸŽ“ GÉ©nÉ©ration du premier module pour "${subject}" (${student.name})...`);
    
    // CrÉ©er le cours avec mÉ©tadonnÉ©es
    const courseId = crypto.randomUUID();
    let course;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO courses (id, title, description, duration_days, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING *`,
          [courseId, `Formation complète en ${subject}`, `Cours de 30 jours pour maîtriser ${subject}`, 30]
        );
        course = rows[0];
        await pgPool.query(
          `INSERT INTO course_metadata (course_id, subject, level) VALUES ($1, $2, $3)`,
          [courseId, subject, level || 'débutant']
        );
      } catch (pgError) {
        console.warn('PG error creating course (complete-onboarding):', pgError.message);
        const { data, error: courseError } = await supabase.from('courses').insert({ id: courseId, title: `Formation complète en ${subject}`, description: `Cours de 30 jours pour maîtriser ${subject}`, duration_days: 30, created_at: new Date().toISOString() }).select().single();
        if (courseError) throw courseError;
        course = data;
        await supabase.from('course_metadata').insert({ course_id: courseId, subject, level: level || 'débutant' });
      }
    } else {
      const { data, error: courseError } = await supabase.from('courses').insert({ id: courseId, title: `Formation complète en ${subject}`, description: `Cours de 30 jours pour maîtriser ${subject}`, duration_days: 30, created_at: new Date().toISOString() }).select().single();
      if (courseError) throw courseError;
      course = data;
      await supabase.from('course_metadata').insert({ course_id: courseId, subject, level: level || 'débutant' });
    }

    // GÉ©nÉ©rer UNIQUEMENT le module du jour 1
    console.log('ðŸ“š GÉ©nÉ©ration du module jour 1...');
    const firstModule = await aiCourseGenerator.generateDailyModule(
      subject,
      1,
      level || 'dÉ©butant'
    );

    // Insérer le premier module
    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(
          `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [courseId, firstModule.day_number, firstModule.title, JSON.stringify(firstModule.content), JSON.stringify(firstModule.exercises), JSON.stringify(firstModule.daily_quiz), firstModule.estimated_duration || 120]
        );
      } catch (pgError) {
        console.warn('PG error inserting first module:', pgError.message);
        await supabase.from('daily_modules').insert({ course_id: courseId, day_number: firstModule.day_number, title: firstModule.title, content: firstModule.content, exercises: firstModule.exercises, daily_quiz: firstModule.daily_quiz, estimated_duration: firstModule.estimated_duration || 120 });
      }
    } else {
      await supabase.from('daily_modules').insert({ course_id: courseId, day_number: firstModule.day_number, title: firstModule.title, content: firstModule.content, exercises: firstModule.exercises, daily_quiz: firstModule.daily_quiz, estimated_duration: firstModule.estimated_duration || 120 });
    }

    console.log('œ… Premier module gÉ©nÉ©rÉ© ! Les autres seront gÉ©nÉ©rÉ©s progressivement.');

    // 3. Inscrire l'É©tudiant au cours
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
      next_step: `AccÉ©dez É  votre premier module : GET /api/modules/enrollment/${enrollment.id}/daily`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

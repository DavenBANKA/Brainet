import express from 'express';
import bcrypt from 'bcrypt';
import { supabase } from '../config/supabase.js';
import { generateToken } from '../middleware/auth.js';
import { accessCodeService } from '../services/accessCodeService.js';

const router = express.Router();

// Valider un code d'accès (avant inscription)
router.post('/validate-code', async (req, res) => {
  try {
    const { accessCode } = req.body;

    if (!accessCode) {
      return res.status(400).json({ 
        error: 'Code d\'accès requis' 
      });
    }

    const validation = await accessCodeService.validateAccessCode(accessCode);

    if (!validation.valid) {
      return res.status(400).json({ 
        error: validation.error 
      });
    }

    res.json({
      valid: true,
      message: `Code valide ! Vous allez rejoindre ${validation.organization.name}`,
      organization: validation.organization
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Inscription (Étape 1 : Créer un compte)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, accessCode } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password || !accessCode) {
      return res.status(400).json({ 
        error: 'Tous les champs sont requis (prénom, nom, email, mot de passe, code d\'accès)' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Le mot de passe doit contenir au moins 6 caractères' 
      });
    }

    // Valider le code d'accès
    const validation = await accessCodeService.validateAccessCode(accessCode);

    if (!validation.valid) {
      return res.status(400).json({ 
        error: validation.error 
      });
    }

    // Vérifier si l'email existe déjà
    const { data: existingStudent } = await supabase
      .from('students')
      .select('id')
      .eq('email', email)
      .single();

    if (existingStudent) {
      return res.status(409).json({ 
        error: 'Cet email est déjà utilisé' 
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer le compte avec l'organization_id
    const { data: student, error } = await supabase
      .from('students')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password_hash: passwordHash,
        organization_id: validation.organization.id,
        registered_with_code: accessCode.replace(/[\s-]/g, '').toUpperCase()
      })
      .select()
      .single();

    if (error) throw error;

    // Générer un token JWT
    const token = generateToken(student.id, student.email, 'student');

    res.status(201).json({
      message: 'Compte créé avec succès',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        organization: validation.organization.name
      },
      token,
      next_step: 'Choisissez votre formation : POST /api/auth/choose-course'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Connexion unifiée (étudiant ou organisation)
router.post('/unified-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email et mot de passe requis' 
      });
    }

    // D'abord, vérifier si c'est un étudiant
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .single();

    if (student && !studentError) {
      // Vérifier le mot de passe de l'étudiant
      const isPasswordValid = await bcrypt.compare(password, student.password_hash);
      
      if (isPasswordValid) {
        const token = generateToken(student.id, student.email, 'student');
        
        return res.json({
          userType: 'student',
          token,
          user: {
            id: student.id,
            firstName: student.first_name,
            lastName: student.last_name,
            email: student.email,
            organizationId: student.organization_id
          }
        });
      }
    }

    // Ensuite, vérifier si c'est une organisation
    const { data: organization, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (organization && !orgError) {
      // Vérifier le statut de l'organisation
      if (organization.status === 'pending') {
        return res.status(403).json({ 
          error: 'Votre compte est en attente d\'approbation. Vous recevrez un email une fois approuvé.' 
        });
      }

      if (organization.status === 'rejected') {
        return res.status(403).json({ 
          error: 'Votre demande a été rejetée. Contactez le support pour plus d\'informations.' 
        });
      }

      if (organization.status === 'suspended') {
        return res.status(403).json({ 
          error: 'Votre compte a été suspendu. Contactez le support pour plus d\'informations.' 
        });
      }

      if (organization.status !== 'active') {
        return res.status(403).json({ 
          error: 'Votre compte n\'est pas actif. Contactez le support.' 
        });
      }

      // Vérifier le mot de passe de l'organisation
      const isPasswordValid = await bcrypt.compare(password, organization.password_hash);
      
      if (isPasswordValid) {
        const token = generateToken(organization.id, organization.email, 'organization');
        
        return res.json({
          userType: 'organization',
          token,
          user: {
            id: organization.id,
            name: organization.name,
            email: organization.email,
            phone: organization.phone,
            access_code: organization.access_code,
            status: organization.status
          }
        });
      }
    }

    // Si aucun utilisateur trouvé ou mot de passe incorrect
    return res.status(401).json({ 
      error: 'Email ou mot de passe incorrect' 
    });

  } catch (error) {
    console.error('Unified login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

// Connexion étudiant (route existante maintenue pour compatibilité)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email et mot de passe requis' 
      });
    }

    // Récupérer l'étudiant avec son organisation
    const { data: student, error } = await supabase
      .from('students')
      .select(`
        *,
        organizations (
          id,
          name,
          status
        )
      `)
      .eq('email', email)
      .single();

    if (error || !student) {
      return res.status(401).json({ 
        error: 'Email ou mot de passe incorrect' 
      });
    }

    // Vérifier si l'organisation est suspendue
    if (student.organizations && student.organizations.status === 'suspended') {
      return res.status(403).json({ 
        error: 'Votre organisation a été suspendue. Contactez votre administrateur pour plus d\'informations.' 
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, student.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Email ou mot de passe incorrect' 
      });
    }

    // Générer un token JWT
    const token = generateToken(student.id, student.email, 'student');

    // Vérifier si l'étudiant a déjà une inscription active
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('student_id', student.id)
      .eq('status', 'active');

    res.json({
      message: 'Connexion réussie',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email
      },
      token,
      has_active_course: enrollments && enrollments.length > 0,
      enrollments: enrollments || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Choisir une formation (Étape 2 : Après inscription/connexion)
router.post('/choose-course', async (req, res) => {
  try {
    const { studentId, subject, level } = req.body;

    if (!studentId || !subject) {
      return res.status(400).json({ 
        error: 'L\'ID étudiant et le sujet sont requis' 
      });
    }

    // Vérifier que l'étudiant existe
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }

    // Vérifier si l'étudiant est déjà inscrit à ce cours spécifique
    const { data: existingEnrollment } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('student_id', studentId)
      .eq('status', 'active');

    // Vérifier si l'étudiant suit déjà un cours avec le même sujet
    const alreadyEnrolled = existingEnrollment?.some(
      enrollment => enrollment.courses.title.toLowerCase().includes(subject.toLowerCase())
    );

    if (alreadyEnrolled) {
      return res.status(409).json({ 
        error: `Vous êtes déjà inscrit à un cours sur "${subject}". Choisissez un autre sujet.` 
      });
    }

    // Importer dynamiquement pour éviter les dépendances circulaires
    const { aiCourseGenerator } = await import('../services/aiCourseGenerator.js');
    const { courseService } = await import('../services/courseService.js');
    const { studentService } = await import('../services/studentService.js');
    const crypto = await import('crypto');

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

    // Générer SEULEMENT le module du jour 1 immédiatement
    console.log(`📚 Génération du module jour 1 pour "${subject}"...`);
    try {
      const module = await aiCourseGenerator.generateDailyModule(subject, 1, level || 'débutant');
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
      console.log(`✅ Module jour 1 généré`);
    } catch (error) {
      console.error(`❌ Erreur module jour 1, utilisation du fallback`);
      const fallback = aiCourseGenerator.generateModuleFallback(subject, 1);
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

    // Les autres modules seront générés automatiquement jour par jour
    console.log(`✅ Cours créé ! Un nouveau module sera généré automatiquement chaque jour.`);

    res.status(201).json({
      message: `Bienvenue ${student.first_name} ! Votre formation en "${subject}" commence maintenant.`,
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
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
      next_step: `Votre premier module est prêt ! Un nouveau module sera généré automatiquement chaque jour.`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

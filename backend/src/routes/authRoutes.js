import express from 'express';
import bcrypt from 'bcrypt';
import { supabase } from '../config/supabase.js';
import { generateToken, authenticateToken } from '../middleware/auth.js';
import { accessCodeService } from '../services/accessCodeService.js';

const router = express.Router();

// Valider un code d'accÉ¨s (avant inscription)
router.post('/validate-code', async (req, res) => {
  try {
    const { accessCode } = req.body;

    if (!accessCode) {
      return res.status(400).json({
        error: 'Code d\'accÉ¨s requis'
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

// Inscription (É‰tape 1 : CrÉ©er un compte)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, accessCode } = req.body;

    // Validation des champs globaux
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        error: 'Tous les champs obligatoires (prÉ©nom, nom, email, mot de passe) sont requis'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractÉ¨res'
      });
    }

    let organizationId = null;
    let organizationName = 'Grand Public';
    let cleanAccessCode = null;

    // Si un code d'accÉ¨s est fourni, on le valide
    if (accessCode) {
      const validation = await accessCodeService.validateAccessCode(accessCode);

      if (!validation.valid) {
        return res.status(400).json({
          error: validation.error
        });
      }

      organizationId = validation.organization.id;
      organizationName = validation.organization.name;
      cleanAccessCode = accessCode.replace(/[\s-]/g, '').toUpperCase();
    }

    // VÉ©rifier si l'email existe dÉ©jÉ 
    const { data: existingStudent } = await supabase
      .from('students')
      .select('id')
      .eq('email', email)
      .maybeSingle(); // maybeSingle É©vite l'erreur si non trouvÉ©

    if (existingStudent) {
      return res.status(409).json({
        error: 'Cet email est dÉ©jÉ  utilisÉ©'
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // CrÉ©er le compte 
    const { data: student, error } = await supabase
      .from('students')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password_hash: passwordHash,
        organization_id: organizationId,
        registered_with_code: cleanAccessCode
      })
      .select()
      .single();

    if (error) throw error;

    // GÉ©nÉ©rer un token JWT
    const token = generateToken(student.id, student.email, 'student');

    res.status(201).json({
      message: 'Compte crÉ©É© avec succÉ¨s',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url,
        organization: organizationName
      },
      token,
      next_step: 'Choisissez votre formation : POST /api/auth/choose-course'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Connexion unifiÉ©e (É©tudiant ou organisation)
router.post('/unified-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    // D'abord, vÉ©rifier si c'est un É©tudiant
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .single();

    if (student && !studentError) {
      // VÉ©rifier le mot de passe de l'É©tudiant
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
            avatar_url: student.avatar_url,
            organizationId: student.organization_id
          }
        });
      }
    }

    // Ensuite, vÉ©rifier si c'est une organisation
    const { data: organization, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (organization && !orgError) {
      // Auto-activate pending accounts
      if (organization.status === 'pending') {
        await supabase.from('organizations').update({ status: 'active' }).eq('id', organization.id);
        organization.status = 'active';
      }

      if (organization.status === 'rejected') {
        return res.status(403).json({
          error: 'Votre demande a É©tÉ© rejetÉ©e. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status === 'suspended') {
        return res.status(403).json({
          error: 'Votre compte a É©tÉ© suspendu. Contactez le support pour plus d\'informations.'
        });
      }

      if (organization.status !== 'active') {
        return res.status(403).json({
          error: 'Votre compte n\'est pas actif. Contactez le support.'
        });
      }

      // VÉ©rifier le mot de passe de l'organisation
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
            avatar_url: organization.avatar_url,
            phone: organization.phone,
            access_code: organization.access_code,
            status: organization.status
          }
        });
      }
    }

    // Si aucun utilisateur trouvÉ© ou mot de passe incorrect
    return res.status(401).json({
      error: 'Email ou mot de passe incorrect'
    });

  } catch (error) {
    console.error('Unified login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

// Connexion É©tudiant (route existante maintenue pour compatibilitÉ©)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !student) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    let orgStatus = null;
    if (student.organization_id) {
      const { data: org } = await supabase
        .from('organizations')
        .select('id, name, status')
        .eq('id', student.organization_id)
        .maybeSingle();
      orgStatus = org?.status ?? null;
    }

    // VÉ©rifier si l'organisation est suspendue
    if (orgStatus === 'suspended') {
      return res.status(403).json({
        error: 'Votre organisation a É©tÉ© suspendue. Contactez votre administrateur pour plus d\'informations.'
      });
    }

    // VÉ©rifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, student.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // GÉ©nÉ©rer un token JWT
    const token = generateToken(student.id, student.email, 'student');

    // VÉ©rifier si l'É©tudiant a dÉ©jÉ  une inscription active
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('student_id', student.id)
      .eq('status', 'active');

    res.json({
      message: 'Connexion rÉ©ussie',
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url
      },
      token,
      has_active_course: enrollments && enrollments.length > 0,
      enrollments: enrollments || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Choisir une formation (É‰tape 2 : AprÉ¨s inscription/connexion)
router.post('/choose-course', async (req, res) => {
  try {
    const { studentId, subject, level } = req.body;

    if (!studentId || !subject) {
      return res.status(400).json({
        error: 'L\'ID É©tudiant et le sujet sont requis'
      });
    }

    // VÉ©rifier que l'É©tudiant existe
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (studentError || !student) {
      return res.status(404).json({ error: 'É‰tudiant non trouvÉ©' });
    }

    // VÉ©rifier si l'É©tudiant est dÉ©jÉ  inscrit É  ce cours spÉ©cifique
    const { data: existingEnrollment } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('student_id', studentId)
      .eq('status', 'active');

    // VÉ©rifier si l'É©tudiant suit dÉ©jÉ  un cours avec le mÉªme sujet
    const alreadyEnrolled = existingEnrollment?.some(
      enrollment => enrollment.courses.title.toLowerCase().includes(subject.toLowerCase())
    );

    if (alreadyEnrolled) {
      return res.status(409).json({
        error: `Vous Éªtes dÉ©jÉ  inscrit É  un cours sur "${subject}". Choisissez un autre sujet.`
      });
    }

    // Importer dynamiquement pour É©viter les dÉ©pendances circulaires
    const { aiCourseGenerator } = await import('../services/aiCourseGenerator.js');
    const { courseService } = await import('../services/courseService.js');
    const { studentService } = await import('../services/studentService.js');
    const crypto = await import('crypto');

    // CrÉ©er le cours avec seulement les mÉ©tadonnÉ©es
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

    // Stocker les mÉ©tadonnÉ©es
    await supabase
      .from('course_metadata')
      .insert({
        course_id: course.id,
        subject: subject,
        level: level || 'dÉ©butant'
      });

    // Inscrire l'É©tudiant au cours
    const enrollment = await studentService.enrollStudent(
      studentId,
      course.id,
      new Date().toISOString().split('T')[0]
    );

    // GÉ©nÉ©rer SEULEMENT le module du jour 1 immÉ©diatement
    console.log(`ðŸ“š GÉ©nÉ©ration du module jour 1 pour "${subject}"...`);
    try {
      const module = await aiCourseGenerator.generateDailyModule(subject, 1, level || 'dÉ©butant');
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
      console.log(`œ… Module jour 1 gÉ©nÉ©rÉ©`);
    } catch (error) {
      console.error(`Œ Erreur module jour 1, utilisation du fallback`);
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

    // Les autres modules seront gÉ©nÉ©rÉ©s automatiquement jour par jour
    console.log(`œ… Cours crÉ©É© ! Un nouveau module sera gÉ©nÉ©rÉ© automatiquement chaque jour.`);

    res.status(201).json({
      message: `Bienvenue ${student.first_name} ! Votre formation en "${subject}" commence maintenant.`,
      student: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        email: student.email,
        avatar_url: student.avatar_url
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
      next_step: `Votre premier module est prÉªt ! Un nouveau module sera gÉ©nÉ©rÉ© automatiquement chaque jour.`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer l'utilisateur actuel (Session validation)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const { userId, role } = req.user;
    const table = role === 'student' ? 'students' : 'organizations';

    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Utilisateur non trouvÉ©' });
    }

    // Formatter la rÉ©ponse selon le type
    const user = role === 'student' ? {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      avatar_url: data.avatar_url,
      organizationId: data.organization_id
    } : {
      id: data.id,
      name: data.name,
      email: data.email,
      avatar_url: data.avatar_url,
      phone: data.phone,
      access_code: data.access_code,
      status: data.status
    };

    res.json({ user, role });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Changer le mot de passe
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { userId, userType } = req.user;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Mot de passe actuel et nouveau mot de passe requis' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères' });
    }

    const table = userType === 'organization' ? 'organizations' : 'students';
    
    // 1. Récupérer l'utilisateur pour vérifier l'ancien mot de passe
    const { data: user, error: fetchError } = await supabase
      .from(table)
      .select('password_hash')
      .eq('id', userId)
      .single();

    if (fetchError || !user || !user.password_hash) {
      return res.status(404).json({ error: 'Utilisateur non trouvé ou compte externe' });
    }

    // 2. Vérifier l'ancien mot de passe
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Le mot de passe actuel est incorrect' });
    }

    // 3. Hasher le nouveau mot de passe et mettre à jour
    const newHash = await bcrypt.hash(newPassword, 10);
    const { error: updateError } = await supabase
      .from(table)
      .update({ password_hash: newHash })
      .eq('id', userId);

    if (updateError) throw updateError;

    res.json({ message: 'Mot de passe mis à jour avec succès' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Apple Guideline 5.1.1(v) + Loi 2019-014 (IPDCP, droit à l'effacement) :
// l'utilisateur doit pouvoir supprimer son compte ET toutes ses données depuis l'app.
//
// Re-vérification :
//   - compte email/password → confirmation = mot de passe actuel
//   - compte Google (pas de password_hash) → confirmation = texte "SUPPRIMER"
//
// Identifiants :
//   - JWT interne : req.user.userId === students.id (UUID PK)
//   - JWT Firebase : req.user.userId === students.uid (Firebase UID, stocké séparément)
//   On résout les deux : lookup par uid puis fallback par id.
//
// Cascade :
//   - 13 tables FK-ent à students(id) ON DELETE CASCADE → Postgres
//   - Tables sociales/messaging sans FK (author_id, user_id, sender_id…) → nettoyage manuel
//     avec les DEUX valeurs (id ET uid) car certaines tables stockent l'un, d'autres l'autre.
router.delete('/account', authenticateToken, async (req, res) => {
  try {
    const { confirmation } = req.body;
    const userId = req.user?.userId || req.user?.studentId;

    if (!userId) {
      return res.status(401).json({ error: 'Session invalide' });
    }
    if (!confirmation || typeof confirmation !== 'string') {
      return res.status(400).json({ error: 'Confirmation requise' });
    }

    // Résolution uid (Google) → id (email/password) pour couvrir les deux schémas.
    let { data: student, error: fetchError } = await supabase
      .from('students')
      .select('id, uid, password_hash')
      .eq('uid', userId)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!student) {
      ({ data: student, error: fetchError } = await supabase
        .from('students')
        .select('id, uid, password_hash')
        .eq('id', userId)
        .maybeSingle());
      if (fetchError) throw fetchError;
    }
    if (!student) {
      return res.status(404).json({ error: 'Compte introuvable' });
    }

    // Re-auth selon le type de compte
    if (student.password_hash) {
      const isMatch = await bcrypt.compare(confirmation, student.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Mot de passe incorrect' });
      }
    } else {
      // Compte externe (Google) → l'utilisateur doit taper SUPPRIMER
      if (confirmation.trim().toUpperCase() !== 'SUPPRIMER') {
        return res.status(401).json({ error: 'Tapez SUPPRIMER pour confirmer' });
      }
    }

    // Identifiants utilisés dans le reste du schéma — selon la table, c'est soit
    // students.id (UUID PK) soit students.uid (Firebase UID). On utilise les deux.
    const ids = [student.id, student.uid].filter((v) => v != null && v !== '');

    // Nettoyage manuel des tables sociales/messaging/recommandation sans FK cascade.
    // Erreurs non bloquantes : on log et on continue pour que la suppression aboutisse.
    const cleanupOps = [
      ['social_posts', 'author_id', ids],
      ['social_likes', 'user_id', ids],
      ['social_comments', 'author_id', ids],
      ['direct_messages', 'sender_id', ids],
      ['conversation_participants', 'user_id', ids],
      ['group_posts', 'author_id', ids],
      // Abonnements (réseau social)
      ['social_follows', 'follower_id', ids],
      ['social_follows', 'following_id', ids],
      // Notifications push (table indexée par Firebase UID = students.uid)
      ['push_device_tokens', 'student_uid', ids],
      // Badges et intérêts (recommandations)
      ['badge_subscriptions', 'user_id', ids],
      ['user_interests', 'user_id', ids]
    ];
    const cleanupResults = await Promise.allSettled(
      cleanupOps.map(([table, col, vals]) =>
        supabase.from(table).delete().in(col, vals)
      )
    );
    cleanupResults.forEach((r, i) => {
      if (r.status === 'rejected' || r.value?.error) {
        const [table, col] = cleanupOps[i];
        console.warn(
          `[delete-account] cleanup ${table}.${col} warning:`,
          r.reason || r.value?.error
        );
      }
    });

    // Suppression finale du compte (cascade Postgres sur les 13 tables FK).
    const { error: deleteError } = await supabase
      .from('students')
      .delete()
      .eq('id', student.id);

    if (deleteError) throw deleteError;

    // Audit minimal : aucune donnée personnelle (email, uid Firebase) — uniquement
    // la PK interne, qui ne référence plus rien après la suppression.
    console.log(`[delete-account] student id=${student.id} deleted`);
    res.json({ message: 'Compte supprimé définitivement' });
  } catch (error) {
    // L'erreur brute peut contenir du détail interne (nom de table, contrainte,
    // hint RLS) — on log côté serveur et on renvoie un message générique au client.
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du compte' });
  }
});

export default router;

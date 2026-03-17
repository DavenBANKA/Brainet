import express from 'express';
import bcrypt from 'bcrypt';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { generateToken, authenticateToken } from '../middleware/auth.js';
import { accessCodeService } from '../services/accessCodeService.js';

const router = express.Router();

const normalizeExternalUrl = (value) => {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https//')) return `https://${trimmed.slice('https//'.length)}`;
  if (trimmed.startsWith('http//')) return `http://${trimmed.slice('http//'.length)}`;
  return trimmed;
};

const isLocalUploadsUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return false;

  return (
    normalized.startsWith('/uploads/') ||
    normalized.includes('/uploads/')
  );
};

const shouldSyncAvatarFromFirebase = (incomingAvatar, existingAvatar) => {
  if (!incomingAvatar) return false;

  // Ne jamais écraser un avatar local Brainet avec une valeur Firebase
  // (source of truth = upload local en base)
  if (isLocalUploadsUrl(incomingAvatar)) return false;
  if (existingAvatar && isLocalUploadsUrl(existingAvatar)) return false;

  if (!existingAvatar) return true;
  return incomingAvatar !== existingAvatar;
};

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

// Vérifier si l'email existe déjà
    let existingStudent = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          'SELECT id FROM students WHERE email = $1 LIMIT 1', [email]
        );
        existingStudent = rows[0] || null;
      } catch (pgError) {
        console.warn('PG error checking existing student:', pgError.message);
        const { data } = await supabase.from('students').select('id').eq('email', email).maybeSingle();
        existingStudent = data;
      }
    } else {
      const { data } = await supabase.from('students').select('id').eq('email', email).maybeSingle();
      existingStudent = data;
    }

    if (existingStudent) {
      return res.status(409).json({
        error: 'Cet email est dÉ©jÉ  utilisÉ©'
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer le compte
    let student;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO students (first_name, last_name, email, password_hash, organization_id, registered_with_code)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [firstName, lastName, email, passwordHash, organizationId, cleanAccessCode]
        );
        student = rows[0];
      } catch (pgError) {
        console.warn('PG error creating student:', pgError.message);
        const { data, error } = await supabase.from('students').insert({ first_name: firstName, last_name: lastName, email, password_hash: passwordHash, organization_id: organizationId, registered_with_code: cleanAccessCode }).select().single();
        if (error) throw error;
        student = data;
      }
    } else {
      const { data, error } = await supabase.from('students').insert({ first_name: firstName, last_name: lastName, email, password_hash: passwordHash, organization_id: organizationId, registered_with_code: cleanAccessCode }).select().single();
      if (error) throw error;
      student = data;
    }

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

    // D'abord, vérifier si c'est un étudiant
    let student = null;
    let studentError = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM students WHERE email = $1 LIMIT 1`, [email]
        );
        student = rows[0] || null;
      } catch (pgError) {
        console.warn('PG error fetching student for login:', pgError.message);
        const result = await supabase.from('students').select('*').eq('email', email).single();
        student = result.data;
        studentError = result.error;
      }
    } else {
      const result = await supabase.from('students').select('*').eq('email', email).single();
      student = result.data;
      studentError = result.error;
    }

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

    // Ensuite, vérifier si c'est une organisation
    let organization = null;
    let orgError = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT * FROM organizations WHERE email = $1 LIMIT 1`, [email]
        );
        organization = rows[0] || null;
      } catch (pgError) {
        console.warn('PG error fetching org for login:', pgError.message);
        const result = await supabase.from('organizations').select('*').eq('email', email).single();
        organization = result.data;
        orgError = result.error;
      }
    } else {
      const result = await supabase.from('organizations').select('*').eq('email', email).single();
      organization = result.data;
      orgError = result.error;
    }

    if (organization && !orgError) {
      // Auto-activate pending accounts
      if (organization.status === 'pending') {
        if (isPostgresConfigured() && pgPool) {
          try {
            await pgPool.query(`UPDATE organizations SET status = 'active' WHERE id = $1`, [organization.id]);
          } catch (pgError) {
            await supabase.from('organizations').update({ status: 'active' }).eq('id', organization.id);
          }
        } else {
          await supabase.from('organizations').update({ status: 'active' }).eq('id', organization.id);
        }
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

router.post('/firebase-sync', async (req, res) => {
  try {
    const { id, email, firstName, lastName, avatar_url } = req.body;

    if (!id || !email) {
      return res.status(400).json({ error: 'id et email sont requis' });
    }

    const safeFirstName = firstName || '';
    const safeLastName = lastName || '';
    const safeAvatar = normalizeExternalUrl(avatar_url);

    if (isPostgresConfigured() && pgPool) {
      try {
        const byIdResult = await pgPool.query(
          'SELECT * FROM students WHERE id = $1 LIMIT 1',
          [id]
        );
        const byId = byIdResult.rows[0] || null;

        if (byId) {
          const values = [email];
          const setClauses = ['email = $1'];

          if (safeFirstName) {
            values.push(safeFirstName);
            setClauses.push(`first_name = $${values.length}`);
          }
          if (safeLastName) {
            values.push(safeLastName);
            setClauses.push(`last_name = $${values.length}`);
          }
          if (shouldSyncAvatarFromFirebase(safeAvatar, byId.avatar_url)) {
            values.push(safeAvatar);
            setClauses.push(`avatar_url = $${values.length}`);
          }

          values.push(id);
          const updateByIdResult = await pgPool.query(
            `UPDATE students SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
            values
          );

          return res.json({ success: true, student: updateByIdResult.rows[0] });
        }

        const byEmailResult = await pgPool.query(
          'SELECT * FROM students WHERE email = $1 LIMIT 1',
          [email]
        );
        const byEmail = byEmailResult.rows[0] || null;

        if (byEmail) {
          const resolvedFirstName = safeFirstName || byEmail.first_name;
          const resolvedLastName = safeLastName || byEmail.last_name;

          const values = [resolvedFirstName, resolvedLastName];
          const setClauses = ['first_name = $1', 'last_name = $2'];

          if (shouldSyncAvatarFromFirebase(safeAvatar, byEmail.avatar_url)) {
            values.push(safeAvatar);
            setClauses.push(`avatar_url = $${values.length}`);
          }

          values.push(byEmail.id);
          const updateByEmailResult = await pgPool.query(
            `UPDATE students SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
            values
          );

          return res.json({ success: true, student: updateByEmailResult.rows[0], mappedFromEmail: true });
        }

        const passwordHash = await bcrypt.hash(`firebase:${id}:${Date.now()}`, 10);
        const createResult = await pgPool.query(
          `INSERT INTO students (id, email, first_name, last_name, avatar_url, password_hash)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [id, email, safeFirstName, safeLastName, safeAvatar, passwordHash]
        );

        return res.json({ success: true, student: createResult.rows[0] });
      } catch (pgError) {
        console.warn('PostgreSQL firebase-sync failed, fallback Supabase:', pgError.message);
      }
    }

    const { data: byId, error: byIdError } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (byIdError) throw byIdError;

    if (byId) {
      const updatePayload = {
        email
      };

      if (safeFirstName) updatePayload.first_name = safeFirstName;
      if (safeLastName) updatePayload.last_name = safeLastName;
      if (shouldSyncAvatarFromFirebase(safeAvatar, byId.avatar_url)) {
        updatePayload.avatar_url = safeAvatar;
      }

      const { data: updatedById, error: updateByIdError } = await supabase
        .from('students')
        .update(updatePayload)
        .eq('id', id)
        .select('*')
        .single();

      if (updateByIdError) throw updateByIdError;
      return res.json({ success: true, student: updatedById });
    }

    const { data: byEmail, error: byEmailError } = await supabase
      .from('students')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (byEmailError) throw byEmailError;

    if (byEmail) {
      const updatePayload = {
        first_name: safeFirstName || byEmail.first_name,
        last_name: safeLastName || byEmail.last_name
      };

      if (shouldSyncAvatarFromFirebase(safeAvatar, byEmail.avatar_url)) {
        updatePayload.avatar_url = safeAvatar;
      }

      const { data: updatedByEmail, error: updateByEmailError } = await supabase
        .from('students')
        .update(updatePayload)
        .eq('id', byEmail.id)
        .select('*')
        .single();

      if (updateByEmailError) throw updateByEmailError;
      return res.json({ success: true, student: updatedByEmail, mappedFromEmail: true });
    }

    const passwordHash = await bcrypt.hash(`firebase:${id}:${Date.now()}`, 10);

    const { data: created, error: createError } = await supabase
      .from('students')
      .insert({
        id,
        email,
        first_name: safeFirstName,
        last_name: safeLastName,
        avatar_url: safeAvatar,
        password_hash: passwordHash
      })
      .select('*')
      .single();

    if (createError) throw createError;
    res.json({ success: true, student: created });
  } catch (error) {
    console.error('Firebase sync error:', error);
    res.status(500).json({ error: error.message });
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

    // RÉ©cupÉ©rer l'É©tudiant avec son organisation
    let student = null;
    let error = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT s.*, json_build_object('id', o.id, 'name', o.name, 'status', o.status) AS organizations
           FROM students s
           LEFT JOIN organizations o ON o.id = s.organization_id
           WHERE s.email = $1
           LIMIT 1`,
          [email]
        );
        student = rows[0] || null;
      } catch (pgError) {
        console.warn('PG login student fetch failed, fallback Supabase:', pgError.message);
      }
    }
    if (!student) {
      const result = await supabase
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
      student = result.data;
      error = result.error;
    }

    if (error || !student) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }

    // VÉ©rifier si l'organisation est suspendue
    if (student.organizations && student.organizations.status === 'suspended') {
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
    let enrollments = [];
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT e.*, row_to_json(c.*) AS courses
           FROM enrollments e
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE e.student_id = $1 AND e.status = 'active'`,
          [student.id]
        );
        enrollments = rows || [];
      } catch (pgError) {
        console.warn('PG login enrollments fetch failed, fallback Supabase:', pgError.message);
      }
    }
    if (enrollments.length === 0) {
      const { data } = await supabase
        .from('enrollments')
        .select('*, courses(*)')
        .eq('student_id', student.id)
        .eq('status', 'active');
      enrollments = data || [];
    }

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
    let student = null;
    let studentError = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query('SELECT * FROM students WHERE id = $1 LIMIT 1', [studentId]);
        student = rows[0] || null;
      } catch (pgError) {
        console.warn('PG choose-course student fetch failed, fallback Supabase:', pgError.message);
      }
    }
    if (!student) {
      const result = await supabase
        .from('students')
        .select('*')
        .eq('id', studentId)
        .single();
      student = result.data;
      studentError = result.error;
    }

    if (studentError || !student) {
      return res.status(404).json({ error: 'É‰tudiant non trouvÉ©' });
    }

    // VÉ©rifier si l'É©tudiant est dÉ©jÉ  inscrit É  ce cours spÉ©cifique
    let existingEnrollment = [];
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT e.*, row_to_json(c.*) AS courses
           FROM enrollments e
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE e.student_id = $1 AND e.status = 'active'`,
          [studentId]
        );
        existingEnrollment = rows || [];
      } catch (pgError) {
        console.warn('PG choose-course enrollments fetch failed, fallback Supabase:', pgError.message);
      }
    }
    if (existingEnrollment.length === 0) {
      const { data } = await supabase
        .from('enrollments')
        .select('*, courses(*)')
        .eq('student_id', studentId)
        .eq('status', 'active');
      existingEnrollment = data || [];
    }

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
    let course = null;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO courses (id, title, description, duration_days)
           VALUES ($1, $2, $3, 30)
           RETURNING *`,
          [courseId, `Formation complète en ${subject}`, `Cours de 30 jours pour maîtriser ${subject}`]
        );
        course = rows[0];
        await pgPool.query(
          `INSERT INTO course_metadata (course_id, subject, level) VALUES ($1, $2, $3)`,
          [course.id, subject, level || 'dÉ©butant']
        );
      } catch (pgError) {
        console.warn('PG choose-course insert failed, fallback Supabase:', pgError.message);
      }
    }
    if (!course) {
      const { data, error: courseError } = await supabase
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
      course = data;

      await supabase
        .from('course_metadata')
        .insert({
          course_id: course.id,
          subject: subject,
          level: level || 'dÉ©butant'
        });
    }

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
      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              course.id,
              module.day_number,
              module.title,
              JSON.stringify(module.content),
              JSON.stringify(module.exercises),
              JSON.stringify(module.daily_quiz),
              module.estimated_duration || 120
            ]
          );
        } catch (pgError) {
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
        }
      } else {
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
      }
      console.log(`œ… Module jour 1 gÉ©nÉ©rÉ©`);
    } catch (error) {
      console.error(`Œ Erreur module jour 1, utilisation du fallback`);
      const fallback = aiCourseGenerator.generateModuleFallback(subject, 1);
      if (isPostgresConfigured() && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO daily_modules (course_id, day_number, title, content, exercises, daily_quiz, estimated_duration)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              course.id,
              fallback.day_number,
              fallback.title,
              JSON.stringify(fallback.content),
              JSON.stringify(fallback.exercises),
              JSON.stringify(fallback.daily_quiz),
              fallback.estimated_duration
            ]
          );
        } catch (pgError) {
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
      } else {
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

    let data = null;
    let error = null;

    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM ${table} WHERE id = $1 LIMIT 1`, [userId]);
        data = rows[0] || null;
      } catch (pgError) {
        console.warn('PG /me fetch failed, fallback Supabase:', pgError.message);
      }
    }

    if (!data) {
      const result = await supabase
        .from(table)
        .select('*')
        .eq('id', userId)
        .single();
      data = result.data;
      error = result.error;
    }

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

export default router;

import express from 'express';
import bcrypt from 'bcrypt';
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

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

// Vérifier si l'email existe déjà
    const existingResult = await pgPool.query(
      'SELECT id FROM students WHERE email = $1 LIMIT 1', [email]
    );
    const existingStudent = existingResult.rows[0] || null;

    if (existingStudent) {
      return res.status(409).json({
        error: 'Cet email est dÉ©jÉ  utilisÉ©'
      });
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Créer le compte
    const createResult = await pgPool.query(
      `INSERT INTO students (first_name, last_name, email, password_hash, organization_id, registered_with_code)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [firstName, lastName, email, passwordHash, organizationId, cleanAccessCode]
    );
    const student = createResult.rows[0];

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

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    // D'abord, vérifier si c'est un étudiant
    const studentResult = await pgPool.query(
      `SELECT * FROM students WHERE email = $1 LIMIT 1`, [email]
    );
    const student = studentResult.rows[0] || null;

    if (student) {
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
    const organizationResult = await pgPool.query(
      `SELECT * FROM organizations WHERE email = $1 LIMIT 1`, [email]
    );
    const organization = organizationResult.rows[0] || null;

    if (organization) {
      // Auto-activate pending accounts
      if (organization.status === 'pending') {
        await pgPool.query(`UPDATE organizations SET status = 'active' WHERE id = $1`, [organization.id]);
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
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!id || !normalizedEmail) {
      return res.status(400).json({ error: 'id et email sont requis' });
    }

    const safeFirstName = firstName || '';
    const safeLastName = lastName || '';
    const safeAvatar = normalizeExternalUrl(avatar_url);

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const recoverByEmailConflict = async () => {
      const conflictResult = await pgPool.query(
        'SELECT * FROM students WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [normalizedEmail]
      );
      const conflictStudent = conflictResult.rows[0] || null;

      if (!conflictStudent) {
        return null;
      }

      const resolvedFirstName = safeFirstName || conflictStudent.first_name;
      const resolvedLastName = safeLastName || conflictStudent.last_name;

      const values = [resolvedFirstName, resolvedLastName];
      const setClauses = ['first_name = $1', 'last_name = $2'];

      if (shouldSyncAvatarFromFirebase(safeAvatar, conflictStudent.avatar_url)) {
        values.push(safeAvatar);
        setClauses.push(`avatar_url = $${values.length}`);
      }

      values.push(conflictStudent.id);
      const recoveredResult = await pgPool.query(
        `UPDATE students SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
        values
      );

      return recoveredResult.rows[0] || conflictStudent;
    };

    const byIdResult = await pgPool.query(
      'SELECT * FROM students WHERE id = $1 LIMIT 1',
      [id]
    );
    const byId = byIdResult.rows[0] || null;

    if (byId) {
      const emailOwnedByAnotherResult = await pgPool.query(
        'SELECT id FROM students WHERE LOWER(email) = LOWER($1) AND id <> $2 LIMIT 1',
        [normalizedEmail, id]
      );
      const emailOwnedByAnother = emailOwnedByAnotherResult.rows[0] || null;

      if (emailOwnedByAnother) {
        const recoveredStudent = await recoverByEmailConflict();
        if (recoveredStudent) {
          return res.json({ success: true, student: recoveredStudent, mappedFromEmail: true, recoveredFromConflict: true });
        }
      }

      const values = [normalizedEmail];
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
      try {
        const updateByIdResult = await pgPool.query(
          `UPDATE students SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
          values
        );

        return res.json({ success: true, student: updateByIdResult.rows[0] });
      } catch (updateByIdError) {
        if (updateByIdError?.code === '23505' && updateByIdError?.constraint === 'students_email_key') {
          const recoveredStudent = await recoverByEmailConflict();
          if (recoveredStudent) {
            return res.json({ success: true, student: recoveredStudent, mappedFromEmail: true, recoveredFromConflict: true });
          }
        }
        throw updateByIdError;
      }
    }

    const byEmailResult = await pgPool.query(
      'SELECT * FROM students WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [normalizedEmail]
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
    try {
      const createResult = await pgPool.query(
        `INSERT INTO students (id, email, first_name, last_name, avatar_url, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [id, normalizedEmail, safeFirstName, safeLastName, safeAvatar, passwordHash]
      );

      return res.json({ success: true, student: createResult.rows[0] });
    } catch (insertError) {
      // Handle race conditions where the same email gets created concurrently.
      if (insertError?.code === '23505' && insertError?.constraint === 'students_email_key') {
        const recoveredStudent = await recoverByEmailConflict();
        if (recoveredStudent) {
          return res.json({ success: true, student: recoveredStudent, mappedFromEmail: true, recoveredFromConflict: true });
        }
      }

      throw insertError;
    }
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

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    // RÉ©cupÉ©rer l'É©tudiant avec son organisation
    const studentResult = await pgPool.query(
      `SELECT s.*, json_build_object('id', o.id, 'name', o.name, 'status', o.status) AS organizations
       FROM students s
       LEFT JOIN organizations o ON o.id = s.organization_id
       WHERE s.email = $1
       LIMIT 1`,
      [email]
    );
    const student = studentResult.rows[0] || null;

    if (!student) {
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
    const enrollmentResult = await pgPool.query(
      `SELECT e.*, row_to_json(c.*) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1 AND e.status = 'active'`,
      [student.id]
    );
    const enrollments = enrollmentResult.rows || [];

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

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    // VÉ©rifier que l'É©tudiant existe
    const studentResult = await pgPool.query('SELECT * FROM students WHERE id = $1 LIMIT 1', [studentId]);
    const student = studentResult.rows[0] || null;

    if (!student) {
      return res.status(404).json({ error: 'É‰tudiant non trouvÉ©' });
    }

    // VÉ©rifier si l'É©tudiant est dÉ©jÉ  inscrit É  ce cours spÉ©cifique
    const existingResult = await pgPool.query(
      `SELECT e.*, row_to_json(c.*) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1 AND e.status = 'active'`,
      [studentId]
    );
    const existingEnrollment = existingResult.rows || [];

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
    const courseResult = await pgPool.query(
      `INSERT INTO courses (id, title, description, duration_days)
       VALUES ($1, $2, $3, 30)
       RETURNING *`,
      [courseId, `Formation complète en ${subject}`, `Cours de 30 jours pour maîtriser ${subject}`]
    );
    const course = courseResult.rows[0];
    await pgPool.query(
      `INSERT INTO course_metadata (course_id, subject, level) VALUES ($1, $2, $3)`,
      [course.id, subject, level || 'dÉ©butant']
    );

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
      console.log(`œ… Module jour 1 gÉ©nÉ©rÉ©`);
    } catch (error) {
      console.error(`Œ Erreur module jour 1, utilisation du fallback`);
      const fallback = aiCourseGenerator.generateModuleFallback(subject, 1);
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

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const { rows } = await pgPool.query(`SELECT * FROM ${table} WHERE id = $1 LIMIT 1`, [userId]);
    const data = rows[0] || null;

    if (!data) {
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

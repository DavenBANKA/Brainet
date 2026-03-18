import express from 'express';
import { studentService } from '../services/studentService.js';
import { organizationService } from '../services/organizationService.js';
import { aiDigestService } from '../services/aiDigestService.js';
import { moduleService } from '../services/moduleService.js';
import { progressiveModuleGenerator } from '../services/progressiveModuleGenerator.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

function handleRouteError(res, error) {
  const message = error?.message || 'Erreur interne du serveur';
  if (/PostgreSQL non configure|PostgreSQL non configuré|PostgreSQL not configured/i.test(message)) {
    return res.status(503).json({ error: 'PostgreSQL non configure' });
  }
  return res.status(500).json({ error: message });
}

// --- AUTH & PROFILE ---

// Get popular/recent users (for search suggestions)
router.get('/popular', async (req, res) => {
  try {
    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const result = await pgPool.query(
      `
      SELECT id, first_name, last_name, avatar_url, headline, created_at
      FROM students
      ORDER BY created_at DESC
      LIMIT 10
      `
    );

    const students = result.rows || [];
    const enrichedStudents = students.map(s => ({
      ...s,
      name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Étudiant'
    }));

    res.json(enrichedStudents);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// --- AUTH & PROFILE ---

// CrÉ©er un É©tudiant
router.post('/', async (req, res) => {
  try {
    const student = await studentService.createStudent(req.body);
    res.status(201).json(student);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer le Smart Digest IA
router.get('/:studentId/smart-digest', async (req, res) => {
  try {
    const digest = await aiDigestService.getSmartDigest(req.params.studentId);
    res.json(digest);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// --- COURSES & PROGRESS ---

// RÉ©cupÉ©rer les prÉ©dictions d'un enrollment
router.get('/enrollments/:enrollmentId/predictions', async (req, res) => {
  try {
    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const result = await pgPool.query(
      'SELECT * FROM enrollment_predictions WHERE enrollment_id = $1 LIMIT 1',
      [req.params.enrollmentId]
    );
    res.json(result.rows[0] || null);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer le module actuel (jour J) pour un enrollment
router.get('/enrollments/:enrollmentId/current-day-module', async (req, res) => {
  try {
    let dailyModule = await moduleService.getDailyModule(req.params.enrollmentId);

    // Si le module est manquant et que ce n'est pas un jour spÉ©cial, on tente la gÉ©nÉ©ration "On-Demand" (Elite UX)
    if (!dailyModule.module && !dailyModule.is_evaluation_day && !dailyModule.is_exam_day) {
      console.log(`ðŸ”„ Module manquant pour l'enrollment ${req.params.enrollmentId}. Lancement de la gÉ©nÉ©ration...`);
      await progressiveModuleGenerator.generateMissingModulesForEnrollment(dailyModule.enrollment);

      // On recharge les donnÉ©es aprÉ¨s gÉ©nÉ©ration
      dailyModule = await moduleService.getDailyModule(req.params.enrollmentId);
    }

    res.json(dailyModule);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Inscrire un É©tudiant É  un cours
router.post('/:studentId/enroll', async (req, res) => {
  try {
    const { courseId, startDate } = req.body;
    const enrollment = await studentService.enrollStudent(
      req.params.studentId,
      courseId,
      startDate
    );
    res.status(201).json(enrollment);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer les inscriptions d'un É©tudiant
router.get('/:studentId/enrollments', async (req, res) => {
  try {
    const enrollments = await studentService.getEnrollments(req.params.studentId);
    res.json(enrollments);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer une inscription spÉ©cifique
router.get('/enrollments/:enrollmentId', async (req, res) => {
  try {
    const enrollment = await studentService.getEnrollmentById(req.params.enrollmentId);
    res.json(enrollment);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Alias pour compatibilitÉ© avec EvaluationPage.js
router.get('/enrollment/:enrollmentId', async (req, res) => {
  try {
    const enrollment = await studentService.getEnrollmentById(req.params.enrollmentId);
    res.json(enrollment);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Mettre É  jour automatiquement la progression d'une inscription
router.put('/enrollments/:enrollmentId/update-progress', async (req, res) => {
  try {
    const result = await studentService.updateEnrollmentProgress(req.params.enrollmentId);
    res.json({
      message: result.updated ? 'Progression mise É  jour' : 'Progression dÉ©jÉ  É  jour',
      ...result
    });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Supprimer une inscription
router.delete('/enrollments/:enrollmentId', async (req, res) => {
  try {
    const { enrollmentId } = req.params;

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const updateResult = await pgPool.query(
      'UPDATE enrollments SET status = $1 WHERE id = $2 RETURNING *',
      ['cancelled', enrollmentId]
    );

    const enrollment = updateResult.rows[0] || null;
    if (!enrollment) throw new Error('Enrollment introuvable');

    let course = null;
    if (enrollment.course_id) {
      const courseResult = await pgPool.query('SELECT * FROM courses WHERE id = $1 LIMIT 1', [enrollment.course_id]);
      course = courseResult.rows[0] || null;
    }

    res.json({
      message: 'Inscription annulÉ©e avec succÉ¨s',
      enrollment: {
        ...enrollment,
        courses: course
      }
    });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// --- COMMUNITIES & GROUPS ---

// Lister TOUTES les communautÉ©s publiques disponibles sur Brainet
router.get('/groups/public', async (req, res) => {
  try {
    const publicGroups = await studentService.getPublicGroups();
    res.json(publicGroups);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Lister les communautÉ©s "Trending"
router.get('/groups/trending', async (req, res) => {
  try {
    const trending = await studentService.getTrendingGroups(3);
    res.json(trending);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// CrÉ©er une nouvelle communautÉ© publique (par un É©tudiant)
router.post('/:studentId/communities', async (req, res) => {
  try {
    const { studentId } = req.params;
    const community = await studentService.createCommunity(studentId, req.body);
    res.status(201).json(community);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Rejoindre un groupe (GÉ¨re public ou privÉ© avec code)
router.post('/:studentId/groups/:groupId/join', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    const { accessCode } = req.body;
    const membership = await studentService.joinGroup(studentId, groupId, accessCode);
    res.status(201).json({ message: 'CommunautÉ© rejointe !', membership });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Quitter un groupe
router.delete('/:studentId/groups/:groupId/leave', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await studentService.leaveGroup(studentId, groupId);
    res.json({ message: 'Vous avez quittÉ© la communautÉ©' });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Rejoindre une organisation via code d'accès
router.post('/:studentId/join-organization', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { accessCode } = req.body;
    const result = await studentService.joinOrganizationByCode(studentId, accessCode);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer un groupe spÉ©cifique par ID
router.get('/groups/:groupId', async (req, res) => {
  try {
    const group = await studentService.getGroupById(req.params.groupId);
    res.json(group);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Lister les groupes de l'É©tudiant
router.get('/:studentId/groups', async (req, res) => {
  try {
    const { studentId } = req.params;
    const groups = await studentService.getStudentGroups(studentId);
    res.json(groups);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer les groupes d'une organisation (pour les intranets)
router.get('/organization/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const groups = await organizationService.getOrganizationGroups(orgId);
    res.json(groups);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer le flux d'un groupe
router.get('/:studentId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId } = req.params;
    const feed = await organizationService.getGroupFeed(groupId);
    res.json(feed);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// CrÉ©er un post dans un groupe
router.post('/:studentId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId, studentId } = req.params;
    const { content } = req.body;
    const post = await organizationService.createGroupPost(groupId, studentId, 'student', content);
    res.status(201).json(post);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// --- NOTIFICATIONS ---

router.get('/:studentId/notifications', async (req, res) => {
  try {
    const notifications = await studentService.getNotifications(req.params.studentId);
    res.json(notifications);
  } catch (error) {
    handleRouteError(res, error);
  }
});

router.put('/:studentId/notifications/read-all', async (req, res) => {
  try {
    await studentService.markAllNotificationsRead(req.params.studentId);
    res.json({ message: 'Toutes les notifications sont lues' });
  } catch (error) {
    handleRouteError(res, error);
  }
});

router.put('/:studentId/notifications/:notificationId/read', async (req, res) => {
  try {
    await studentService.markNotificationRead(req.params.studentId, req.params.notificationId);
    res.json({ message: 'Notification lue' });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// --- SEARCH ---

// Simple user search (for @mentions)
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
      return res.json([]);
    }

    const searchTerm = q.trim().toLowerCase();

    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const ilikeValue = `%${searchTerm}%`;
    const result = await pgPool.query(
      `
      SELECT id, first_name, last_name, email, avatar_url
      FROM students
      WHERE LOWER(COALESCE(first_name, '')) LIKE LOWER($1)
         OR LOWER(COALESCE(last_name, '')) LIKE LOWER($1)
         OR LOWER(COALESCE(email, '')) LIKE LOWER($1)
      LIMIT 10
      `,
      [ilikeValue]
    );

    res.json(result.rows || []);
  } catch (error) {
    console.error('Error searching students:', error);
    handleRouteError(res, error);
  }
});

router.get('/:studentId/search', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { q } = req.query;
    const results = await studentService.globalSearch(studentId, q);
    res.json(results);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// RÉ©cupÉ©rer un É©tudiant (PLAGED AT THE END TO AVOID CONFLICTS)
router.get('/:studentId', async (req, res) => {
  try {
    const student = await studentService.getStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }
    res.json(student);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Mettre à jour les paramètres (settings)
router.put('/:studentId/settings', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { settings } = req.body;
    const updatedStudent = await studentService.updateSettings(studentId, settings);
    res.json(updatedStudent);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Mettre à jour les permissions et infos d'un groupe (Seul le créateur peut le faire)
router.put('/groups/:groupId/permissions', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId, whoCanPost, name, description } = req.body;

    // Vérification du créateur
    if (!isPostgresConfigured() || !pgPool) {
      return res.status(503).json({ error: 'PostgreSQL non configure' });
    }

    const groupResult = await pgPool.query('SELECT created_by FROM organization_groups WHERE id = $1 LIMIT 1', [groupId]);
    const group = groupResult.rows[0] || null;
    if (!group || String(group.created_by) !== String(userId)) {
      return res.status(403).json({ error: "Seul l'administrateur peut modifier ces paramètres." });
    }

    const updateData = {};
    if (whoCanPost) updateData.who_can_post = whoCanPost;
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    const entries = Object.entries(updateData);
    if (entries.length > 0) {
      const values = [];
      const setClauses = entries.map(([key, value], index) => {
        values.push(value);
        return `${key} = $${index + 1}`;
      });
      values.push(groupId);

      await pgPool.query(
        `UPDATE organization_groups SET ${setClauses.join(', ')} WHERE id = $${values.length}`,
        values
      );
    }

    res.json({ success: true, ...updateData });
  } catch (error) {
    handleRouteError(res, error);
  }
});

export default router;


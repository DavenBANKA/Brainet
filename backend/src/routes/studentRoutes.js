import express from 'express';
import bcrypt from 'bcrypt';
import { studentService } from '../services/studentService.js';
import { organizationService } from '../services/organizationService.js';
import { aiDigestService } from '../services/aiDigestService.js';
import { moduleService } from '../services/moduleService.js';
import { progressiveModuleGenerator } from '../services/progressiveModuleGenerator.js';
import { supabase } from '../config/supabase.js';
import { localPartFromEmail } from '../utils/nameFromEmail.js';
import { notifySignupCountChanged } from '../services/signupCountBroadcaster.js';

const router = express.Router();

function resolveStudentNames({ email, firstName, lastName, displayName }) {
  const fromMail = localPartFromEmail(email);
  let fn = typeof firstName === 'string' ? firstName.trim() : '';
  let ln = typeof lastName === 'string' ? lastName.trim() : '';

  if (displayName && String(displayName).trim()) {
    const parts = String(displayName).trim().split(/\s+/);
    if (!fn || fn === 'Utilisateur') {
      fn = parts[0] || '';
    }
    if ((!ln || ln === 'Brainet') && parts.length > 1) {
      ln = parts.slice(1).join(' ');
    } else if (ln === 'Brainet') {
      ln = '';
    }
  }

  const badFirst = !fn || fn === 'Utilisateur';
  if (badFirst) fn = fromMail;
  if (ln === 'Brainet') ln = '';
  if (!fn) fn = 'membre';

  return { first_name: fn, last_name: ln };
}

// --- AUTH & PROFILE ---

// Get popular/recent users (for search suggestions)
router.get('/popular', async (req, res) => {
  try {
    /* select('*') évite une 500 si une colonne optionnelle (ex. headline) n’existe pas encore en base */
    const { data: students, error } = await supabase
      .from('students')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw error;

    const enrichedStudents = (students || []).map((s) => ({
      ...s,
      name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Étudiant'
    }));

    res.json(enrichedStudents);
  } catch (error) {
    console.error('[GET /students/popular]', error);
    res.status(500).json({ error: error.message });
  }
});

// --- AUTH & PROFILE ---

// Créer un étudiant depuis Firebase (Google Auth)
router.post('/create-from-firebase', async (req, res) => {
  try {
    const { uid, email, firstName, lastName, displayName, photoURL, provider } = req.body;

    if (!uid || !email) {
      return res.status(400).json({
        error: 'UID et email requis'
      });
    }

    // Vérifier si l'étudiant existe déjà
    const { data: existingStudent } = await supabase
      .from('students')
      .select('*')
      .eq('uid', uid)
      .maybeSingle();

    if (existingStudent) {
      // Mettre à jour les informations si nécessaire
      const updateData = {};
      if (photoURL && !existingStudent.avatar_url) {
        updateData.avatar_url = photoURL;
      }
      const isPlaceholderName =
        existingStudent.first_name === 'Utilisateur' &&
        (existingStudent.last_name === 'Brainet' || !existingStudent.last_name);

      if (displayName && (!existingStudent.first_name || !existingStudent.last_name)) {
        const names = displayName.split(/\s+/);
        const resolved = resolveStudentNames({
          email,
          firstName: names[0] || firstName,
          lastName: names.slice(1).join(' ') || lastName,
          displayName
        });
        updateData.first_name = resolved.first_name;
        updateData.last_name = resolved.last_name;
      } else if (isPlaceholderName) {
        const resolved = resolveStudentNames({ email, firstName, lastName, displayName });
        updateData.first_name = resolved.first_name;
        updateData.last_name = resolved.last_name;
      }

      if (Object.keys(updateData).length > 0) {
        const { data: updatedStudent, error: updateError } = await supabase
          .from('students')
          .update(updateData)
          .eq('uid', uid)
          .select()
          .single();

        if (updateError) throw updateError;
        
        return res.json({
          id: updatedStudent.uid,
          uid: updatedStudent.uid,
          firstName: updatedStudent.first_name,
          lastName: updatedStudent.last_name,
          email: updatedStudent.email,
          avatar_url: updatedStudent.avatar_url,
          displayName: `${updatedStudent.first_name} ${updatedStudent.last_name}`,
          organizationId: updatedStudent.organization_id
        });
      }

      return res.json({
        id: existingStudent.uid,
        uid: existingStudent.uid,
        firstName: existingStudent.first_name,
        lastName: existingStudent.last_name,
        email: existingStudent.email,
        avatar_url: existingStudent.avatar_url,
        displayName: `${existingStudent.first_name} ${existingStudent.last_name}`,
        organizationId: existingStudent.organization_id
      });
    }

    // Créer un nouveau profil étudiant (nom par défaut = partie locale de l’e-mail)
    const resolved = resolveStudentNames({ email, firstName, lastName, displayName });
    const firebasePlaceholderHash = await bcrypt.hash(`firebase-oauth:${uid}`, 10);

    const { data: newStudent, error: createError } = await supabase
      .from('students')
      .insert({
        uid: uid,
        first_name: resolved.first_name,
        last_name: resolved.last_name,
        email: email,
        avatar_url: photoURL || null,
        password_hash: firebasePlaceholderHash,
        auth_provider: provider || 'google',
        organization_id: null, // Pas d'organisation par défaut
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (createError) throw createError;

    console.log(`✅ Nouveau profil étudiant créé: ${resolved.first_name} ${resolved.last_name} (${email})`);

    notifySignupCountChanged();

    res.status(201).json({
      id: newStudent.uid,
      uid: newStudent.uid,
      firstName: newStudent.first_name,
      lastName: newStudent.last_name,
      email: newStudent.email,
      avatar_url: newStudent.avatar_url,
      displayName: `${newStudent.first_name} ${newStudent.last_name}`,
      organizationId: newStudent.organization_id
    });
  } catch (error) {
    console.error('Erreur création profil Firebase:', error);
    res.status(500).json({ error: error.message });
  }
});

// Créer un étudiant
router.post('/', async (req, res) => {
  try {
    const student = await studentService.createStudent(req.body);
    res.status(201).json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour le profil d'un étudiant
router.put('/:uid/profile', async (req, res) => {
  try {
    const { uid } = req.params;
    const { firstName, lastName, headline, bio, avatar_url } = req.body;

    // Vérifier que l'étudiant existe
    const { data: existingStudent } = await supabase
      .from('students')
      .select('uid')
      .eq('uid', uid)
      .maybeSingle();

    if (!existingStudent) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }

    // Préparer les données à mettre à jour
    const updateData = {};
    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (headline !== undefined) updateData.headline = headline;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

    // Mettre à jour la date de modification
    updateData.updated_at = new Date().toISOString();

    const { data: updatedStudent, error } = await supabase
      .from('students')
      .update(updateData)
      .eq('uid', uid)
      .select()
      .single();

    if (error) throw error;

    console.log(`✅ Profil mis à jour: ${updatedStudent.first_name} ${updatedStudent.last_name}`);

    // Retourner le profil formaté
    res.json({
      id: updatedStudent.uid,
      uid: updatedStudent.uid,
      firstName: updatedStudent.first_name,
      lastName: updatedStudent.last_name,
      email: updatedStudent.email,
      avatar_url: updatedStudent.avatar_url,
      displayName: `${updatedStudent.first_name} ${updatedStudent.last_name}`,
      headline: updatedStudent.headline,
      bio: updatedStudent.bio,
      organizationId: updatedStudent.organization_id
    });
  } catch (error) {
    console.error('Erreur mise à jour profil:', error);
    res.status(500).json({ error: error.message });
  }
});

// Récupérer le Smart Digest IA
router.get('/:studentId/smart-digest', async (req, res) => {
  try {
    const digest = await aiDigestService.getSmartDigest(req.params.studentId);
    res.json(digest);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- COURSES & PROGRESS ---

// RÉ©cupÉ©rer les prÉ©dictions d'un enrollment
router.get('/enrollments/:enrollmentId/predictions', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('enrollment_predictions')
      .select('*')
      .eq('enrollment_id', req.params.enrollmentId)
      .maybeSingle();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les inscriptions d'un É©tudiant
router.get('/:studentId/enrollments', async (req, res) => {
  try {
    const enrollments = await studentService.getEnrollments(req.params.studentId);
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer une inscription spÉ©cifique
router.get('/enrollments/:enrollmentId', async (req, res) => {
  try {
    const enrollment = await studentService.getEnrollmentById(req.params.enrollmentId);
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Alias pour compatibilitÉ© avec EvaluationPage.js
router.get('/enrollment/:enrollmentId', async (req, res) => {
  try {
    const enrollment = await studentService.getEnrollmentById(req.params.enrollmentId);
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

// Supprimer une inscription
router.delete('/enrollments/:enrollmentId', async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { data, error } = await supabase
      .from('enrollments')
      .update({ status: 'cancelled' })
      .eq('id', enrollmentId)
      .select('*, courses(*)')
      .single();

    if (error) throw error;
    res.json({ message: 'Inscription annulÉ©e avec succÉ¨s', enrollment: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- COMMUNITIES & GROUPS ---

// Lister TOUTES les communautÉ©s publiques disponibles sur Brainet
router.get('/groups/public', async (req, res) => {
  try {
    const publicGroups = await studentService.getPublicGroups();
    res.json(publicGroups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Lister les communautÉ©s "Trending"
router.get('/groups/trending', async (req, res) => {
  try {
    const trending = await studentService.getTrendingGroups(3);
    res.json(trending);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CrÉ©er une nouvelle communautÉ© publique (par un É©tudiant)
router.post('/:studentId/communities', async (req, res) => {
  try {
    const { studentId } = req.params;
    const community = await studentService.createCommunity(studentId, req.body);
    res.status(201).json(community);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Groupe privé (visible uniquement par les membres ; invitations par l’admin uniquement)
router.post('/:studentId/private-groups', async (req, res) => {
  try {
    const { studentId } = req.params;
    const group = await studentService.createPrivateClosedGroup(studentId, req.body);
    res.status(201).json(group);
  } catch (error) {
    const msg = String(error?.message || '');
    const status =
      /introuvable|reconnectez-vous|reconnexion|minimum/i.test(msg) ? 400 :
      /invitation|seul l[’']administrateur|réservé/i.test(msg) ? 403 :
      500;
    res.status(status).json({ error: error.message });
  }
});

router.post('/:studentId/groups/:groupId/members', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    const { email, studentUid } = req.body || {};
    const result = await studentService.addClosedGroupMember(studentId, groupId, { email, studentUid });
    res.status(201).json(result);
  } catch (error) {
    const status = /Seul l’administrateur|uniquement les groupes privés/.test(error.message) ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

router.post('/:studentId/groups/:groupId/members/batch', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    const { studentUids } = req.body || {};
    const result = await studentService.addClosedGroupMembersBatch(studentId, groupId, studentUids);
    res.status(201).json(result);
  } catch (error) {
    const status = /Seul l’administrateur|uniquement les groupes privés/.test(error.message) ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

router.get('/:studentId/groups/:groupId/members', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    const members = await studentService.listGroupMembers(studentId, groupId);
    res.json(members);
  } catch (error) {
    res.status(error.message.includes('Seuls les membres') ? 403 : 500).json({ error: error.message });
  }
});

router.delete('/:adminId/groups/:groupId/members/:targetId', async (req, res) => {
  try {
    const { adminId, groupId, targetId } = req.params;
    await studentService.removeClosedGroupMember(adminId, groupId, targetId);
    res.json({ success: true });
  } catch (error) {
    const code = /Seul l’administrateur|uniquement les groupes privés/.test(error.message) ? 403 : 400;
    res.status(code).json({ error: error.message });
  }
});

// Rejoindre un groupe (public ou groupe interne d’organisation)
router.post('/:studentId/groups/:groupId/join', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    const { accessCode } = req.body;
    const membership = await studentService.joinGroup(studentId, groupId, accessCode);
    res.status(201).json({ message: 'CommunautÉ© rejointe !', membership });
  } catch (error) {
    const msg = String(error?.message || '');
    const status =
      /introuvable|supprimée/i.test(msg) ? 404 :
      /invitation|seul l[’']administrateur|réservé|pas joignable/i.test(msg) ? 403 :
      /reconnectez-vous|compte est introuvable|code d'accès/i.test(msg) ? 400 :
      500;
    res.status(status).json({ error: error.message });
  }
});

// Quitter un groupe
router.delete('/:studentId/groups/:groupId/leave', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await studentService.leaveGroup(studentId, groupId);
    res.json({ message: 'Vous avez quittÉ© la communautÉ©' });
  } catch (error) {
    res.status(500).json({ error: error.message });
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

// RÉ©cupÉ©rer un groupe spÉ©cifique par ID (?viewer=uid pour groupes privés et métadonnées admin)
router.get('/groups/:groupId', async (req, res) => {
  try {
    const viewer = req.query.viewer || null;
    const group = await studentService.getGroupById(req.params.groupId, { viewerUserId: viewer });
    res.json(group);
  } catch (error) {
    if (error.code === 'PRIVATE_GROUP_AUTH_REQUIRED') {
      return res.status(401).json({ error: 'Authentification requise pour consulter ce groupe privé.' });
    }
    if (error.code === 'PRIVATE_GROUP_FORBIDDEN') {
      return res.status(403).json({
        error: 'Ce groupe est privé. Seuls les membres invités par l’administrateur peuvent le consulter.'
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// Lister les groupes de l'É©tudiant
router.get('/:studentId/groups', async (req, res) => {
  try {
    const { studentId } = req.params;
    const groups = await studentService.getStudentGroups(studentId);
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer les groupes d'une organisation (pour les intranets)
router.get('/organization/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const groups = await organizationService.getOrganizationGroups(orgId);
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// RÉ©cupÉ©rer le flux d'un groupe
router.get('/:studentId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId } = req.params;
    const feed = await organizationService.getGroupFeed(groupId);
    res.json(feed);
  } catch (error) {
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
});

// --- NOTIFICATIONS ---

router.get('/:studentId/notifications', async (req, res) => {
  try {
    const notifications = await studentService.getNotifications(req.params.studentId);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:studentId/notifications/read-all', async (req, res) => {
  try {
    // FIRE AND FORGET: On répond immédiatement 200 pour libérer le client
    res.json({ message: 'Toutes les notifications sont lues' });
    
    // Le travail se fait en arrière-plan
    studentService.markAllNotificationsRead(req.params.studentId).catch(err => {
      console.error(`[Async Notifications Error] read-all for ${req.params.studentId}:`, err.message);
    });
  } catch (error) {
    // Cette partie ne devrait jamais être atteinte avec le try/catch du service, 
    // mais on garde une sécurité pour la route.
    console.error(`[Fatal Route Error] read-all:`, error);
    if (!res.headersSent) {
      res.json({ message: 'Opération en cours' });
    }
  }
});

router.put('/:studentId/notifications/:notificationId/read', async (req, res) => {
  try {
    await studentService.markNotificationRead(req.params.studentId, req.params.notificationId);
    res.json({ message: 'Notification lue' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:studentId/notifications/all', async (req, res) => {
  try {
    await studentService.deleteAllNotifications(req.params.studentId);
    res.json({ message: 'Toutes les alertes ont été supprimées' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:studentId/notifications/:notificationId', async (req, res) => {
  try {
    await studentService.deleteNotification(req.params.studentId, req.params.notificationId);
    res.json({ message: 'Alerte supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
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

    const { data, error } = await supabase
      .from('students')
      .select('id, first_name, last_name, email, avatar_url')
      .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
      .limit(10);

    if (error) throw error;

    res.json(data || []);
  } catch (error) {
    console.error('Error searching students:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/:studentId/search', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { q } = req.query;
    const results = await studentService.globalSearch(studentId, q);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Profil étudiant (Firebase UID ou id PK). Placé après /search pour ne pas intercepter GET /search.
// .limit(1) évite l'erreur PostgREST « plusieurs lignes » sur doublons éventuels.
router.get('/:studentId', async (req, res) => {
  try {
    const param = req.params.studentId;

    const fetchStudentRow = async (column, value) => {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq(column, value)
        .limit(1);
      if (error) throw error;
      return data?.[0] ?? null;
    };

    let student = await fetchStudentRow('uid', param);
    if (!student) {
      student = await fetchStudentRow('id', param);
    }

    if (!student) {
      return res.status(404).json({
        error: 'Profil étudiant non trouvé',
        suggestion: 'Le profil sera créé automatiquement lors de la prochaine connexion'
      });
    }

    let organization = null;
    if (student.organization_id) {
      const { data: orgRows, error: orgErr } = await supabase
        .from('organizations')
        .select('id, name, status')
        .eq('id', student.organization_id)
        .limit(1);
      if (orgErr) {
        console.warn('Lecture organisation (étudiant):', orgErr.message);
      } else if (orgRows?.[0]) {
        const o = orgRows[0];
        organization = { id: o.id, name: o.name, status: o.status };
      }
    }

    const formattedStudent = {
      id: student.uid,
      uid: student.uid,
      firstName: student.first_name,
      lastName: student.last_name,
      email: student.email,
      avatar_url: student.avatar_url,
      cover_url: student.cover_url ?? null,
      displayName: `${student.first_name} ${student.last_name}`,
      headline: student.headline,
      bio: student.bio,
      organizationId: student.organization_id,
      organization,
      created_at: student.created_at,
      auth_provider: student.auth_provider,
      settings: student.settings ?? null
    };

    res.json(formattedStudent);
  } catch (error) {
    console.error('Erreur récupération étudiant:', error);
    res.status(500).json({ error: error.message });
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
    console.error('[PUT /students/:id/settings]', error);
    res.status(500).json({ error: error.message });
  }
});

// Mettre à jour les permissions et infos d'un groupe (Seul le créateur peut le faire)
router.put('/groups/:groupId/permissions', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId, whoCanPost, name, description } = req.body;

    const owns = await studentService.assertUserOwnsGroup(userId, groupId);
    if (!owns) {
      return res.status(403).json({ error: "Seul l'administrateur peut modifier ces paramètres." });
    }

    const updateData = {};
    if (whoCanPost) updateData.who_can_post = whoCanPost;
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    const { error } = await supabase
      .from('organization_groups')
      .update(updateData)
      .eq('id', groupId);

    if (error) throw error;
    res.json({ success: true, ...updateData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;


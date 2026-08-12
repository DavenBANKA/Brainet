import express from 'express';
import bcrypt from 'bcrypt';
import { studentService } from '../services/studentService.js';
import { organizationService } from '../services/organizationService.js';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { localPartFromEmail } from '../utils/nameFromEmail.js';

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

// Check username availability (must be before /:studentId)
router.get('/check-username/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const normalized = String(username).trim().toLowerCase();
    if (!normalized || normalized.length < 3) {
      return res.json({ available: false, reason: 'Trop court (3 caractères minimum)' });
    }
    if (!/^[a-zA-Z0-9._]+$/.test(normalized)) {
      return res.json({ available: false, reason: 'Caractères autorisés : lettres, chiffres, points et underscores' });
    }

    // Search in JSONB settings->username using PostgREST-compatible filter
    // PostgREST supports: ?select=uid&settings->>username=eq.value
    // In supabase-js this translates to: .eq('settings->>username', normalized)
    // But this can fail silently if RLS blocks or column interpretation is wrong.
    // Safe approach: use raw SQL via RPC, or fetch and filter in JS.
    let taken = false;

    // Method: use supabase RPC with a simple SQL function if available,
    // otherwise fetch students with settings and filter in-app
    const { data, error } = await supabase
      .from('students')
      .select('username')
      .not('username', 'is', null);

    if (error) {
      console.error('[check-username] DB error:', error.message);
      throw error;
    }

    taken = (data || []).some(s => String(s.username || '').toLowerCase() === normalized);

    res.json({ available: !taken, reason: taken ? 'Ce pseudo existe déjà' : undefined });
  } catch (error) {
    console.error('[GET /students/check-username]', error);
    res.status(500).json({ error: error.message });
  }
});

// Save onboarding data (profile info + pseudo) into settings JSONB + first/last name
router.put('/:uid/onboarding', async (req, res) => {
  try {
    const { uid } = req.params;
    const { firstName, lastName, dateOfBirth, gender, username } = req.body;

    const normalizedUsername = username ? String(username).trim().toLowerCase() : '';
    if (!normalizedUsername || normalizedUsername.length < 3) {
      return res.status(400).json({ error: 'Pseudo invalide (3 caractères minimum)' });
    }

    // Check username uniqueness in existing JSONB settings
    const { data: allStudents, error: fetchErr } = await supabase
      .from('students')
      .select('id, username')
      .not('username', 'is', null);
    if (fetchErr) throw fetchErr;

    const existingUser = (allStudents || []).find(s =>
      String(s.username || '').toLowerCase() === normalizedUsername && String(s.id) !== String(uid)
    );
    if (existingUser) {
      return res.status(409).json({ error: 'Ce pseudo est déjà pris' });
    }

    // Find the student
    const { data: student } = await supabase
      .from('students')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (!student) return res.status(404).json({ error: 'Profil introuvable' });

    const updateData = {
      username: normalizedUsername,
      date_of_birth: dateOfBirth || null,
      gender: gender || null,
      onboarding_completed: true
    };
    if (firstName) updateData.first_name = firstName;
    if (lastName) updateData.last_name = lastName;

    const { data: updated, error: updateError } = await supabase
      .from('students')
      .update(updateData)
      .eq('id', uid)
      .select()
      .single();
    if (updateError) throw updateError;

    console.log(`Onboarding complete pour ${uid} -> pseudo: ${normalizedUsername}`);

    res.json({
      id: updated.id,
      uid: updated.uid || updated.id,
      firstName: updated.first_name,
      lastName: updated.last_name,
      email: updated.email,
      avatar_url: updated.avatar_url,
      displayName: `${updated.first_name} ${updated.last_name}`,
      username: normalizedUsername,
      onboarding_completed: true,
      settings: {
        username: normalizedUsername,
        date_of_birth: dateOfBirth || null,
        gender: gender || null,
        onboarding_completed: true
      }
    });
  } catch (error) {
    console.error('[PUT /students/:uid/onboarding]', error);
    res.status(500).json({ error: error.message });
  }
});

// Save onboarding interests and community preferences.
router.put('/:uid/preferences', async (req, res) => {
  try {
    const { uid } = req.params;
    const interests = Array.isArray(req.body?.interests) ? req.body.interests : [];
    const communities = Array.isArray(req.body?.communities) ? req.body.communities : [];
    const clean = (values) => [...new Set(values.map((value) => String(value).trim()).filter(Boolean))].slice(0, 20);

    const cleanInterests = clean(interests);
    const cleanCommunities = clean(communities);
    const updatePayload = isPostgresConfigured()
      ? { interests: JSON.stringify(cleanInterests), community_preferences: JSON.stringify(cleanCommunities) }
      : { interests: cleanInterests, community_preferences: cleanCommunities };

    const { data, error } = await supabase
      .from('students')
      .update(updatePayload)
      .eq('id', uid)
      .select('id, interests, community_preferences')
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Profil introuvable' });
    res.json(data);
  } catch (error) {
    console.error('[PUT /students/:uid/preferences]', error);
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
      
      // Toujours synchroniser l'email si celui de Firebase est différent
      if (email && existingStudent.email !== email) {
        updateData.email = email;
      }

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
    const { firstName, lastName, headline, bio, avatar_url, location, username, date_of_birth } = req.body;

    if (isPostgresConfigured() && pgPool) {
      const result = await pgPool.query(
        `UPDATE public.students SET
           first_name = COALESCE($2, first_name), last_name = COALESCE($3, last_name),
           headline = COALESCE($4, headline), bio = COALESCE($5, bio),
           avatar_url = COALESCE($6, avatar_url), location = COALESCE($7, location),
           username = COALESCE($8, username), date_of_birth = COALESCE($9::date, date_of_birth)
         WHERE id::text = $1 RETURNING *`,
        [uid, firstName ?? null, lastName ?? null, headline ?? null, bio ?? null, avatar_url ?? null, location ?? null, username ?? null, date_of_birth || null]
      );
      const row = result.rows[0];
      if (!row) return res.status(404).json({ error: 'Étudiant non trouvé' });
      return res.json({ id: row.id, uid: row.id, firstName: row.first_name, lastName: row.last_name, email: row.email, avatar_url: row.avatar_url, displayName: `${row.first_name} ${row.last_name}`, headline: row.headline, bio: row.bio, location: row.location, username: row.username, date_of_birth: row.date_of_birth });
    }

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
    if (location !== undefined) updateData.location = location;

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
      location: updatedStudent.location,
      organizationId: updatedStudent.organization_id
    });
  } catch (error) {
    console.error('Erreur mise à jour profil:', error);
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

    let student = null;
    if (isPostgresConfigured() && pgPool) {
      const columnsResult = await pgPool.query(
        `SELECT column_name FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'students' AND column_name = 'uid'`
      );
      const hasUid = columnsResult.rowCount > 0;
      const result = await pgPool.query(
        hasUid
          ? `SELECT * FROM public.students WHERE id::text = $1 OR uid = $1 LIMIT 1`
          : `SELECT * FROM public.students WHERE id::text = $1 LIMIT 1`,
        [param]
      );
      student = result.rows[0] ?? null;
    } else {
      student = await fetchStudentRow('uid', param);
      if (!student) student = await fetchStudentRow('id', param);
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

    const s = student.settings && typeof student.settings === 'object' ? student.settings : {};
    const formattedStudent = {
      id: student.uid ?? student.id,
      uid: student.uid ?? student.id,
      firstName: student.first_name,
      lastName: student.last_name,
      email: student.email,
      avatar_url: student.avatar_url,
      cover_url: student.cover_url ?? null,
      displayName: `${student.first_name} ${student.last_name}`,
      headline: student.headline,
      bio: student.bio,
      location: student.location ?? null,
      organizationId: student.organization_id,
      organization,
      created_at: student.created_at,
      auth_provider: student.auth_provider,
      username: student.username ?? s.username ?? null,
      onboarding_completed: student.onboarding_completed ?? s.onboarding_completed ?? false,
      date_of_birth: student.date_of_birth ?? s.date_of_birth ?? null,
      gender: student.gender ?? s.gender ?? null,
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

// Supprimer définitivement le compte étudiant
router.delete('/:uid/account', async (req, res) => {
  try {
    const { uid } = req.params;

    // Vérifier que l'étudiant existe
    const { data: student, error: findErr } = await supabase
      .from('students')
      .select('uid, id, email')
      .eq('uid', uid)
      .maybeSingle();

    if (findErr || !student) {
      return res.status(404).json({ error: 'Compte introuvable' });
    }

    const studentPk = student.id;

    // 1. Supprimer les notifications
    await supabase.from('student_notifications').delete().eq('student_id', uid);

    // 2. Supprimer les favoris
    await supabase.from('user_favorites').delete().eq('user_id', uid);

    // 3. Supprimer les abonnements (follows)
    await supabase.from('social_follows').delete().or(`follower_id.eq.${uid},following_id.eq.${uid}`);

    // 4. Supprimer les likes
    await supabase.from('social_likes').delete().eq('user_id', uid);

    // 5. Supprimer les commentaires
    await supabase.from('social_comments').delete().eq('author_id', uid);

    // 6. Supprimer les posts (soft delete)
    await supabase
      .from('social_posts')
      .update({ deleted_at: new Date().toISOString() })
      .eq('author_id', uid);

    // 7. Supprimer les participations aux conversations
    await supabase.from('conversation_participants').delete().eq('user_id', uid);

    // 8. Supprimer les messages directs envoyés
    await supabase.from('direct_messages').delete().eq('sender_id', uid);

    // 9. Supprimer les inscriptions aux cours
    await supabase.from('enrollments').delete().eq('student_id', studentPk);

    // 10. Supprimer le profil étudiant
    const { error: deleteErr } = await supabase
      .from('students')
      .delete()
      .eq('uid', uid);

    if (deleteErr) throw deleteErr;

    console.log(`🗑️ Compte supprimé: ${uid} (${student.email})`);
    res.json({ success: true, message: 'Compte supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression compte:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;


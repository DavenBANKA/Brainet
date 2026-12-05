import express from 'express';
import { referralService } from '../services/referralRuntime.js';
import { studentService } from '../services/studentService.js';
import { organizationService } from '../services/organizationService.js';
import { supabase } from '../config/supabase.js';
import { localPartFromEmail } from '../utils/nameFromEmail.js';
import { protectMutations, assertSelf, resolveCallerIds, byStudentKey } from '../platform/identity.js';
import { publicProfile } from '../platform/publicProfile.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { assertAudience, assertNotBlocked } from '../modules/member/policy.js';
import { purgeStudent } from '../modules/member/account.js';
import { loadGroup, roleIn } from '../modules/member/groups.js';
import { findStudent, keysOf } from '../modules/member/context.js';
import { pushMessageGroupe } from '../services/pushFanout.js';
import { publish } from '../platform/realtime.js';

/**
 * Accès au fil d'un groupe : lecture libre pour une communauté publique,
 * réservée aux membres actifs sinon ; écriture toujours réservée aux membres.
 */
async function assertGroupFeedAccess(groupId, studentId, { write = false } = {}) {
  const group = await loadGroup(groupId);
  if (group.archived_at && write) { const e = new Error('Ce groupe est archivé : il n’accepte plus de publications.'); e.status = 409; throw e; }
  if (!write && group.type === 'public') return group;
  const student = await findStudent(studentId);
  const { role } = await roleIn(group, student ? { id: String(student.id), keys: keysOf(student) } : null);
  if (!role) { const e = new Error('Réservé aux membres du groupe.'); e.status = 403; throw e; }
  // Réglage « seuls les administrateurs écrivent » (who_can_post = admin).
  if (write && group.who_can_post === 'admin' && !['owner', 'moderator'].includes(role)) {
    const e = new Error('Seuls les administrateurs peuvent écrire dans cet espace.'); e.status = 403; throw e;
  }
  return group;
}

const router = express.Router();

// Toute opération de modification (onboarding, adhésions à un groupe, réglages,
// notifications, SUPPRESSION DE COMPTE…) exige un token valide. Les lectures de
// navigation publique restent ouvertes.
router.use(protectMutations);

function resolveStudentNames({ email, firstName, lastName, displayName }) {
  const fromMail = localPartFromEmail(email);
  let fn = typeof firstName === 'string' ? firstName.trim() : '';
  let ln = typeof lastName === 'string' ? lastName.trim() : '';

  if (displayName && String(displayName).trim()) {
    const parts = String(displayName).trim().split(/\s+/);
    if (!fn || fn === 'Utilisateur') {
      fn = parts[0] || '';
    }
    if ((!ln || ln === 'Yann') && parts.length > 1) {
      ln = parts.slice(1).join(' ');
    } else if (ln === 'Yann') {
      ln = '';
    }
  }

  const badFirst = !fn || fn === 'Utilisateur';
  if (badFirst) fn = fromMail;
  if (ln === 'Yann') ln = '';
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
    res.status(error.status || 500).json({ error: error.message });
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
      .select('uid, settings')
      .not('settings', 'is', null);

    if (error) {
      console.error('[check-username] DB error:', error.message);
      throw error;
    }

    taken = (data || []).some(s =>
      s.settings && typeof s.settings === 'object' && s.settings.username === normalized
    );

    res.json({ available: !taken, reason: taken ? 'Ce pseudo existe déjà' : undefined });
  } catch (error) {
    console.error('[GET /students/check-username]', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Save onboarding data (profile info + pseudo) into settings JSONB + first/last name
router.put('/:uid/onboarding', async (req, res) => {
  try {
    const { uid } = req.params;
    await assertSelf(req, uid);
    const { firstName, lastName, dateOfBirth, gender, username } = req.body;

    const normalizedUsername = username ? String(username).trim().toLowerCase() : '';
    if (!normalizedUsername || normalizedUsername.length < 3) {
      return res.status(400).json({ error: 'Pseudo invalide (3 caractères minimum)' });
    }

    // Compte du membre : l'app envoie l'uuid (students.id), un compte Google peut aussi être désigné par son uid Firebase.
    const { data: student } = await byStudentKey(supabase.from('students').select('*'), uid).maybeSingle();
    if (!student) return res.status(404).json({ error: 'Compte introuvable. Reconnectez-vous puis réessayez.' });

    // Pseudo unique (réglages JSONB), hors ce compte.
    const { data: allStudents, error: fetchErr } = await supabase
      .from('students')
      .select('id, settings')
      .not('settings', 'is', null);
    if (fetchErr) throw fetchErr;

    const existingUser = (allStudents || []).find(s =>
      s.settings && typeof s.settings === 'object' && s.settings.username === normalizedUsername && String(s.id) !== String(student.id)
    );
    if (existingUser) {
      return res.status(409).json({ error: 'Ce pseudo est déjà pris' });
    }

    // Merge into settings
    const prev = student.settings && typeof student.settings === 'object' ? student.settings : {};
    const mergedSettings = {
      ...prev,
      username: normalizedUsername,
      date_of_birth: dateOfBirth || null,
      gender: gender || null,
      onboarding_completed: true
    };

    // Build update payload — username stored in settings JSONB
    const updateData = { settings: mergedSettings, updated_at: new Date().toISOString() };
    if (firstName) updateData.first_name = firstName;
    if (lastName) updateData.last_name = lastName;

    const { data: updated, error: updateError } = await supabase
      .from('students')
      .update(updateData)
      .eq('id', student.id)
      .select()
      .single();
    if (updateError) throw updateError;

    try {
      await referralService.qualify(updated, req.user.emailVerified === true && req.user.email?.toLowerCase() === updated.email?.toLowerCase());
    } catch (error) { console.warn('[referrals] Qualification à réessayer :', error.message); }

    console.log(`Onboarding complete pour ${uid} -> pseudo: ${normalizedUsername}`);

    res.json({
      id: updated.id,
      uid: updated.uid || null,
      firstName: updated.first_name,
      lastName: updated.last_name,
      email: updated.email,
      avatar_url: updated.avatar_url,
      displayName: `${updated.first_name} ${updated.last_name}`,
      username: normalizedUsername,
      settings: updated.settings
    });
  } catch (error) {
    console.error('[PUT /students/:uid/onboarding]', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

// --- AUTH & PROFILE ---

// Créer un étudiant depuis Firebase (Google Auth)
router.post('/create-from-firebase', async (req, res) => {
  try {
    const { uid, email, firstName, lastName, displayName, photoURL, provider } = req.body;

    await assertSelf(req, uid);
    if (req.user.firebaseUid && req.user.email?.toLowerCase() !== email?.toLowerCase()) {
      return res.status(403).json({ error: "L’e-mail doit correspondre au compte authentifié." });
    }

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
        (existingStudent.last_name === 'Yann' || !existingStudent.last_name);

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

    const { data: newStudent, error: createError } = await supabase
      .from('students')
      .insert({
        uid: uid,
        first_name: resolved.first_name,
        last_name: resolved.last_name,
        email: email,
        avatar_url: photoURL || null,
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
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Créer un étudiant
router.post('/', async (req, res) => {
  try {
    // Un compte ne peut créer que sa propre fiche (uid du token).
    if (req.user?.role !== 'super_admin') {
      if (!req.body?.uid) return res.status(400).json({ error: 'uid requis.' });
      await assertSelf(req, req.body.uid);
    }
    const student = await studentService.createStudent(req.body);
    res.status(201).json(student);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Mettre à jour le profil d'un étudiant
router.put('/:uid/profile', async (req, res) => {
  try {
    const { uid } = req.params;
    await assertSelf(req, uid);
    const { firstName, lastName, headline, bio, avatar_url, location } = req.body;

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
    res.status(error.status || 500).json({ error: error.message });
  }
});


// --- COMMUNITIES & GROUPS ---

// Lister TOUTES les communautés publiques disponibles sur Yann
router.get('/groups/public', async (req, res) => {
  try {
    const publicGroups = await studentService.getPublicGroups();
    res.json(publicGroups);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Lister les communautés "Trending"
router.get('/groups/trending', async (req, res) => {
  try {
    const trending = await studentService.getTrendingGroups(3);
    res.json(trending);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Créer une nouvelle communauté publique (par un étudiant)
router.post('/:studentId/communities', async (req, res) => {
  try {
    const { studentId } = req.params;
    await assertSelf(req, studentId);
    const community = await studentService.createCommunity(studentId, req.body);
    res.status(201).json(community);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Groupe privé (visible uniquement par les membres ; invitations par l’admin uniquement)
router.post('/:studentId/private-groups', async (req, res) => {
  try {
    const { studentId } = req.params;
    await assertSelf(req, studentId);
    const group = await studentService.createPrivateClosedGroup(studentId, req.body);
    res.status(201).json(group);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.post('/:studentId/groups/:groupId/members', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await assertSelf(req, studentId);
    const { email, studentUid } = req.body || {};
    // « Qui peut vous ajouter à un groupe » et blocages.
    let target = studentUid || null;
    if (!target && email) {
      const { data: byEmail } = await supabase.from('students').select('id').eq('email', String(email).trim().toLowerCase()).maybeSingle();
      target = byEmail?.id || null;
    }
    if (target) {
      await assertNotBlocked(studentId, target, 'Vous ne pouvez pas ajouter ce membre.');
      await assertAudience(target, studentId, 'group_add', 'Ce membre n’accepte pas d’être ajouté à un groupe par vous.');
    }
    const result = await studentService.addClosedGroupMember(studentId, groupId, { email, studentUid });
    res.status(201).json(result);
  } catch (error) {
    const status = error.status || (/Seul l’administrateur|uniquement les groupes privés/.test(error.message) ? 403 : 400);
    res.status(status).json({ error: error.message, ...(error.code && { code: error.code }) });
  }
});

router.post('/:studentId/groups/:groupId/members/batch', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await assertSelf(req, studentId);
    const { studentUids } = req.body || {};
    const result = await studentService.addClosedGroupMembersBatch(studentId, groupId, studentUids);
    res.status(201).json(result);
  } catch (error) {
    const status = /Seul l’administrateur|uniquement les groupes privés/.test(error.message) ? 403 : 400;
    res.status(status).json({ error: error.message });
  }
});

router.get('/:studentId/groups/:groupId/members', authenticateToken, async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await assertSelf(req, studentId);
    const members = await studentService.listGroupMembers(studentId, groupId);
    res.json(members);
  } catch (error) {
    res.status(error.message.includes('Seuls les membres') ? 403 : 500).json({ error: error.message });
  }
});

router.delete('/:adminId/groups/:groupId/members/:targetId', async (req, res) => {
  try {
    const { adminId, groupId, targetId } = req.params;
    await assertSelf(req, adminId);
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
    await assertSelf(req, studentId);
    const { accessCode } = req.body;
    const membership = await studentService.joinGroup(studentId, groupId, accessCode);
    res.status(201).json({ message: 'Communauté rejointe !', membership });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Quitter un groupe
router.delete('/:studentId/groups/:groupId/leave', async (req, res) => {
  try {
    const { studentId, groupId } = req.params;
    await assertSelf(req, studentId);
    await studentService.leaveGroup(studentId, groupId);
    res.json({ message: 'Vous avez quitté la communauté' });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Rejoindre une organisation via code d'accès
router.post('/:studentId/join-organization', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { accessCode } = req.body;
    await assertSelf(req, studentId);
    const result = await studentService.joinOrganizationByCode(studentId, accessCode);
    res.json(result);
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message });
  }
});

// Récupérer un groupe spécifique par ID (?viewer=uid pour groupes privés et métadonnées admin)
router.get('/groups/:groupId', authenticateToken, async (req, res) => {
  try {
    const viewer = req.query.viewer || null;
    await assertSelf(req, viewer);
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
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Lister les groupes de l'étudiant
router.get('/:studentId/groups', authenticateToken, async (req, res) => {
  try {
    const { studentId } = req.params;
    await assertSelf(req, studentId);
    const groups = await studentService.getStudentGroups(studentId);
    res.json(groups);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Récupérer les groupes d'une organisation (pour les intranets)
router.get('/organization/:orgId/groups', async (req, res) => {
  try {
    const { orgId } = req.params;
    const groups = await organizationService.getOrganizationGroups(orgId);
    res.json(groups);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Récupérer le flux d'un groupe
router.get('/:studentId/groups/:groupId/feed', authenticateToken, async (req, res) => {
  try {
    const { groupId, studentId } = req.params;
    await assertSelf(req, studentId);
    await assertGroupFeedAccess(groupId, studentId);
    const feed = await organizationService.getGroupFeed(groupId);
    res.json(feed);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Créer un post dans un groupe
router.post('/:studentId/groups/:groupId/feed', async (req, res) => {
  try {
    const { groupId, studentId } = req.params;
    await assertSelf(req, studentId);
    await assertGroupFeedAccess(groupId, studentId, { write: true });
    const content = String(req.body?.content || '').trim().slice(0, 5000);
    // Pièces jointes : photo, vidéo, message vocal (fichier déjà envoyé sur /api/upload).
    const type = ['image', 'video', 'audio'].includes(req.body?.postType) ? req.body.postType : 'text';
    const url = type === 'text' ? null : String(req.body?.resourceUrl || '').trim();
    if (type !== 'text' && !/^(\/uploads\/|https:\/\/)[^\s]{1,900}$/.test(url)) return res.status(400).json({ error: 'Pièce jointe invalide.' });
    if (!content && type === 'text') return res.status(400).json({ error: 'Message vide.' });
    const post = await organizationService.createGroupPost(groupId, studentId, 'student', content, type, url);
    res.status(201).json(post);
    pushMessageGroupe(groupId, studentId, content || (type === 'image' ? '📷 Photo' : type === 'video' ? '🎬 Vidéo' : '🎤 Message vocal'));
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Supprimer son message dans un groupe ou une communauté (auteur uniquement).
router.delete('/:studentId/groups/:groupId/feed/:postId', async (req, res) => {
  try {
    const { groupId, studentId, postId } = req.params;
    await assertSelf(req, studentId);
    const moi = await findStudent(studentId);
    const cles = moi ? keysOf(moi).map(String) : [String(studentId)];
    const { data: p } = await supabase.from('group_posts').select('id, author_id').eq('id', postId).eq('group_id', groupId).maybeSingle();
    if (!p) return res.status(404).json({ error: 'Message introuvable.' });
    if (!cles.includes(String(p.author_id))) return res.status(403).json({ error: 'Vous ne pouvez supprimer que vos messages.' });
    const { error } = await supabase.from('group_posts').delete().eq('id', postId);
    if (error) throw error;
    publish({ type: 'group:post', audience: 'all', data: { groupId, deleted: postId } });
    res.json({ success: true });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// « Est en train d'écrire… » dans un groupe : signal éphémère aux autres membres.
router.post('/:studentId/groups/:groupId/typing', async (req, res) => {
  try {
    const { groupId, studentId } = req.params;
    await assertSelf(req, studentId);
    await assertGroupFeedAccess(groupId, studentId, { write: true });
    const moi = await findStudent(studentId);
    const cles = new Set((moi ? keysOf(moi) : [studentId]).map(String));
    const { data: membres } = await supabase.from('student_groups').select('student_id').eq('group_id', groupId).eq('status', 'active').limit(500);
    const to = [...new Set((membres || []).map((m) => String(m.student_id)))].filter((id) => !cles.has(id));
    const nom = [moi?.first_name, moi?.last_name].filter(Boolean).join(' ').trim() || 'Un membre';
    if (to.length) publish({ type: 'group:typing', to, data: { groupId, by: String(moi?.id || studentId), name: nom } });
    res.json({ ok: true });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// --- NOTIFICATIONS ---

router.get('/:studentId/notifications', authenticateToken, async (req, res) => {
  try {
    await assertSelf(req, req.params.studentId);
    const notifications = await studentService.getNotifications(req.params.studentId);
    res.json(notifications);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.put('/:studentId/notifications/read-all', async (req, res) => {
  try {
    await assertSelf(req, req.params.studentId);
    // FIRE AND FORGET: On répond immédiatement 200 pour libérer le client
    res.json({ message: 'Toutes les notifications sont lues' });

    // Le travail se fait en arrière-plan
    studentService.markAllNotificationsRead(req.params.studentId).catch(err => {
      console.error(`[Async Notifications Error] read-all for ${req.params.studentId}:`, err.message);
    });
  } catch (error) {
    // Cette partie ne devrait jamais être atteinte avec le try/catch du service,
    // mais on garde une sécurité pour la route.
    if (error.status && !res.headersSent) return res.status(error.status).json({ error: error.message });
    console.error(`[Fatal Route Error] read-all:`, error);
    if (!res.headersSent) {
      res.json({ message: 'Opération en cours' });
    }
  }
});

router.put('/:studentId/notifications/:notificationId/read', async (req, res) => {
  try {
    await assertSelf(req, req.params.studentId);
    await studentService.markNotificationRead(req.params.studentId, req.params.notificationId);
    res.json({ message: 'Notification lue' });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.delete('/:studentId/notifications/all', async (req, res) => {
  try {
    await assertSelf(req, req.params.studentId);
    await studentService.deleteAllNotifications(req.params.studentId);
    res.json({ message: 'Toutes les alertes ont été supprimées' });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.delete('/:studentId/notifications/:notificationId', async (req, res) => {
  try {
    await assertSelf(req, req.params.studentId);
    await studentService.deleteNotification(req.params.studentId, req.params.notificationId);
    res.json({ message: 'Alerte supprimée' });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// --- SEARCH ---

// Simple user search (for @mentions)
router.get('/search', optionalAuth, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
      return res.json([]);
    }

    // Pas de recherche ni d'affichage par e-mail (donnée privée) ; caractères de filtre neutralisés.
    const searchTerm = q.trim().toLowerCase().replace(/[%,()*\\]/g, '').slice(0, 60);
    if (!searchTerm) return res.json([]);

    const { data, error } = await supabase
      .from('students')
      .select('id, uid, first_name, last_name, avatar_url, settings, is_premium')
      .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%`)
      .limit(20);

    if (error) throw error;

    // « Qui peut vous mentionner » et blocages, pour le membre connecté.
    const viewerId = req.user?.userId || null;
    const allowed = [];
    for (const s of data || []) {
      try {
        await assertAudience(s.id, viewerId, 'mention');
        allowed.push({ id: s.id, first_name: s.first_name, last_name: s.last_name, avatar_url: s.avatar_url, username: s.settings?.username || null, is_verified: Boolean(s.is_premium) });
      } catch { /* masqué */ }
      if (allowed.length >= 10) break;
    }
    res.json(allowed);
  } catch (error) {
    console.error('Error searching students:', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/:studentId/search', authenticateToken, async (req, res) => {
  try {
    const { studentId } = req.params;
    await assertSelf(req, studentId);
    const { q } = req.query;
    const results = await studentService.globalSearch(studentId, q);
    res.json(results);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Profil étudiant (Firebase UID ou id PK). Placé après /search pour ne pas intercepter GET /search.
// .limit(1) évite l'erreur PostgREST « plusieurs lignes » sur doublons éventuels.
// Profil public par pseudo (/u/:pseudo du site).
router.get('/by-username/:username', async (req, res) => {
  try {
    const username = String(req.params.username || '').trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{2,30}$/.test(username)) return res.status(400).json({ error: 'Pseudo invalide.' });
    const { data, error } = await supabase.from('students').select('*').eq('settings->>username', username).limit(1);
    if (error) throw error;
    if (!data?.[0]) return res.status(404).json({ error: 'Profil introuvable.' });
    const s = data[0];
    res.json(publicProfile({ ...s, name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || s.name }, 'student'));
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/:studentId', optionalAuth, async (req, res) => {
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

    const s = student.settings && typeof student.settings === 'object' ? student.settings : {};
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
      username: s.username ?? null,
      // Un pseudo choisi (site ou mobile) vaut parcours d'accueil terminé.
      onboarding_completed: Boolean(s.onboarding_completed || s.username),
      date_of_birth: s.date_of_birth ?? null,
      gender: s.gender ?? null,
      settings: student.settings ?? null
    };

    // Données personnelles (e-mail, date de naissance, genre, réglages) : réservées
    // au titulaire du compte et aux super-admins.
    let isOwner = req.user?.role === 'super_admin';
    if (!isOwner && req.user) {
      const ids = await resolveCallerIds(req);
      isOwner = ids.has(String(student.uid)) || ids.has(String(student.id));
    }
    if (!isOwner) {
      delete formattedStudent.email;
      delete formattedStudent.date_of_birth;
      delete formattedStudent.gender;
      delete formattedStudent.auth_provider;
      delete formattedStudent.onboarding_completed;
      formattedStudent.settings = null;
    }

    res.json(formattedStudent);
  } catch (error) {
    console.error('Erreur récupération étudiant:', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Mettre à jour les paramètres (settings)
router.put('/:studentId/settings', async (req, res) => {
  try {
    const { studentId } = req.params;
    await assertSelf(req, studentId);
    const { settings } = req.body;
    const updatedStudent = await studentService.updateSettings(studentId, settings);
    res.json(updatedStudent);
  } catch (error) {
    console.error('[PUT /students/:id/settings]', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

// Mettre à jour les permissions et infos d'un groupe (Seul le créateur peut le faire)
router.put('/groups/:groupId/permissions', async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId, whoCanPost, name, description } = req.body;
    await assertSelf(req, userId);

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
    res.status(error.status || 500).json({ error: error.message });
  }
});

router.get('/:uid/account/consequences', authenticateToken, async (req, res) => {
  try {
    await assertSelf(req, req.params.uid);
    const uid = req.params.uid;
    const [posts, comments, groups, subscriptions] = await Promise.all([
      supabase.from('social_posts').select('*', { count: 'exact', head: true }).eq('author_id', uid).is('deleted_at', null),
      supabase.from('social_comments').select('*', { count: 'exact', head: true }).eq('author_id', uid),
      supabase.from('student_groups').select('*', { count: 'exact', head: true }).eq('student_id', uid),
      supabase.from('badge_subscriptions').select('*', { count: 'exact', head: true }).eq('member_id', uid).in('status', ['pending', 'active', 'past_due'])
    ]);
    res.json({ posts: posts.count || 0, comments: comments.count || 0, groups: groups.count || 0, activeSubscriptions: subscriptions.count || 0, irreversible: true });
  } catch (error) { res.status(error.status || 500).json({ error: error.message }); }
});

// Supprimer définitivement le compte étudiant
router.delete('/:uid/account', async (req, res) => {
  try {
    const { uid } = req.params;
    await assertSelf(req, uid);
    if (req.body?.confirmation !== 'SUPPRIMER') return res.status(400).json({ error: 'Saisissez SUPPRIMER pour confirmer.' });

    // Vérifier que l'étudiant existe
    const { data: student, error: findErr } = await supabase
      .from('students')
      .select('uid, id, email')
      .or(`uid.eq.${uid}${/^[0-9a-f-]{36}$/i.test(uid) ? `,id.eq.${uid}` : ''}`)
      .maybeSingle();

    if (findErr || !student) {
      return res.status(404).json({ error: 'Compte introuvable' });
    }


    // Toutes les données du membre (identifiants id ET uid, réglages, blocages, brouillons…).
    await purgeStudent(student);

    console.log(`🗑️ Compte supprimé: ${uid} (${student.email})`);
    res.json({ success: true, message: 'Compte supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression compte:', error);
    res.status(error.status || 500).json({ error: error.message });
  }
});

export default router;

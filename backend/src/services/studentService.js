import { supabase } from '../config/supabase.js';

/** Ne pas exposer invite_code aux non-créateurs (liste / détail). */
function applyInviteCodeVisibility(group, viewerId) {
  if (!group || typeof group !== 'object') return group;
  const g = { ...group };
  const isCreator =
    viewerId != null &&
    (String(g.created_by || '') === String(viewerId) ||
      String(g.creator_id || '') === String(viewerId));
  if (isCreator) {
    return g;
  }
  delete g.invite_code;
  return g;
}

/**
 * L'API expose souvent id = uid Firebase, alors que student_groups.student_id
 * référence students.id (PK). Résout uid ou id vers la ligne étudiant.
 */
async function resolveStudentRowForGroupMembership(supabase, studentIdParam) {
  if (studentIdParam == null || studentIdParam === '') return null;
  const sel = 'id, organization_id';
  let { data, error } = await supabase.from('students').select(sel).eq('uid', studentIdParam).limit(1);
  if (error) throw error;
  if (data?.[0]) return data[0];
  ({ data, error } = await supabase.from('students').select(sel).eq('id', studentIdParam).limit(1));
  if (error) throw error;
  return data?.[0] ?? null;
}

export const studentService = {
  // CrÉ©er un É©tudiant
  async createStudent(studentData) {
    const { data, error } = await supabase
      .from('students')
      .insert({
        name: studentData.name,
        email: studentData.email
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer un É©tudiant
  async getStudent(studentId) {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer un groupe par son ID
  async getGroupById(groupId) {
    const { data: group, error } = await supabase
      .from('organization_groups')
      .select(`
        *,
        members: student_groups(count)
      `)
      .eq('id', groupId)
      .single();

    if (error) throw error;

    const { invite_code: _drop, ...safe } = group;
    return {
      ...safe,
      member_count: group.members?.[0]?.count || 0
    };
  },

  // Inscrire un É©tudiant É  un cours
  async enrollStudent(studentId, courseId, startDate) {
    const { data, error } = await supabase
      .from('enrollments')
      .insert({
        student_id: studentId,
        course_id: courseId,
        start_date: startDate || new Date().toISOString().split('T')[0],
        current_day: 1,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer les inscriptions d'un É©tudiant (avec mise à jour auto du jour actuel)
  async getEnrollments(studentId) {
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select(`
        *,
        courses (*)
      `)
      .eq('student_id', studentId)
      .neq('status', 'cancelled');

    if (error) throw error;

    // Mise à jour automatique du current_day basÉ© sur la date
    const updatedEnrollments = await Promise.all(enrollments.map(async (enrollment) => {
      const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
      enrollmentDate.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const diffTime = Math.abs(today - enrollmentDate);
      const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
      const actualCurrentDay = Math.min(daysSinceEnrollment, 30);



      if (actualCurrentDay !== enrollment.current_day) {
        const { data: updated } = await supabase
          .from('enrollments')
          .update({ current_day: actualCurrentDay })
          .eq('id', enrollment.id)
          .select('*, courses(*)')
          .single();
        return updated || enrollment;
      }
      return enrollment;
    }));

    return updatedEnrollments;
  },

  // RÉ©cupÉ©rer une inscription spÉ©cifique par son ID
  async getEnrollmentById(enrollmentId) {
    const { data, error } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('id', enrollmentId)
      .neq('status', 'cancelled')
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre É  jour automatiquement le current_day basÉ© sur la date d'inscription
  async updateEnrollmentProgress(enrollmentId) {
    // RÉ©cupÉ©rer l'inscription
    const { data: enrollment, error: fetchError } = await supabase
      .from('enrollments')
      .select('created_at, start_date, current_day')
      .eq('id', enrollmentId)
      .single();

    if (fetchError) throw fetchError;

    // Calculer le jour actuel basé sur la date d'inscription (jours calendaires)
    const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
    enrollmentDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(today - enrollmentDate);
    const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
    const actualCurrentDay = Math.min(daysSinceEnrollment, 30); // Max 30 jours

    // Mettre É  jour seulement si le jour a changÉ©
    if (actualCurrentDay !== enrollment.current_day) {
      const { data, error: updateError } = await supabase
        .from('enrollments')
        .update({ current_day: actualCurrentDay })
        .eq('id', enrollmentId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Update AI Predictions based on new progress
      try {
        await supabase.rpc('update_enrollment_predictions', { eid: enrollmentId });
      } catch (e) {
        console.warn("Prediction update failed:", e.message);
      }

      return { updated: true, current_day: actualCurrentDay, data };
    }

    return { updated: false, current_day: enrollment.current_day };
  },

  // --- GESTION DES GROUPES & NOTIFICATIONS ---

  // RÉ©cupÉ©rer les notifications d'un É©tudiant
  async getNotifications(studentId) {
    try {
      const { data: notifications, error } = await supabase
        .from('student_notifications')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });

      if (error) {
        // Suppress "table not found" error to avoid 500 on all pages
        if (error.code === 'PGRST204') return [];
        throw error;
      }

      // Manual population of organization and group
      if (!notifications || notifications.length === 0) return [];

      const orgIds = [...new Set(notifications.map(n => n.organization_id).filter(Boolean))];
      const groupIds = [...new Set(notifications.map(n => n.group_id).filter(Boolean))];

      let orgs = [], groups = [];

      if (orgIds.length > 0) {
        const { data } = await supabase.from('organizations').select('id, name').in('id', orgIds);
        if (data) orgs = data;
      }

      if (groupIds.length > 0) {
        const { data } = await supabase.from('organization_groups').select('id, name').in('id', groupIds);
        if (data) groups = data;
      }

      // Attach data
      return notifications.map(n => ({
        ...n,
        organization: orgs.find(o => String(o.id) === String(n.organization_id)) || null,
        group: groups.find(g => String(g.id) === String(n.group_id)) || null
      }));
    } catch (e) {
      console.warn("Notifications table could not be fetched (maybe missing):", e.message);
      return [];
    }
  },

  // Marquer une notification comme lue
  async markNotificationRead(studentId, notificationId) {
    const { error } = await supabase
      .from('student_notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('student_id', studentId);

    if (error) throw error;
    return true;
  },

  async markAllNotificationsRead(studentId) {
    const { error } = await supabase
      .from('student_notifications')
      .update({ read: true })
      .eq('student_id', studentId)
      .eq('read', false);

    if (error) throw error;
    return true;
  },

  async deleteNotification(studentId, notificationId) {
    const { error } = await supabase
      .from('student_notifications')
      .delete()
      .eq('id', notificationId)
      .eq('student_id', studentId);

    if (error) throw error;
    return true;
  },

  async deleteAllNotifications(studentId) {
    const { error } = await supabase
      .from('student_notifications')
      .delete()
      .eq('student_id', studentId);

    if (error) throw error;
    return true;
  },

  // Rejoindre une organisation via code d'accès
  async joinOrganizationByCode(studentId, accessCode) {
    if (!accessCode) throw new Error("Code requis");

    // 1. Trouver l'organisation
    const { data: org } = await supabase
      .from('organizations')
      .select('id, name, default_group_id') // Assuming default_group_id exists or we pick one
      .eq('access_code', accessCode)
      .single();

    if (!org) {
      throw new Error("Code d'accès invalide. Aucune organisation trouvée.");
    }

    // 2. Mettre à jour l'étudiant
    const { error: updateError } = await supabase
      .from('students')
      .update({ organization_id: org.id })
      .eq('id', studentId);

    if (updateError) throw updateError;

    // 3. Ajouter au groupe par défaut si existe, ou au premier groupe trouvé
    let groupIdToJoin = org.default_group_id;
    if (!groupIdToJoin) {
      const { data: groups } = await supabase
        .from('organization_groups')
        .select('id')
        .eq('organization_id', org.id)
        .limit(1);

      if (groups && groups.length > 0) groupIdToJoin = groups[0].id;
    }

    if (groupIdToJoin) {
      try {
        await this.joinGroup(studentId, groupIdToJoin, accessCode);
      } catch (e) {
        // Ignorer si déjà membre
        console.log("Auto-join group skipped or failed:", e.message);
      }
    }

    return { success: true, organization: org };
  },

  // Rejoindre un groupe (public ou privÉ© avec code)
  async joinGroup(studentId, groupId, accessCode) {
    try {
      // 1. Étudiant : uid Firebase (route API) ou id PK — insérer student_groups.student_id = PK
      let student;
      try {
        student = await resolveStudentRowForGroupMembership(supabase, studentId);
      } catch (studentError) {
        console.error('Error fetching student:', studentError);
        throw new Error('Erreur lors de la récupération du profil utilisateur.');
      }

      let userType = 'student';
      let userOrgId = student?.organization_id;
      /** Clé à écrire dans student_groups.student_id (toujours students.id) */
      let membershipStudentPk = student?.id;

      if (!student) {
        // 1b. Essayer comme organisation
        const { data: org, error: orgError } = await supabase
          .from('organizations')
          .select('id')
          .eq('id', studentId)
          .maybeSingle();

        if (orgError) {
          console.error('Error fetching organization:', orgError);
          throw new Error('Erreur lors de la vérification du compte.');
        }

        if (org) {
          userType = 'organization';
          userOrgId = org.id;
          membershipStudentPk = null;
        } else {
          throw new Error("Votre compte est introuvable. Veuillez vous reconnecter.");
        }
      }

      // 2. RÉ©cupÉ©rer le groupe et son organisation
      const { data: group, error: groupError } = await supabase
        .from('organization_groups')
        .select('*, organization:organizations(*)')
        .eq('id', groupId)
        .maybeSingle();

      if (groupError) {
        console.error('Error fetching group:', groupError);
        throw new Error('Erreur lors de la récupération de la communauté.');
      }

      if (!group) {
        throw new Error("Cette communauté est introuvable ou a été supprimée.");
      }

      // 3. Logique de sécurité selon le type de groupe
      if (group.type === 'private') {
        const groupOrgId = group.organization_id;
        const hasOrg = groupOrgId != null && groupOrgId !== '';

        if (!hasOrg) {
          // Groupe privé créé par un utilisateur (sans entreprise) : code d'invitation obligatoire
          const normalizedInput = accessCode
            ? String(accessCode).replace(/[\s-]/g, '').toUpperCase()
            : '';
          const normalizedStored = group.invite_code
            ? String(group.invite_code).replace(/[\s-]/g, '').toUpperCase()
            : '';
          if (!normalizedInput || normalizedInput !== normalizedStored) {
            throw new Error("Code d'invitation invalide.");
          }
        } else {
          // Intranet entreprise : même organisation
          if (String(userOrgId || '') !== String(groupOrgId)) {
            throw new Error("Ce cercle de recherche est réservé à une autre organisation.");
          }
        }
      }

      // 4. InsÉ©rer dans student_groups (Polymorphique)
      const insertData = {
        group_id: groupId,
        status: 'active'
      };

      if (userType === 'student') {
        insertData.student_id = membershipStudentPk;
      } else {
        insertData.organization_id = studentId;
      }

      const { data, error } = await supabase
        .from('student_groups')
        .insert(insertData)
        .select()
        .single();

      if (error && error.code === '23505') {
        // Déjà membre
        return { success: true, message: 'Already joined', ...insertData };
      }

      if (error) {
        console.error('Error inserting into student_groups:', error);
        throw new Error('Erreur lors de l\'inscription à la communauté.');
      }

      return data;
    } catch (error) {
      console.error('joinGroup error:', error);
      throw error;
    }
  },

  _inviteCodeAlphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',

  async _generateUniqueInviteCode(length = 8, maxAttempts = 12) {
    const chars = this._inviteCodeAlphabet;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let code = '';
      for (let i = 0; i < length; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      const { data: existing } = await supabase
        .from('organization_groups')
        .select('id')
        .eq('invite_code', code)
        .maybeSingle();
      if (!existing) return code;
    }
    throw new Error('Impossible de générer un code unique.');
  },

  async createPrivateStudentGroup(studentId, { name, description }) {
    const trimmed = name != null ? String(name).trim() : '';
    if (trimmed.length < 2) {
      throw new Error('Nom du groupe requis (2 caractères minimum).');
    }

    const inviteCode = await this._generateUniqueInviteCode();

    const { data, error } = await supabase
      .from('organization_groups')
      .insert({
        name: trimmed,
        description: description != null ? String(description).trim() || null : null,
        type: 'private',
        organization_id: null,
        created_by: studentId,
        invite_code: inviteCode
      })
      .select()
      .single();

    if (error) {
      console.error('createPrivateStudentGroup insert:', error);
      throw new Error(error.message || 'Impossible de créer le groupe.');
    }

    const { error: memErr } = await supabase.from('student_groups').insert({
      student_id: studentId,
      group_id: data.id,
      status: 'active'
    });

    if (memErr) {
      console.error('createPrivateStudentGroup membership:', memErr);
      await supabase.from('organization_groups').delete().eq('id', data.id);
      throw new Error("Groupe créé mais erreur d'adhésion. Réessayez.");
    }

    return data;
  },

  /**
   * Groupe privé « salon » avec code (sans rattachement entreprise en base) — créé par une organisation.
   * Utilise creator_id (created_by référence les étudiants).
   */
  async createPrivateInviteGroupByOrganization(orgId, { name, description }) {
    const trimmed = name != null ? String(name).trim() : '';
    if (trimmed.length < 2) {
      throw new Error('Nom du groupe requis (2 caractères minimum).');
    }

    const inviteCode = await this._generateUniqueInviteCode();

    const { data, error } = await supabase
      .from('organization_groups')
      .insert({
        name: trimmed,
        description: description != null ? String(description).trim() || null : null,
        type: 'private',
        organization_id: null,
        created_by: null,
        creator_id: orgId,
        invite_code: inviteCode
      })
      .select()
      .single();

    if (error) {
      console.error('createPrivateInviteGroupByOrganization insert:', error);
      throw new Error(error.message || 'Impossible de créer le groupe.');
    }

    const { error: memErr } = await supabase.from('student_groups').insert({
      organization_id: orgId,
      group_id: data.id,
      status: 'active'
    });

    if (memErr) {
      console.error('createPrivateInviteGroupByOrganization membership:', memErr);
      await supabase.from('organization_groups').delete().eq('id', data.id);
      throw new Error("Groupe créé mais erreur d'adhésion. Réessayez.");
    }

    return data;
  },

  async joinGroupByInviteCode(studentId, rawCode) {
    if (!rawCode || !String(rawCode).trim()) {
      throw new Error('Code requis.');
    }
    const normalized = String(rawCode).replace(/[\s-]/g, '').toUpperCase();
    const { data: group, error } = await supabase
      .from('organization_groups')
      .select('*')
      .eq('invite_code', normalized)
      .maybeSingle();

    if (error) throw error;
    if (!group) {
      throw new Error('Aucun groupe ne correspond à ce code.');
    }

    return this.joinGroup(studentId, group.id, normalized);
  },

  // CrÉ©er une communautÉ© publique
  async createCommunity(studentId, groupData) {
    try {
      // 1. Étudiant par uid Firebase ou id PK (created_by → students.id)
      const student = await resolveStudentRowForGroupMembership(supabase, studentId);
      if (!student) {
        throw new Error('Étudiant introuvable.');
      }

      // Brainet Academy default ID if student has no org
      const DEFAULT_ORG_ID = 'a86c13d9-2afd-4eb4-a8de-df7642878234';
      const orgId = student.organization_id || DEFAULT_ORG_ID;

      const { data, error } = await supabase
        .from('organization_groups')
        .insert({
          name: groupData.name,
          description: groupData.description,
          type: 'public',
          organization_id: orgId,
          created_by: student.id
        })
        .select()
        .single();

      if (error) {
        console.error("Create Community error:", error);
        // Handle UUID type mismatch for created_by
        if (error.code === '42804' || error.code === '22P02') {
          throw new Error("Impossible de créer la communauté : La base de données n'accepte pas votre ID Firebase (UUID attendu). Contactez le support.");
        }
        throw error;
      }

      // Auto-rejoindre le crÉ©ateur
      await this.joinGroup(studentId, data.id);

      return data;
    } catch (e) {
      console.error("Critical createCommunity error:", e);
      throw e;
    }
  },

  // Lister les communautÉ©s publiques disponibles sur Brainet avec stats
  async getPublicGroups() {
    try {
      const { data, error } = await supabase
        .from('organization_groups')
        .select(`
          *,
          members: student_groups(count)
        `)
        .eq('type', 'public')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Filter out invalid groups and simplify the return
      const validGroups = (data || []).filter(group => {
        // Filter out groups that are missing critical data
        return group && group.id && group.name;
      }).map(group => ({
        ...group,
        member_count: group.members?.[0]?.count || 0
      }));

      return validGroups;
    } catch (e) {
      console.error("Get public groups failed:", e.message);
      return [];
    }
  },

  // RÉ©cupÉ©rer les communautÉ©s "Trending" (Viroles)
  async getTrendingGroups(limit = 3) {
    try {
      const { data, error } = await supabase.rpc('get_trending_groups', { limit_val: limit });
      if (error) throw error;

      // Enrich with member count
      const enriched = await Promise.all((data || []).map(async (group) => {
        const { count } = await supabase
          .from('student_groups')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', group.id);

        return { ...group, member_count: count || 0 };
      }));

      return enriched;
    } catch (e) {
      console.error("Trending groups failed:", e);
      return [];
    }
  },

  // Quitter un groupe
  async leaveGroup(studentId, groupId) {
    let asStudent;
    try {
      asStudent = await resolveStudentRowForGroupMembership(supabase, studentId);
    } catch {
      asStudent = null;
    }

    let query = supabase.from('student_groups').delete().eq('group_id', groupId);
    query = asStudent
      ? query.eq('student_id', asStudent.id)
      : query.eq('organization_id', studentId);

    const { error } = await query;
    if (error) throw error;
    return true;
  },

  // Lister les groupes d'un utilisateur (Étudiant ou Organisation)
  // Inclut les groupes rejoints ET les groupes créés/possédés
  async getStudentGroups(userId) {
    // 1. Groupes rejoints via la table de liaison (avec fallback en cas d'erreur)
    let joined = [];
    try {
      let studentPk = null;
      try {
        const row = await resolveStudentRowForGroupMembership(supabase, userId);
        studentPk = row?.id ?? null;
      } catch {
        studentPk = null;
      }
      const studentKeys = new Set([String(userId)]);
      if (studentPk) studentKeys.add(String(studentPk));
      const orStudent = [...studentKeys].map((sid) => `student_id.eq.${sid}`).join(',');
      const orClause = `${orStudent},organization_id.eq.${userId}`;

      const { data, error } = await supabase
        .from('student_groups')
        .select(`
          joined_at,
          status,
          group: organization_groups(*)
        `)
        .or(orClause);

      if (error) {
        console.error("Error fetching joined groups (column missing?):", error);
      } else {
        joined = data;
      }
    } catch (e) {
      console.error("Critical error fetching joined groups:", e);
    }

    // 2. Groupes créés ou possédés (pour la rétro-compatibilité et les admins)
    const { data: created } = await supabase
      .from('organization_groups')
      .select('*')
      .or(`organization_id.eq.${userId},created_by.eq.${userId},creator_id.eq.${userId}`);

    // 3. Fusionner les résultats sans doublons
    const safeJoined = joined || [];
    const joinedIds = new Set(safeJoined.map(j => String(j.group?.id)));
    const allGroups = [...safeJoined];

    if (created) {
      created.forEach(g => {
        if (!joinedIds.has(String(g.id))) {
          allGroups.push({
            joined_at: g.created_at,
            status: 'active',
            group: g
          });
        }
      });
    }

    return allGroups.map((entry) => ({
      ...entry,
      group: applyInviteCodeVisibility(entry.group, userId)
    }));
  },

  // Recherche globale (Cours + Communautés + Étudiants + Posts)
  async globalSearch(studentId, query) {
    if (!query || query.length < 2) {
      return { courses: [], groups: [], students: [], posts: [] };
    }

    const safePattern = `%${String(query).replace(/%/g, '')}%`;

    // 1. Recherche dans les cours
    const { data: courses } = await supabase
      .from('courses')
      .select('*')
      .or(`title.ilike.${safePattern},description.ilike.${safePattern}`)
      .limit(5);

    // 2. Étudiant connecté : uid Firebase ou id PK
    let orgStudent = null;
    const uidRes = await supabase
      .from('students')
      .select('organization_id, id, uid')
      .eq('uid', studentId)
      .maybeSingle();
    if (uidRes.data) orgStudent = uidRes.data;
    else {
      const idRes = await supabase
        .from('students')
        .select('organization_id, id, uid')
        .eq('id', studentId)
        .maybeSingle();
      if (idRes.data) orgStudent = idRes.data;
    }

    // 3. Recherche dans les groupes (Publics OU Privés de l'organisation de l'étudiant)
    let groupsQuery = supabase
      .from('organization_groups')
      .select('*')
      .or(`name.ilike.${safePattern},description.ilike.${safePattern}`);

    if (orgStudent?.organization_id) {
      groupsQuery = groupsQuery.or(`type.eq.public,organization_id.eq.${orgStudent.organization_id}`);
    } else {
      groupsQuery = groupsQuery.eq('type', 'public');
    }

    const { data: groups } = await groupsQuery.limit(8);

    // 4. Recherche dans les étudiants (Membres de la plateforme)
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id, uid, first_name, last_name, email, avatar_url, headline')
      .or(`first_name.ilike.${safePattern},last_name.ilike.${safePattern},email.ilike.${safePattern}`)
      .limit(12);

    console.log('Search query:', query);
    console.log('Students found:', students?.length || 0);
    if (studentsError) console.error('Students search error:', studentsError);

    // Enrichir et filtrer les étudiants
    let enrichedStudents = (students || []).map(s => ({
      ...s,
      name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Étudiant',
      fullName: `${s.first_name || ''} ${s.last_name || ''}`.trim().toLowerCase()
    }));

    // Filtrer aussi par nom complet si la recherche contient un espace
    if (query.includes(' ')) {
      const queryLower = query.toLowerCase();
      enrichedStudents = enrichedStudents.filter(s => 
        s.fullName.includes(queryLower)
      );
    }

    enrichedStudents = enrichedStudents.slice(0, 8);

    // 5. Posts (contenu)
    let posts = [];
    try {
      const { data: postRows, error: postErr } = await supabase
        .from('social_posts')
        .select('id, content, author_id, author_type, created_at, media_type, group_id')
        .is('deleted_at', null)
        .ilike('content', safePattern)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!postErr && postRows?.length) {
        const uids = [...new Set(postRows.map((p) => p.author_id).filter(Boolean))];
        let authorMap = {};
        if (uids.length) {
          const { data: studs } = await supabase
            .from('students')
            .select('uid, first_name, last_name, avatar_url')
            .in('uid', uids);
          (studs || []).forEach((s) => {
            authorMap[s.uid] = {
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Membre',
              avatar_url: s.avatar_url
            };
          });
        }
        posts = postRows.map((p) => {
          const raw = p.content || '';
          const snippet = raw.length > 200 ? `${raw.slice(0, 200)}…` : raw;
          return {
            id: p.id,
            content: raw,
            snippet,
            author_id: p.author_id,
            author_type: p.author_type,
            created_at: p.created_at,
            media_type: p.media_type,
            group_id: p.group_id,
            author: authorMap[p.author_id] || { name: 'Membre', avatar_url: null }
          };
        });
      }
    } catch (e) {
      console.warn('globalSearch posts:', e.message);
    }

    return {
      courses: courses || [],
      groups: groups || [],
      students: enrichedStudents,
      posts
    };
  },

  // Mettre à jour les paramètres (settings) — fusion ; résolution par uid Firebase puis par id PK
  async updateSettings(studentId, incoming) {
    if (!incoming || typeof incoming !== 'object') {
      throw new Error('Paramètres invalides');
    }

    const fetchSettingsRow = async () => {
      const byUid = await supabase
        .from('students')
        .select('settings')
        .eq('uid', studentId)
        .limit(1);
      if (byUid.error) return { error: byUid.error };
      if (byUid.data?.[0]) return { row: byUid.data[0] };
      const byId = await supabase
        .from('students')
        .select('settings')
        .eq('id', studentId)
        .limit(1);
      if (byId.error) return { error: byId.error };
      if (byId.data?.[0]) return { row: byId.data[0] };
      return { row: null };
    };

    const { row, error: fetchError } = await fetchSettingsRow();
    if (fetchError) throw fetchError;
    if (!row) throw new Error('Étudiant introuvable');

    const prev = row.settings && typeof row.settings === 'object' ? row.settings : {};
    const merged = {
      ...prev,
      ...incoming,
      notifications: {
        ...(prev.notifications || {}),
        ...(incoming.notifications || {})
      }
    };

    /* Pas de .maybeSingle() ici : sur 0 ligne mise à jour PostgREST peut renvoyer une erreur
     * et empêcher le second essai (uid vs id). On utilise .select() et la première ligne. */
    const tryUpdate = async (column) => {
      const { data, error } = await supabase
        .from('students')
        .update({ settings: merged })
        .eq(column, studentId)
        .select();
      if (error) return { row: null, error };
      return { row: data?.[0] ?? null, error: null };
    };

    let updated = await tryUpdate('uid');
    if (updated.error) throw updated.error;
    if (updated.row) return updated.row;

    updated = await tryUpdate('id');
    if (updated.error) throw updated.error;
    if (updated.row) return updated.row;

    throw new Error('Mise à jour des paramètres impossible (aucune ligne correspondante)');
  }
};


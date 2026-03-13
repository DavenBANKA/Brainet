import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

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
    if (isPostgresConfigured() && pgPool) {
      try {
        const result = await pgPool.query(
          'SELECT * FROM students WHERE id = $1 LIMIT 1',
          [studentId]
        );
        return result.rows[0] || null;
      } catch (pgError) {
        console.warn('PostgreSQL getStudent failed, fallback Supabase:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .maybeSingle();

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

    return {
      ...group,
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
    const { data: notifications, error } = await supabase
      .from('student_notifications')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (error) throw error;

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

  // Rejoindre un groupe (public ou privÉ© avec code)
  async joinGroup(studentId, groupId, accessCode) {
    // 1. Essayer de rÉ©cupÉ©rer les informations comme É©tudiant
    const { data: student } = await supabase
      .from('students')
      .select('organization_id')
      .eq('id', studentId)
      .maybeSingle();

    let userType = 'student';
    let userOrgId = student?.organization_id;

    if (!student) {
      // 1b. Essayer comme organisation
      const { data: org } = await supabase
        .from('organizations')
        .select('id')
        .eq('id', studentId)
        .maybeSingle();

      if (org) {
        userType = 'organization';
        userOrgId = org.id;
      } else {
        throw new Error("Votre compte est introuvable. Veuillez vous reconnecter.");
      }
    }

    // 2. RÉ©cupÉ©rer le groupe et son organisation
    const { data: group } = await supabase
      .from('organization_groups')
      .select('*, organization:organizations(*)')
      .eq('id', groupId)
      .maybeSingle();

    if (!group) {
      throw new Error("Cette communauté est introuvable ou a été supprimée.");
    }

    // 3. Logique de sÉ©curitÉ© selon le type de groupe
    if (group.type === 'private') {
      // VÉ©rifier si le groupe appartient É  l'organisation de l'utilisateur
      if (userOrgId !== group.organization_id) {
        throw new Error("Ce cercle de recherche est rÉ©servÉ© É  une autre organisation.");
      }

      // MODIFICATION: Si l'utilisateur est déjà membre de l'organisation (userOrgId correspond),
      // on ne redemande pas le code, SAUF si un code est fourni explicitement (cas du premier join).
      // Si on ne fournissait pas ce check, un étudiant pourrait rejoindre n'importe quel groupe privé de SON organisation
      // sans code, ce qui est le comportement attendu d'un intranet.

      // Si l'utilisateur n'était PAS dans l'organisation avant, userOrgId serait null ou différent, donc le premier check échouerait.
      // Donc on peut retirer le check du code ici, OU le garder optionnel.

      /* 
      // ANCIEN CODE RESTRICTIF :
      if (!accessCode || accessCode !== group.organization?.access_code) {
        throw new Error("Code d'accÉ¨s entreprise invalide.");
      }
      */
    }

    // 4. InsÉ©rer dans student_groups (Polymorphique)
    const insertData = {
      group_id: groupId,
      status: 'active'
    };

    if (userType === 'student') {
      insertData.student_id = studentId;
    } else {
      insertData.organization_id = studentId;
    }

    const { data, error } = await supabase
      .from('student_groups')
      .insert(insertData)
      .select()
      .single();

    if (error && error.code === '23505') {
      throw new Error('Vous faites dÉ©jÉ  partie de cette communautÉ©.');
    }

    if (error) throw error;
    return data;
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
      // 1. Essayer de rÉ©cupÉ©rer les informations comme É©tudiant
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('organization_id')
        .eq('id', studentId)
        .maybeSingle();

      if (studentError) {
        console.error('Error fetching student:', studentError);
        throw new Error('Erreur lors de la récupération du profil utilisateur.');
      }

      let userType = 'student';
      let userOrgId = student?.organization_id;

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

      // 3. Logique de sÉ©curitÉ© selon le type de groupe
      if (group.type === 'private') {
        // VÉ©rifier si le groupe appartient É  l'organisation de l'utilisateur
        if (userOrgId !== group.organization_id) {
          throw new Error("Ce cercle de recherche est rÉ©servÉ© É  une autre organisation.");
        }

        // Note: On ne vérifie plus le code ici car l'utilisateur est déjà membre de l'organisation
        // via joinOrganizationByCode
      }

      // 4. InsÉ©rer dans student_groups (Polymorphique)
      const insertData = {
        group_id: groupId,
        status: 'active'
      };

      if (userType === 'student') {
        insertData.student_id = studentId;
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

  // CrÉ©er une communautÉ© publique
  async createCommunity(studentId, groupData) {
    const { data, error } = await supabase
      .from('organization_groups')
      .insert({
        name: groupData.name,
        description: groupData.description,
        type: 'public',
        created_by: studentId
      })
      .select()
      .single();

    if (error) throw error;

    // Auto-rejoindre le crÉ©ateur
    await this.joinGroup(studentId, data.id);

    return data;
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
    const { error } = await supabase
      .from('student_groups')
      .delete()
      .eq('student_id', studentId)
      .eq('group_id', groupId);

    if (error) throw error;
    return true;
  },

  // Lister les groupes d'un utilisateur (Étudiant ou Organisation)
  // Inclut les groupes rejoints ET les groupes créés/possédés
  async getStudentGroups(userId) {
    // 1. Groupes rejoints via la table de liaison (avec fallback en cas d'erreur)
    let joined = [];
    try {
      const { data, error } = await supabase
        .from('student_groups')
        .select(`
          joined_at,
          status,
          group: organization_groups(*)
        `)
        .or(`student_id.eq.${userId},organization_id.eq.${userId}`);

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
      .or(`organization_id.eq.${userId},created_by.eq.${userId}`);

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

    return allGroups;
  },

  // Recherche globale (Cours + Communautés + Étudiants)
  async globalSearch(studentId, query) {
    if (!query || query.length < 2) return { courses: [], groups: [], students: [] };

    // 1. Recherche dans les cours
    const { data: courses } = await supabase
      .from('courses')
      .select('*')
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
      .limit(5);

    // 2. Recherche dans les groupes (Publics OU Privés de l'organisation de l'étudiant)
    const { data: student } = await supabase
      .from('students')
      .select('organization_id')
      .eq('id', studentId)
      .single();

    let groupsQuery = supabase
      .from('organization_groups')
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`);

    if (student?.organization_id) {
      groupsQuery = groupsQuery.or(`type.eq.public,organization_id.eq.${student.organization_id}`);
    } else {
      groupsQuery = groupsQuery.eq('type', 'public');
    }

    const { data: groups } = await groupsQuery.limit(5);

    // 3. Recherche dans les étudiants (Membres de la plateforme)
    // Recherche améliorée qui gère les noms complets
    const searchPattern = `%${query}%`;
    
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id, first_name, last_name, email, avatar_url, headline')
      .or(`first_name.ilike.${searchPattern},last_name.ilike.${searchPattern},email.ilike.${searchPattern}`)
      .limit(10);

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

    // Limiter à 5 résultats
    enrichedStudents = enrichedStudents.slice(0, 5);

    return {
      courses: courses || [],
      groups: groups || [],
      students: enrichedStudents
    };
  },

  // Mettre à jour les paramètres (settings)
  async updateSettings(studentId, settings) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const result = await pgPool.query(
          'UPDATE students SET settings = $1 WHERE id = $2 RETURNING *',
          [settings, studentId]
        );
        if (result.rows[0]) {
          return result.rows[0];
        }
      } catch (pgError) {
        console.warn('PostgreSQL updateSettings failed, fallback Supabase:', pgError.message);
      }
    }

    const { data, error } = await supabase
      .from('students')
      .update({ settings })
      .eq('id', studentId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};


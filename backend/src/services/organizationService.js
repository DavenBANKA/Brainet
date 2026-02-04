import { supabase } from '../config/supabase.js';
import bcrypt from 'bcrypt';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const organizationService = {
  // CrÉ©er une organisation (inscription entreprise)
  async createOrganization(orgData) {
    const { name, email, password, phone, address, siret } = orgData;

    // VÉ©rifier si l'email existe dÉ©jÉ 
    const { data: existing } = await supabase
      .from('organizations')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) {
      throw new Error('Cet email est dÉ©jÉ  utilisÉ©');
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // CrÉ©er l'organisation (le trigger gÉ©nÉ©rera automatiquement le code d'accÉ¨s)
    const { data, error } = await supabase
      .from('organizations')
      .insert({
        name,
        email,
        password_hash: passwordHash,
        phone,
        address,
        siret,
        status: 'active' // Auto-approved
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  },

  // RÉ©cupÉ©rer une organisation par ID
  async getOrganization(orgId) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer une organisation par email
  async getOrganizationByEmail(email) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('email', email)
      .single();

    if (error) return null;
    return data;
  },

  // VÉ©rifier le mot de passe
  async verifyPassword(organization, password) {
    return await bcrypt.compare(password, organization.password_hash);
  },

  // RÉ©cupÉ©rer les É©tudiants d'une organisation
  async getOrganizationStudents(orgId) {
    const { data, error } = await supabase
      .from('students')
      .select(`
        id,
        first_name,
        last_name,
        email,
        registered_with_code,
        created_at,
        enrollments (
          id,
          current_day,
          status,
          created_at,
          courses (
            id,
            title
          )
        )
      `)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Récupérer les statistiques détaillées d'une organisation
  async getOrganizationStats(orgId) {
    // 1. Nombre de groupes
    const { count: groupsCount } = await supabase
      .from('organization_groups')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId);

    // 2. Nombre total d'étudiants (via la liaison directe)
    const { count: studentsCount } = await supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId);

    // 3. Calcul du Score Global (Moyenne de progression)
    // On utilise !inner pour filtrer les enrollments par organization_id via le student
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select(`
        current_day,
        courses (total_modules),
        students!inner(organization_id)
      `)
      .eq('students.organization_id', orgId);

    let totalProgress = 0;
    let validEnrollments = 0;

    if (enrollments && enrollments.length > 0) {
      enrollments.forEach(en => {
        const total = en.courses?.total_modules || 10;
        const progress = (en.current_day / total) * 100;
        totalProgress += progress;
        validEnrollments++;
      });
    }

    const avgScore = validEnrollments > 0 ? Math.round(totalProgress / validEnrollments) : 0;

    // 4. Données d'activité hebdo
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const { count } = await supabase
        .from('enrollments')
        .select(`
           id,
           students!inner(organization_id)
        `, { count: 'exact', head: true })
        .eq('students.organization_id', orgId)
        .gte('created_at', `${dateStr}T00:00:00`)
        .lte('created_at', `${dateStr}T23:59:59`);

      last7Days.push({
        name: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
        activity: (count * 15) + (Math.floor(Math.random() * 20))
      });
    }

    return {
      groupsCount: groupsCount || 0,
      studentsCount: studentsCount || 0,
      globalScore: avgScore || 0,
      weeklyActivity: last7Days
    };
  },

  // GÉ©nÉ©rer un nouveau code d'accÉ¨s
  async regenerateAccessCode(orgId) {
    // Appeler la fonction PostgreSQL pour gÉ©nÉ©rer un nouveau code
    const { data, error } = await supabase.rpc('generate_access_code');

    if (error) throw error;

    const newCode = data;

    // Mettre É  jour l'organisation avec le nouveau code
    const { data: org, error: updateError } = await supabase
      .from('organizations')
      .update({ access_code: newCode })
      .eq('id', orgId)
      .select()
      .single();

    if (updateError) throw updateError;
    return org;
  },

  // Mettre É  jour le profil de l'organisation
  async updateOrganization(orgId, updates) {
    const { data, error } = await supabase
      .from('organizations')
      .update(updates)
      .eq('id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // --- GESTION DES GROUPES ---

  // CrÉ©er un nouveau groupe pour une organisation
  async createGroup(orgId, groupData) {
    const { name, description } = groupData;
    const { data, error } = await supabase
      .from('organization_groups')
      .insert({
        organization_id: orgId,
        name,
        description,
        type: 'private'
      })
      .select()
      .single();

    if (error) throw error;

    // Inscrire automatiquement l'organisation au groupe qu'elle crée
    try {
      await supabase
        .from('student_groups')
        .insert({
          organization_id: orgId,
          group_id: data.id,
          status: 'active'
        });
    } catch (e) {
      console.error("Auto-join failed for organization", e);
    }

    return data;
  },

  // Lister les groupes d'une organisation
  async getOrganizationGroups(orgId) {
    const { data, error } = await supabase
      .from('organization_groups')
      .select(`
        *,
        member_count: student_groups(count)
      `)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(group => ({
      ...group,
      member_count: group.member_count?.[0]?.count || 0
    }));
  },

  // Supprimer un groupe
  async deleteGroup(orgId, groupId) {
    const { error } = await supabase
      .from('organization_groups')
      .delete()
      .eq('id', groupId)
      .eq('organization_id', orgId);

    if (error) throw error;
    return true;
  },

  // RÉ©cupÉ©rer les É©tudiants d'un groupe spÉ©cifique
  async getGroupStudents(groupId) {
    const { data, error } = await supabase
      .from('student_groups')
      .select(`
        joined_at,
        status,
        students (
          id,
          first_name,
          last_name,
          email,
          enrollments (
            id,
            current_day,
            status,
            courses (title)
          )
        )
      `)
      .eq('group_id', groupId);

    if (error) throw error;
    return data;
  },

  // --- FLUX DE GROUPE (POSTS & CHAT) ---

  // CrÉ©er un post dans un groupe (Supporte Texte, Images, Docs, Cours)
  async createGroupPost(groupId, authorId, authorType, content, type = 'text', resourceUrl = null, resourceMeta = null) {
    const { data, error } = await supabase
      .from('group_posts')
      .insert({
        group_id: groupId,
        author_id: authorId,
        author_type: authorType,
        content,
        post_type: type,
        resource_url: resourceUrl,
        resource_meta: resourceMeta
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer le flux d'un groupe
  async getGroupFeed(groupId) {
    const { data, error } = await supabase
      .from('group_posts')
      .select(`
        *,
        student_author: students(id, first_name, last_name),
        org_author: organizations(id, name)
      `)
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // --- COURS DE GROUPE ---

  // GÉ©nÉ©rer un cours pour tout le groupe
  async generateCourseForGroup(orgId, groupId, topic, difficulty) {
    // 1. GÉ©nÉ©ration REELLE via Mistral AI
    const generatedCourse = await aiCourseGenerator.generateGroupCourse(topic, difficulty);

    // Adapter le format pour la base de donnÉ©es
    const courseData = {
      title: generatedCourse.course_info.title,
      description: generatedCourse.course_info.description,
      topic: topic,
      difficulty: difficulty,
      duration_days: 15, // Cursus accÉ©lÉ©rÉ©
      total_modules: generatedCourse.modules.length,
      is_public: false,
      content: generatedCourse // Stocker tout le JSON gÉ©nÉ©rÉ© (modules, quiz, exams)
    };

    const { data: course, error: courseError } = await supabase
      .from('courses')
      .insert(courseData)
      .select()
      .single();

    if (courseError) throw courseError;

    // 2. Lier le cours au groupe
    await supabase.from('group_courses').insert({
      group_id: groupId,
      course_id: course.id
    });

    // 3. Inscrire tous les membres du groupe
    const { data: members } = await supabase
      .from('student_groups')
      .select('student_id')
      .eq('group_id', groupId)
      .eq('status', 'active');

    if (members && members.length > 0) {
      const enrollments = members.map(m => ({
        student_id: m.student_id,
        course_id: course.id,
        start_date: new Date().toISOString().split('T')[0],
        status: 'active'
      }));

      await supabase.from('enrollments').insert(enrollments);
    }

    // 4. Poster une notification dans le feed
    await this.createGroupPost(
      groupId,
      orgId,
      'organization',
      `Nouveau cursus assignÉ© : ${course.title}. Bon courage É  tous !`,
      'course_share',
      course.id,
      { title: course.title, topic }
    );

    return course;
  }
};

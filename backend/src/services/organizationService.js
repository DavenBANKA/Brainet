import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import bcrypt from 'bcrypt';
import { aiCourseGenerator } from './aiCourseGenerator.js';

export const organizationService = {
  // CrÉ©er une organisation (inscription entreprise)
  async createOrganization(orgData) {
    const { name, email, password, phone, address, siret } = orgData;

    const passwordHash = await bcrypt.hash(password, 10);
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows: [existing] } = await pgPool.query(
          `SELECT id FROM organizations WHERE email = $1 LIMIT 1`, [email]
        );
        if (existing) throw new Error('Cet email est déjà utilisé');
        const { rows } = await pgPool.query(
          `INSERT INTO organizations (name, email, password_hash, phone, address, siret, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'active') RETURNING *`,
          [name, email, passwordHash, phone, address, siret]
        );
        return rows[0];
      } catch (pgError) {
        if (pgError.message === 'Cet email est déjà utilisé') throw pgError;
        console.warn('PG createOrganization failed:', pgError.message);
      }
    }
    const { data: existing } = await supabase.from('organizations').select('id').eq('email', email).single();
    if (existing) throw new Error('Cet email est déjà utilisé');
    const { data, error } = await supabase.from('organizations').insert({
      name, email, password_hash: passwordHash, phone, address, siret, status: 'active'
    }).select().single();
    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer une organisation par ID
  async getOrganization(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM organizations WHERE id = $1 LIMIT 1`, [orgId]);
        if (!rows[0]) throw new Error('Not found');
        return rows[0];
      } catch (pgError) {
        if (pgError.message !== 'Not found') console.warn('PG getOrganization failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('organizations').select('*').eq('id', orgId).single();
    if (error) throw error;
    return data;
  },

  async getOrganizationByEmail(email) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(`SELECT * FROM organizations WHERE email = $1 LIMIT 1`, [email]);
        return rows[0] || null;
      } catch (pgError) {
        console.warn('PG getOrganizationByEmail failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('organizations').select('*').eq('email', email).single();
    if (error) return null;
    return data;
  },
  // VÉ©rifier le mot de passe
  async verifyPassword(organization, password) {
    return await bcrypt.compare(password, organization.password_hash);
  },

  // RÉ©cupÉ©rer les É©tudiants d'une organisation
  async getOrganizationStudents(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT s.id, s.first_name, s.last_name, s.email, s.registered_with_code, s.created_at,
             COALESCE(json_agg(
               json_build_object(
                 'id', e.id, 'current_day', e.current_day, 'status', e.status,
                 'created_at', e.created_at,
                 'courses', json_build_object('id', c.id, 'title', c.title)
               )
             ) FILTER (WHERE e.id IS NOT NULL), '[]') AS enrollments
           FROM students s
           LEFT JOIN enrollments e ON e.student_id = s.id
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE s.organization_id = $1
           GROUP BY s.id ORDER BY s.created_at DESC`,
          [orgId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getOrganizationStudents failed:', pgError.message);
      }
    }
    const { data, error } = await supabase
      .from('students')
      .select(`id, first_name, last_name, email, registered_with_code, created_at,
        enrollments (id, current_day, status, created_at, courses (id, title))`)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  // Récupérer les statistiques détaillées d'une organisation
  async getOrganizationStats(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows: [counts] } = await pgPool.query(
          `SELECT
             (SELECT COUNT(*)::int FROM organization_groups WHERE organization_id = $1) AS "groupsCount",
             (SELECT COUNT(*)::int FROM students WHERE organization_id = $1) AS "studentsCount"`,
          [orgId]
        );
        const { rows: enrollments } = await pgPool.query(
          `SELECT e.id, e.current_day, e.created_at, e.start_date, COALESCE(c.total_modules, 30) AS total_modules
           FROM enrollments e
           JOIN students s ON s.id = e.student_id
           LEFT JOIN courses c ON c.id = e.course_id
           WHERE s.organization_id = $1`,
          [orgId]
        );
        let totalProgress = 0;
        enrollments.forEach(en => { totalProgress += (en.current_day / en.total_modules) * 100; });
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          const count = enrollments.filter(e => {
            const cDate = e.created_at || e.start_date;
            return cDate && String(cDate).startsWith(dateStr);
          }).length;
          last7Days.push({
            name: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
            activity: (count * 15) + Math.floor(Math.random() * 20)
          });
        }
        return {
          groupsCount: counts.groupsCount,
          studentsCount: counts.studentsCount,
          globalScore: enrollments.length > 0 ? Math.round(totalProgress / enrollments.length) : 0,
          weeklyActivity: last7Days
        };
      } catch (pgError) {
        console.warn('PG getOrganizationStats failed:', pgError.message);
      }
    }
    // Supabase fallback
    const { count: groupsCount } = await supabase.from('organization_groups')
      .select('*', { count: 'exact', head: true }).eq('organization_id', orgId);
    const { count: studentsCount } = await supabase.from('students')
      .select('*', { count: 'exact', head: true }).eq('organization_id', orgId);
    const { data: students } = await supabase.from('students').select('id').eq('organization_id', orgId);
    const studentIds = students ? students.map(s => s.id) : [];
    let totalProgress = 0, validEnrollments = 0;
    const last7Days = [];
    if (studentIds.length > 0) {
      const { data: enrollments } = await supabase.from('enrollments')
        .select('id, current_day, created_at, start_date, course_id').in('student_id', studentIds);
      const courseIds = [...new Set(enrollments?.map(e => e.course_id) || [])];
      let coursesMap = {};
      if (courseIds.length > 0) {
        const { data: courses } = await supabase.from('courses').select('id, total_modules').in('id', courseIds);
        courses?.forEach(c => coursesMap[c.id] = c.total_modules || 30);
      }
      if (enrollments && enrollments.length > 0) {
        enrollments.forEach(en => {
          totalProgress += (en.current_day / (coursesMap[en.course_id] || 30)) * 100;
          validEnrollments++;
        });
        for (let i = 6; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          const count = enrollments.filter(e => {
            const cDate = e.created_at || e.start_date;
            return cDate && cDate.startsWith(dateStr);
          }).length;
          last7Days.push({ name: date.toLocaleDateString('fr-FR', { weekday: 'short' }), activity: (count * 15) + Math.floor(Math.random() * 20) });
        }
      }
    }
    if (last7Days.length === 0) {
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last7Days.push({ name: date.toLocaleDateString('fr-FR', { weekday: 'short' }), activity: 0 });
      }
    }
    return {
      groupsCount: groupsCount || 0,
      studentsCount: studentsCount || 0,
      globalScore: validEnrollments > 0 ? Math.round(totalProgress / validEnrollments) : 0,
      weeklyActivity: last7Days
    };
  },

  // GÉ©nÉ©rer un nouveau code d'accÉ¨s
  async regenerateAccessCode(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `UPDATE organizations SET access_code = upper(substring(md5(random()::text), 1, 8))
           WHERE id = $1 RETURNING *`,
          [orgId]
        );
        return rows[0];
      } catch (pgError) {
        console.warn('PG regenerateAccessCode failed:', pgError.message);
      }
    }
    const { data: newCode, error } = await supabase.rpc('generate_access_code');
    if (error) throw error;
    const { data: org, error: updateError } = await supabase
      .from('organizations').update({ access_code: newCode }).eq('id', orgId).select().single();
    if (updateError) throw updateError;
    return org;
  },

  // Mettre É  jour le profil de l'organisation
  async updateOrganization(orgId, updates) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const keys = Object.keys(updates);
        const vals = Object.values(updates);
        const setClauses = keys.map((k, i) => `"${k}" = $${i + 1}`).join(', ');
        vals.push(orgId);
        const { rows } = await pgPool.query(
          `UPDATE organizations SET ${setClauses} WHERE id = $${vals.length} RETURNING *`,
          vals
        );
        return rows[0];
      } catch (pgError) {
        console.warn('PG updateOrganization failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('organizations').update(updates).eq('id', orgId).select().single();
    if (error) throw error;
    return data;
  },

  // --- GESTION DES GROUPES ---

  // CrÉ©er un nouveau groupe pour une organisation
  async createGroup(orgId, groupData) {
    const { name, description } = groupData;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO organization_groups (organization_id, name, description, type)
           VALUES ($1, $2, $3, 'private') RETURNING *`,
          [orgId, name, description]
        );
        const newGroup = rows[0];
        try {
          await pgPool.query(
            `INSERT INTO student_groups (organization_id, group_id, status) VALUES ($1, $2, 'active')`,
            [orgId, newGroup.id]
          );
        } catch (e) { console.error("Auto-join failed for organization", e); }
        return newGroup;
      } catch (pgError) {
        console.warn('PG createGroup failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('organization_groups')
      .insert({ organization_id: orgId, name, description, type: 'private' }).select().single();
    if (error) throw error;
    try {
      await supabase.from('student_groups').insert({ organization_id: orgId, group_id: data.id, status: 'active' });
    } catch (e) { console.error("Auto-join failed for organization", e); }
    return data;
  },

  // Lister les groupes d'une organisation
  async getOrganizationGroups(orgId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT og.*, COUNT(sg.id)::int AS member_count
           FROM organization_groups og
           LEFT JOIN student_groups sg ON sg.group_id = og.id
           WHERE og.organization_id = $1
           GROUP BY og.id ORDER BY og.created_at DESC`,
          [orgId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getOrganizationGroups failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('organization_groups').select('*')
      .eq('organization_id', orgId).order('created_at', { ascending: false });
    if (error) throw error;
    await Promise.all(data.map(async (g) => {
      const { count } = await supabase.from('student_groups').select('*', { count: 'exact', head: true }).eq('group_id', g.id);
      g.member_count = count || 0;
    }));
    return data;
  },

  // Supprimer un groupe
  async deleteGroup(orgId, groupId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(
          `DELETE FROM organization_groups WHERE id = $1 AND organization_id = $2`,
          [groupId, orgId]
        );
        return true;
      } catch (pgError) {
        console.warn('PG deleteGroup failed:', pgError.message);
      }
    }
    const { error } = await supabase.from('organization_groups').delete().eq('id', groupId).eq('organization_id', orgId);
    if (error) throw error;
    return true;
  },

  // RÉ©cupÉ©rer les É©tudiants d'un groupe spÉ©cifique
  async getGroupStudents(groupId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT sg.student_id, sg.joined_at, sg.status, row_to_json(s.*) AS students
           FROM student_groups sg
           LEFT JOIN students s ON s.id = sg.student_id
           WHERE sg.group_id = $1 AND sg.student_id IS NOT NULL`,
          [groupId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getGroupStudents failed:', pgError.message);
      }
    }
    const { data: studentGroups, error } = await supabase.from('student_groups')
      .select('student_id, joined_at, status').eq('group_id', groupId);
    if (error) throw error;
    const studentIds = studentGroups.map(sg => sg.student_id).filter(Boolean);
    if (studentIds.length === 0) return [];
    const { data: students } = await supabase.from('students').select('id, first_name, last_name, email').in('id', studentIds);
    return students.map(s => ({
      ...studentGroups.find(sg => String(sg.student_id) === String(s.id)),
      students: s
    }));
  },

  // --- FLUX DE GROUPE (POSTS & CHAT) ---

  // CrÉ©er un post dans un groupe (Supporte Texte, Images, Docs, Cours)
  async createGroupPost(groupId, authorId, authorType, content, type = 'text', resourceUrl = null, resourceMeta = null) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO group_posts (group_id, author_id, author_type, content, post_type, resource_url, resource_meta)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
          [groupId, authorId, authorType, content, type, resourceUrl, resourceMeta ? JSON.stringify(resourceMeta) : null]
        );
        return rows[0];
      } catch (pgError) {
        console.warn('PG createGroupPost failed:', pgError.message);
      }
    }
    const { data, error } = await supabase.from('group_posts').insert({
      group_id: groupId, author_id: authorId, author_type: authorType, content,
      post_type: type, resource_url: resourceUrl, resource_meta: resourceMeta
    }).select().single();
    if (error) throw error;
    return data;
  },

  // RÉ©cupÉ©rer le flux d'un groupe
  async getGroupFeed(groupId) {
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT p.*,
             CASE WHEN p.author_type = 'student' THEN row_to_json(s.*) END AS student_author,
             CASE WHEN p.author_type = 'organization' THEN row_to_json(o.*) END AS org_author
           FROM group_posts p
           LEFT JOIN students s ON s.id::text = p.author_id AND p.author_type = 'student'
           LEFT JOIN organizations o ON o.id::text = p.author_id AND p.author_type = 'organization'
           WHERE p.group_id = $1 ORDER BY p.created_at DESC`,
          [groupId]
        );
        return rows;
      } catch (pgError) {
        console.warn('PG getGroupFeed failed:', pgError.message);
      }
    }
    const { data: posts, error } = await supabase.from('group_posts').select('*')
      .eq('group_id', groupId).order('created_at', { ascending: false });
    if (error) throw error;
    if (!posts || posts.length === 0) return [];
    const studentIds = [...new Set(posts.filter(p => p.author_type === 'student').map(p => p.author_id))];
    const orgIds = [...new Set(posts.filter(p => p.author_type === 'organization').map(p => p.author_id))];
    let students = [], orgs = [];
    if (studentIds.length > 0) {
      const { data } = await supabase.from('students').select('id, first_name, last_name, avatar_url').in('id', studentIds);
      students = data || [];
    }
    if (orgIds.length > 0) {
      const { data } = await supabase.from('organizations').select('id, name, logo_url').in('id', orgIds);
      orgs = data || [];
    }
    return posts.map(p => ({
      ...p,
      student_author: p.author_type === 'student' ? students.find(s => String(s.id) === String(p.author_id)) : null,
      org_author: p.author_type === 'organization' ? orgs.find(o => String(o.id) === String(p.author_id)) : null
    }));
  },

  // --- COURS DE GROUPE ---

  // GÉ©nÉ©rer un cours pour tout le groupe
  async generateCourseForGroup(orgId, groupId, topic, difficulty) {
    const generatedCourse = await aiCourseGenerator.generateGroupCourse(topic, difficulty);
    const courseData = {
      title: generatedCourse.course_info.title,
      description: generatedCourse.course_info.description,
      topic, difficulty,
      duration_days: 15,
      total_modules: generatedCourse.modules.length,
      is_public: false,
      content: generatedCourse
    };
    let course;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `INSERT INTO courses (title, description, topic, difficulty, duration_days, total_modules, is_public, content)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
          [courseData.title, courseData.description, courseData.topic, courseData.difficulty,
           courseData.duration_days, courseData.total_modules, courseData.is_public, JSON.stringify(courseData.content)]
        );
        course = rows[0];
      } catch (pgError) {
        console.warn('PG createCourse(group) failed:', pgError.message);
      }
    }
    if (!course) {
      const { data, error: courseError } = await supabase.from('courses').insert(courseData).select().single();
      if (courseError) throw courseError;
      course = data;
    }
    if (isPostgresConfigured() && pgPool) {
      try {
        await pgPool.query(`INSERT INTO group_courses (group_id, course_id) VALUES ($1, $2)`, [groupId, course.id]);
      } catch (pgError) {
        await supabase.from('group_courses').insert({ group_id: groupId, course_id: course.id });
      }
    } else {
      await supabase.from('group_courses').insert({ group_id: groupId, course_id: course.id });
    }
    let members;
    if (isPostgresConfigured() && pgPool) {
      try {
        const { rows } = await pgPool.query(
          `SELECT student_id FROM student_groups WHERE group_id = $1 AND status = 'active' AND student_id IS NOT NULL`,
          [groupId]
        );
        members = rows;
      } catch (pgError) {
        const { data } = await supabase.from('student_groups').select('student_id').eq('group_id', groupId).eq('status', 'active');
        members = data || [];
      }
    } else {
      const { data } = await supabase.from('student_groups').select('student_id').eq('group_id', groupId).eq('status', 'active');
      members = data || [];
    }
    if (members && members.length > 0) {
      const enrollments = members.map(m => ({
        student_id: m.student_id, course_id: course.id,
        start_date: new Date().toISOString().split('T')[0], status: 'active'
      }));
      if (isPostgresConfigured() && pgPool) {
        try {
          const vals = enrollments.map((_, i) => `($${i*4+1}, $${i*4+2}, $${i*4+3}, $${i*4+4})`).join(', ');
          const params = enrollments.flatMap(e => [e.student_id, e.course_id, e.start_date, e.status]);
          await pgPool.query(`INSERT INTO enrollments (student_id, course_id, start_date, status) VALUES ${vals}`, params);
        } catch (pgError) {
          await supabase.from('enrollments').insert(enrollments);
        }
      } else {
        await supabase.from('enrollments').insert(enrollments);
      }
    }
    await this.createGroupPost(groupId, orgId, 'organization',
      `Nouveau cursus assign\u00e9 : ${course.title}. Bon courage \u00e0 tous !`,
      'course_share', course.id, { title: course.title, topic });
    return course;
  }
};

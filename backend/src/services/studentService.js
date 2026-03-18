import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const ensurePostgres = () => {
  if (!isPostgresConfigured() || !pgPool) {
    throw new Error('PostgreSQL non configure');
  }
};

const computeCurrentDay = (createdAt, startDate) => {
  const enrollmentDate = new Date(createdAt || startDate);
  enrollmentDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = Math.abs(today - enrollmentDate);
  const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(daysSinceEnrollment, 30);
};

export const studentService = {
  async createStudent(studentData) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `INSERT INTO students (name, email) VALUES ($1, $2) RETURNING *`,
      [studentData.name, studentData.email]
    );
    return rows[0];
  },

  async getStudent(studentId) {
    ensurePostgres();

    const result = await pgPool.query(
      'SELECT * FROM students WHERE id = $1 LIMIT 1',
      [studentId]
    );
    return result.rows[0] || null;
  },

  async getGroupById(groupId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT og.*, COUNT(sg.student_id)::int AS member_count
       FROM organization_groups og
       LEFT JOIN student_groups sg ON sg.group_id = og.id
       WHERE og.id = $1
       GROUP BY og.id
       LIMIT 1`,
      [groupId]
    );

    return rows[0] || null;
  },

  async enrollStudent(studentId, courseId, startDate) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `INSERT INTO enrollments (student_id, course_id, start_date, current_day, status)
       VALUES ($1, $2, $3, 1, 'active')
       RETURNING *`,
      [studentId, courseId, startDate || new Date().toISOString().split('T')[0]]
    );

    return rows[0];
  },

  async getEnrollments(studentId) {
    ensurePostgres();

    const { rows: enrollments } = await pgPool.query(
      `SELECT e.*, row_to_json(c.*) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1 AND e.status != 'cancelled'`,
      [studentId]
    );

    const updatedEnrollments = await Promise.all(enrollments.map(async (enrollment) => {
      const actualCurrentDay = computeCurrentDay(enrollment.created_at, enrollment.start_date);
      if (actualCurrentDay !== enrollment.current_day) {
        const { rows } = await pgPool.query(
          `UPDATE enrollments SET current_day = $1 WHERE id = $2 RETURNING *`,
          [actualCurrentDay, enrollment.id]
        );
        if (rows[0]) return { ...rows[0], courses: enrollment.courses };
      }
      return enrollment;
    }));

    return updatedEnrollments;
  },

  async getEnrollmentById(enrollmentId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT e.*, row_to_json(c.*) AS courses
       FROM enrollments e
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.id = $1 AND e.status != 'cancelled'
       LIMIT 1`,
      [enrollmentId]
    );

    return rows[0] || null;
  },

  async updateEnrollmentProgress(enrollmentId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT created_at, start_date, current_day
       FROM enrollments
       WHERE id = $1
       LIMIT 1`,
      [enrollmentId]
    );

    const enrollment = rows[0];
    if (!enrollment) throw new Error('Inscription introuvable');

    const actualCurrentDay = computeCurrentDay(enrollment.created_at, enrollment.start_date);

    if (actualCurrentDay !== enrollment.current_day) {
      const { rows: updatedRows } = await pgPool.query(
        `UPDATE enrollments SET current_day = $1 WHERE id = $2 RETURNING *`,
        [actualCurrentDay, enrollmentId]
      );

      try {
        await pgPool.query(`SELECT update_enrollment_predictions($1)`, [enrollmentId]);
      } catch (e) {
        console.warn('Prediction update failed:', e.message);
      }

      return { updated: true, current_day: actualCurrentDay, data: updatedRows[0] || null };
    }

    return { updated: false, current_day: enrollment.current_day };
  },

  async getNotifications(studentId) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `SELECT sn.*,
          row_to_json(o.*) AS organization,
          row_to_json(g.*) AS "group"
       FROM student_notifications sn
       LEFT JOIN organizations o ON o.id = sn.organization_id
       LEFT JOIN organization_groups g ON g.id = sn.group_id
       WHERE sn.student_id = $1
       ORDER BY sn.created_at DESC`,
      [studentId]
    );

    return rows;
  },

  async markNotificationRead(studentId, notificationId) {
    ensurePostgres();

    await pgPool.query(
      `UPDATE student_notifications SET read = true WHERE id = $1 AND student_id = $2`,
      [notificationId, studentId]
    );

    return true;
  },

  async markAllNotificationsRead(studentId) {
    ensurePostgres();

    await pgPool.query(
      `UPDATE student_notifications SET read = true WHERE student_id = $1 AND read = false`,
      [studentId]
    );

    return true;
  },

  async joinGroup(studentId, groupId) {
    ensurePostgres();

    const { rows: studentRows } = await pgPool.query(
      `SELECT organization_id FROM students WHERE id = $1 LIMIT 1`,
      [studentId]
    );

    let userType = 'student';
    let userOrgId = studentRows[0]?.organization_id || null;

    if (!studentRows[0]) {
      const { rows: orgRows } = await pgPool.query(
        `SELECT id FROM organizations WHERE id = $1 LIMIT 1`,
        [studentId]
      );

      if (orgRows[0]) {
        userType = 'organization';
        userOrgId = orgRows[0].id;
      } else {
        throw new Error('Votre compte est introuvable. Veuillez vous reconnecter.');
      }
    }

    const { rows: groupRows } = await pgPool.query(
      `SELECT og.*, row_to_json(o.*) AS organization
       FROM organization_groups og
       LEFT JOIN organizations o ON o.id = og.organization_id
       WHERE og.id = $1
       LIMIT 1`,
      [groupId]
    );

    const group = groupRows[0] || null;
    if (!group) {
      throw new Error('Cette communaute est introuvable ou a ete supprimee.');
    }

    if (group.type === 'private' && String(userOrgId) !== String(group.organization_id)) {
      throw new Error('Ce cercle de recherche est reserve a une autre organisation.');
    }

    try {
      if (userType === 'student') {
        const { rows } = await pgPool.query(
          `INSERT INTO student_groups (student_id, group_id, status)
           VALUES ($1, $2, 'active')
           RETURNING *`,
          [studentId, groupId]
        );
        return rows[0];
      }

      const { rows } = await pgPool.query(
        `INSERT INTO student_groups (organization_id, group_id, status)
         VALUES ($1, $2, 'active')
         RETURNING *`,
        [studentId, groupId]
      );
      return rows[0];
    } catch (error) {
      if (error.code === '23505') {
        return { success: true, message: 'Already joined', group_id: groupId, status: 'active' };
      }
      throw error;
    }
  },

  async joinOrganizationByCode(studentId, accessCode) {
    ensurePostgres();

    if (!accessCode) throw new Error('Code requis');

    const { rows: orgRows } = await pgPool.query(
      `SELECT id, name, default_group_id FROM organizations WHERE access_code = $1 LIMIT 1`,
      [accessCode]
    );
    const org = orgRows[0];

    if (!org) {
      throw new Error("Code d'acces invalide. Aucune organisation trouvee.");
    }

    await pgPool.query(`UPDATE students SET organization_id = $1 WHERE id = $2`, [org.id, studentId]);

    let groupIdToJoin = org.default_group_id;
    if (!groupIdToJoin) {
      const { rows: groupRows } = await pgPool.query(
        `SELECT id FROM organization_groups WHERE organization_id = $1 LIMIT 1`,
        [org.id]
      );
      groupIdToJoin = groupRows[0]?.id;
    }

    if (groupIdToJoin) {
      try {
        await this.joinGroup(studentId, groupIdToJoin);
      } catch (e) {
        console.log('Auto-join group skipped or failed:', e.message);
      }
    }

    return { success: true, organization: org };
  },

  async createCommunity(studentId, groupData) {
    ensurePostgres();

    const { rows } = await pgPool.query(
      `INSERT INTO organization_groups (name, description, type, created_by)
       VALUES ($1, $2, 'public', $3)
       RETURNING *`,
      [groupData.name, groupData.description, studentId]
    );

    const created = rows[0];
    await this.joinGroup(studentId, created.id);
    return created;
  },

  async getPublicGroups() {
    ensurePostgres();

    try {
      const { rows } = await pgPool.query(
        `SELECT og.*, COUNT(sg.id)::int AS member_count
         FROM organization_groups og
         LEFT JOIN student_groups sg ON sg.group_id = og.id
         WHERE og.type = 'public'
         GROUP BY og.id
         ORDER BY og.created_at DESC`
      );

      return (rows || []).filter(group => group && group.id && group.name);
    } catch (e) {
      console.error('Get public groups failed:', e.message);
      return [];
    }
  },

  async getTrendingGroups(limit = 3) {
    ensurePostgres();

    try {
      const { rows } = await pgPool.query(`SELECT * FROM get_trending_groups($1)`, [limit]);
      return rows || [];
    } catch (e) {
      console.error('Trending groups failed:', e);
      return [];
    }
  },

  async leaveGroup(studentId, groupId) {
    ensurePostgres();

    await pgPool.query(
      `DELETE FROM student_groups WHERE student_id = $1 AND group_id = $2`,
      [studentId, groupId]
    );

    return true;
  },

  async getStudentGroups(userId) {
    ensurePostgres();

    const { rows: joinedRows } = await pgPool.query(
      `SELECT sg.joined_at, sg.status, row_to_json(og.*) AS "group"
       FROM student_groups sg
       JOIN organization_groups og ON og.id = sg.group_id
       WHERE sg.student_id::text = $1::text OR sg.organization_id::text = $1::text`,
      [userId]
    );

    const { rows: createdRows } = await pgPool.query(
      `SELECT *
       FROM organization_groups
       WHERE organization_id::text = $1::text OR created_by::text = $1::text`,
      [userId]
    );

    const joinedIds = new Set((joinedRows || []).map(j => String(j.group?.id)));
    const allGroups = [...(joinedRows || [])];

    (createdRows || []).forEach(g => {
      if (!joinedIds.has(String(g.id))) {
        allGroups.push({
          joined_at: g.created_at,
          status: 'active',
          group: g
        });
      }
    });

    return allGroups;
  },

  async globalSearch(studentId, query) {
    ensurePostgres();

    if (!query || query.length < 2) {
      return { courses: [], groups: [], students: [] };
    }

    const likeQuery = `%${query}%`;

    const { rows: courses } = await pgPool.query(
      `SELECT *
       FROM courses
       WHERE title ILIKE $1 OR description ILIKE $1
       LIMIT 5`,
      [likeQuery]
    );

    const { rows: studentRows } = await pgPool.query(
      `SELECT organization_id FROM students WHERE id = $1 LIMIT 1`,
      [studentId]
    );
    const student = studentRows[0] || null;

    let groups;
    if (student?.organization_id) {
      const { rows } = await pgPool.query(
        `SELECT *
         FROM organization_groups
         WHERE (name ILIKE $1 OR description ILIKE $1)
           AND (type = 'public' OR organization_id = $2)
         LIMIT 5`,
        [likeQuery, student.organization_id]
      );
      groups = rows;
    } else {
      const { rows } = await pgPool.query(
        `SELECT *
         FROM organization_groups
         WHERE (name ILIKE $1 OR description ILIKE $1)
           AND type = 'public'
         LIMIT 5`,
        [likeQuery]
      );
      groups = rows;
    }

    const { rows: students } = await pgPool.query(
      `SELECT id, first_name, last_name, email, avatar_url, headline
       FROM students
       WHERE first_name ILIKE $1 OR last_name ILIKE $1 OR email ILIKE $1
       LIMIT 10`,
      [likeQuery]
    );

    let enrichedStudents = (students || []).map(s => {
      const full = `${s.first_name || ''} ${s.last_name || ''}`.trim();
      return {
        ...s,
        name: full || 'Etudiant',
        fullName: full.toLowerCase()
      };
    });

    if (query.includes(' ')) {
      const queryLower = query.toLowerCase();
      enrichedStudents = enrichedStudents.filter(s => s.fullName.includes(queryLower));
    }

    enrichedStudents = enrichedStudents.slice(0, 5);

    return {
      courses: courses || [],
      groups: groups || [],
      students: enrichedStudents
    };
  },

  async updateSettings(studentId, settings) {
    ensurePostgres();

    const result = await pgPool.query(
      `UPDATE students SET settings = $1 WHERE id = $2 RETURNING *`,
      [settings, studentId]
    );

    return result.rows[0] || null;
  }
};

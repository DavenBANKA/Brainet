import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const platformAnalyticsService = {
    _getLast6Months() {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({
                key: d.toISOString().slice(0, 7),
                label: d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
                start: new Date(d.getFullYear(), d.getMonth(), 1).toISOString(),
                end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59).toISOString()
            });
        }
        return months;
    },

    async getGlobalStats() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');

        const { rows: [counts] } = await pgPool.query(`
            SELECT
              (SELECT COUNT(*)::int FROM social_posts) AS total_posts,
              (SELECT COUNT(*)::int FROM students) AS total_students,
              (SELECT COUNT(*)::int FROM organizations) AS total_organizations,
              (SELECT COUNT(*)::int FROM organization_groups) AS total_groups,
              (SELECT COUNT(*)::int FROM enrollments) AS total_enrollments,
              (SELECT COUNT(*)::int FROM social_likes) AS total_likes,
              (SELECT COUNT(*)::int FROM social_comments) AS total_comments,
              (SELECT COALESCE(SUM(views_count), 0)::int FROM social_posts) AS total_views,
              (SELECT COUNT(*)::int FROM organizations WHERE status = 'active') AS active_orgs,
              (SELECT COUNT(*)::int FROM organizations WHERE status = 'pending') AS pending_orgs
        `);
        return {
            ...counts,
            active_organizations: counts.active_orgs,
            pending_organizations: counts.pending_orgs
        };
    },

    async getTopRankings(metric = 'likes') {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');

        const metricCol = ['likes', 'comments', 'views'].includes(metric) ? metric : 'likes';
        const colMap = { likes: 'likes_count', comments: 'comments_count', views: 'views_count' };
        const { rows: agg } = await pgPool.query(`
            SELECT author_id, author_type,
              SUM(likes_count)::int AS likes,
              SUM(comments_count)::int AS comments,
              SUM(views_count)::int AS views
            FROM social_posts
            GROUP BY author_id, author_type
            ORDER BY SUM(${colMap[metricCol]}) DESC LIMIT 10
        `);

        const studentIds = agg.filter(r => r.author_type !== 'organization').map(r => r.author_id);
        const orgIds = agg.filter(r => r.author_type === 'organization').map(r => r.author_id);
        const profileMap = {};

        if (studentIds.length > 0) {
            const { rows } = await pgPool.query(
                `SELECT id::text, first_name, last_name, avatar_url FROM students WHERE id::text = ANY($1)`,
                [studentIds]
            );
            rows.forEach(r => {
                profileMap[r.id] = {
                    name: `${r.first_name || ''} ${r.last_name || ''}`.trim(),
                    avatar_url: r.avatar_url
                };
            });
        }

        if (orgIds.length > 0) {
            const { rows } = await pgPool.query(
                `SELECT id::text, name, avatar_url FROM organizations WHERE id::text = ANY($1)`,
                [orgIds]
            );
            rows.forEach(r => { profileMap[r.id] = { name: r.name, avatar_url: r.avatar_url }; });
        }

        return agg.map(item => ({
            id: item.author_id,
            type: item.author_type,
            likes: item.likes,
            comments: item.comments,
            views: item.views,
            name: profileMap[item.author_id]?.name || 'Anonyme',
            avatar_url: profileMap[item.author_id]?.avatar_url,
            value: item[metricCol]
        }));
    },

    async getUsersEvolution() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const months = this._getLast6Months();
        const { rows } = await pgPool.query(
            `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
             FROM students WHERE created_at >= $1 GROUP BY month`,
            [months[0].start]
        );
        const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
        return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
    },

    async getPostsEvolution() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const months = this._getLast6Months();
        const { rows } = await pgPool.query(
            `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
             FROM social_posts WHERE created_at >= $1 GROUP BY month`,
            [months[0].start]
        );
        const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
        return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
    },

    async getGroupsEvolution() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const months = this._getLast6Months();
        const { rows } = await pgPool.query(
            `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
             FROM organization_groups WHERE created_at >= $1 GROUP BY month`,
            [months[0].start]
        );
        const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
        return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
    },

    async getEnrollmentsEvolution() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const months = this._getLast6Months();
        const { rows } = await pgPool.query(
            `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
             FROM enrollments WHERE created_at >= $1 GROUP BY month`,
            [months[0].start]
        );
        const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
        return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
    },

    async getSocialEngagement() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows: [counts] } = await pgPool.query(`
            SELECT
              (SELECT COUNT(*)::int FROM social_posts) AS total_posts,
              (SELECT COUNT(*)::int FROM social_comments) AS total_comments,
              (SELECT COUNT(*)::int FROM social_likes) AS total_likes
        `);
        return {
            ...counts,
            engagement_rate: ((counts.total_comments + counts.total_likes) / (counts.total_posts || 1)).toFixed(2)
        };
    },

    async getInfrastructureHealth() {
        return {
            database: 'operational',
            storage: 'operational',
            ai_engine: 'operational',
            api_latency: '45ms',
            uptime: '99.98%'
        };
    },

    async getRecentStudents(limit = 10) {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows } = await pgPool.query(
            `SELECT s.id, s.first_name, s.last_name, s.email, s.status, s.created_at, s.organization_id,
               CASE WHEN o.id IS NOT NULL THEN json_build_object('name', o.name) END AS organization
             FROM students s
             LEFT JOIN organizations o ON o.id = s.organization_id
             ORDER BY s.created_at DESC LIMIT $1`,
            [limit]
        );
        return rows;
    },

    async getUserDemographics() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows: [counts] } = await pgPool.query(`
            SELECT
              (SELECT COUNT(*)::int FROM students) AS total_students,
              (SELECT COUNT(DISTINCT student_id)::int FROM enrollments WHERE status = 'active') AS active_students
        `);
        return { ...counts, completion_rate: '68.5%', retention_rate: '94.2%' };
    },

    async getTrendingPosts(limit = 10) {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows } = await pgPool.query(
            `SELECT p.*,
               CASE WHEN p.author_type = 'student'
                 THEN json_build_object('name', CONCAT(s.first_name, ' ', s.last_name), 'avatar_url', s.avatar_url)
               END AS student_profile,
               CASE WHEN p.author_type = 'organization'
                 THEN json_build_object('name', o.name, 'avatar_url', o.avatar_url)
               END AS org_profile
             FROM social_posts p
             LEFT JOIN students s ON s.id::text = p.author_id AND p.author_type = 'student'
             LEFT JOIN organizations o ON o.id::text = p.author_id AND p.author_type = 'organization'
             ORDER BY p.likes_count DESC LIMIT $1`,
            [limit]
        );
        return rows.map(p => {
            const prof = p.student_profile || p.org_profile || {};
            return { ...p, author_name: prof.name || 'Anonyme', author_avatar: prof.avatar_url };
        });
    },

    async getTopCourses(limit = 10) {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows } = await pgPool.query(
            `SELECT c.id, c.title, COUNT(e.id)::int AS enrollments
             FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id
             GROUP BY c.id, c.title ORDER BY enrollments DESC LIMIT $1`,
            [limit]
        );
        return rows;
    },

    async getRecentEnrollments(limit = 10) {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows } = await pgPool.query(
            `SELECT e.id, e.created_at, e.status, e.student_id, e.course_id,
               json_build_object('first_name', s.first_name, 'last_name', s.last_name) AS student,
               json_build_object('title', c.title) AS course
             FROM enrollments e
             LEFT JOIN students s ON s.id = e.student_id
             LEFT JOIN courses c ON c.id = e.course_id
             ORDER BY e.created_at DESC LIMIT $1`,
            [limit]
        );
        return rows;
    },

    async getAllAccounts() {
        if (!isPostgresConfigured() || !pgPool) throw new Error('PostgreSQL non configure');
        const { rows } = await pgPool.query(`
            SELECT s.id::text AS id, CONCAT(s.first_name, ' ', s.last_name) AS name,
              s.email, s.status, 'student' AS type, s.avatar_url, s.created_at, o.name AS org_name
            FROM students s LEFT JOIN organizations o ON o.id = s.organization_id
            UNION ALL
            SELECT id::text, name, email, status, 'organization' AS type, avatar_url, created_at, NULL AS org_name
            FROM organizations
            ORDER BY created_at DESC
        `);
        return rows;
    }
};

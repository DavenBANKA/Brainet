import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const platformAnalyticsService = {
    // Helper pour générer les 6 derniers mois
    _getLast6Months() {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({
                key: d.toISOString().slice(0, 7), // YYYY-MM
                label: d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
                start: new Date(d.getFullYear(), d.getMonth(), 1).toISOString(),
                end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59).toISOString()
            });
        }
        return months;
    },

    async getGlobalStats() {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) {
                console.warn('PG getGlobalStats failed:', pgError.message);
            }
        }
        // Supabase fallback
        const [statsRes, postsCount, studentsCount, orgsCount, groupsCount, enrollmentsCount, likesCount, commentsCount] = await Promise.all([
            supabase.from('admin_dashboard_stats').select('*').single(),
            supabase.from('social_posts').select('*', { count: 'exact', head: true }),
            supabase.from('students').select('*', { count: 'exact', head: true }),
            supabase.from('organizations').select('*', { count: 'exact', head: true }),
            supabase.from('organization_groups').select('*', { count: 'exact', head: true }),
            supabase.from('enrollments').select('*', { count: 'exact', head: true }),
            supabase.from('social_likes').select('*', { count: 'exact', head: true }),
            supabase.from('social_comments').select('*', { count: 'exact', head: true })
        ]);
        const stats = statsRes.data || {};
        const { data: postsWithViews } = await supabase.from('social_posts').select('views_count');
        const totalViews = postsWithViews?.reduce((sum, post) => sum + (post.views_count || 0), 0) || 0;
        return {
            ...stats,
            total_posts: postsCount.count || 0,
            total_students: studentsCount.count || 0,
            total_organizations: orgsCount.count || 0,
            total_groups: groupsCount.count || 0,
            total_enrollments: enrollmentsCount.count || 0,
            total_likes: likesCount.count || 0,
            total_comments: commentsCount.count || 0,
            total_views: totalViews,
            active_orgs: stats.active_organizations || 0,
            pending_orgs: stats.pending_organizations || 0
        };
    },

    async getTopRankings(metric = 'likes') {
        if (isPostgresConfigured() && pgPool) {
            try {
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
                let profileMap = {};
                if (studentIds.length > 0) {
                    const { rows } = await pgPool.query(
                        `SELECT id::text, first_name, last_name, avatar_url FROM students WHERE id::text = ANY($1)`,
                        [studentIds]
                    );
                    rows.forEach(r => { profileMap[r.id] = { name: `${r.first_name || ''} ${r.last_name || ''}`.trim(), avatar_url: r.avatar_url }; });
                }
                if (orgIds.length > 0) {
                    const { rows } = await pgPool.query(
                        `SELECT id::text, name, avatar_url FROM organizations WHERE id::text = ANY($1)`,
                        [orgIds]
                    );
                    rows.forEach(r => { profileMap[r.id] = { name: r.name, avatar_url: r.avatar_url }; });
                }
                return agg.map(item => ({
                    id: item.author_id, type: item.author_type,
                    likes: item.likes, comments: item.comments, views: item.views,
                    name: profileMap[item.author_id]?.name || 'Anonyme',
                    avatar_url: profileMap[item.author_id]?.avatar_url,
                    value: item[metricCol]
                }));
            } catch (pgError) {
                console.warn('PG getTopRankings failed:', pgError.message);
            }
        }
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('author_id, author_type, likes_count, comments_count, views_count');
        if (error) throw error;
        const agg = {};
        posts.forEach(p => {
            const key = `${p.author_type}:${p.author_id}`;
            if (!agg[key]) agg[key] = { id: p.author_id, type: p.author_type, likes: 0, comments: 0, views: 0 };
            agg[key].likes += p.likes_count || 0;
            agg[key].comments += p.comments_count || 0;
            agg[key].views += p.views_count || 0;
        });
        const sorted = Object.values(agg).sort((a, b) => b[metric] - a[metric]).slice(0, 10);
        return await Promise.all(sorted.map(async (item) => {
            const table = item.type === 'organization' ? 'organizations' : 'students';
            const { data: profile } = await supabase.from(table).select('name, first_name, last_name, avatar_url, status').eq('id', item.id).maybeSingle();
            const name = profile ? (profile.name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim()) : 'Anonyme';
            return { ...item, name: name || 'Anonyme', avatar_url: profile?.avatar_url, value: item[metric] };
        }));
    },

    async getUsersEvolution() {
        const months = this._getLast6Months();
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
                     FROM students WHERE created_at >= $1 GROUP BY month`,
                    [months[0].start]
                );
                const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
                return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
            } catch (pgError) { console.warn('PG getUsersEvolution failed:', pgError.message); }
        }
        const { data: students, error } = await supabase.from('students').select('created_at').gte('created_at', months[0].start);
        if (error) throw error;
        return months.map(m => ({ name: m.label, value: students.filter(s => s.created_at.startsWith(m.key)).length }));
    },

    async getPostsEvolution() {
        const months = this._getLast6Months();
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
                     FROM social_posts WHERE created_at >= $1 GROUP BY month`,
                    [months[0].start]
                );
                const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
                return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
            } catch (pgError) { console.warn('PG getPostsEvolution failed:', pgError.message); }
        }
        const { data: posts, error } = await supabase.from('social_posts').select('created_at').gte('created_at', months[0].start);
        if (error) throw error;
        return months.map(m => ({ name: m.label, value: posts.filter(p => p.created_at.startsWith(m.key)).length }));
    },

    async getGroupsEvolution() {
        const months = this._getLast6Months();
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
                     FROM organization_groups WHERE created_at >= $1 GROUP BY month`,
                    [months[0].start]
                );
                const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
                return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
            } catch (pgError) { console.warn('PG getGroupsEvolution failed:', pgError.message); }
        }
        const { data: groups, error } = await supabase.from('organization_groups').select('created_at').gte('created_at', months[0].start);
        if (error) throw error;
        return months.map(m => ({ name: m.label, value: groups.filter(g => g.created_at.startsWith(m.key)).length }));
    },

    async getEnrollmentsEvolution() {
        const months = this._getLast6Months();
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS value
                     FROM enrollments WHERE created_at >= $1 GROUP BY month`,
                    [months[0].start]
                );
                const map = Object.fromEntries(rows.map(r => [r.month, r.value]));
                return months.map(m => ({ name: m.label, value: map[m.key] || 0 }));
            } catch (pgError) { console.warn('PG getEnrollmentsEvolution failed:', pgError.message); }
        }
        const { data: enrolls, error } = await supabase.from('enrollments').select('created_at').gte('created_at', months[0].start);
        if (error) throw error;
        return months.map(m => ({ name: m.label, value: enrolls.filter(e => e.created_at.startsWith(m.key)).length }));
    },

    async getSocialEngagement() {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) { console.warn('PG getSocialEngagement failed:', pgError.message); }
        }
        const { data: posts } = await supabase.from('social_posts').select('id');
        const { data: comments } = await supabase.from('social_comments').select('id');
        const { data: likes } = await supabase.from('social_likes').select('id');
        return {
            total_posts: posts?.length || 0,
            total_comments: comments?.length || 0,
            total_likes: likes?.length || 0,
            engagement_rate: (((comments?.length || 0) + (likes?.length || 0)) / (posts?.length || 1)).toFixed(2)
        };
    },

    async getInfrastructureHealth() {
        // Simulation de la santé des services
        return {
            database: 'operational',
            storage: 'operational',
            ai_engine: 'operational',
            api_latency: '45ms',
            uptime: '99.98%'
        };
    },

    async getRecentStudents(limit = 10) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT s.id, s.first_name, s.last_name, s.email, s.status, s.created_at, s.organization_id,
                       CASE WHEN o.id IS NOT NULL THEN json_build_object('name', o.name) END AS organization
                     FROM students s
                     LEFT JOIN organizations o ON o.id = s.organization_id
                     ORDER BY s.created_at DESC LIMIT $1`,
                    [limit]
                );
                return rows;
            } catch (pgError) { console.warn('PG getRecentStudents failed:', pgError.message); }
        }
        const { data, error } = await supabase.from('students')
            .select('id, first_name, last_name, email, status, created_at, organization_id')
            .order('created_at', { ascending: false }).limit(limit);
        if (error) throw error;
        return await Promise.all(data.map(async (student) => {
            let organization = null;
            if (student.organization_id) {
                const { data: orgData } = await supabase.from('organizations').select('name').eq('id', student.organization_id).single();
                organization = orgData;
            }
            return { ...student, organization };
        }));
    },

    async getUserDemographics() {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows: [counts] } = await pgPool.query(`
                    SELECT
                      (SELECT COUNT(*)::int FROM students) AS total_students,
                      (SELECT COUNT(DISTINCT student_id)::int FROM enrollments WHERE status = 'active') AS active_students
                `);
                return { ...counts, completion_rate: '68.5%', retention_rate: '94.2%' };
            } catch (pgError) { console.warn('PG getUserDemographics failed:', pgError.message); }
        }
        const totalRes = await supabase.from('students').select('*', { count: 'exact', head: true });
        const activeRes = await supabase.from('enrollments').select('student_id', { count: 'exact', head: true }).eq('status', 'active');
        return { total_students: totalRes.count || 0, active_students: activeRes.count || 0, completion_rate: '68.5%', retention_rate: '94.2%' };
    },

    async getTrendingPosts(limit = 10) {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) { console.warn('PG getTrendingPosts failed:', pgError.message); }
        }
        const { data, error } = await supabase.from('social_posts').select('*').order('likes_count', { ascending: false }).limit(limit);
        if (error) throw error;
        return await Promise.all(data.map(async (post) => {
            const table = post.author_type === 'organization' ? 'organizations' : 'students';
            const { data: profile } = await supabase.from(table).select('name, first_name, last_name, avatar_url').eq('id', post.author_id).maybeSingle();
            const authorName = profile ? (profile.name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim()) : 'Anonyme';
            return { ...post, author_name: authorName || 'Anonyme', author_avatar: profile?.avatar_url };
        }));
    },

    async getTopCourses(limit = 10) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT c.id, c.title, COUNT(e.id)::int AS enrollments
                     FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id
                     GROUP BY c.id, c.title ORDER BY enrollments DESC LIMIT $1`,
                    [limit]
                );
                return rows;
            } catch (pgError) { console.warn('PG getTopCourses failed:', pgError.message); }
        }
        const { data: enrollments, error: enrollError } = await supabase.from('enrollments').select('course_id');
        if (enrollError) throw enrollError;
        const courseCounts = {};
        enrollments?.forEach(e => { courseCounts[e.course_id] = (courseCounts[e.course_id] || 0) + 1; });
        const { data: courses, error: coursesError } = await supabase.from('courses').select('id, title');
        if (coursesError) throw coursesError;
        return courses.map(c => ({ id: c.id, title: c.title, enrollments: courseCounts[c.id] || 0 }))
            .sort((a, b) => b.enrollments - a.enrollments).slice(0, limit);
    },

    async getRecentEnrollments(limit = 10) {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) { console.warn('PG getRecentEnrollments failed:', pgError.message); }
        }
        const { data, error } = await supabase.from('enrollments')
            .select('id, created_at, status, student_id, course_id').order('created_at', { ascending: false }).limit(limit);
        if (error) throw error;
        return await Promise.all(data.map(async (enrollment) => {
            const [studentRes, courseRes] = await Promise.all([
                supabase.from('students').select('first_name, last_name').eq('id', enrollment.student_id).single(),
                supabase.from('courses').select('title').eq('id', enrollment.course_id).single()
            ]);
            return { ...enrollment, student: studentRes.data, course: courseRes.data };
        }));
    },

    async getAllAccounts() {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) { console.warn('PG getAllAccounts failed:', pgError.message); }
        }
        const { data: students, error: studentsError } = await supabase.from('students')
            .select('id, first_name, last_name, email, status, avatar_url, created_at, organization_id')
            .order('created_at', { ascending: false });
        if (studentsError) throw studentsError;
        const { data: organizations, error: orgsError } = await supabase.from('organizations')
            .select('id, name, email, status, avatar_url, created_at').order('created_at', { ascending: false });
        if (orgsError) throw orgsError;
        const orgMap = {};
        organizations.forEach(org => { orgMap[org.id] = org.name; });
        const studentsFormatted = students.map(s => ({
            id: s.id, name: `${s.first_name} ${s.last_name}`, email: s.email,
            status: s.status, type: 'student', avatar_url: s.avatar_url, created_at: s.created_at,
            org_name: s.organization_id ? orgMap[s.organization_id] : null
        }));
        const orgsFormatted = organizations.map(o => ({
            id: o.id, name: o.name, email: o.email, status: o.status,
            type: 'organization', avatar_url: o.avatar_url, created_at: o.created_at
        }));
        return [...studentsFormatted, ...orgsFormatted].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
};

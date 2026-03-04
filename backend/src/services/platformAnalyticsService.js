import { supabase } from '../config/supabase.js';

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

        // Calculate total views from social_posts
        const { data: postsWithViews } = await supabase
            .from('social_posts')
            .select('views_count');
        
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
            // Detailing organizations
            active_orgs: stats.active_organizations || 0,
            pending_orgs: stats.pending_organizations || 0
        };
    },

    async getTopRankings(metric = 'likes') {
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('author_id, author_type, likes_count, comments_count, views_count');

        if (error) throw error;

        const agg = {};
        posts.forEach(p => {
            const key = `${p.author_type}:${p.author_id}`;
            if (!agg[key]) {
                agg[key] = { id: p.author_id, type: p.author_type, likes: 0, comments: 0, views: 0 };
            }
            agg[key].likes += p.likes_count || 0;
            agg[key].comments += p.comments_count || 0;
            agg[key].views += p.views_count || 0;
        });

        const sorted = Object.values(agg)
            .sort((a, b) => b[metric] - a[metric])
            .slice(0, 10);

        // Enrich names
        return await Promise.all(sorted.map(async (item) => {
            const table = item.type === 'organization' ? 'organizations' : 'students';
            const { data: profile } = await supabase.from(table).select('name, first_name, last_name, avatar_url, status').eq('id', item.id).maybeSingle();

            let name = 'Utilisateur';
            if (profile) {
                name = profile.name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
            }

            return {
                ...item,
                name: name || 'Anonyme',
                avatar_url: profile?.avatar_url,
                value: item[metric]
            };
        }));
    },

    async getUsersEvolution() {
        const months = this._getLast6Months();
        const { data: students, error } = await supabase
            .from('students')
            .select('created_at')
            .gte('created_at', months[0].start);

        if (error) throw error;

        return months.map(m => ({
            name: m.label,
            value: students.filter(s => s.created_at.startsWith(m.key)).length
        }));
    },

    async getPostsEvolution() {
        const months = this._getLast6Months();
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('created_at')
            .gte('created_at', months[0].start);

        if (error) throw error;

        return months.map(m => ({
            name: m.label,
            value: posts.filter(p => p.created_at.startsWith(m.key)).length
        }));
    },

    async getGroupsEvolution() {
        const months = this._getLast6Months();
        const { data: groups, error } = await supabase
            .from('organization_groups')
            .select('created_at')
            .gte('created_at', months[0].start);

        if (error) throw error;

        return months.map(m => ({
            name: m.label,
            value: groups.filter(g => g.created_at.startsWith(m.key)).length
        }));
    },

    async getEnrollmentsEvolution() {
        const months = this._getLast6Months();
        const { data: enrolls, error } = await supabase
            .from('enrollments')
            .select('created_at')
            .gte('created_at', months[0].start);

        if (error) throw error;

        return months.map(m => ({
            name: m.label,
            value: enrolls.filter(e => e.created_at.startsWith(m.key)).length
        }));
    },

    async getSocialEngagement() {
        const { data: posts, error } = await supabase.from('social_posts').select('id');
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
        const { data, error } = await supabase
            .from('students')
            .select(`
                id,
                first_name,
                last_name,
                email,
                status,
                created_at,
                organization_id
            `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw error;

        // Enrich with organization data
        const enriched = await Promise.all(data.map(async (student) => {
            let organization = null;
            if (student.organization_id) {
                const orgRes = await supabase
                    .from('organizations')
                    .select('name')
                    .eq('id', student.organization_id)
                    .single();
                organization = orgRes.data;
            }

            return {
                ...student,
                organization
            };
        }));

        return enriched;
    },

    async getUserDemographics() {
        // En conditions réelles, on ferait des agrégats par ville/pays si dispo
        // Ici on simule ou on agrège par organisation
        const { data: orgStats } = await supabase
            .from('students')
            .select('organization_id')
            .not('organization_id', 'is', null);

        const orgCount = {};
        orgStats?.forEach(s => {
            orgCount[s.organization_id] = (orgCount[s.organization_id] || 0) + 1;
        });

        const totalRes = await supabase.from('students').select('*', { count: 'exact', head: true });
        const activeRes = await supabase.from('enrollments').select('student_id', { count: 'exact', head: true }).eq('status', 'active');

        return {
            total_students: totalRes.count || 0,
            active_students: activeRes.count || 0,
            completion_rate: '68.5%', // Simulatif pour l'instant
            retention_rate: '94.2%'
        };
    },

    async getTrendingPosts(limit = 10) {
        const { data, error } = await supabase
            .from('social_posts')
            .select('*')
            .order('likes_count', { ascending: false })
            .limit(limit);

        if (error) throw error;

        // Enrich with author name
        return await Promise.all(data.map(async (post) => {
            const table = post.author_type === 'organization' ? 'organizations' : 'students';
            const { data: profile } = await supabase.from(table).select('name, first_name, last_name, avatar_url').eq('id', post.author_id).maybeSingle();

            let authorName = 'Anonyme';
            if (profile) {
                authorName = profile.name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
            }

            return {
                ...post,
                author_name: authorName,
                author_avatar: profile?.avatar_url
            };
        }));
    },

    async getTopCourses(limit = 10) {
        // Get all courses with their enrollment counts
        const { data: enrollments, error: enrollError } = await supabase
            .from('enrollments')
            .select('course_id');

        if (enrollError) throw enrollError;

        // Count enrollments per course
        const courseCounts = {};
        enrollments?.forEach(e => {
            courseCounts[e.course_id] = (courseCounts[e.course_id] || 0) + 1;
        });

        // Get course details
        const { data: courses, error: coursesError } = await supabase
            .from('courses')
            .select('id, title');

        if (coursesError) throw coursesError;

        // Combine and sort
        const result = courses.map(c => ({
            id: c.id,
            title: c.title,
            enrollments: courseCounts[c.id] || 0
        })).sort((a, b) => b.enrollments - a.enrollments).slice(0, limit);

        return result;
    },

    async getRecentEnrollments(limit = 10) {
        const { data, error } = await supabase
            .from('enrollments')
            .select(`
                id,
                created_at,
                status,
                student_id,
                course_id
            `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw error;

        // Enrich with student and course data
        const enriched = await Promise.all(data.map(async (enrollment) => {
            const [studentRes, courseRes] = await Promise.all([
                supabase.from('students').select('first_name, last_name').eq('id', enrollment.student_id).single(),
                supabase.from('courses').select('title').eq('id', enrollment.course_id).single()
            ]);

            return {
                ...enrollment,
                student: studentRes.data,
                course: courseRes.data
            };
        }));

        return enriched;
    },

    async getAllAccounts() {
        // Fetch all students
        const { data: students, error: studentsError } = await supabase
            .from('students')
            .select(`
                id,
                first_name,
                last_name,
                email,
                status,
                avatar_url,
                created_at,
                organization_id
            `)
            .order('created_at', { ascending: false });

        if (studentsError) throw studentsError;

        // Fetch all organizations
        const { data: organizations, error: orgsError } = await supabase
            .from('organizations')
            .select(`
                id,
                name,
                email,
                status,
                avatar_url,
                created_at
            `)
            .order('created_at', { ascending: false });

        if (orgsError) throw orgsError;

        // Get organization names for students
        const orgMap = {};
        organizations.forEach(org => {
            orgMap[org.id] = org.name;
        });

        // Format and merge
        const studentsFormatted = students.map(s => ({
            id: s.id,
            name: `${s.first_name} ${s.last_name}`,
            email: s.email,
            status: s.status,
            type: 'student',
            avatar_url: s.avatar_url,
            created_at: s.created_at,
            org_name: s.organization_id ? orgMap[s.organization_id] : null
        }));

        const orgsFormatted = organizations.map(o => ({
            id: o.id,
            name: o.name,
            email: o.email,
            status: o.status,
            type: 'organization',
            avatar_url: o.avatar_url,
            created_at: o.created_at
        }));

        return [...studentsFormatted, ...orgsFormatted].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
};

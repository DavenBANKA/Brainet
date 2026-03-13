import express from 'express';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

router.get('/realtime-metrics', async (req, res) => {
    try {
        let metrics;

        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(`
                    SELECT
                        (SELECT COUNT(*)::int FROM students)                              AS students_count,
                        (SELECT COUNT(*)::int FROM organizations)                         AS orgs_count,
                        (SELECT COUNT(*)::int FROM enrollments WHERE status = 'active')   AS active_enrollments,
                        (SELECT COUNT(*)::int FROM students WHERE is_premium = true)      AS premium_count,
                        (SELECT COUNT(*)::int FROM social_posts)                          AS posts_count,
                        (SELECT COUNT(*)::int FROM social_likes)                          AS likes_count,
                        (SELECT COUNT(*)::int FROM social_comments)                       AS comments_count,
                        (SELECT COALESCE(SUM(views_count), 0)::int FROM social_posts)    AS views_count
                `);
                const r = rows[0];
                metrics = {
                    students: r.students_count,
                    organizations: r.orgs_count,
                    active_enrollments: r.active_enrollments,
                    premium_users: r.premium_count,
                    posts: r.posts_count,
                    likes: r.likes_count,
                    comments: r.comments_count,
                    views: r.views_count
                };
            } catch (pgError) {
                console.warn('PG error fetching realtime metrics:', pgError.message);
                metrics = null;
            }
        }

        if (!metrics) {
            // Supabase fallback
            const [
                { count: studentsCount },
                { count: orgsCount },
                { count: activeEnrollments },
                { count: premiumCount },
                { count: postsCount },
                { count: likesCount },
                { count: commentsCount }
            ] = await Promise.all([
                supabase.from('students').select('*', { count: 'exact', head: true }),
                supabase.from('organizations').select('*', { count: 'exact', head: true }),
                supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('status', 'active'),
                supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_premium', true),
                supabase.from('social_posts').select('*', { count: 'exact', head: true }),
                supabase.from('social_likes').select('*', { count: 'exact', head: true }),
                supabase.from('social_comments').select('*', { count: 'exact', head: true })
            ]);

            const { data: postsWithViews } = await supabase.from('social_posts').select('views_count');
            const viewsCount = postsWithViews?.reduce((sum, post) => sum + (post.views_count || 0), 0) || 0;

            metrics = {
                students: studentsCount || 0,
                organizations: orgsCount || 0,
                active_enrollments: activeEnrollments || 0,
                premium_users: premiumCount || 0,
                posts: postsCount || 0,
                likes: likesCount || 0,
                comments: commentsCount || 0,
                views: viewsCount
            };
        }

        res.json({ timestamp: new Date().toISOString(), metrics });
    } catch (error) {
        console.error('Error fetching real-time metrics:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;

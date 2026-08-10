import express from 'express';
import { isPostgresConfigured, pgPool } from '../../config/postgres.js';

const router = express.Router();

router.get('/realtime-metrics', async (req, res) => {
    try {
        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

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
        const metrics = {
            students: r.students_count,
            organizations: r.orgs_count,
            active_enrollments: r.active_enrollments,
            premium_users: r.premium_count,
            posts: r.posts_count,
            likes: r.likes_count,
            comments: r.comments_count,
            views: r.views_count
        };

        res.json({ timestamp: new Date().toISOString(), metrics });
    } catch (error) {
        console.error('Error fetching real-time metrics:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;

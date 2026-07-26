import express from 'express';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

router.get('/realtime-metrics', async (req, res) => {
    try {
        // Fetch all counts in parallel for performance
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

        // Calculate total views from social_posts
        const { data: postsWithViews } = await supabase
            .from('social_posts')
            .select('views_count');
        
        const viewsCount = postsWithViews?.reduce((sum, post) => sum + (post.views_count || 0), 0) || 0;

        res.json({
            timestamp: new Date().toISOString(),
            metrics: {
                students: studentsCount || 0,
                organizations: orgsCount || 0,
                active_enrollments: activeEnrollments || 0,
                premium_users: premiumCount || 0,
                posts: postsCount || 0,
                likes: likesCount || 0,
                comments: commentsCount || 0,
                views: viewsCount || 0
            }
        });
    } catch (error) {
        console.error('Error fetching real-time metrics:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;

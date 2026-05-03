import express from 'express';
import { socialService } from '../services/socialService.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { supabase } from '../config/supabase.js';

const router = express.Router();

function handleRouteError(res, error) {
    const message = error?.message || 'Erreur interne du serveur';
    if (/PostgreSQL non configure|PostgreSQL non configuré|PostgreSQL not configured/i.test(message)) {
        return res.status(503).json({ error: 'PostgreSQL non configure' });
    }
    return res.status(500).json({ error: message });
}

// Get Global Feed
router.get('/feed', async (req, res) => {
    try {
        const { userId, userType, groupId, profileUserId } = req.query;
        const posts = await socialService.getGlobalFeed(20, 0, userId, userType, groupId, profileUserId);
        res.json(posts);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Single Post (for Open Graph meta tags)
router.get('/posts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, userType } = req.query;

        const { data: post, error } = await supabase
            .from('social_posts')
            .select(`
                *,
                author:students!social_posts_author_id_fkey(id, first_name, last_name, avatar_url),
                group:organization_groups(id, name, avatar_url)
            `)
            .eq('id', id)
            .is('deleted_at', null)
            .single();

        if (error || !post) {
            return res.status(404).json({ error: 'Post non trouvé' });
        }

        if (userId) {
            const { data: like } = await supabase
                .from('social_likes')
                .select('id')
                .eq('post_id', id)
                .eq('user_id', userId)
                .eq('user_type', userType || 'student')
                .maybeSingle();
            post.is_liked = !!like;
        }

        res.json(post);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Smart Matches
router.get('/matchmaking/:userId', async (req, res) => {
    try {
        const matches = await socialService.getMatches(req.params.userId);
        res.json(matches);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Trending Posts
router.get('/trending', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        const posts = await socialService.getTrendingFeed(10, 0, userId, userType);
        res.json(posts);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Create Post
router.post('/posts', async (req, res) => {
    try {
        const { authorId, authorType, content, mediaType, mediaUrl, groupId, location } = req.body;
        const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId, location);
        res.status(201).json(post);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Repost
router.post('/posts/:id/repost', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        const repost = await socialService.repost(authorId, authorType, req.params.id, content);
        res.status(201).json(repost);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Like/Unlike
router.post('/posts/:id/like', async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const result = await socialService.toggleLike(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Add Comment
router.post('/posts/:id/comments', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        const comment = await socialService.addComment(req.params.id, authorId, authorType, content);
        res.status(201).json(comment);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Comments
router.get('/posts/:id/comments', async (req, res) => {
    try {
        const comments = await socialService.getComments(req.params.id);
        res.json(comments);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Increment View
router.post('/posts/:id/view', async (req, res) => {
    try {
        const { viewerId } = req.body; // Expect viewerId in body
        const result = await socialService.incrementView(req.params.id, viewerId);
        res.json(result);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Follow/Unfollow
router.post('/follow', async (req, res) => {
    try {
        const { followerId, followerType, followingId, followingType } = req.body;
        const result = await socialService.toggleFollow(followerId, followerType, followingId, followingType);
        res.json(result);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Pin/Unpin Post
router.post('/posts/:id/pin', async (req, res) => {
    try {
        const { userId } = req.body;
        const result = await socialService.togglePin(req.params.id, userId);
        res.json(result);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Delete Post
router.delete('/posts/:id', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        const result = await socialService.deletePost(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get User Profile with Stats
router.get('/profile/:id', async (req, res) => {
    try {
        let { userType, viewerId } = req.query;
        let profile = null;

        if (userType) {
            profile = await socialService._fetchAuthorProfile(req.params.id, userType);
        } else {
            // Auto-detect
            profile = await socialService._fetchAuthorProfile(req.params.id, 'student');
            if (profile.name === 'Utilisateur Brainet') {
                const orgProfile = await socialService._fetchAuthorProfile(req.params.id, 'organization');
                if (orgProfile.name !== 'Utilisateur Brainet') {
                    profile = orgProfile;
                    userType = 'organization';
                } else {
                    userType = 'student'; // fallback
                }
            } else {
                userType = 'student';
            }
        }

        const stats = await socialService.getProfileStats(req.params.id, userType);

        let isFollowing = false;
        if (viewerId && viewerId !== req.params.id) {
            if (!isPostgresConfigured() || !pgPool) {
                return res.status(503).json({ error: 'PostgreSQL non configure' });
            }

            const result = await pgPool.query(
                'SELECT id FROM social_follows WHERE follower_id = $1 AND following_id = $2 LIMIT 1',
                [viewerId, req.params.id]
            );
            isFollowing = result.rows.length > 0;
        }

        res.json({
            ...profile,
            author_type: userType,
            stats,
            isFollowing
        });
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Following
router.get('/profile/:id/following', async (req, res) => {
    try {
        const list = await socialService.getFollowing(req.params.id);
        res.json(list);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Followers
router.get('/profile/:id/followers', async (req, res) => {
    try {
        const list = await socialService.getFollowers(req.params.id);
        res.json(list);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Alternative routes with userType parameter
router.get('/followers/:userId/:userType', async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        const list = await socialService.getFollowers(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        handleRouteError(res, error);
    }
});

router.get('/following/:userId/:userType', async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        const list = await socialService.getFollowing(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Update Profile Info
router.post('/profile/update', async (req, res) => {
    try {
        const { userId, userType, bio, headline, location, first_name, last_name, name } = req.body;

        const updateData = {};
        if (bio !== undefined) updateData.bio = bio;
        if (headline !== undefined) updateData.headline = headline;
        if (location !== undefined) updateData.location = location;

        if (userType === 'student') {
            if (first_name) updateData.first_name = first_name;
            if (last_name) updateData.last_name = last_name;
        } else {
            if (name) updateData.name = name;
        }

        const data = await socialService.updateProfile(userId, userType, updateData);
        res.json(data);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// RÉ©cupÉ©rer les badges d'un utilisateur
router.get('/profile/:userId/achievements', async (req, res) => {
    try {
        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        const result = await pgPool.query(
            'SELECT * FROM student_achievements WHERE student_id = $1',
            [req.params.userId]
        );
        res.json(result.rows);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Trending Groups (Alias for Dashboard)
router.get('/groups/trending', async (req, res) => {
    try {
        const { studentService } = await import('../services/studentService.js');
        const trending = await studentService.getTrendingGroups(3);
        res.json(trending);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Course Recommendations
router.get('/recommendations/courses', async (req, res) => {
    try {
        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        const result = await pgPool.query(
            'SELECT * FROM courses WHERE is_published = true ORDER BY created_at DESC LIMIT 4'
        );
        res.json(result.rows);
    } catch (error) {
        handleRouteError(res, error);
    }
});

// Get Social Analytics
router.get('/analytics/:userId', async (req, res) => {
    try {
        const { period } = req.query; // 'day', 'week', 'month'
        const stats = await socialService.getSocialAnalytics(req.params.userId, period);
        res.json(stats);
    } catch (error) {
        handleRouteError(res, error);
    }
});

export default router;

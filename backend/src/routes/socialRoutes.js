import express from 'express';
import { socialService } from '../services/socialService.js';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Get Global Feed
router.get('/feed', async (req, res) => {
    try {
        const { userId, userType, groupId, profileUserId } = req.query;
        const posts = await socialService.getGlobalFeed(20, 0, userId, userType, groupId, profileUserId);
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Single Post (for Open Graph meta tags)
router.get('/posts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, userType } = req.query;
        
        // Récupérer le post avec toutes ses informations
        const { data: post, error } = await supabase
            .from('social_posts')
            .select(`
                *,
                author:students!social_posts_author_id_fkey(id, first_name, last_name, avatar_url),
                group:student_groups(id, name, avatar_url)
            `)
            .eq('id', id)
            .is('deleted_at', null) // Exclure les posts supprimés
            .single();

        if (error || !post) {
            return res.status(404).json({ error: 'Post non trouvé' });
        }

        // Ajouter les informations de like si userId est fourni
        if (userId) {
            const { data: like } = await supabase
                .from('social_likes')
                .select('id')
                .eq('post_id', id)
                .eq('user_id', userId)
                .eq('user_type', userType || 'student')
                .single();
            
            post.is_liked = !!like;
        }

        res.json(post);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Smart Matches
router.get('/matchmaking/:userId', async (req, res) => {
    try {
        const matches = await socialService.getMatches(req.params.userId);
        res.json(matches);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Trending Posts
router.get('/trending', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        const posts = await socialService.getTrendingFeed(10, 0, userId, userType);
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create Post
router.post('/posts', async (req, res) => {
    try {
        const { authorId, authorType, content, mediaType, mediaUrl, groupId, location } = req.body;
        const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId, location);
        res.status(201).json(post);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Repost
router.post('/posts/:id/repost', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        const repost = await socialService.repost(authorId, authorType, req.params.id, content);
        res.status(201).json(repost);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Like/Unlike
router.post('/posts/:id/like', async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const result = await socialService.toggleLike(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add Comment
router.post('/posts/:id/comments', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        const comment = await socialService.addComment(req.params.id, authorId, authorType, content);
        res.status(201).json(comment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Comments
router.get('/posts/:id/comments', async (req, res) => {
    try {
        const comments = await socialService.getComments(req.params.id);
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Increment View
router.post('/posts/:id/view', async (req, res) => {
    try {
        const { viewerId } = req.body; // Expect viewerId in body
        const result = await socialService.incrementView(req.params.id, viewerId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Follow/Unfollow
router.post('/follow', async (req, res) => {
    try {
        const { followerId, followerType, followingId, followingType } = req.body;
        const result = await socialService.toggleFollow(followerId, followerType, followingId, followingType);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Pin/Unpin Post
router.post('/posts/:id/pin', async (req, res) => {
    try {
        const { userId } = req.body;
        const result = await socialService.togglePin(req.params.id, userId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete Post
router.delete('/posts/:id', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        const result = await socialService.deletePost(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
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
            const { data } = await supabase
                .from('social_follows')
                .select('id')
                .match({ follower_id: viewerId, following_id: req.params.id })
                .maybeSingle();
            isFollowing = !!data;
        }

        res.json({
            ...profile,
            author_type: userType,
            stats,
            isFollowing
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Following
router.get('/profile/:id/following', async (req, res) => {
    try {
        const list = await socialService.getFollowing(req.params.id);
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Followers
router.get('/profile/:id/followers', async (req, res) => {
    try {
        const list = await socialService.getFollowers(req.params.id);
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Alternative routes with userType parameter
router.get('/followers/:userId/:userType', async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        const list = await socialService.getFollowers(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/following/:userId/:userType', async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        const list = await socialService.getFollowing(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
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
        res.status(500).json({ error: error.message });
    }
});

// RÉ©cupÉ©rer les badges d'un utilisateur
router.get('/profile/:userId/achievements', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('student_achievements')
            .select('*')
            .eq('student_id', req.params.userId);
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Trending Groups (Alias for Dashboard)
router.get('/groups/trending', async (req, res) => {
    try {
        const { studentService } = await import('../services/studentService.js');
        const trending = await studentService.getTrendingGroups(3);
        res.json(trending);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Course Recommendations
router.get('/recommendations/courses', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('courses')
            .select('*')
            .eq('is_published', true)
            .limit(4);
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Social Analytics
router.get('/analytics/:userId', async (req, res) => {
    try {
        const { period } = req.query; // 'day', 'week', 'month'
        const stats = await socialService.getSocialAnalytics(req.params.userId, period);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;

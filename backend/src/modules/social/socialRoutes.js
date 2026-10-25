import express from 'express';
import { socialService } from '../../services/socialService.js';
import { supabase } from '../../config/supabase.js';
import { protectMutations, assertSelf } from '../../platform/identity.js';
import { optionalAuth } from '../../middleware/auth.js';
import { findStudent } from '../../platform/memberIdentity.js';
import { assertPostAccess, createPrivacyContext, denied } from './privacy.js';

const router = express.Router();

// Toute opération de modification exige un token valide ; les lectures restent
// publiques. Sur les handlers ci-dessous, assertSelf() empêche en plus d'agir
// sous l'identité d'un autre compte (usurpation).
router.use(protectMutations);
router.use(optionalAuth);
router.use(async (req, res, next) => {
    try {
        // Viewer-specific content must derive its identity from authentication.
        req.query.userId = req.user?.userId || null;
        req.query.viewerId = req.user?.userId || null;
        if (!req.path.startsWith('/profile/')) req.query.userType = req.user?.role || 'student';
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            for (const field of ['authorId','userId','followerId','viewerId']) {
                if (req.body?.[field]) await assertSelf(req, req.body[field]);
            }
            for (const field of ['authorType','userType','followerType']) {
                if (req.body?.[field] && req.body[field] !== req.user.role) throw denied('Type de compte non autorisé.');
            }
        }
        const postPath = req.path.match(/^\/posts\/([^/]+)(?:\/(.*))?$/);
        if (postPath) await assertPostAccess(req.user?.userId, postPath[1], postPath[2] === 'comments' && req.method === 'POST' ? 'comments' : 'view');
        next();
    } catch (error) { res.status(error.status || 500).json({ error: error.status ? error.message : 'Service indisponible.' }); }
});

// Get Global Feed
router.get('/feed', async (req, res) => {
    try {
        const { userId, userType, groupId, profileUserId, mediaType, limit = 50, offset = 0 } = req.query;
        const posts = await socialService.getGlobalFeed(
            Number(limit), Number(offset),
            userId, userType, groupId, profileUserId, mediaType
        );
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

        // Récupérer le post de base
        const { data: post, error } = await supabase
            .from('social_posts')
            .select(`
                *,
                original_post: social_posts!original_post_id (
                    id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count
                )
            `)
            .eq('id', id)
            .is('deleted_at', null)
            .maybeSingle();

        if (error || !post) {
            return res.status(404).json({ error: 'Post non trouvé' });
        }

        const enriched = await socialService._enrichPosts([post], userId, userType);
        if (!enriched[0]) return res.status(404).json({ error: 'Publication introuvable.' });
        res.json(enriched[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Smart Matches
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
        const { authorId, authorType, content, mediaType, mediaUrl, groupId, location, filename, extra } = req.body;
        await assertSelf(req, authorId);
        if (!authorId || authorType !== req.user.role || typeof content !== 'string' || content.length > 5000 || (!content.trim() && !mediaUrl)) return res.status(400).json({ error: 'Publication invalide.' });
        if (!['text','image','video','reel','moment','album','document'].includes(mediaType)) return res.status(400).json({ error: 'Format invalide.' });
        const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId, location, filename, extra);
        res.status(201).json(post);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Patch Post (update media_url, used when finalizing album slide IDs)
router.patch('/posts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { mediaUrl, authorId } = req.body;
        await assertSelf(req, authorId);
        const updateData = {};
        if (mediaUrl !== undefined) updateData.media_url = mediaUrl;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'Aucun champ à mettre à jour.' });
        }

        // First verify the post exists (and is not soft-deleted)
        const { data: existing, error: fetchError } = await supabase
            .from('social_posts')
            .select('id, author_id, author_type')
            .eq('id', id)
            .is('deleted_at', null)
            .maybeSingle();

        if (fetchError) throw fetchError;
        if (!existing) return res.status(404).json({ error: 'Post non trouvé.' });
        await assertSelf(req, existing.author_id);
        if (existing.author_type !== req.user.role) return res.status(403).json({ error: 'Action non autorisée.' });

        const { data, error } = await supabase
            .from('social_posts')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Repost
router.post('/posts/:id/repost', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        await assertSelf(req, authorId);
        const repost = await socialService.repost(authorId, authorType, req.params.id, content);
        res.status(201).json(repost);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Like/Unlike
router.post('/posts/:id/like', async (req, res) => {
    try {
        const { userId, userType } = req.body;
        await assertSelf(req, userId);
        const result = await socialService.toggleLike(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Add Comment
router.post('/posts/:id/comments', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        await assertSelf(req, authorId);
        const comment = await socialService.addComment(req.params.id, authorId, authorType, content, req.body.parentId);
        res.status(201).json(comment);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Get Comments
router.get('/posts/:id/comments', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        const comments = await socialService.getComments(req.params.id, userId, userType);
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete Comment
router.delete('/posts/:postId/comments/:commentId', async (req, res) => {
    try {
        const { authorId, authorType } = req.body;
        await assertSelf(req, authorId);
        await socialService.deleteComment(req.params.postId, req.params.commentId, authorId, authorType);
        res.json({ success: true });
    } catch (error) {
        res.status(error.status || 403).json({ error: error.message });
    }
});

// Like/Unlike Comment
router.post('/posts/:postId/comments/:commentId/like', async (req, res) => {
    try {
        const { userId, userType } = req.body;
        await assertSelf(req, userId);
        const result = await socialService.toggleCommentLike(req.params.postId, req.params.commentId, userId, userType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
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
        await assertSelf(req, followerId);
        if (followingType === 'student') {
            const target = await findStudent(supabase, followingId, 'id,uid,settings');
            if (!target) return res.status(404).json({ error: 'Profil introuvable.' });
            const privacy = await createPrivacyContext(followerId);
            if (target.settings?.privacy?.visibility === 'private' && !await privacy.permits(target.id)) {
                const { data: existing, error: readError } = await supabase.from('member_follow_requests').select('id').eq('follower_id', followerId).eq('follower_type', followerType).eq('target_id', String(target.id)).maybeSingle();
                if (readError) throw readError;
                if (existing) {
                    const { error } = await supabase.from('member_follow_requests').delete().eq('id', existing.id);
                    if (error) throw error;
                    return res.json({ following: false, requested: false });
                }
                const { error } = await supabase.from('member_follow_requests').upsert({ follower_id: followerId, follower_type: followerType, target_id: String(target.id) }, { onConflict: 'follower_id,follower_type,target_id' });
                if (error) throw error;
                await socialService._createNotification(String(target.id), 'follow_request', 'Demande de suivi', 'Un membre souhaite vous suivre.', followerId, null, 'follow_request');
                return res.json({ following: false, requested: true });
            }
        }
        const result = await socialService.toggleFollow(followerId, followerType, followingId, followingType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Pin/Unpin Post
router.post('/posts/:id/pin', async (req, res) => {
    try {
        const { userId } = req.body;
        await assertSelf(req, userId);
        const result = await socialService.togglePin(req.params.id, userId);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Delete Post
router.delete('/posts/:id', async (req, res) => {
    try {
        const { userId, userType } = req.query;
        await assertSelf(req, userId);
        const result = await socialService.deletePost(req.params.id, userId, userType);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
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
        let followRequested = false;
        if (viewerId && viewerId !== req.params.id) {
            const { data } = await supabase
                .from('social_follows')
                .select('id')
                .match({ follower_id: viewerId, following_id: req.params.id })
                .maybeSingle();
            isFollowing = !!data;
            if (!isFollowing && userType === 'student') {
                const target = await findStudent(supabase, req.params.id, 'id');
                if (target) {
                    const { data: request, error } = await supabase.from('member_follow_requests').select('id').eq('follower_id', viewerId).eq('target_id', String(target.id)).maybeSingle();
                    if (error) throw error;
                    followRequested = !!request;
                }
            }
        }

        res.json({
            ...profile,
            author_type: userType,
            stats,
            isFollowing,
            followRequested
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
        const { userId, userType, bio, headline, location, first_name, last_name, name, email } = req.body;
        await assertSelf(req, userId);

        const updateData = {};
        if (bio !== undefined) updateData.bio = bio;
        if (headline !== undefined) updateData.headline = headline;
        if (location !== undefined) updateData.location = location;
        // Email changes require an independent verification workflow.
        if (email !== undefined) return res.status(400).json({ error: 'Contactez le support pour modifier votre adresse e-mail.' });

        if (userType === 'student') {
            if (first_name !== undefined) updateData.first_name = first_name;
            if (last_name !== undefined) updateData.last_name = last_name;
        } else {
            if (name !== undefined) updateData.name = name;
        }

        const data = await socialService.updateProfile(userId, userType, updateData);
        res.json(data);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});
// Get Trending Groups (Alias for Dashboard)
router.get('/groups/trending', async (req, res) => {
    try {
        const { studentService } = await import('../../services/studentService.js');
        const trending = await studentService.getTrendingGroups(3);
        res.json(trending);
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

// ============================================================
// ── COLLAB POSTS (featuring) ──────────────────────────────
// ============================================================

/**
 * Helper interne : récupère le profil d'un étudiant (nom + avatar)
 */
async function _getStudentProfile(id) {
    const { data } = await supabase
        .from('students')
        .select('id, first_name, last_name, avatar_url')
        .eq('id', id)
        .maybeSingle();
    return data || null;
}

/**
 * Helper interne : parse le media_url JSON d'un post collab
 */
function _parseCollabData(post) {
    if (post.media_type !== 'collab') return null;
    try {
        return typeof post.media_url === 'string'
            ? JSON.parse(post.media_url)
            : post.media_url;
    } catch {
        return null;
    }
}

/**
 * Helper interne : vérifie si tous les collaborateurs ont accepté et publie le post
 */
async function _checkAndPublish(postId, collabData) {
    const allAccepted = collabData.collaborators.every(c => c.status === 'accepted');
    if (!allAccepted) return false;

    const updated = { ...collabData, published: true };
    await supabase
        .from('social_posts')
        .update({ media_url: JSON.stringify(updated) })
        .eq('id', postId);
    return true;
}

/**
 * POST /social/collab
 * Créer un post collab (en attente de validation des collaborateurs)
 *
 * Body: {
 *   authorId, authorType, content,
 *   mediaUrl?, mediaType?,
 *   collaborators: [{ id, type, role }]  // role: 'invité' | 'coauteur'
 * }
 */
router.post('/collab', async (req, res) => {
    try {
        const { authorId, authorType, content, mediaUrl, mediaType, collaborators } = req.body;
        await assertSelf(req, authorId);

        if (!authorId || !Array.isArray(collaborators) || collaborators.length === 0) {
            return res.status(400).json({ error: 'authorId et collaborators sont requis.' });
        }
        if (collaborators.length > 5) {
            return res.status(400).json({ error: 'Maximum 5 collaborateurs par post collab.' });
        }
        const privacy = await createPrivacyContext(req.user.userId);
        for (const collaborator of collaborators) {
            if (!await privacy.permits(collaborator.id, 'collaborations')) throw denied('Ce compte refuse les collaborations.');
        }

        // Enrichir les collaborateurs avec leur profil
        const enrichedCollabs = await Promise.all(collaborators.map(async (c) => {
            const profile = await _getStudentProfile(c.id);
            return {
                id:     c.id,
                type:   c.type || 'student',
                role:   c.role === 'coauteur' ? 'coauteur' : 'invité',
                status: 'pending',
                name:   profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Utilisateur',
                avatar: profile?.avatar_url || null,
            };
        }));

        // Profil de l'émetteur
        const emitterProfile = await _getStudentProfile(authorId);

        const collabPayload = {
            published:     false,
            mediaUrl:      mediaUrl  || null,
            mediaType:     mediaType || 'text',
            emitter: {
                id:     authorId,
                type:   authorType,
                name:   emitterProfile ? `${emitterProfile.first_name || ''} ${emitterProfile.last_name || ''}`.trim() : 'Utilisateur',
                avatar: emitterProfile?.avatar_url || null,
            },
            collaborators: enrichedCollabs,
        };

        // Insérer le post en état "pending" (non publié)
        const { data: post, error } = await supabase
            .from('social_posts')
            .insert({
                author_id:   authorId,
                author_type: authorType,
                content:     content || '',
                media_type:  'collab',
                media_url:   JSON.stringify(collabPayload),
            })
            .select()
            .single();

        if (error) throw error;

        // Envoyer une notification à chaque collaborateur invité
        for (const collab of enrichedCollabs) {
            const roleLabel = collab.role === 'coauteur' ? 'co-auteur' : 'invité';
            await socialService._createNotification(
                collab.id,
                'collab_invite',
                `Invitation à un post en commun`,
                `${collabPayload.emitter.name} vous invite en tant que ${roleLabel} sur un post.`,
                authorId,
                post.id,
                'collab_post'
            );
        }

        res.status(201).json({ ...post, collabData: collabPayload });
    } catch (error) {
        console.error('Collab create error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /social/posts/:id/collab/respond
 * Accepter ou refuser une invitation collab
 *
 * Body: { userId, userType, response: 'accepted' | 'refused' }
 */
router.post('/posts/:id/collab/respond', async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, userType, response } = req.body;

        if (!['accepted', 'refused'].includes(response)) {
            return res.status(400).json({ error: "response doit être 'accepted' ou 'refused'." });
        }

        // Charger le post
        const { data: post, error: fetchErr } = await supabase
            .from('social_posts')
            .select('*')
            .eq('id', id)
            .is('deleted_at', null)
            .single();

        if (fetchErr || !post) return res.status(404).json({ error: 'Post introuvable.' });

        const collabData = _parseCollabData(post);
        if (!collabData) return res.status(400).json({ error: 'Ce post n\'est pas un post collab.' });
        if (collabData.published) return res.status(400).json({ error: 'Ce post est déjà publié.' });

        // Trouver le collaborateur
        const collabIndex = collabData.collaborators.findIndex(c => c.id === userId);
        if (collabIndex === -1) return res.status(403).json({ error: 'Vous n\'êtes pas invité sur ce post.' });
        if (collabData.collaborators[collabIndex].status !== 'pending') {
            return res.status(400).json({ error: 'Vous avez déjà répondu à cette invitation.' });
        }

        // Mettre à jour le statut
        collabData.collaborators[collabIndex].status = response;

        // Sauvegarder
        await supabase
            .from('social_posts')
            .update({ media_url: JSON.stringify(collabData) })
            .eq('id', id);

        let published = false;

        if (response === 'accepted') {
            // Vérifier si tout le monde a accepté → publier
            published = await _checkAndPublish(id, collabData);

            if (published) {
                // Notifier l'émetteur : post publié
                await socialService._createNotification(
                    post.author_id,
                    'collab_published',
                    'Votre post collab est publié !',
                    `Tous les collaborateurs ont accepté. Votre post est maintenant visible.`,
                    userId,
                    id,
                    'collab_post'
                );
            } else {
                // Notifier l'émetteur : quelqu'un a accepté
                const responder = collabData.collaborators[collabIndex];
                await socialService._createNotification(
                    post.author_id,
                    'collab_accepted',
                    'Invitation acceptée',
                    `${responder.name} a accepté votre invitation sur le post collab.`,
                    userId,
                    id,
                    'collab_post'
                );
            }
        } else {
            // Refus — notifier l'émetteur
            const responder = collabData.collaborators[collabIndex];
            await socialService._createNotification(
                post.author_id,
                'collab_refused',
                'Invitation refusée',
                `${responder.name} a refusé votre invitation sur le post collab.`,
                userId,
                id,
                'collab_post'
            );
        }

        res.json({ success: true, response, published, collabData });
    } catch (error) {
        console.error('Collab respond error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * PUT /social/posts/:id/collab/edit
 * Modifier le contenu d'un post collab (coauteurs uniquement, avant publication)
 *
 * Body: { userId, content?, mediaUrl?, mediaType? }
 */
router.put('/posts/:id/collab/edit', async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, content, mediaUrl, mediaType } = req.body;

        const { data: post, error: fetchErr } = await supabase
            .from('social_posts')
            .select('*')
            .eq('id', id)
            .is('deleted_at', null)
            .single();

        if (fetchErr || !post) return res.status(404).json({ error: 'Post introuvable.' });

        const collabData = _parseCollabData(post);
        if (!collabData) return res.status(400).json({ error: 'Ce post n\'est pas un post collab.' });
        if (collabData.published) return res.status(400).json({ error: 'Impossible de modifier un post déjà publié.' });

        // Vérifier que l'utilisateur est coauteur ou l'émetteur
        const isEmitter = post.author_id === userId;
        const collab = collabData.collaborators.find(c => c.id === userId);
        const isCoauteur = collab?.role === 'coauteur';

        if (!isEmitter && !isCoauteur) {
            return res.status(403).json({ error: 'Seuls les co-auteurs peuvent modifier ce post.' });
        }

        // Appliquer les modifications
        const updates = {};
        if (content !== undefined) updates.content = content;
        if (mediaUrl !== undefined) {
            collabData.mediaUrl  = mediaUrl;
            collabData.mediaType = mediaType || collabData.mediaType;
            updates.media_url = JSON.stringify(collabData);
        }

        if (Object.keys(updates).length > 0) {
            await supabase
                .from('social_posts')
                .update(updates)
                .eq('id', id);
        }

        res.json({ success: true, message: 'Post collab mis à jour.' });
    } catch (error) {
        console.error('Collab edit error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * DELETE /social/posts/:id/collab/remove-collaborator
 * Retirer un collaborateur (émetteur uniquement) — utile après un refus
 *
 * Body: { authorId, collaboratorId }
 */
router.delete('/posts/:id/collab/remove-collaborator', async (req, res) => {
    try {
        const { id } = req.params;
        const { authorId, collaboratorId } = req.body;

        const { data: post, error: fetchErr } = await supabase
            .from('social_posts')
            .select('*')
            .eq('id', id)
            .is('deleted_at', null)
            .single();

        if (fetchErr || !post) return res.status(404).json({ error: 'Post introuvable.' });
        if (post.author_id !== authorId) return res.status(403).json({ error: 'Seul l\'émetteur peut gérer les collaborateurs.' });

        const collabData = _parseCollabData(post);
        if (!collabData) return res.status(400).json({ error: 'Ce post n\'est pas un post collab.' });
        if (collabData.published) return res.status(400).json({ error: 'Post déjà publié.' });

        // Retirer le collaborateur
        collabData.collaborators = collabData.collaborators.filter(c => c.id !== collaboratorId);

        // Si plus personne en attente → vérifier si on peut publier
        await supabase
            .from('social_posts')
            .update({ media_url: JSON.stringify(collabData) })
            .eq('id', id);

        const published = await _checkAndPublish(id, collabData);

        res.json({ success: true, published, collabData });
    } catch (error) {
        console.error('Collab remove-collaborator error:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /social/collab/pending?userId=xxx
 * Récupérer les invitations collab en attente pour un utilisateur
 */
router.get('/collab/pending', async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId requis.' });

        // Récupérer tous les posts collab non publiés
        const { data: posts, error } = await supabase
            .from('social_posts')
            .select('*')
            .eq('media_type', 'collab')
            .is('deleted_at', null)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Filtrer ceux où l'utilisateur est invité et en attente
        const pending = (posts || []).filter(post => {
            const cd = _parseCollabData(post);
            if (!cd || cd.published) return false;
            const collab = cd.collaborators.find(c => c.id === userId && c.status === 'pending');
            return !!collab;
        }).map(post => {
            const cd = _parseCollabData(post);
            const myRole = cd.collaborators.find(c => c.id === userId);
            return { ...post, collabData: cd, myRole: myRole?.role };
        });

        res.json(pending);
    } catch (error) {
        console.error('Collab pending error:', error);
        res.status(500).json({ error: error.message });
    }
});

// ── Reels feed — uniquement les posts de type 'reel' ──────────────────────
router.get('/reels', async (req, res) => {
    try {
        const { userId, userType, limit = 20, offset = 0 } = req.query;

        let query = supabase
            .from('social_posts')
            .select('*')
            .eq('media_type', 'reel')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(Number(offset), Number(offset) + Number(limit) - 1);

        const { data: rawReels, error } = await query;
        if (error) throw error;

        const reels = rawReels || [];

        // Mélange aléatoire pour varier à chaque chargement
        for (let i = reels.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [reels[i], reels[j]] = [reels[j], reels[i]];
        }

        const enriched = await socialService._enrichPosts(reels, userId, userType, { skipGroupFilter: true });
        res.json(enriched);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;

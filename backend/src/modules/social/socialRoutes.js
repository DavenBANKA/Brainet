import { publish } from '../../platform/realtime.js';
import express from 'express';
import { socialService } from '../../services/socialService.js';
import { supabase } from '../../config/supabase.js';
import { protectMutations, assertSelf, resolveCallerIds, byStudentKey } from '../../platform/identity.js';
import { assertAudience, assertNotBlocked } from '../member/policy.js';
import { optionalAuth, authenticateToken } from '../../middleware/auth.js';
import { countAnnouncement, liveAnnouncements } from '../admin/workspaces.js';
import { versionsPosts, revisionCourante } from '../ntn/ntnRoutes.js';
import { decorerMedias } from '../ntn/medias.js';
import { formeFil } from '../ntn/ntn.js';
import { avecDictionnaire } from '../ntn/dictionnaire.js';
import { surveillerTexte } from '../ntn/moderation.js';

const router = express.Router();

// Toute opération de modification exige un token valide ; les lectures restent
// publiques. Sur les handlers ci-dessous, assertSelf() empêche en plus d'agir
// sous l'identité d'un autre compte (usurpation).
router.use(protectMutations);

// Get Global Feed
router.get('/feed', async (req, res) => {
    try {
        const { userId, userType, groupId, profileUserId, mediaType, scope, limit = 50, offset = 0 } = req.query;
        const posts = await socialService.getGlobalFeed(
            Number(limit), Number(offset),
            userId, userType, groupId, profileUserId, mediaType, scope
        );
        if (req.query.forme === 'ntn' && Array.isArray(posts)) {
            // NTN-Sync : l'ordre et l'état vivant seulement ; le client demande les noyaux qu'il n'a pas.
            const ids = posts.map((p) => String(p.id));
            const [versions, rev] = await Promise.all([versionsPosts(ids), revisionCourante()]);
            avecDictionnaire(req, res, () => {});
            return res.json(formeFil(posts, versions, rev));
        }
        await decorerMedias(Array.isArray(posts) ? posts : []);
        res.json(posts);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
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

        const enriched = await socialService._enrichPosts([post], userId, userType, { skipGroupFilter: true, profileView: true });
        // Retiré par les règles de confidentialité (compte privé, blocage, masquage…).
        if (!enriched.length) return res.status(404).json({ error: 'Post non trouvé' });
        res.json(enriched[0]);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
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
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Create Post
router.post('/posts', async (req, res) => {
    try {
        const { authorId, authorType, content, mediaType, mediaUrl, groupId, location, filename, coverUrl } = req.body;
        let { extra } = req.body;
        await assertSelf(req, authorId);
        // Collaborateurs identifiés (5 max), selon leurs réglages de confidentialité.
        let collabIds = [];
        try {
            const x = typeof extra === 'string' ? JSON.parse(extra || '{}') : (extra || {});
            collabIds = [...new Set((Array.isArray(x.collaborators) ? x.collaborators : []).map((c) => String(typeof c === 'string' ? c : c?.id || '')).filter((id) => id && id !== String(authorId)))].slice(0, 5);
            for (const id of collabIds) await assertAudience(id, authorId, 'collab', 'Un des membres identifiés n’accepte pas les collaborations de votre part.');
            if (Array.isArray(x.collaborators)) extra = { ...x, collaborators: collabIds };
        } catch (e) {
            if (e.status) throw e;
        }
        const post = await socialService.createPost(authorId, authorType, content, mediaType, mediaUrl, groupId, location, filename, extra);
        if (post?.id && collabIds.length) {
            const auteur = await _getStudentProfile(authorId).catch(() => null);
            const nom = auteur ? `${auteur.first_name || ''} ${auteur.last_name || ''}`.trim() : 'Un membre';
            for (const id of collabIds) {
                socialService._createNotification(id, 'collab_tag', 'Collaboration', `${nom} vous a ajouté comme collaborateur d’une publication.`, authorId, post.id, 'post').catch(() => undefined);
            }
        }
        // Couverture choisie pour une vidéo ou un Reel (image envoyée à part).
        if (post?.id && typeof coverUrl === 'string' && coverUrl.trim()) {
            const { error } = await supabase.from('social_posts').update({ cover_url: coverUrl.trim().slice(0, 1000) }).eq('id', post.id);
            if (!error) post.cover_url = coverUrl.trim();
        }
        // NTN : repérage des campagnes copiées-collées (MinHash), sans retarder la réponse.
        if (post?.id) surveillerTexte(post).catch(() => {});
        res.status(201).json(post);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Patch Post (update media_url, used when finalizing album slide IDs)
router.patch('/posts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { mediaUrl, content, location, authorId } = req.body;
        await assertSelf(req, authorId);
        const updateData = {};
        if (mediaUrl !== undefined) updateData.media_url = mediaUrl;
        if (content !== undefined) updateData.content = String(content).trim().slice(0, 10000);
        if (location !== undefined) updateData.location = location ? String(location).trim().slice(0, 180) : null;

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

// Signaler un contenu public et l'envoyer dans la file de modération admin.
router.post('/posts/:id/report', async (req, res) => {
    try {
        const { reporterId, reason, description } = req.body;
        await assertSelf(req, reporterId);
        const { data: post, error: postError } = await supabase
            .from('social_posts')
            .select('id, media_type, content, author_id, created_at')
            .eq('id', req.params.id)
            .is('deleted_at', null)
            .maybeSingle();
        if (postError) throw postError;
        if (!post) return res.status(404).json({ error: 'Publication introuvable.' });
        const targetType = ['reel', 'moment', 'combined'].includes(post.media_type) ? post.media_type : 'post';
        const { data: existing } = await supabase.from('moderation_reports')
            .select('*')
            .eq('reporter_id', reporterId)
            .eq('target_type', targetType)
            .eq('target_id', post.id)
            .in('status', ['pending', 'reviewing', 'decision_pending'])
            .maybeSingle();
        if (existing) return res.json(existing);
        const { data, error } = await supabase.from('moderation_reports').insert({
            reporter_id: reporterId,
            target_type: targetType,
            target_id: post.id,
            reason: String(reason || 'Autre motif').trim().slice(0, 240),
            description: description ? String(description).trim().slice(0, 2000) : null,
            metadata: { authorId: post.author_id, createdAt: post.created_at, excerpt: String(post.content || '').slice(0, 500) }
        }).select().single();
        if (error) throw error;
        publish({ type: 'admin:report', audience: 'admins', data: { id: data.id, target_type: data.target_type, reason: data.reason } });
        res.status(201).json(data);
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

// Annonces officielles de Yann affichées dans le fil.
router.get('/official', optionalAuth, async (req, res) => {
    try { res.json(await liveAnnouncements(String(req.query.placement || 'feed'))); }
    catch { res.json([]); }
});
router.post('/official/:id/event', optionalAuth, async (req, res) => {
    await countAnnouncement(req.params.id, req.body?.type === 'click' ? 'clicks' : 'impressions').catch(() => null);
    res.json({ ok: true });
});

// Add Comment
router.post('/posts/:id/comments', async (req, res) => {
    try {
        const { authorId, authorType, content } = req.body;
        await assertSelf(req, authorId);
        // « Qui peut commenter vos publications » et blocages de l'auteur du post.
        if ((authorType || 'student') === 'student') {
            const { data: target } = await supabase.from('social_posts').select('author_id, author_type').eq('id', req.params.id).maybeSingle();
            if (target && (target.author_type || 'student') === 'student') {
                await assertNotBlocked(authorId, target.author_id, 'Vous ne pouvez pas commenter cette publication.');
                await assertAudience(target.author_id, authorId, 'comment', 'L’auteur limite les commentaires sur ses publications.');
            }
        }
        const comment = await socialService.addComment(req.params.id, authorId, authorType, content);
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
        res.status(error.status || 500).json({ error: error.message });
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
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Follow/Unfollow
router.post('/follow', async (req, res) => {
    try {
        const { followerId, followerType, followingId, followingType } = req.body;
        await assertSelf(req, followerId);
        // On ne peut pas se suivre soi-même (quelle que soit la clé utilisée : uuid ou uid Firebase).
        const mine = await resolveCallerIds(req);
        if (mine.has(String(followingId))) return res.status(400).json({ error: 'Vous ne pouvez pas vous suivre vous-même.' });
        if ((followingType || 'student') === 'student') {
            const { data: target } = await byStudentKey(supabase.from('students').select('id, uid'), followingId).maybeSingle();
            if (target && (mine.has(String(target.id)) || (target.uid && mine.has(String(target.uid))))) {
                return res.status(400).json({ error: 'Vous ne pouvez pas vous suivre vous-même.' });
            }
        }
        const result = await socialService.toggleFollow(followerId, followerType, followingId, followingType);
        publish({ type: 'follow:changed', to: [String(req.body.followerId), String(req.body.followingId)], data: { followerId: req.body.followerId, followingId: req.body.followingId } });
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
// Identifications d'un profil (mentions @pseudo et collaborations publiées).
router.get('/profile/:id/tagged', async (req, res) => {
    try {
        const { viewerId, viewerType, limit, offset } = req.query;
        res.json(await socialService.getTaggedPosts(req.params.id, viewerId, viewerType || 'student', limit, offset));
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

router.get('/profile/:id', async (req, res) => {
    try {
        let { userType, viewerId } = req.query;
        let profile = null;

        if (userType) {
            profile = await socialService._fetchAuthorProfile(req.params.id, userType);
        } else {
            // Auto-detect
            profile = await socialService._fetchAuthorProfile(req.params.id, 'student');
            if (profile.name === 'Utilisateur Yann') {
                const orgProfile = await socialService._fetchAuthorProfile(req.params.id, 'organization');
                if (orgProfile.name !== 'Utilisateur Yann') {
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

        // Abonnement et « c'est moi » vérifiés sur toutes les clés (uuid et uid).
        let isFollowing = false, isSelf = false;
        if (viewerId) {
            const [vKeys, tKeys] = await Promise.all([
                socialService._resolveIdentityKeys(viewerId, null),
                socialService._resolveIdentityKeys(req.params.id, null),
            ]);
            const v = vKeys.length ? vKeys.map(String) : [String(viewerId)];
            const t = tKeys.length ? tKeys.map(String) : [String(req.params.id)];
            isSelf = v.some((k) => t.includes(k));
            if (!isSelf) {
                const { data } = await supabase.from('social_follows').select('id').in('follower_id', v).in('following_id', t).limit(1);
                isFollowing = !!data?.length;
            }
        }

        res.json({
            ...profile,
            author_type: userType,
            stats,
            isFollowing,
            isSelf
        });
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Get Following
router.get('/profile/:id/following', optionalAuth, async (req, res) => {
    try {
        await assertAudience(req.params.id, req.user?.userId || null, 'see_connections', 'Ce membre a choisi de ne pas afficher cette liste.');
        const list = await socialService.getFollowing(req.params.id);
        res.json(list);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message, ...(error.code && { code: error.code }) });
    }
});

// Get Followers
router.get('/profile/:id/followers', optionalAuth, async (req, res) => {
    try {
        await assertAudience(req.params.id, req.user?.userId || null, 'see_connections', 'Ce membre a choisi de ne pas afficher cette liste.');
        const list = await socialService.getFollowers(req.params.id);
        res.json(list);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message, ...(error.code && { code: error.code }) });
    }
});

// Alternative routes with userType parameter
router.get('/followers/:userId/:userType', optionalAuth, async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        if (req.params.userType === 'student') await assertAudience(req.params.userId, req.user?.userId || null, 'see_connections', 'Ce membre a choisi de ne pas afficher cette liste.');
        const list = await socialService.getFollowers(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message, ...(error.code && { code: error.code }) });
    }
});

router.get('/following/:userId/:userType', optionalAuth, async (req, res) => {
    try {
        const viewerId = req.query.viewerId || null;
        if (req.params.userType === 'student') await assertAudience(req.params.userId, req.user?.userId || null, 'see_connections', 'Ce membre a choisi de ne pas afficher cette liste.');
        const list = await socialService.getFollowing(req.params.userId, viewerId);
        res.json(list);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message, ...(error.code && { code: error.code }) });
    }
});

// Update Profile Info
router.post('/profile/update', async (req, res) => {
    try {
        const { userId, userType, bio, headline, location, first_name, last_name, name, email, avatar_url } = req.body;
        await assertSelf(req, userId);

        const updateData = {};
        if (bio !== undefined) updateData.bio = bio;
        if (headline !== undefined) updateData.headline = headline;
        if (location !== undefined) updateData.location = location;
        if (email !== undefined) updateData.email = email;
        if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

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
        res.status(error.status || 500).json({ error: error.message });
    }
});
// Get Social Analytics
router.get('/analytics/:userId', authenticateToken, async (req, res) => {
    try {
        await assertSelf(req, req.params.userId);
        const { period } = req.query; // 'day', 'week', 'month'
        const stats = await socialService.getSocialAnalytics(req.params.userId, period);
        res.json(stats);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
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

        if (!authorId || !Array.isArray(collaborators) || collaborators.length === 0) {
            return res.status(400).json({ error: 'authorId et collaborators sont requis.' });
        }
        if (collaborators.length > 5) {
            return res.status(400).json({ error: 'Maximum 5 collaborateurs par post collab.' });
        }

        // Enrichir les collaborateurs avec leur profil
        await assertSelf(req, authorId);
        for (const c of collaborators) {
            if ((c.type || 'student') === 'student') await assertAudience(c.id, authorId, 'collab', 'Un des membres invités n’accepte pas les collaborations de votre part.');
        }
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
        res.status(error.status || 500).json({ error: error.message, ...(error.code && { code: error.code }) });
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
        await assertSelf(req, userId);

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
        res.status(error.status || 500).json({ error: error.message });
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
        await assertSelf(req, userId);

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
        res.status(error.status || 500).json({ error: error.message });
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
        await assertSelf(req, authorId);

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
        res.status(error.status || 500).json({ error: error.message });
    }
});

/**
 * GET /social/collab/pending?userId=xxx
 * Récupérer les invitations collab en attente pour un utilisateur
 */
router.get('/collab/pending', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId requis.' });
        await assertSelf(req, userId);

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
        res.status(error.status || 500).json({ error: error.message });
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
        res.status(error.status || 500).json({ error: error.message });
    }
});

export default router;

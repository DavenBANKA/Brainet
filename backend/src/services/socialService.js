import { supabase } from '../config/supabase.js';
import { gamificationService } from './gamificationService.js';
import { studentService } from './studentService.js';
import { notifyStudentPush } from './pushNotificationService.js';

export const socialService = {
    // === READ ===

    // Récupérer le fil d'actualité (global, groupe, ou profil spécifique)
    async getGlobalFeed(limit = 20, offset = 0, viewerId = null, viewerType = 'student', groupId = null, profileUserId = null) {
        // Safeguard for frontend passing literal "undefined" or "null" strings
        if (viewerId === 'undefined' || viewerId === 'null') viewerId = null;
        if (profileUserId === 'undefined' || profileUserId === 'null' || profileUserId === '') profileUserId = null;
        if (groupId === 'undefined' || groupId === 'null' || groupId === '') groupId = null;

        try {
            // Pour le feed global (sans groupe ni profil), on implémente un "Smart Shuffle"
            // pour varier les posts à chaque ouverture tout en gardant les nouveautés
            const isGlobalDiscovery = !profileUserId && !groupId && Number(offset) === 0;
            
            // Pool plus large (100 posts) pour garantir une grande variété au mélange
            const fetchLimit = isGlobalDiscovery ? 100 : limit;

            // Requête de base
            let query = supabase
                .from('social_posts')
                .select(`
                    *,
                    views_count,
                    likes_count,
                    comments_count,
                    original_post: social_posts!original_post_id (
                        id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count
                    )
                `)
                .is('deleted_at', null)
                .order('created_at', { ascending: false })
                .range(offset, offset + fetchLimit - 1);

            // ... (logique de filtrage inchangée) ...
            if (profileUserId && profileUserId !== 'null') {
                const keys = await this._resolveIdentityKeys(profileUserId, null);
                if (keys.length > 1) {
                    query = query.in('author_id', keys);
                } else {
                    query = query.eq('author_id', keys[0] ?? profileUserId);
                }
            } else if (groupId && groupId !== 'null') {
                const { data: grp } = await supabase
                    .from('organization_groups')
                    .select('type')
                    .eq('id', groupId)
                    .maybeSingle();
                if (grp?.type === 'closed') {
                    if (!viewerId) return [];
                    const ok = await studentService.isUserMemberOfGroup(viewerId, groupId);
                    if (!ok) return [];
                }
                query = query.eq('group_id', groupId);
            } else {
                query = query.is('group_id', null);
            }

            let { data: posts, error } = await query;

            if (error) {
                // ... (traitement erreur inchangé)
                if (error.code === '22P02' || error.code === '42804') return [];
                throw error;
            }

            // === SMART SHUFFLE AGRESSIF ===
            if (isGlobalDiscovery && posts && posts.length > 2) {
                // 1. On garde seulement les 2 posts les plus récents en haut (les vraies nouveautés)
                const veryRecent = posts.slice(0, 2);
                // 2. On mélange TOUT le reste du pool (jusqu'à 98 posts restants)
                const others = posts.slice(2);
                
                // Mélange aléatoire
                for (let i = others.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [others[i], others[j]] = [others[j], others[i]];
                }
                
                // 3. On prend les 20 premiers (2 récents + 18 aléatoires)
                posts = [...veryRecent, ...others].slice(0, limit);
            }

            return this._enrichPosts(posts, viewerId, viewerType, { feedGroupId: groupId || null });
        } catch (err) {
            console.error("Internal socialService error:", err);
            return [];
        }
    },

    // RÉ©cupÉ©rer les matches intelligents (Mentors / Pairs)
    async getMatches(userId, limit = 3) {
        try {
            const { data: matches, error } = await supabase.rpc('get_smart_matches', {
                learner_uuid: userId,
                limit_val: limit
            });

            if (error) {
                if (error.code === 'PGRST202') {
                    // La fonction SQL n'existe pas encore, on renvoie une liste vide silencieusement
                    return [];
                }
                throw error;
            }
            if (!matches) return [];

            const enriched = await Promise.all(matches.map(async (m) => {
                const profile = await this._fetchAuthorProfile(m.mentor_id, 'student');
                return { ...m, profile };
            }));

            return enriched;
        } catch (err) {
            console.error("Matchmaking failed:", err);
            return [];
        }
    },

    // RÉ©cupÉ©rer les posts "Trending" (Virole / TikTok style)
    async getTrendingFeed(limit = 10, offset = 0, viewerId = null, viewerType = 'student') {
        try {
            const { data: posts, error } = await supabase.rpc('get_trending_posts', {
                limit_val: limit,
                offset_val: offset
            });

            if (error) throw error;
            return this._enrichPosts(posts || [], viewerId, viewerType);
        } catch (err) {
            console.error("Trending Feed failed:", err);
            // Fallback to recent if RPC fails
            return this.getGlobalFeed(limit, offset, viewerId, viewerType);
        }
    },

    async _enrichPosts(posts, viewerId, viewerType, enrichOptions = {}) {
        const { feedGroupId = null } = enrichOptions;

        // 1. Fetch all likes and favorites for this viewer in one batch
        let likedPostIds = new Set();
        let bookmarkedPostIds = new Set();
        let userGroupIds = new Set();
        
        if (viewerId) {
            try {
                const [likesRes, favsRes, pkRes] = await Promise.all([
                    supabase.from('social_likes').select('post_id').match({ user_id: viewerId, user_type: viewerType }),
                    supabase.from('user_favorites').select('item_id').match({ user_id: viewerId, user_type: viewerType, item_type: 'post' }),
                    supabase.from('students').select('id').eq('uid', viewerId).maybeSingle()
                ]);

                if (likesRes.error) console.error("[SocialService] Likes Fetch Error:", likesRes.error);
                if (likesRes.data) {
                    likesRes.data.forEach(like => {
                        likedPostIds.add(like.post_id);
                    });
                }
                if (favsRes.data) {
                    favsRes.data.forEach(fav => bookmarkedPostIds.add(fav.item_id));
                }
                const studentPk = pkRes?.data?.id;
                if (studentPk) {
                    const { data: memberships } = await supabase
                        .from('student_groups')
                        .select('group_id')
                        .eq('student_id', studentPk);
                    (memberships || []).forEach((m) => userGroupIds.add(m.group_id));
                }
            } catch (e) {
                console.warn("[SocialService] Enrichment error:", e);
            }
        }

        // 2. Filtrer les posts de groupe : le fil d’un groupe précis (feedGroupId) est déjà restreint côté requête pour les groupes « closed »
        const filteredPosts = posts.filter(post => {
            if (post.group_id) {
                if (feedGroupId && String(post.group_id) === String(feedGroupId)) {
                    return true;
                }
                return userGroupIds.has(post.group_id);
            }
            return true;
        });

        // 3. Enrich each post
        const enrichedPosts = await Promise.all(filteredPosts.map(async (post) => {
            const author = await this._fetchAuthorProfile(post.author_id, post.author_type);

            let originalAuthor = null;
            let originalGroup = null;

            // FIX: Manual fetch fallback if embed failed or is empty/broken but ID exists
            if ((!post.original_post || !post.original_post.id) && post.original_post_id) {
                try {
                    const { data: manualOg } = await supabase
                        .from('social_posts')
                        .select('id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count')
                        .eq('id', post.original_post_id)
                        .single();
                    if (manualOg) post.original_post = manualOg;
                } catch (e) { }
            }

            if (post.original_post && post.original_post.id) {
                originalAuthor = await this._fetchAuthorProfile(post.original_post.author_id, post.original_post.author_type);

                // Fetch group info for original post
                if (post.original_post.group_id) {
                    try {
                        const { data: ogGroup } = await supabase
                            .from('organization_groups')
                            .select('id, name, avatar_url')
                            .eq('id', post.original_post.group_id)
                            .maybeSingle();
                        originalGroup = ogGroup;
                    } catch (e) { }
                }
            } else {
                post.original_post = null;
            }

            // Tentative de récupérer le nom du groupe pour l'affichage (badge)
            let groupInfo = null;
            if (post.group_id) {
                try {
                    const { data: group } = await supabase
                        .from('organization_groups')
                        .select('id, name, avatar_url')
                        .eq('id', post.group_id)
                        .maybeSingle();
                    groupInfo = group;
                } catch (e) {
                    // Ignore group lookup error
                }
            }

            // VÉ©rifier si on suit l'auteur
            let isFollowing = false;
            if (viewerId && viewerId !== post.author_id) {
                const { data: followRows } = await supabase
                    .from('social_follows')
                    .select('id')
                    .eq('follower_id', viewerId)
                    .eq('following_id', post.author_id)
                    .limit(1);
                isFollowing = (followRows?.length || 0) > 0;
            }

            return {
                ...post,
                author,
                group: groupInfo,
                group_name: groupInfo?.name,
                original_post: post.original_post ? {
                    ...post.original_post,
                    author: originalAuthor,
                    group: originalGroup
                } : null,
                is_liked: likedPostIds.has(post.id),
                is_bookmarked: bookmarkedPostIds.has(post.id),
                is_following: isFollowing
            };
        }));

        return enrichedPosts;
    },

    // Helper pour récupérer l'auteur
    async _fetchAuthorProfile(id, type) {
        if (!id) return { name: 'Utilisateur Brainet', displayName: 'Utilisateur Brainet' };

        const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

        const tryTable = async (tbl, isOrgField) => {
            try {
                let query = supabase.from(tbl).select('*');
                
                if (isOrgField) {
                    if (!isUuid(id)) return null; // Les orgs ont toujours des UUIDs
                    query = query.eq('id', id);
                } else {
                    // Pour les étudiants, on cherche par ID (si UUID) ou par UID
                    if (isUuid(id)) {
                        query = query.or(`id.eq.${id},uid.eq.${id}`);
                    } else {
                        query = query.eq('uid', id);
                    }
                }

                const { data } = await query.maybeSingle();

                if (data) {
                    const fullName = isOrgField ? data.name : (data.first_name ? `${data.first_name} ${data.last_name || ''}`.trim() : data.name);
                    return {
                        ...data,
                        name: fullName || 'Utilisateur Brainet',
                        displayName: fullName || 'Utilisateur Brainet'
                    };
                }
            } catch (e) { 
                console.warn(`[socialService._fetchAuthorProfile] Error in ${tbl}:`, e.message);
                return null; 
            }
            return null;
        };

        try {
            const isOrg = type === 'organization';
            let profile = await tryTable(isOrg ? 'organizations' : 'students', isOrg);
            if (!profile) {
                profile = await tryTable(isOrg ? 'students' : 'organizations', !isOrg);
            }
            return profile || { name: 'Utilisateur Brainet', displayName: 'Utilisateur Brainet' };
        } catch (e) {
            return { name: 'Utilisateur Brainet', displayName: 'Utilisateur Brainet' };
        }
    },

    // RÉ©cupÉ©rer la liste des abonnements (Following)
    async getFollowing(userId) {
        try {
            const { data: follows, error } = await supabase
                .from('social_follows')
                .select('*')
                .eq('follower_id', userId);

            if (error) throw error;
            if (!follows) return [];

            const enriched = await Promise.all(follows.map(async (f) => {
                const profile = await this._fetchAuthorProfile(f.following_id, f.following_type);
                return { ...f, profile };
            }));

            return enriched;
        } catch (e) {
            console.error("Get following failed:", e);
            return [];
        }
    },

    // RÉ©cupÉ©rer la liste des abonnÉ©s (Followers)
    async getFollowers(userId) {
        try {
            const { data: follows, error } = await supabase
                .from('social_follows')
                .select('*')
                .eq('following_id', userId);

            if (error) throw error;
            if (!follows) return [];

            const enriched = await Promise.all(follows.map(async (f) => {
                const profile = await this._fetchAuthorProfile(f.follower_id, f.follower_type);
                return { ...f, profile };
            }));

            return enriched;
        } catch (e) {
            console.error("Get followers failed:", e);
            return [];
        }
    },

    // === WRITE ===

    async _checkBanStatus(authorId, authorType, action = 'publier') {
        if (authorType === 'organization') {
            const { data: org } = await supabase.from('organizations').select('status').eq('id', authorId).single();
            if (org && (org.status === 'suspended' || org.status === 'rejected')) {
                throw new Error(`Votre compte entreprise est suspendu. Vous ne pouvez plus ${action}.`);
            }
        } else {
            const { data: user } = await supabase.from('students').select('status').eq('id', authorId).single();
            if (user && user.status === 'banned') {
                throw new Error(`Votre compte a été banni. Vous ne pouvez plus ${action}.`);
            }
        }
    },

    // CrÉ©er un post
    async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null, location = null) {
        const insertData = {
            author_id: authorId,
            author_type: authorType,
            content,
            media_type: mediaType,
            media_url: mediaUrl
        };

        if (groupId) {
            const { data: group } = await supabase
                .from('organization_groups')
                .select('created_by, who_can_post, type')
                .eq('id', groupId)
                .single();

            if (group?.type === 'closed') {
                const member = await studentService.isUserMemberOfGroup(authorId, groupId);
                if (!member) {
                    throw new Error('Vous devez être membre de ce groupe privé pour publier.');
                }
            }

            if (group?.who_can_post === 'admin' && group.created_by) {
                const { data: cr } = await supabase
                    .from('students')
                    .select('uid')
                    .eq('id', group.created_by)
                    .maybeSingle();
                if (cr?.uid && String(cr.uid) !== String(authorId)) {
                    throw new Error("Seul l'administrateur peut publier dans cet espace (Mode Annonce).");
                }
            }
            insertData.group_id = groupId;
        }

        // Ajouter la localisation si présente
        if (location) {
            insertData.location = location;
        }

        // BAN/SUSPENSION CHECK
        await this._checkBanStatus(authorId, authorType, 'publier');

        const { data, error } = await supabase
            .from('social_posts')
            .insert(insertData)
            .select()
            .single();

        if (error) throw error;

        // GAMIFICATION: +50 XP
        try {
            await gamificationService.awardPoints(authorId, authorType, 'POST_CREATION');
        } catch (err) {
            console.warn('Gamification error:', err);
        }

        // Enrichir le post avec les données de l'auteur avant de le retourner
        const enrichedPosts = await this._enrichPosts([data], authorId, authorType);
        return enrichedPosts[0] || data;
    },

    // Reposter (Partager)
    async repost(authorId, authorType, originalPostId, content = '') {
        await this._checkBanStatus(authorId, authorType, 'partager');

        // Vérifier que le post original existe et n'est pas supprimé
        const { data: originalPost, error: checkError } = await supabase
            .from('social_posts')
            .select('author_id, author_type, deleted_at')
            .eq('id', originalPostId)
            .single();

        if (checkError || !originalPost) {
            throw new Error('Post original introuvable');
        }

        if (originalPost.deleted_at) {
            throw new Error('Ce post a été supprimé et ne peut plus être partagé');
        }

        const { data, error } = await supabase
            .from('social_posts')
            .insert({
                author_id: authorId,
                author_type: authorType,
                content,
                media_type: 'repost',
                original_post_id: originalPostId
            })
            .select()
            .single();

        if (error) throw error;

        // Trigger notification for the original author
        try {
            if (originalPost.author_type === 'student' && String(originalPost.author_id) !== String(authorId)) {
                // Fetch reposter name
                const reposterProfile = await this._fetchAuthorProfile(authorId, authorType);
                const reposterName = reposterProfile?.name || 'Un utilisateur';

                await this._createNotification(
                    originalPost.author_id,
                    'repost',
                    'Nouveau partage',
                    `${reposterName} a partagé votre publication.`,
                    authorId,
                    data.id,
                    'post'
                );
            }
        } catch (err) {
            console.warn('Notification error on repost:', err);
        }

        // Enrichir le repost avec les données de l'auteur avant de le retourner
        const enrichedPosts = await this._enrichPosts([data], authorId, authorType);
        return enrichedPosts[0] || data;
    },

    // Liker un post
    async toggleLike(postId, userId, userType) {
        await this._checkBanStatus(userId, userType, 'liker');

        // Vérifier que le post existe et n'est pas supprimé
        const { data: postCheck, error: checkError } = await supabase
            .from('social_posts')
            .select('deleted_at')
            .eq('id', postId)
            .single();

        if (checkError || !postCheck) {
            throw new Error('Post introuvable');
        }

        if (postCheck.deleted_at) {
            throw new Error('Ce post a été supprimé');
        }

        // Vérifier si déjà liké
        const { data: existing } = await supabase
            .from('social_likes')
            .select('id')
            .match({ post_id: postId, user_id: userId, user_type: userType })
            .maybeSingle();

        if (existing) {
            // Unlike
            await supabase.from('social_likes').delete().eq('id', existing.id);

            const { data: row } = await supabase
                .from('social_posts')
                .select('likes_count')
                .eq('id', postId)
                .maybeSingle();
            return { liked: false, likes_count: row?.likes_count ?? null };
        }

        // Like
        await supabase.from('social_likes').insert({
            post_id: postId,
            user_id: userId,
            user_type: userType
        });

        const { data: post } = await supabase.from('social_posts').select('*').eq('id', postId).single();

        if (post) {
            try {
                if (post.author_type === 'student' && String(post.author_id) !== String(userId)) {
                    const likerProfile = await this._fetchAuthorProfile(userId, userType);
                    const likerName = likerProfile?.name || (userType === 'student' ? 'Un membre' : 'Une organisation');

                    await this._createNotification(
                        post.author_id,
                        'like',
                        'Nouveau J\'aime',
                        `${likerName} a aimé votre publication : "${post.content?.substring(0, 30)}..."`,
                        userId,
                        postId,
                        'post'
                    );
                }

                await gamificationService.awardPoints(post.author_id, post.author_type, 'LIKE_RECEIVED');
            } catch (err) {
                console.warn('Notification/Gamification error on like:', err);
            }
        }

        const { data: countRow } = await supabase
            .from('social_posts')
            .select('likes_count')
            .eq('id', postId)
            .maybeSingle();

        return { liked: true, likes_count: countRow?.likes_count ?? post?.likes_count ?? null };
    },

    // Commenter
    async addComment(postId, authorId, authorType, content) {
        // BAN/SUSPENSION CHECK
        await this._checkBanStatus(authorId, authorType, 'commenter');

        // Vérifier que le post existe et n'est pas supprimé
        const { data: postCheck, error: checkError } = await supabase
            .from('social_posts')
            .select('author_id, author_type, comments_count, deleted_at')
            .eq('id', postId)
            .single();

        if (checkError || !postCheck) {
            throw new Error('Post introuvable');
        }

        if (postCheck.deleted_at) {
            throw new Error('Ce post a été supprimé');
        }

        const { data, error } = await supabase
            .from('social_comments')
            .insert({
                post_id: postId,
                author_id: authorId,
                author_type: authorType,
                content
            })
            .select()
            .single();

        if (error) throw error;

        // Incrémenter le compteur de commentaires (Automatique via Trigger DB)
        try {
            // Notifications
            if (postCheck.author_type === 'student' && String(postCheck.author_id) !== String(authorId)) {
                // Fetch commenter name
                const commenterProfile = await this._fetchAuthorProfile(authorId, authorType);
                const commenterName = commenterProfile?.name || 'Quelqu\'un';

                await this._createNotification(
                    postCheck.author_id,
                    'comment',
                    'Nouveau commentaire',
                    `${commenterName} a commenté votre publication.`,
                    authorId,
                    postId,
                    'post'
                );
            }
            await gamificationService.awardPoints(authorId, authorType, 'COMMENT');
        } catch (err) {
            console.warn('Notification/Gamification error on comment:', err);
        }

        return data;
    },

    // RÉ©cupÉ©rer les commentaires
    async getComments(postId) {
        const { data: comments, error } = await supabase
            .from('social_comments')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        const enriched = await Promise.all(comments.map(async c => ({
            ...c,
            author: await this._fetchAuthorProfile(c.author_id, c.author_type)
        })));

        return enriched;
    },

    async incrementView(postId, viewerId) {
        try {
            // 1. Vérifier l'auteur du post
            const { data: post, error: fetchError } = await supabase
                .from('social_posts')
                .select('author_id')
                .eq('id', postId)
                .single();

            if (fetchError || !post) return { success: false, error: 'post_not_found' };

            // 2. Si le spectateur est l'auteur, ne rien faire
            if (viewerId && String(post.author_id) === String(viewerId)) {
                return { success: false, reason: 'author_view' };
            }

            // 3. Incrémenter de manière atomique via RPC
            const { error: rpcError } = await supabase.rpc('increment_views', { post_id: postId });
            
            if (rpcError) {
                console.warn("[SocialService] RPC increment_views failed, trying manual fallback:", rpcError.message);
                // Fallback: fetch, increment, save (less atomic but better than nothing)
                const { data: currentPost, error: fetchError } = await supabase
                    .from('social_posts')
                    .select('views_count')
                    .eq('id', postId)
                    .single();
                
                if (!fetchError && currentPost) {
                    await supabase
                        .from('social_posts')
                        .update({ views_count: (currentPost.views_count || 0) + 1 })
                        .eq('id', postId);
                }
            }

            return { success: true };
        } catch (e) {
            console.error("Error incrementing view:", e);
            return { success: false, error: e.message };
        }
    },

    // Abonnement / désabonnement — une seule ligne par paire (follower → following), compteurs via stats réelles
    async toggleFollow(followerId, followerType, followingId, followingType) {
        const fid = String(followerId ?? '').trim();
        const tid = String(followingId ?? '').trim();
        const ftype = followerType || 'student';
        const ttype = followingType || 'student';

        if (!fid || !tid) {
            throw new Error('Identifiants de suivi invalides.');
        }
        if (fid === tid) {
            throw new Error('Vous ne pouvez pas vous suivre vous-même.');
        }

        const statsPayload = async () => {
            const s = await this.getProfileStats(tid, ttype);
            return {
                stats: {
                    followersCount: s.followersCount,
                    followingCount: s.followingCount,
                    postsCount: s.postsCount
                }
            };
        };

        const { data: existingRows, error: selErr } = await supabase
            .from('social_follows')
            .select('id')
            .eq('follower_id', fid)
            .eq('following_id', tid);

        if (selErr) {
            if (selErr.code === '22P02' || selErr.code === '42804') {
                throw new Error("Cette fonctionnalité est momentanément indisponible pour ce type de compte.");
            }
            throw selErr;
        }

        const rows = existingRows || [];

        // Déjà abonné (y compris doublons) → tout supprimer = désabonnement unique
        if (rows.length > 0) {
            const ids = rows.map((r) => r.id);
            const { error: delErr } = await supabase.from('social_follows').delete().in('id', ids);
            if (delErr) throw delErr;
            return { followed: false, ...(await statsPayload()) };
        }

        const { error: insErr } = await supabase.from('social_follows').insert({
            follower_id: fid,
            follower_type: ftype,
            following_id: tid,
            following_type: ttype
        });

        if (insErr) {
            if (insErr.code === '23505') {
                return { followed: true, ...(await statsPayload()) };
            }
            if (insErr.code === '22P02' || insErr.code === '42804') {
                throw new Error("Format d'ID incompatible pour le suivi.");
            }
            throw insErr;
        }

        try {
            if (ttype === 'student') {
                const followerProfile = await this._fetchAuthorProfile(fid, ftype);
                const followerName = followerProfile?.name || 'Un membre';
                await this._createNotification(
                    tid,
                    'follow',
                    'Nouveau follower',
                    `${followerName} a commencé à vous suivre.`,
                    fid,
                    fid,
                    'user'
                );
            }
        } catch (err) {
            console.warn('Notification follow (non bloquant):', err);
        }

        return { followed: true, ...(await statsPayload()) };
    },

    // Supprimer un post (soft delete)
    async deletePost(postId, userId, userType) {
        // VÉ©rifier si l'utilisateur est l'auteur OU si c'est l'admin du groupe
        const { data: post, error: getError } = await supabase
            .from('social_posts')
            .select('author_id, author_type, group_id, deleted_at')
            .eq('id', postId)
            .single();

        if (getError) throw getError;

        // Vérifier si le post est déjà supprimé
        if (post.deleted_at) {
            throw new Error("Ce post a déjà été supprimé.");
        }

        let canDelete = post.author_id === userId;

        // Si pas l'auteur, vÉ©rifier si c'est l'admin du groupe
        if (!canDelete && post.group_id) {
            const { data: group } = await supabase
                .from('organization_groups')
                .select('created_by')
                .eq('id', post.group_id)
                .single();
            if (group && String(group.created_by) === String(userId)) {
                canDelete = true;
            }
        }

        if (!canDelete) {
            throw new Error("Vous n'avez pas l'autorisation de supprimer ce post.");
        }

        // Soft delete: marquer comme supprimé au lieu de supprimer
        const { error } = await supabase
            .from('social_posts')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', postId);

        if (error) throw error;
        return { success: true, message: 'Post supprimé avec succès' };
    },

    // É‰pingler / DÉ©sÉ©pingler un post
    async togglePin(postId, userId) {
        // 1. RÉ©cupÉ©rer le post pour voir le groupe
        const { data: post } = await supabase.from('social_posts').select('group_id, is_pinned').eq('id', postId).single();
        if (!post || !post.group_id) throw new Error("Post introuvable ou n'est pas dans une communautÉ©.");

        // 2. VÉ©rifier si l'utilisateur est l'admin du groupe
        const { data: group } = await supabase.from('organization_groups').select('created_by').eq('id', post.group_id).single();
        if (!group || String(group.created_by) !== String(userId)) {
            throw new Error("Seul l'administrateur peut É©pingler des publications.");
        }

        // 3. Toogle
        const { error } = await supabase
            .from('social_posts')
            .update({ is_pinned: !post.is_pinned })
            .eq('id', postId);

        if (error) throw error;
        return { pinned: !post.is_pinned };
    },

    // Helper technique pour crÉ©er une notification
    async _createNotification(recipientId, type, title, message, actorId = null, resourceId = null, resourceType = null) {
        try {
            const { error } = await supabase
                .from('student_notifications')
                .insert({
                    student_id: recipientId,
                    type,
                    title,
                    message,
                    read: false,
                    actor_id: actorId,
                    resource_id: resourceId,
                    resource_type: resourceType
                });

            if (error) throw error;
            try {
                await notifyStudentPush({
                    recipientId,
                    title,
                    body: message,
                    data: {
                        type: type || 'social',
                        resource_id: resourceId != null ? String(resourceId) : '',
                        resource_type: resourceType || '',
                    },
                });
            } catch (pushErr) {
                console.warn('[push] notify (social):', pushErr.message);
            }
            return true;
        } catch (e) {
            console.error("Failed to create notification:", e);
            return false;
        }
    },

    /**
     * Résout toutes les clés possibles (id interne, uid Firebase, etc.) pour un même étudiant ou org,
     * afin que posts / follows trouvés en base correspondent même après migrations id ↔ uid.
     */
    async _resolveIdentityKeys(rawId, userTypeHint = null) {
        if (rawId === undefined || rawId === null || rawId === '') return [];
        const s = String(rawId).trim();
        const keys = new Set([s]);

        // Helper pour vérifier si une chaîne ressemble à un UUID
        const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

        const tryStudent = async () => {
            let query = supabase.from('students').select('id, uid');
            
            if (isUuid(s)) {
                // Si c'est un UUID, on cherche par ID ou par UID (au cas où l'UID Firebase soit un UUID)
                query = query.or(`id.eq.${s},uid.eq.${s}`);
            } else {
                // Si ce n'est PAS un UUID, on ne cherche QUE par UID pour éviter l'erreur de type sur ID (UUID)
                query = query.eq('uid', s);
            }

            const { data: row } = await query.maybeSingle();
            if (row) {
                if (row.id != null) keys.add(String(row.id));
                if (row.uid != null) keys.add(String(row.uid));
            }
        };

        const tryOrg = async () => {
            // Pour les organisations, l'ID est généralement un UUID
            if (isUuid(s)) {
                const { data: row } = await supabase.from('organizations').select('id').eq('id', s).maybeSingle();
                if (row?.id != null) keys.add(String(row.id));
            }
        };

        try {
            if (userTypeHint === 'organization') {
                await tryOrg();
            } else if (userTypeHint === 'student') {
                await tryStudent();
            } else {
                await tryStudent();
                if (keys.size <= 1) await tryOrg();
            }
        } catch (e) {
            console.warn('[socialService._resolveIdentityKeys]', e);
        }

        return [...keys];
    },

    // RÉ©cupÉ©rer les statistiques de profil (posts, followers, following)
    async getProfileStats(userId, userType) {
        try {
            const keys = await this._resolveIdentityKeys(userId, userType);
            if (keys.length === 0) {
                return { postsCount: 0, followersCount: 0, followingCount: 0 };
            }

            const { count: postsCount } = await supabase
                .from('social_posts')
                .select('*', { count: 'exact', head: true })
                .in('author_id', keys)
                .is('deleted_at', null);

            const { count: followersCount } = await supabase
                .from('social_follows')
                .select('*', { count: 'exact', head: true })
                .in('following_id', keys);

            const { count: followingCount } = await supabase
                .from('social_follows')
                .select('*', { count: 'exact', head: true })
                .in('follower_id', keys);

            return {
                postsCount: postsCount || 0,
                followersCount: followersCount || 0,
                followingCount: followingCount || 0
            };
        } catch (error) {
            console.error('Error in getProfileStats:', error);
            return { postsCount: 0, followersCount: 0, followingCount: 0 };
        }
    },

    /** Liste des comptes suivis par userId ; viewerId = visiteur connecté (pour isFollowing). */
    async getFollowing(userId, viewerId = null) {
        try {
            const keys = await this._resolveIdentityKeys(userId, null);
            if (keys.length === 0) return [];

            const { data, error } = await supabase
                .from('social_follows')
                .select('following_id, following_type')
                .in('follower_id', keys);

            if (error) throw error;

            const seen = new Set();
            const rows = (data || []).filter((f) => {
                const k = `${f.following_id}::${f.following_type}`;
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
            });

            let viewerFollowingSet = new Set();
            if (viewerId) {
                const vKeys = await this._resolveIdentityKeys(viewerId, null);
                if (vKeys.length) {
                    const { data: mf } = await supabase
                        .from('social_follows')
                        .select('following_id, following_type')
                        .in('follower_id', vKeys);
                    (mf || []).forEach((x) =>
                        viewerFollowingSet.add(`${x.following_id}::${x.following_type}`)
                    );
                }
            }

            const enriched = await Promise.all(rows.map(async (f) => {
                const profile = await this._fetchAuthorProfile(f.following_id, f.following_type);
                const isFollowing = viewerFollowingSet.has(`${f.following_id}::${f.following_type}`);
                return { ...f, profile, isFollowing };
            }));

            return enriched;
        } catch (error) {
            console.error('Error in getFollowing:', error);
            return [];
        }
    },

    /** Abonnés de userId ; viewerId = visiteur connecté (pour savoir s’il suit chaque abonné). */
    async getFollowers(userId, viewerId = null) {
        try {
            const keys = await this._resolveIdentityKeys(userId, null);
            if (keys.length === 0) return [];

            const { data, error } = await supabase
                .from('social_follows')
                .select('follower_id, follower_type')
                .in('following_id', keys);

            if (error) throw error;

            const seen = new Set();
            const rows = (data || []).filter((f) => {
                const k = `${f.follower_id}::${f.follower_type}`;
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
            });

            let viewerFollowingSet = new Set();
            if (viewerId) {
                const vKeys = await this._resolveIdentityKeys(viewerId, null);
                if (vKeys.length) {
                    const { data: mf } = await supabase
                        .from('social_follows')
                        .select('following_id, following_type')
                        .in('follower_id', vKeys);
                    (mf || []).forEach((x) =>
                        viewerFollowingSet.add(`${x.following_id}::${x.following_type}`)
                    );
                }
            }

            const enriched = await Promise.all(rows.map(async (f) => {
                const profile = await this._fetchAuthorProfile(f.follower_id, f.follower_type);
                const isFollowing = viewerFollowingSet.has(`${f.follower_id}::${f.follower_type}`);
                return { ...f, profile, isFollowing };
            }));

            return enriched;
        } catch (error) {
            console.error('Error in getFollowers:', error);
            return [];
        }
    },

    // Mettre à jour le profil (étudiants = clé Firebase `uid`, souvent distinct de `id` en base)
    async updateProfile(userId, userType, updateData) {
        try {
            const table = userType === 'organization' ? 'organizations' : 'students';
            let query = supabase.from(table).update(updateData);
            
            const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

            if (userType === 'student') {
                if (isUuid(userId)) {
                    query = query.or(`uid.eq.${userId},id.eq.${userId}`);
                } else {
                    query = query.eq('uid', userId);
                }
            } else {
                if (isUuid(userId)) {
                    query = query.eq('id', userId);
                } else {
                    // Si ce n'est pas un UUID pour une organisation, ça risque d'échouer, 
                    // mais on tente quand même par ID au cas où.
                    query = query.eq('id', userId);
                }
            }
            
            const { data, error } = await query.select().maybeSingle();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error in updateProfile:', error);
            throw error;
        }
    },

    // === ANALYTICS DATA ===
    async getSocialAnalytics(userId, period = 'week') {
        const now = new Date();
        const startDate = new Date();

        // Résoudre l'identité pour s'assurer qu'on a le bon ID interne (UUID)
        const keys = await this._resolveIdentityKeys(userId);
        
        // Helper pour filtrer uniquement les UUIDs valides pour les colonnes de type UUID en base
        const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
        const uuidKeys = keys.filter(isUuid);
        
        // Si on a des UUIDs, on les utilise en priorité pour éviter les erreurs de type Postgres
        // Sinon on utilise les clés brutes (au risque d'une erreur 500 si la colonne est UUID)
        const searchIds = uuidKeys.length > 0 ? uuidKeys : (keys.length > 0 ? keys : [userId]);

        // Define period window
        let days = 7;
        if (period === 'day') {
            days = 1;
            startDate.setDate(now.getDate() - 1);
        } else if (period === 'month') {
            days = 30;
            startDate.setDate(now.getDate() - 30);
        } else {
            days = 7;
            startDate.setDate(now.getDate() - 7);
        }

        const isoStart = startDate.toISOString();

        // 1. FOLLOWERS GROWTH (Real Data)
        // Note: filtered by following_id = ME
        const { data: newFollows } = await supabase
            .from('social_follows')
            .select('created_at, follower_id, follower_type')
            .in('following_id', searchIds)
            .gte('created_at', isoStart);

        // 2. ENGAGEMENT (Requires my posts list first)
        const { data: myPosts } = await supabase
            .from('social_posts')
            .select('id, views_count, created_at')
            .in('author_id', searchIds);

        const myPostIds = myPosts ? myPosts.map(p => p.id) : [];
        const totalViews = myPosts ? myPosts.reduce((acc, p) => acc + (p.views_count || 0), 0) : 0;

        // Fetch likes and comments on my posts in this period
        let likes = [];
        let comments = [];

        if (myPostIds.length > 0) {
            const { data: recentLikes } = await supabase
                .from('social_likes')
                .select('created_at')
                .in('post_id', myPostIds)
                .gte('created_at', isoStart);
            likes = recentLikes || [];

            const { data: recentComments } = await supabase
                .from('social_comments')
                .select('created_at')
                .in('post_id', myPostIds)
                .gte('created_at', isoStart);
            comments = recentComments || [];
        }

        // 3. AGGREGATION into Histogram Bars
        // Determine granularity based on period
        const bucketsCount = period === 'day' ? 24 : (period === 'week' ? 7 : 30); // Hours or Days

        const engagementHistory = new Array(bucketsCount).fill(0);

        const addToBucket = (dateStr) => {
            const date = new Date(dateStr);
            let index = 0;

            if (period === 'day') {
                // By Hour
                const diffMs = date - startDate;
                const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                if (diffHours >= 0 && diffHours < 24) index = diffHours;
            } else {
                // By Day
                const diffMs = date - startDate;
                const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                if (diffDays >= 0 && diffDays < bucketsCount) index = diffDays;
            }
            if (index < engagementHistory.length) engagementHistory[index]++;
        };

        likes.forEach(l => addToBucket(l.created_at));
        comments.forEach(c => addToBucket(c.created_at));

        // 4. Followers Cloud Data
        // Create pseudo-random positions but deterministic based on ID for consistancy
        const followersCloud = (newFollows || []).map((f, i) => {
            const hash = (f.follower_id || 'x').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            return {
                x: (hash * (i + 1)) % 90 + 5, // 5% to 95%
                y: (hash * (i + 2)) % 80 + 10,
                size: (hash % 10) + 4
            };
        });

        return {
            views: totalViews,
            likes: likes.length,
            comments: comments.length,
            newFollowers: newFollows ? newFollows.length : 0,
            engagementHistory,
            followersCloud
        };
    },

    // Incrémenter les vues d'un post
    async incrementView(postId, viewerId) {
        try {
            const { data, error } = await supabase.rpc('increment_post_views', {
                post_id_val: postId
            });

            if (error) {
                // Fallback manual increment if RPC missing
                const { data: post } = await supabase
                    .from('social_posts')
                    .select('views_count')
                    .eq('id', postId)
                    .maybeSingle();

                if (post) {
                    await supabase
                        .from('social_posts')
                        .update({ views_count: (post.views_count || 0) + 1 })
                        .eq('id', postId);
                }
            }
            return { success: true };
        } catch (error) {
            console.error('Error incrementing view:', error);
            return { success: false };
        }
    }
};

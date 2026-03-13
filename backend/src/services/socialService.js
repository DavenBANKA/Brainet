import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';
import { gamificationService } from './gamificationService.js';

export const socialService = {
    // === READ ===

    // Récupérer le fil d'actualité (global, groupe, ou profil spécifique)
    async getGlobalFeed(limit = 20, offset = 0, viewerId = null, viewerType = 'student', groupId = null, profileUserId = null) {
        // Safeguard for frontend passing literal "undefined" or "null" strings
        if (viewerId === 'undefined' || viewerId === 'null') viewerId = null;
        if (profileUserId === 'undefined' || profileUserId === 'null') profileUserId = null;

        try {
            // Requête de base
            let query = supabase
                .from('social_posts')
                .select(`
                    *,
                    original_post: social_posts!original_post_id (
                        id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count
                    )
                `)
                .order('created_at', { ascending: false })
                .range(offset, offset + limit - 1);

            // LOGIQUE DE FILTRAGE
            if (profileUserId) {
                // Si on demande le profil d'un utilisateur spécifique
                query = query.eq('author_id', profileUserId);
            } else if (groupId) {
                // Si on demande le feed d'un groupe spécifique
                query = query.eq('group_id', groupId);
            } else {
                // FEED GLOBAL : On ne veut QUE les posts publics (group_id est NULL)
                query = query.is('group_id', null);
            }

            const { data: posts, error } = await query;

            if (error) {
                console.error("Erreur Query Social Feed:", error);

                // FALLBACK si la colonne group_id n'existe pas encore
                if (error.code === '42703') {
                    const fallbackQuery = supabase
                        .from('social_posts')
                        .select(`
                            *,
                            original_post: social_posts!original_post_id (
                                id, content, media_type, media_url, author_id, author_type, created_at, views_count, likes_count, comments_count
                            )
                        `)
                        .order('created_at', { ascending: false })
                        .range(offset, offset + limit - 1);
                    const { data: fallbackPosts } = await fallbackQuery;
                    return this._enrichPosts(fallbackPosts || [], viewerId, viewerType);
                }
                throw error;
            }

            return this._enrichPosts(posts, viewerId, viewerType);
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

    async _enrichPosts(posts, viewerId, viewerType) {
        // 1. Fetch all likes and favorites for this viewer in one batch
        let likedPostIds = new Set();
        let bookmarkedPostIds = new Set();
        if (viewerId) {
            try {
                const [likesRes, favsRes] = await Promise.all([
                    supabase.from('social_likes').select('post_id').match({ user_id: viewerId, user_type: viewerType }),
                    supabase.from('user_favorites').select('item_id').match({ user_id: viewerId, user_type: viewerType, item_type: 'post' })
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
            } catch (e) {
                console.warn("[SocialService] Enrichment error:", e);
            }
        }

        // 2. Enrich each post
        const enrichedPosts = await Promise.all(posts.map(async (post) => {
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
                const { data: follow } = await supabase
                    .from('social_follows')
                    .select('id')
                    .match({
                        follower_id: viewerId,
                        following_id: post.author_id
                    })
                    .maybeSingle();
                isFollowing = !!follow;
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

    // Helper pour rÉ©cupÉ©rer l'auteur
    async _fetchAuthorProfile(id, type) {
        if (!id) return { name: 'Utilisateur Brainet', displayName: 'Utilisateur Brainet' };

        if (isPostgresConfigured() && pgPool) {
            try {
                const primaryTable = type === 'organization' ? 'organizations' : 'students';
                const fallbackTable = type === 'organization' ? 'students' : 'organizations';

                const mapProfile = (data, isOrgField) => {
                    if (!data) return null;
                    const fullName = isOrgField
                        ? data.name
                        : (data.first_name ? `${data.first_name} ${data.last_name || ''}`.trim() : data.name);

                    return {
                        ...data,
                        name: fullName || 'Utilisateur Brainet',
                        displayName: fullName || 'Utilisateur Brainet'
                    };
                };

                const primaryResult = await pgPool.query(
                    `SELECT * FROM ${primaryTable} WHERE id = $1 LIMIT 1`,
                    [id]
                );
                const primaryProfile = mapProfile(primaryResult.rows[0] || null, type === 'organization');
                if (primaryProfile) return primaryProfile;

                const fallbackResult = await pgPool.query(
                    `SELECT * FROM ${fallbackTable} WHERE id = $1 LIMIT 1`,
                    [id]
                );
                const fallbackProfile = mapProfile(fallbackResult.rows[0] || null, type !== 'organization');
                if (fallbackProfile) return fallbackProfile;
            } catch (pgError) {
                console.warn('PostgreSQL _fetchAuthorProfile failed, fallback Supabase:', pgError.message);
            }
        }

        const tryTable = async (tbl, isOrgField) => {
            try {
                const fields = isOrgField
                    ? 'id, name, avatar_url, cover_url, bio, headline, location'
                    : 'id, name, first_name, last_name, avatar_url, cover_url, bio, headline, location';

                const { data } = await supabase
                    .from(tbl)
                    .select('*')
                    .eq('id', id)
                    .maybeSingle();

                if (data) {
                    const fullName = isOrgField ? data.name : (data.first_name ? `${data.first_name} ${data.last_name || ''}`.trim() : data.name);
                    return {
                        ...data,
                        name: fullName || 'Utilisateur Brainet',
                        displayName: fullName || 'Utilisateur Brainet'
                    };
                }
            } catch (e) { return null; }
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

    // RÉ©cupÉ©rer les statistiques d'un profil
    async getProfileStats(userId, userType) {
        try {
            const [followers, following, posts] = await Promise.all([
                supabase.from('social_follows').select('id', { count: 'exact', head: true }).eq('following_id', userId),
                supabase.from('social_follows').select('id', { count: 'exact', head: true }).eq('follower_id', userId),
                supabase.from('social_posts').select('id', { count: 'exact', head: true }).eq('author_id', userId)
            ]);

            return {
                followersCount: followers.count || 0,
                followingCount: following.count || 0,
                postsCount: posts.count || 0
            };
        } catch (e) {
            console.error("Error fetching profile stats:", e);
            return { followersCount: 0, followingCount: 0, postsCount: 0 };
        }
    },

    // RÉ©cupÉ©rer la liste des abonnements (Following)
    async getFollowing(userId) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const result = await pgPool.query(
                    'SELECT following_id, following_type FROM social_follows WHERE follower_id = $1',
                    [userId]
                );

                const enriched = await Promise.all((result.rows || []).map(async (f) => {
                    const profile = await this._fetchAuthorProfile(f.following_id, f.following_type);
                    return { ...f, profile };
                }));

                return enriched;
            } catch (pgError) {
                console.warn('PostgreSQL getFollowing failed, fallback Supabase:', pgError.message);
            }
        }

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
        if (isPostgresConfigured() && pgPool) {
            try {
                const result = await pgPool.query(
                    'SELECT follower_id, follower_type FROM social_follows WHERE following_id = $1',
                    [userId]
                );

                const enriched = await Promise.all((result.rows || []).map(async (f) => {
                    const profile = await this._fetchAuthorProfile(f.follower_id, f.follower_type);
                    return { ...f, profile };
                }));

                return enriched;
            } catch (pgError) {
                console.warn('PostgreSQL getFollowers failed, fallback Supabase:', pgError.message);
            }
        }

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
    async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null) {
        const insertData = {
            author_id: authorId,
            author_type: authorType,
            content,
            media_type: mediaType,
            media_url: mediaUrl
        };

        if (groupId) {
            // PERMISSION CHECK for communities
            const { data: group } = await supabase.from('organization_groups').select('created_by, who_can_post').eq('id', groupId).single();
            if (group && group.who_can_post === 'admin' && String(group.created_by) !== String(authorId)) {
                throw new Error("Seul l'administrateur peut publier dans cet espace (Mode Annonce).");
            }
            insertData.group_id = groupId;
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

        return data;
    },

    // Reposter (Partager)
    async repost(authorId, authorType, originalPostId, content = '') {
        await this._checkBanStatus(authorId, authorType, 'partager');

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
            const { data: originalPost } = await supabase.from('social_posts').select('author_id, author_type').eq('id', originalPostId).single();
            if (originalPost && originalPost.author_type === 'student' && String(originalPost.author_id) !== String(authorId)) {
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

        return data;
    },

    // Liker un post
    async toggleLike(postId, userId, userType) {
        await this._checkBanStatus(userId, userType, 'liker');

        // VÉ©rifier si dÉ©jÉ  likÉ©
        const { data: existing } = await supabase
            .from('social_likes')
            .select('id')
            .match({ post_id: postId, user_id: userId, user_type: userType })
            .maybeSingle();

        if (existing) {
            // Unlike
            await supabase.from('social_likes').delete().eq('id', existing.id);

            // Update counts - decrement (Automatique via Trigger DB)
            // L'incrément/décrément est géré par trigger_update_likes_count dans SQL
            return { liked: false };
        } else {
            // Like
            await supabase.from('social_likes').insert({
                post_id: postId,
                user_id: userId,
                user_type: userType
            });

            // Update counts - increment (Automatique via Trigger DB)
            // L'incrément/décrément est géré par trigger_update_likes_count dans SQL

            // Fetch post info for notifications
            const { data: post } = await supabase.from('social_posts').select('*').eq('id', postId).single();

            if (post) {
                try {
                    if (post.author_type === 'student' && String(post.author_id) !== String(userId)) {
                        // Fetch liker name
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

                    // GAMIFICATION reward author
                    await gamificationService.awardPoints(post.author_id, post.author_type, 'LIKE_RECEIVED');
                } catch (err) {
                    console.warn('Notification/Gamification error on like:', err);
                }
            }

            return { liked: true };
        }
    },

    // Commenter
    async addComment(postId, authorId, authorType, content) {
        // BAN/SUSPENSION CHECK
        await this._checkBanStatus(authorId, authorType, 'commenter');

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
            const { data: post } = await supabase.from('social_posts').select('author_id, author_type, comments_count').eq('id', postId).single();
            if (post) {
                // Notifications
                if (post.author_type === 'student' && String(post.author_id) !== String(authorId)) {
                    // Fetch commenter name
                    const commenterProfile = await this._fetchAuthorProfile(authorId, authorType);
                    const commenterName = commenterProfile?.name || 'Quelqu\'un';

                    await this._createNotification(
                        post.author_id,
                        'comment',
                        'Nouveau commentaire',
                        `${commenterName} a commenté votre publication.`,
                        authorId,
                        postId,
                        'post'
                    );
                }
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
            await supabase.rpc('increment_views', { post_id: postId });

            return { success: true };
        } catch (e) {
            console.error("Error incrementing view:", e);
            return { success: false, error: e.message };
        }
    },

    // Abonnement / DÉ©sabonnemnt
    async toggleFollow(followerId, followerType, followingId, followingType) {
        console.log('🔵 toggleFollow called:', { followerId, followerType, followingId, followingType });
        const { data: existing, error: checkError } = await supabase
            .from('social_follows')
            .select('id')
            .match({ follower_id: followerId, following_id: followingId })
            .maybeSingle();

        if (checkError) {
            console.error('❌ Error checking existing follow:', checkError);
            throw checkError;
        }

        if (existing) {
            console.log('🔄 Unfollowing (existing record found):', existing.id);
            const { error: deleteError } = await supabase.from('social_follows').delete().eq('id', existing.id);
            if (deleteError) {
                console.error('❌ Error deleting follow:', deleteError);
                throw deleteError;
            }
            console.log('✅ Unfollowed successfully');
            return { followed: false };
        } else {
            console.log('🔄 Creating new follow relationship');
            const { data, error } = await supabase.from('social_follows').insert({
                follower_id: followerId,
                follower_type: followerType,
                following_id: followingId,
                following_type: followingType
            });

            if (error) {
                console.error('❌ Error inserting follow:', error);
                throw error;
            }
            console.log('✅ Follow inserted successfully');

            // Trigger notification for the followed user
            try {
                if (followingType === 'student') {
                    console.log('🔔 Creating notification for:', followingId);

                    // Fetch follower name
                    const followerProfile = await this._fetchAuthorProfile(followerId, followerType);
                    const followerName = followerProfile?.name || 'Un membre';

                    await this._createNotification(
                        followingId,
                        'follow',
                        'Nouveau follower',
                        `${followerName} a commencé à vous suivre.`,
                        followerId,
                        followerId,
                        'user'
                    );
                }
            } catch (err) {
                console.warn('⚠️ Notification error on follow (non-critical):', err);
            }

            console.log('✅ Follow completed successfully');
            return { followed: true };
        }
    },

    // Supprimer un post
    async deletePost(postId, userId, userType) {
        // VÉ©rifier si l'utilisateur est l'auteur OU si c'est l'admin du groupe
        const { data: post, error: getError } = await supabase
            .from('social_posts')
            .select('author_id, author_type, group_id')
            .eq('id', postId)
            .single();

        if (getError) throw getError;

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

        const { error } = await supabase
            .from('social_posts')
            .delete()
            .eq('id', postId);

        if (error) throw error;
        return { success: true };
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

    // Mettre à jour les informations du profil
    async updateProfile(userId, userType, updateData) {
        const table = userType === 'organization' ? 'organizations' : 'students';

        const { data, error } = await supabase
            .from(table)
            .update(updateData)
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;
        return data;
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
            return true;
        } catch (e) {
            console.error("Failed to create notification:", e);
            return false;
        }
    },

    // RÉ©cupÉ©rer les statistiques de profil (posts, followers, following)
    async getProfileStats(userId, userType) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const [postsResult, followersResult, followingResult] = await Promise.all([
                    pgPool.query('SELECT COUNT(*)::int AS count FROM social_posts WHERE author_id = $1', [userId]),
                    pgPool.query('SELECT COUNT(*)::int AS count FROM social_follows WHERE following_id = $1', [userId]),
                    pgPool.query('SELECT COUNT(*)::int AS count FROM social_follows WHERE follower_id = $1', [userId])
                ]);

                return {
                    postsCount: postsResult.rows[0]?.count || 0,
                    followersCount: followersResult.rows[0]?.count || 0,
                    followingCount: followingResult.rows[0]?.count || 0
                };
            } catch (pgError) {
                console.warn('PostgreSQL getProfileStats failed, fallback Supabase:', pgError.message);
            }
        }

        try {
            // Count posts
            const { count: postsCount } = await supabase
                .from('social_posts')
                .select('*', { count: 'exact', head: true })
                .eq('author_id', userId);

            // Count followers
            const { count: followersCount } = await supabase
                .from('social_follows')
                .select('*', { count: 'exact', head: true })
                .eq('following_id', userId);

            // Count following
            const { count: followingCount } = await supabase
                .from('social_follows')
                .select('*', { count: 'exact', head: true })
                .eq('follower_id', userId);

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

    // RÉ©cupÉ©rer la liste des personnes suivies
    async getFollowing(userId) {
        try {
            const { data, error } = await supabase
                .from('social_follows')
                .select('following_id, following_type')
                .eq('follower_id', userId);

            if (error) throw error;

            const enriched = await Promise.all((data || []).map(async f => {
                const profile = await this._fetchAuthorProfile(f.following_id, f.following_type);
                return { ...f, profile };
            }));

            return enriched;
        } catch (error) {
            console.error('Error in getFollowing:', error);
            return [];
        }
    },

    // RÉ©cupÉ©rer la liste des abonnÉ©s
    async getFollowers(userId) {
        try {
            const { data, error } = await supabase
                .from('social_follows')
                .select('follower_id, follower_type')
                .eq('following_id', userId);

            if (error) throw error;

            const enriched = await Promise.all((data || []).map(async f => {
                const profile = await this._fetchAuthorProfile(f.follower_id, f.follower_type);
                return { ...f, profile };
            }));

            return enriched;
        } catch (error) {
            console.error('Error in getFollowers:', error);
            return [];
        }
    },

    // Mettre à jour le profil social
    async updateProfile(userId, userType, updateData) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const table = userType === 'organization' ? 'organizations' : 'students';
                const entries = Object.entries(updateData).filter(([, value]) => value !== undefined);

                if (entries.length === 0) {
                    const existing = await pgPool.query(`SELECT * FROM ${table} WHERE id = $1 LIMIT 1`, [userId]);
                    return existing.rows[0] || null;
                }

                const values = [];
                const setClauses = entries.map(([key, value], index) => {
                    values.push(value);
                    return `${key} = $${index + 1}`;
                });
                values.push(userId);

                const result = await pgPool.query(
                    `UPDATE ${table} SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
                    values
                );

                if (result.rows[0]) return result.rows[0];
            } catch (pgError) {
                console.warn('PostgreSQL updateProfile failed, fallback Supabase:', pgError.message);
            }
        }

        try {
            const table = userType === 'organization' ? 'organizations' : 'students';
            const { data, error } = await supabase
                .from(table)
                .update(updateData)
                .eq('id', userId)
                .select()
                .maybeSingle();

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
            .eq('following_id', userId)
            .gte('created_at', isoStart);

        // 2. ENGAGEMENT (Requires my posts list first)
        const { data: myPosts } = await supabase
            .from('social_posts')
            .select('id, views_count, created_at')
            .eq('author_id', userId);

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

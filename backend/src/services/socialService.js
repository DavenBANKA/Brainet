import { supabase } from '../config/supabase.js';
import { gamificationService } from './gamificationService.js';
import { studentService } from './studentService.js';
import { notifyStudentPush } from './pushNotificationService.js';
import { moderateContent, analyzeSentiment } from './ollamaService.js';

export const socialService = {
    // === READ ===

    // Récupérer le fil d'actualité (global, groupe, ou profil spécifique)
    async getGlobalFeed(limit = 20, offset = 0, viewerId = null, viewerType = 'student', groupId = null, profileUserId = null, mediaType = null) {
        // Safeguard for frontend passing literal "undefined" or "null" strings
        if (viewerId === 'undefined' || viewerId === 'null') viewerId = null;
        if (profileUserId === 'undefined' || profileUserId === 'null' || profileUserId === '') profileUserId = null;
        if (groupId === 'undefined' || groupId === 'null' || groupId === '') groupId = null;
        if (mediaType === 'undefined' || mediaType === 'null' || mediaType === '') mediaType = null;

        try {
            // Infinite scroll propre : pas de shuffle, ordre chronologique strict
            // → tous les posts sont vus en défilant, 20 par 20
            const isGlobalDiscovery = !profileUserId && !groupId && Number(offset) === 0;
            const fetchLimit = limit; // exact — pas de pool élargi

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
                .not('media_url', 'ilike', '%parentAlbumId%')
                .not('media_url', 'ilike', '%frontendAlbumId%')
                .order('created_at', { ascending: false })
                .range(offset, offset + fetchLimit - 1);

            // ── Filtre mediaType ──
            // Si mediaType='reel'   → seulement les reels
            // Si mediaType='moment' → seulement les moments
            // Si mediaType='live'   → seulement les lives
            // Sinon (feed normal)   → tout sauf reels, moments et lives
            if (mediaType === 'reel') {
                query = query.eq('media_type', 'reel');
            } else if (mediaType === 'moment') {
                query = query.eq('media_type', 'moment');
            } else if (mediaType === 'live') {
                query = query.eq('media_type', 'live');
            } else {
                query = query.neq('media_type', 'reel').neq('media_type', 'moment').neq('media_type', 'live');
            }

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
            }

            const { data: rawPosts, error } = await query;
            if (error) {
                if (error.code === '22P02' || error.code === '42804') return [];
                throw error;
            }

            let posts = rawPosts || [];
            // Pas de shuffle — ordre chronologique pour garantir que tous les posts sont vus
            posts = posts.slice(0, limit);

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

            let filteredPosts = [];
            if (posts) {
                // Filtrer les slides d'album et les types spéciaux (live, reel, moment)
                filteredPosts = posts.filter(p => {
                    if (p.media_type === 'live' || p.media_type === 'reel' || p.media_type === 'moment') return false;
                    if (!p.media_url) return true;
                    try {
                        const muStr = typeof p.media_url === 'string' ? p.media_url : JSON.stringify(p.media_url);
                        return !muStr.includes('parentAlbumId') && !muStr.includes('frontendAlbumId');
                    } catch {
                        return true;
                    }
                });
            }

            return this._enrichPosts(filteredPosts, viewerId, viewerType);
        } catch (err) {
            console.error("Trending Feed failed:", err);
            // Fallback to recent if RPC fails
            return this.getGlobalFeed(limit, offset, viewerId, viewerType);
        }
    },

    async _enrichPosts(posts, viewerId, viewerType, enrichOptions = {}) {
        const { feedGroupId = null, skipGroupFilter = false } = enrichOptions;

        // 1. Fetch all likes, favorites, and group memberships for this viewer
        let likedPostIds = new Set();
        let bookmarkedPostIds = new Set();
        let userGroupIds = new Set();
        
        if (viewerId) {
            try {
                const currentPostIds = posts.map(p => p.id);
                
                const [likesRes, favsRes, pkRes] = await Promise.all([
                    currentPostIds.length > 0
                        ? supabase.from('social_likes').select('post_id').match({ user_id: viewerId, user_type: viewerType }).in('post_id', currentPostIds)
                        : Promise.resolve({ data: [] }),
                    currentPostIds.length > 0
                        ? supabase.from('user_favorites').select('item_id').match({ user_id: viewerId, user_type: viewerType, item_type: 'post' }).in('item_id', currentPostIds)
                        : Promise.resolve({ data: [] }),
                    supabase.from('students').select('id').eq('uid', viewerId).maybeSingle()
                ]);

                if (likesRes.data) likesRes.data.forEach(like => likedPostIds.add(like.post_id));
                if (favsRes.data) favsRes.data.forEach(fav => bookmarkedPostIds.add(fav.item_id));
                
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

        // 2. Pre-fetch group info to know which are public (for filtering)
        const allGroupIds = new Set();
        posts.forEach(p => {
            if (p.group_id) allGroupIds.add(p.group_id);
            if (p.original_post?.group_id) allGroupIds.add(p.original_post.group_id);
        });
        const groupsMap = await this._batchFetchGroups(Array.from(allGroupIds));

        // 3. Filter posts
        const filteredPosts = skipGroupFilter ? posts : posts.filter(post => {
            // Filter slides
            if (post.media_url) {
                try {
                    const muStr = typeof post.media_url === 'string' ? post.media_url : JSON.stringify(post.media_url);
                    if (muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId')) return false;
                } catch (e) {}
            }

            if (post.group_id) {
                // If we are in a specific group feed
                if (feedGroupId) {
                    return String(post.group_id) === String(feedGroupId);
                }
                
                // If we are in global feed: show if member OR if group is public
                const groupInfo = groupsMap.get(post.group_id);
                const isPublic = groupInfo?.type === 'public';
                return isPublic || userGroupIds.has(post.group_id);
            }
            
            // Post with no group: show only in global feed
            return !feedGroupId;
        });

        // 4. Collect other unique IDs for batching
        const authorIds = new Set();
        const missedOriginalPostIds = new Set();

        filteredPosts.forEach(post => {
            if (post.author_id) authorIds.add(post.author_id);
            if ((!post.original_post || !post.original_post.id) && post.original_post_id) {
                missedOriginalPostIds.add(post.original_post_id);
            }
            if (post.original_post) {
                if (post.original_post.author_id) authorIds.add(post.original_post.author_id);
            }
        });

        // 5. Batch fetch authors and missing originals
        const [authorsMap, followsSet, missedOriginalsMap] = await Promise.all([
            this._batchFetchProfiles(Array.from(authorIds)),
            this._batchCheckFollows(viewerId, Array.from(authorIds)),
            this._batchFetchOriginalPosts(Array.from(missedOriginalPostIds))
        ]);

        // 6. Build enriched posts
        const enrichedPosts = await Promise.all(filteredPosts.map(async (post) => {
            const author = authorsMap.get(post.author_id) || { name: 'Utilisateur Brainet', displayName: 'Utilisateur Brainet' };
            const groupInfo = groupsMap.get(post.group_id) || null;

            if (!post.original_post && post.original_post_id) {
                post.original_post = missedOriginalsMap.get(post.original_post_id);
            }

            let originalAuthor = null;
            let originalGroup = null;

            if (post.original_post && post.original_post.id) {
                originalAuthor = authorsMap.get(post.original_post.author_id) || await this._fetchAuthorProfile(post.original_post.author_id, post.original_post.author_type);
                if (post.original_post.group_id) {
                    originalGroup = groupsMap.get(post.original_post.group_id) || null;
                }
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
                is_following: followsSet.has(post.author_id)
            };
        }));

        return enrichedPosts;
    },

    // New batch helpers
    async _batchFetchProfiles(ids) {
        const map = new Map();
        if (!ids.length) return map;

        try {
            // Filter out non-UUIDs for organizations check if needed, but since id can be anything now, we just query
            const validIds = ids.filter(Boolean);
            if (!validIds.length) return map;

            // Fetch students (by id or uid)
            const { data: students } = await supabase.from('students').select('*').or(`id.in.(${validIds.join(',')}),uid.in.(${validIds.join(',')})`);
            (students || []).forEach(s => {
                const name = s.first_name ? `${s.first_name} ${s.last_name || ''}`.trim() : s.name;
                const profile = { ...s, name: name || 'Utilisateur', displayName: name || 'Utilisateur' };
                map.set(s.id, profile);
                map.set(s.uid, profile);
            });

            // Fetch organizations for missing IDs
            const missingIds = validIds.filter(id => !map.has(id));
            if (missingIds.length) {
                const { data: orgs } = await supabase.from('organizations').select('*').in('id', missingIds);
                (orgs || []).forEach(o => {
                    const profile = { ...o, displayName: o.name };
                    map.set(o.id, profile);
                });
            }
        } catch (e) { console.error("Batch profiles error:", e); }
        return map;
    },

    async _batchFetchGroups(ids) {
        const map = new Map();
        if (!ids.length) return map;
        try {
            const { data: groups } = await supabase.from('organization_groups').select('id, name, avatar_url, type').in('id', ids);
            (groups || []).forEach(g => map.set(g.id, g));
        } catch (e) {}
        return map;
    },

    async _batchCheckFollows(viewerId, authorIds) {
        const set = new Set();
        if (!viewerId || !authorIds.length) return set;
        try {
            const { data } = await supabase.from('social_follows').select('following_id').eq('follower_id', viewerId).in('following_id', authorIds);
            (data || []).forEach(f => set.add(f.following_id));
        } catch (e) {}
        return set;
    },

    async _batchFetchOriginalPosts(ids) {
        const map = new Map();
        if (!ids.length) return map;
        try {
            const { data: posts } = await supabase.from('social_posts')
                .select('id, content, media_type, media_url, author_id, author_type, created_at, group_id, views_count, likes_count, comments_count')
                .in('id', ids);
            (posts || []).forEach(p => map.set(p.id, p));
        } catch (e) {}
        return map;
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
                // Pour les étudiants, on cherche par ID ou par UID
                // Depuis la migration, students.id est un VARCHAR, il peut donc contenir n'importe quelle chaîne
                query = query.or(`id.eq.${id},uid.eq.${id}`);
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
    async createPost(authorId, authorType, content, mediaType = 'text', mediaUrl = null, groupId = null, location = null, filename = null, extra = null) {
        const insertData = {
            author_id: authorId,
            author_type: authorType,
            content,
            media_type: mediaType,
            media_url: mediaUrl
        };
        if (filename) insertData.filename = filename;
        if (extra) {
            // Si extra est un objet, on le stringifie pour le stockage
            insertData.extra = typeof extra === 'object' ? JSON.stringify(extra) : extra;
        }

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

        // ── MODÉRATION IA (silencieuse, ne bloque pas la publication) ──────────
        // On analyse le contenu en parallèle — si l'IA est indisponible, on publie quand même
        let aiModerationScore = 0;
        let aiSentiment = 'neutral';
        if (content && content.trim().length > 10) {
            try {
                const [modResult, sentResult] = await Promise.allSettled([
                    moderateContent(content),
                    analyzeSentiment(content),
                ]);
                if (modResult.status === 'fulfilled') {
                    aiModerationScore = modResult.value.score || 0;
                    // Score > 80 : contenu probablement problématique → log pour revue admin
                    if (modResult.value.flagged && aiModerationScore > 80) {
                        console.warn(`[AI Moderation] Post flagged (score ${aiModerationScore}) by author ${authorId}:`, modResult.value.reasons);
                        // Optionnel : stocker le flag en base pour revue admin
                        try {
                            await supabase.from('ai_moderation_flags').insert({
                                author_id:   authorId,
                                author_type: authorType,
                                content:     content.substring(0, 500),
                                score:       aiModerationScore,
                                reasons:     modResult.value.reasons,
                                flagged_at:  new Date().toISOString(),
                            }).select();
                        } catch { /* table optionnelle */ }
                    }
                }
                if (sentResult.status === 'fulfilled') {
                    aiSentiment = sentResult.value.sentiment || 'neutral';
                }
            } catch (aiErr) {
                console.warn('[createPost] AI moderation skipped:', aiErr.message);
            }
        }
        // ── Ajouter les métadonnées IA au post (optionnel, pour analytics) ─────
        if (aiSentiment !== 'neutral') {
            insertData.extra = insertData.extra
                ? (typeof insertData.extra === 'string'
                    ? JSON.stringify({ ...JSON.parse(insertData.extra || '{}'), ai_sentiment: aiSentiment })
                    : JSON.stringify({ ...insertData.extra, ai_sentiment: aiSentiment }))
                : JSON.stringify({ ai_sentiment: aiSentiment });
        }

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

        // Points avant le repost (sur le post original)
        const pointsBeforeRepost = this._computePostPoints(originalPost);

        // Incrémenter reposts_count sur le post original
        await supabase.rpc('increment_reposts_count', { p_post_id: originalPostId }).catch(async () => {
            const { data: current } = await supabase.from('social_posts').select('reposts_count').eq('id', originalPostId).single();
            await supabase.from('social_posts').update({ reposts_count: (current?.reposts_count || 0) + 1 }).eq('id', originalPostId);
        });

        // Trigger notification for the original author
        try {
            if (originalPost.author_type === 'student' && String(originalPost.author_id) !== String(authorId)) {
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

            // Vérifier si une certification est nouvellement obtenue sur le post original
            const { data: postOrigAfter } = await supabase.from('social_posts').select('likes_count,comments_count,shares_count').eq('id', originalPostId).maybeSingle();
            const pointsAfterRepost = this._computePostPoints(postOrigAfter || {});
            await this._checkAndNotifyCertification(originalPostId, pointsBeforeRepost, pointsAfterRepost);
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

        // Points avant le like (pour détecter le franchissement d'un seuil)
        const { data: postBefore } = await supabase.from('social_posts').select('likes_count,comments_count,shares_count').eq('id', postId).maybeSingle();
        const pointsBefore = this._computePostPoints(postBefore || {});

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

                    const isMoment = post.media_type === 'moment';
                    const title    = isMoment ? 'Nouveau J\'aime sur votre Moment' : 'Nouveau J\'aime';
                    const message  = isMoment
                        ? `${likerName} a aimé votre Moment.`
                        : `${likerName} a aimé votre publication : "${post.content?.substring(0, 30)}..."`;

                    await this._createNotification(
                        post.author_id,
                        isMoment ? 'like_moment' : 'like',
                        title,
                        message,
                        userId,
                        postId,
                        'post'
                    );
                }

                await gamificationService.awardPoints(post.author_id, post.author_type, 'LIKE_RECEIVED');

                // Vérifier si une certification est nouvellement obtenue
                const pointsAfter = this._computePostPoints(post);
                await this._checkAndNotifyCertification(postId, pointsBefore, pointsAfter);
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
            .select('author_id, author_type, comments_count, media_type, content, deleted_at')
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
            const pointsBefore = this._computePostPoints(postCheck);

            // Notifications
            if (postCheck.author_type === 'student' && String(postCheck.author_id) !== String(authorId)) {
                const commenterProfile = await this._fetchAuthorProfile(authorId, authorType);
                const commenterName = commenterProfile?.name || 'Quelqu\'un';

                const isMoment  = postCheck.media_type === 'moment';
                const notifType = isMoment ? 'comment_moment' : 'comment';
                const title     = isMoment ? 'Nouveau message sur votre Moment' : 'Nouveau commentaire';
                const preview   = content.substring(0, 60) + (content.length > 60 ? '…' : '');
                const message   = isMoment
                    ? `${commenterName} a répondu : "${preview}"`
                    : `${commenterName} a commenté votre publication.`;

                await this._createNotification(
                    postCheck.author_id,
                    notifType,
                    title,
                    message,
                    authorId,
                    postId,
                    'post'
                );
            }
            await gamificationService.awardPoints(authorId, authorType, 'COMMENT');

            // Vérifier si une certification est nouvellement obtenue
            const { data: postAfter } = await supabase.from('social_posts').select('likes_count,comments_count,shares_count').eq('id', postId).maybeSingle();
            const pointsAfter = this._computePostPoints(postAfter || {});
            await this._checkAndNotifyCertification(postId, pointsBefore, pointsAfter);
        } catch (err) {
            console.warn('Notification/Gamification error on comment:', err);
        }

        return data;
    },

    // Liker/Unliker un commentaire
    async toggleCommentLike(postId, commentId, userId, userType) {
        const { data: existing } = await supabase
            .from('social_comment_likes')
            .select('id')
            .match({ comment_id: commentId, user_id: userId, user_type: userType })
            .maybeSingle();

        if (existing) {
            await supabase.from('social_comment_likes').delete().eq('id', existing.id);
            // Décrémenter
            await supabase.rpc('decrement_comment_likes', { p_comment_id: commentId }).catch(() => {});
            const { data: row } = await supabase.from('social_comments').select('likes_count').eq('id', commentId).maybeSingle();
            return { liked: false, likes_count: Math.max(0, row?.likes_count ?? 0) };
        }

        await supabase.from('social_comment_likes').insert({
            comment_id: commentId,
            post_id: postId,
            user_id: userId,
            user_type: userType
        });
        await supabase.rpc('increment_comment_likes', { p_comment_id: commentId }).catch(() => {});
        const { data: row } = await supabase.from('social_comments').select('likes_count').eq('id', commentId).maybeSingle();
        return { liked: true, likes_count: row?.likes_count ?? 1 };
    },

    // Supprimer un commentaire
    async deleteComment(postId, commentId, authorId, authorType) {
        // Vérifier que le commentaire appartient à l'auteur
        const { data: comment, error: fetchError } = await supabase
            .from('social_comments')
            .select('id, author_id, author_type, post_id')
            .eq('id', commentId)
            .eq('post_id', postId)
            .single();

        if (fetchError || !comment) throw new Error('Commentaire introuvable');

        const isOwner = String(comment.author_id) === String(authorId) && comment.author_type === authorType;
        if (!isOwner) throw new Error('Non autorisé');

        const { error } = await supabase
            .from('social_comments')
            .delete()
            .eq('id', commentId);

        if (error) throw error;

        // Décrémenter le compteur (le trigger DB s'en charge normalement, sinon manuellement)
        await supabase.rpc('decrement_comments_count', { p_post_id: postId }).catch(() => {});

        return { success: true };
    },

    // RÉ©cupÉ©rer les commentaires
    async getComments(postId, viewerId = null, viewerType = null) {
        const { data: comments, error } = await supabase
            .from('social_comments')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        // Récupérer les likes du viewer si fourni
        let viewerLikedIds = new Set();
        if (viewerId) {
            const { data: likedRows } = await supabase
                .from('social_comment_likes')
                .select('comment_id')
                .match({ user_id: viewerId, user_type: viewerType || 'student' })
                .in('comment_id', comments.map(c => c.id));
            if (likedRows) likedRows.forEach(r => viewerLikedIds.add(r.comment_id));
        }

        const enriched = await Promise.all(comments.map(async c => ({
            ...c,
            likes_count: c.likes_count || 0,
            is_liked: viewerLikedIds.has(c.id),
            author: await this._fetchAuthorProfile(c.author_id, c.author_type)
        })));

        return enriched;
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
        // Vérifier si l'utilisateur est l'auteur OU si c'est l'admin du groupe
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

        // Comparaison robuste : String() pour éviter les problèmes de type
        let canDelete = String(post.author_id) === String(userId);

        // Si pas encore autorisé, chercher si userId est le uid Firebase de l'auteur
        if (!canDelete && post.author_type === 'student') {
            try {
                const { data: student } = await supabase
                    .from('students')
                    .select('id, uid')
                    .or(`id.eq.${post.author_id},uid.eq.${post.author_id}`)
                    .maybeSingle();
                if (student) {
                    canDelete = String(student.id) === String(userId) ||
                                String(student.uid) === String(userId);
                }
            } catch (e) { /* ignore */ }
        }

        // Si pas l'auteur, vérifier si c'est l'admin du groupe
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


    // ── Certification : vérifie si un seuil vient d'être franchi et notifie ──
    // Appelé après chaque like / comment / repost sur un post.
    // Logique : on compare les points AVANT et APRÈS l'action.
    // On utilise les mêmes seuils que le frontend (sans nouvelle table).
    async _checkAndNotifyCertification(postId, pointsBefore, pointsAfter) {
        try {
            const LEVELS = [
                { key: 'bronze',  label: 'Bronze',  threshold: 500    },
                { key: 'silver',  label: 'Argent',  threshold: 5000   },
                { key: 'gold',    label: 'Or',       threshold: 50000  },
                { key: 'diamond', label: 'Diamant',  threshold: 500000 },
            ];

            // Trouver si un nouveau seuil est franchi entre avant et après
            const newLevel = LEVELS.find(
                l => pointsBefore < l.threshold && pointsAfter >= l.threshold
            );
            if (!newLevel) return; // aucun seuil franchi

            // Récupérer l'auteur du post
            const { data: post } = await supabase
                .from('social_posts')
                .select('author_id, author_type, content')
                .eq('id', postId)
                .maybeSingle();

            if (!post || post.author_type !== 'student') return;

            const preview = post.content
                ? `"${post.content.substring(0, 40)}${post.content.length > 40 ? '…' : ''}"`
                : 'Votre publication';

            await this._createNotification(
                post.author_id,
                'certification',
                `🏆 Certification ${newLevel.label} obtenue !`,
                `${preview} vient d'obtenir la certification ${newLevel.label}.`,
                null,
                postId,
                'post'
            );
        } catch (err) {
            console.warn('[certification] Notification error (non bloquant):', err.message);
        }
    },

    // Calcule les points d'engagement d'un post (même formule que le frontend)
    _computePostPoints(post) {
        const likes    = post.likes_count    || 0;
        const comments = post.comments_count || 0;
        const reposts  = post.reposts_count  || 0;
        const shares   = post.shares_count   || 0;
        return likes * 1 + comments * 5 + reposts * 7 + shares * 10;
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
            
            // Depuis la migration, students.id est un VARCHAR, il peut donc contenir n'importe quelle chaîne
            query = query.or(`id.eq.${s},uid.eq.${s}`);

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
                .is('deleted_at', null)
                .or('media_url.is.null,and(media_url.not.ilike.*parentAlbumId*,media_url.not.ilike.*frontendAlbumId*)');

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
            console.log(`[socialService.updateProfile] Début mise à jour pour ${userId} (${userType})`);
            
            // 1. Trouver le profil pour récupérer l'ID interne (UUID/VARCHAR) et le TYPE réel
            const profile = await this._fetchAuthorProfile(userId, userType);
            
            // Déterminer la table réelle basée sur le profil trouvé (ou le type fourni)
            const isStudent = (profile && (profile.first_name !== undefined || profile.uid !== undefined)) || userType === 'student';
            const actualTable = isStudent ? 'students' : 'organizations';

            // Nettoyer updateData selon la table pour éviter les erreurs 500 (colonnes inexistantes)
            const cleanData = { ...updateData };
            if (isStudent) {
                delete cleanData.name; // Les étudiants utilisent first_name/last_name
                delete cleanData.name_org;
            } else {
                delete cleanData.first_name;
                delete cleanData.last_name;
            }

            // Vérifier les types d'identifiants pour éviter les erreurs Postgres 500
            const isUuid = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

            let query = supabase.from(actualTable).update(cleanData);

            if (profile && profile.id) {
                // Mise à jour par ID interne
                // Si l'ID n'est pas un UUID et que la colonne est UUID, Postgres plante (500)
                // On vérifie donc si c'est un UUID avant de comparer avec 'id'
                if (isUuid(profile.id)) {
                    query = query.eq('id', profile.id);
                } else if (isStudent && profile.uid) {
                    // Si l'ID n'est pas un UUID, on utilise l'UID pour un étudiant
                    query = query.eq('uid', profile.uid);
                } else {
                    // Dernier recours : matching texte sur id
                    query = query.eq('id', profile.id);
                }
            } else {
                // Fallback si _fetchAuthorProfile n'a pas renvoyé d'ID
                if (isStudent) {
                    if (isUuid(userId)) {
                        query = query.or(`id.eq.${userId},uid.eq.${userId}`);
                    } else {
                        query = query.eq('uid', userId);
                    }
                } else {
                    if (isUuid(userId)) {
                        query = query.eq('id', userId);
                    } else {
                        throw new Error("Identifiant organisation invalide (UUID requis)");
                    }
                }
            }
            
            const { data, error } = await query.select().maybeSingle();

            if (error) {
                console.error(`[socialService.updateProfile] Erreur Supabase (${actualTable}):`, error.message, error.details);
                throw new Error(`Erreur base de données: ${error.message}`);
            }
            
            if (!data) {
                console.warn(`[socialService.updateProfile] Aucun enregistrement mis à jour pour ${userId}`);
            }

            return data;
        } catch (error) {
            console.error('[socialService.updateProfile] Exception:', error.message);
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
            const { data: post } = await supabase
                .from('social_posts')
                .select('views_count')
                .eq('id', postId)
                .maybeSingle();

            if (!post) return { success: false, reason: 'post_not_found' };

            // Incrémenter via RPC atomique
            const { error: rpcError } = await supabase.rpc('increment_views', { post_id: postId });

            if (rpcError) {
                // Fallback manuel si la RPC échoue
                await supabase
                    .from('social_posts')
                    .update({ views_count: (post.views_count || 0) + 1 })
                    .eq('id', postId);
            }

            return { success: true };
        } catch (error) {
            console.error('Error incrementing view:', error);
            return { success: false };
        }
    }
};

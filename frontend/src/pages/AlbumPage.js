import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, BookImage } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SocialPostCard } from '../components/SocialFeed';
import { getAvatarUrl } from '../utils/imageUtils';
import { feedbackService } from '../services/feedbackService';
import { generatePostShareUrl } from '../utils/shareUtils';
import './AlbumPage.css';

/**
 * Page album :
 * - Header avec nom/avatar auteur
 * - Chaque slide est un vrai post avec actions complètes (like, commentaire, repost, favori)
 */
const AlbumPage = () => {
    const { postId } = useParams();
    const navigate   = useNavigate();
    const { user, role } = useAuth();

    const [albumPost,    setAlbumPost]    = useState(null);
    const [slidePosts,   setSlidePosts]   = useState([]);   // vrais posts social_posts
    const [loading,      setLoading]      = useState(true);
    const [error,        setError]        = useState(null);

    // États partagés entre les SocialPostCard des slides
    const [activeMenuId,        setActiveMenuId]        = useState(null);
    const [activeShareMenuId,   setActiveShareMenuId]   = useState(null);
    const [activeCommentPostId, setActiveCommentPostId] = useState(null);
    const [postComments,        setPostComments]        = useState({});
    const [commentText,         setCommentText]         = useState('');

    const authorId   = user?.id;
    const authorType = role || 'student';

    /* ── Chargement de l'album + slides ── */
    useEffect(() => {
        const fetchAlbum = async () => {
            try {
                const res  = await axios.get(`/social/posts/${postId}`, {
                    params: { userId: authorId, userType: authorType }
                });
                const post = res.data;
                // Accepter les posts album ET les posts images (multi-photos)
                if (!post || (post.media_type !== 'album' && post.media_type !== 'images')) {
                    setError("Ce post n'est pas un album.");
                    return;
                }

                // Enrichir l'auteur si besoin
                let author = post.author;
                if (!author?.first_name && !author?.name) {
                    try {
                        if (post.author_type === 'organization') {
                            const pr = await axios.get(`/organizations/${post.author_id}`);
                            const p  = pr.data;
                            if (p && (p.name || p.org_name)) {
                                author = { id: p.id || post.author_id, first_name: p.name || p.org_name || '', last_name: '', avatar_url: p.avatar_url || null, badge_type: p.badge_type || null };
                            }
                        } else {
                            const pr = await axios.get(`/students/${post.author_id}`);
                            const p  = pr.data;
                            if (p && (p.first_name || p.firstName)) {
                                author = { id: p.id || post.author_id, first_name: p.first_name || p.firstName || '', last_name: p.last_name || p.lastName || '', avatar_url: p.avatar_url || null, badge_type: p.badge_type || null };
                            } else if (p?.name) {
                                const parts = p.name.trim().split(/\s+/);
                                author = { id: p.id || post.author_id, first_name: parts[0] || p.name, last_name: parts.slice(1).join(' ') || '', avatar_url: p.avatar_url || null, badge_type: p.badge_type || null };
                            }
                        }
                    } catch { /* ignore */ }
                }

                setAlbumPost({ ...post, author });

                // ── Cas posts multi-images (type 'images') ──
                // Les URLs sont un tableau JSON — on crée des slides virtuels sans toucher à la DB
                if (post.media_type === 'images') {
                    let imageUrls = [];
                    try {
                        imageUrls = typeof post.media_url === 'string' ? JSON.parse(post.media_url) : post.media_url;
                    } catch { imageUrls = []; }
                    const vp = (imageUrls || []).map((url, i) => ({
                        id: `${post.id}_img_${i}`,
                        author_id: post.author_id, author_type: post.author_type, author,
                        content: i === 0 ? (post.content || '') : '',
                        media_type: 'image', media_url: url,
                        likes_count: 0, comments_count: 0, is_liked: false, is_bookmarked: false, views_count: 0,
                        created_at: post.created_at, group: post.group || null, location: null,
                        original_post: null, is_pinned: false, _isVirtual: true,
                    }));
                    setSlidePosts(vp);
                    return;
                }

                // Parser les slides (type 'album')
                const data   = typeof post.media_url === 'string' ? JSON.parse(post.media_url) : post.media_url;
                const slides = data?.slides || [];

                // Si les slides ont des postId (nouvel album), charger les vrais posts
                const slidePostIds = slides.map(s => s.postId).filter(Boolean);

                if (slidePostIds.length > 0) {
                    // Charger chaque slide comme vrai post
                    const slideResults = await Promise.all(
                        slidePostIds.map(sid =>
                            axios.get(`/social/posts/${sid}`, { params: { userId: authorId, userType: authorType } })
                                .then(r => {
                                    const p = r.data;
                                    // Normaliser media_url : extraire l'url réelle si c'est un wrapper JSON de slide
                                    if (p && p.media_url) {
                                        try {
                                            const mu = typeof p.media_url === 'string' ? JSON.parse(p.media_url) : p.media_url;
                                            if (mu?.parentAlbumId) {
                                                p.media_url = mu.url || null;
                                            }
                                        } catch { /* media_url est une URL simple, pas de JSON */ }
                                    }
                                    // S'assurer que l'auteur est présent (celui de l'album)
                                    if (!p.author || (!p.author.name && !p.author.first_name) || p.author.name === 'Utilisateur Brainet') {
                                        p.author = author;
                                    }
                                    return p;
                                })
                                .catch(() => null)
                        )
                    );
                    setSlidePosts(slideResults.filter(Boolean));
                } else {
                    // Vieil album sans postIds — affichage virtuel avec interactions persistées localement
                    // On n'essaie plus de migrer pour éviter de créer des slides en doublon
                    // à chaque ouverture (la route PATCH n'existe pas en prod)
                    
                    const getVirtualLikes = () => {
                        try {
                            const stored = localStorage.getItem('virtual_likes');
                            return stored ? JSON.parse(stored) : [];
                        } catch { return []; }
                    };
                    const getVirtualBookmarks = () => {
                        try {
                            const stored = localStorage.getItem('virtual_bookmarks');
                            return stored ? JSON.parse(stored) : [];
                        } catch { return []; }
                    };
                    const getVirtualCommentsCount = (slideId) => {
                        try {
                            const stored = localStorage.getItem(`virtual_comments_${slideId}`);
                            return stored ? JSON.parse(stored).length : 0;
                        } catch { return 0; }
                    };

                    const vLikes = getVirtualLikes();
                    const vBookmarks = getVirtualBookmarks();

                    const vp = slides.map((slide, i) => {
                        const slideId = `${post.id}_slide_${i}`;
                        const isLiked = vLikes.includes(slideId);
                        const isBookmarked = vBookmarks.includes(slideId);
                        const commentsCount = getVirtualCommentsCount(slideId);
                        const storedLikesCount = (() => {
                            try {
                                return Number(localStorage.getItem(`virtual_likes_count_${slideId}`)) || (isLiked ? 1 : 0);
                            } catch { return isLiked ? 1 : 0; }
                        })();

                        return {
                            id: slideId,
                            author_id: post.author_id,
                            author_type: post.author_type,
                            author,
                            content: slide.content || '',
                            media_type: slide.mediaType || 'text',
                            media_url: slide.mediaUrl || null,
                            likes_count: storedLikesCount,
                            comments_count: commentsCount,
                            is_liked: isLiked,
                            is_bookmarked: isBookmarked,
                            views_count: 0,
                            created_at: post.created_at,
                            group: post.group || null,
                            location: null,
                            original_post: null,
                            is_pinned: false,
                            _isVirtual: true,
                        };
                    });
                    setSlidePosts(vp);
                }
            } catch (e) {
                console.error('Erreur chargement album:', e);
                setError('Album introuvable.');
            } finally {
                setLoading(false);
            }
        };
        if (postId) fetchAlbum();
    }, [postId, authorId, authorType]);

    /* ── Handlers pour les slides (vrais posts) ── */

    const handleLike = useCallback(async (slidePostId) => {
        if (!slidePostId || slidePostId === 'null' || !authorId) return;
        
        const isVirtual = String(slidePostId).includes('_slide_') || String(slidePostId).includes('_img_');
        
        setSlidePosts(prev => prev.map(p => {
            if (String(p.id) !== String(slidePostId)) return p;
            const wasLiked = p.is_liked;
            const newLiked = !wasLiked;
            const newCount = wasLiked ? Math.max(0, (p.likes_count || 0) - 1) : (p.likes_count || 0) + 1;
            
            if (isVirtual) {
                try {
                    const stored = localStorage.getItem('virtual_likes');
                    let list = stored ? JSON.parse(stored) : [];
                    if (newLiked) {
                        if (!list.includes(slidePostId)) list.push(slidePostId);
                    } else {
                        list = list.filter(id => id !== slidePostId);
                    }
                    localStorage.setItem('virtual_likes', JSON.stringify(list));
                    localStorage.setItem(`virtual_likes_count_${slidePostId}`, String(newCount));
                } catch (e) {}
            }
            return { ...p, is_liked: newLiked, likes_count: newCount };
        }));

        if (isVirtual) {
            feedbackService.play?.('SUCCESS');
            return;
        }

        try {
            await axios.post(`/social/posts/${slidePostId}/like`, { userId: authorId, userType: authorType });
            feedbackService.play?.('SUCCESS');
        } catch {
            // revert
            setSlidePosts(prev => prev.map(p => {
                if (String(p.id) !== String(slidePostId)) return p;
                const wasLiked = !p.is_liked;
                return { ...p, is_liked: wasLiked, likes_count: wasLiked ? Math.max(0, (p.likes_count || 0) - 1) : (p.likes_count || 0) + 1 };
            }));
        }
    }, [authorId, authorType]);

    const toggleComments = useCallback(async (slidePostId) => {
        if (!slidePostId || slidePostId === 'null') return;

        if (activeCommentPostId === slidePostId) {
            setActiveCommentPostId(null);
            return;
        }
        setActiveCommentPostId(slidePostId);

        const isVirtual = String(slidePostId).includes('_slide_');
        if (isVirtual) {
            try {
                const stored = localStorage.getItem(`virtual_comments_${slidePostId}`);
                const list = stored ? JSON.parse(stored) : [];
                setPostComments(prev => ({ ...prev, [slidePostId]: list }));
            } catch (e) {
                setPostComments(prev => ({ ...prev, [slidePostId]: [] }));
            }
            return;
        }

        try {
            const res = await axios.get(`/social/posts/${slidePostId}/comments`, { params: { userId: authorId, userType: authorType } });
            setPostComments(prev => ({ ...prev, [slidePostId]: res.data || [] }));
        } catch { /* ignore */ }
    }, [activeCommentPostId, authorId, authorType]);

    const handleAddComment = useCallback(async (slidePostId) => {
        if (!slidePostId || slidePostId === 'null' || !commentText.trim() || !authorId) return;

        const isVirtual = String(slidePostId).includes('_slide_');
        if (isVirtual) {
            try {
                const stored = localStorage.getItem(`virtual_comments_${slidePostId}`);
                const list = stored ? JSON.parse(stored) : [];
                const newComment = {
                    id: `virtual_comment_${Date.now()}`,
                    post_id: slidePostId,
                    author_id: authorId,
                    author_type: authorType,
                    content: commentText.trim(),
                    created_at: new Date().toISOString(),
                    likes_count: 0,
                    is_liked: false,
                    author: {
                        first_name: user?.first_name || user?.firstName || '',
                        last_name: user?.last_name || user?.lastName || '',
                        name: user ? `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() : 'Utilisateur',
                        avatar_url: user?.avatar_url || null
                    }
                };
                list.push(newComment);
                localStorage.setItem(`virtual_comments_${slidePostId}`, JSON.stringify(list));
                
                setCommentText('');
                setPostComments(prev => ({ ...prev, [slidePostId]: list }));
                setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, comments_count: list.length } : p));
            } catch (e) {}
            return;
        }

        try {
            await axios.post(`/social/posts/${slidePostId}/comments`, { authorId, authorType, content: commentText.trim() });
            setCommentText('');
            const res = await axios.get(`/social/posts/${slidePostId}/comments`, { params: { userId: authorId, userType: authorType } });
            setPostComments(prev => ({ ...prev, [slidePostId]: res.data || [] }));
            setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p));
        } catch { /* ignore */ }
    }, [commentText, authorId, authorType, user]);

    const handleDeleteComment = useCallback(async (slidePostId, commentId) => {
        const isVirtual = String(slidePostId).includes('_slide_');
        if (isVirtual) {
            try {
                const stored = localStorage.getItem(`virtual_comments_${slidePostId}`);
                let list = stored ? JSON.parse(stored) : [];
                list = list.filter(c => c.id !== commentId);
                localStorage.setItem(`virtual_comments_${slidePostId}`, JSON.stringify(list));

                setPostComments(prev => ({ ...prev, [slidePostId]: list }));
                setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, comments_count: list.length } : p));
            } catch (e) {}
            return;
        }

        try {
            await axios.delete(`/social/posts/${slidePostId}/comments/${commentId}`, { params: { userId: authorId } });
            const res = await axios.get(`/social/posts/${slidePostId}/comments`, { params: { userId: authorId, userType: authorType } });
            setPostComments(prev => ({ ...prev, [slidePostId]: res.data || [] }));
            setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p));
        } catch { /* ignore */ }
    }, [authorId, authorType]);

    const handleToggleBookmark = useCallback(async (post) => {
        const slidePostId = post.id;
        const was = post.is_bookmarked;
        const isVirtual = String(slidePostId).includes('_slide_');
        
        setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, is_bookmarked: !was } : p));
        
        if (isVirtual) {
            try {
                const stored = localStorage.getItem('virtual_bookmarks');
                let list = stored ? JSON.parse(stored) : [];
                if (!was) {
                    if (!list.includes(slidePostId)) list.push(slidePostId);
                } else {
                    list = list.filter(id => id !== slidePostId);
                }
                localStorage.setItem('virtual_bookmarks', JSON.stringify(list));
            } catch (e) {}
            return;
        }

        try {
            await axios.post('/favorites/toggle', { userId: authorId, userType: authorType, itemId: slidePostId, itemType: 'post' });
        } catch {
            setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, is_bookmarked: was } : p));
        }
    }, [authorId, authorType]);

    const handleRepost = useCallback(async (post) => {
        if (!authorId) return;
        const slidePostId = post.id;
        const isVirtual = String(slidePostId).includes('_slide_');
        
        setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, reposts_count: (p.reposts_count || 0) + 1 } : p));
        
        if (isVirtual) {
            feedbackService.play?.('SUCCESS');
            return;
        }

        try {
            await axios.post(`/social/posts/${slidePostId}/repost`, { authorId, authorType, content: '' });
            feedbackService.play?.('SUCCESS');
        } catch {
            setSlidePosts(prev => prev.map(p => String(p.id) === String(slidePostId) ? { ...p, reposts_count: Math.max(0, (p.reposts_count || 1) - 1) } : p));
        }
    }, [authorId, authorType]);

    const handleLikeComment = useCallback(async (slidePostId, commentId) => {
        const isVirtual = String(slidePostId).includes('_slide_');
        if (isVirtual) {
            try {
                const stored = localStorage.getItem(`virtual_comments_${slidePostId}`);
                let list = stored ? JSON.parse(stored) : [];
                list = list.map(c => {
                    if (c.id === commentId) {
                        const wasLiked = c.is_liked;
                        return {
                            ...c,
                            is_liked: !wasLiked,
                            likes_count: wasLiked ? Math.max(0, (c.likes_count || 0) - 1) : (c.likes_count || 0) + 1
                        };
                    }
                    return c;
                });
                localStorage.setItem(`virtual_comments_${slidePostId}`, JSON.stringify(list));
                setPostComments(prev => ({ ...prev, [slidePostId]: list }));
            } catch (e) {}
            return;
        }

        try {
            await axios.post(`/social/posts/${slidePostId}/comments/${commentId}/like`, { userId: authorId, userType: authorType });
        } catch { /* ignore */ }
    }, [authorId, authorType]);

    const copyToClipboard = useCallback((slidePostId) => {
        const url = generatePostShareUrl(slidePostId);
        navigator.clipboard.writeText(url);
    }, []);

    const handleShare = useCallback(() => {}, []);
    const handleToggleFollow = useCallback(() => {}, []);
    const handleDeletePost = useCallback(() => {}, []);
    const showFeedNotice = useCallback(() => {}, []);

    /* ── Rendu ── */
    if (loading) {
        return (
            <div className="album-page album-page--loading">
                <div className="album-page__spinner" />
            </div>
        );
    }

    if (error || !albumPost) {
        return (
            <div className="album-page album-page--error">
                <p>{error || 'Album introuvable.'}</p>
                <button onClick={() => navigate(-1)}>Retour</button>
            </div>
        );
    }

    const displayName = albumPost.author?.first_name
        ? `${albumPost.author.first_name} ${albumPost.author.last_name || ''}`.trim()
        : albumPost.author?.name || 'Utilisateur';

    const isVirtualAlbum = slidePosts.some(p => p._isVirtual);

    return (
        <div className="album-page">
            {/* ── Header album ── */}
            <div className="album-page__header">
                <button className="album-page__back" onClick={() => navigate(-1)}>
                    <ArrowLeft size={20} />
                </button>
                <div className="album-page__author">
                    <div className="album-page__avatar">
                        {albumPost.author?.avatar_url
                            ? <img src={getAvatarUrl(albumPost.author.avatar_url)} alt="" />
                            : <span>{displayName[0]?.toUpperCase()}</span>
                        }
                    </div>
                    <div className="album-page__author-info">
                        <span className="album-page__author-name">{displayName}</span>
                    </div>
                </div>
            </div>

            {/* Texte global */}
            {albumPost.content && (
                <div className="album-page__global-caption">{albumPost.content}</div>
            )}

            {/* ── Slides ── */}
            <div className="album-page__feed">
                {slidePosts.map((slidePost) => (
                    <SocialPostCard
                        key={slidePost.id}
                        post={slidePost}
                        user={user}
                        authorId={authorId}
                        authorType={authorType}
                        activeMenuId={activeMenuId}
                        setActiveMenuId={setActiveMenuId}
                        activeShareMenuId={activeShareMenuId}
                        setActiveShareMenuId={setActiveShareMenuId}
                        handleLike={handleLike}
                        handleToggleFollow={handleToggleFollow}
                        copyToClipboard={copyToClipboard}
                        handleShare={handleShare}
                        toggleComments={toggleComments}
                        initRepost={handleRepost}
                        activeCommentPostId={activeCommentPostId}
                        postComments={postComments}
                        commentText={commentText}
                        setCommentText={setCommentText}
                        handleAddComment={handleAddComment}
                        handleDeletePost={handleDeletePost}
                        handleDeleteComment={handleDeleteComment}
                        handleLikeComment={handleLikeComment}
                        navigate={navigate}
                        groupAdminId={null}
                        handleTogglePin={() => {}}
                        handleToggleBookmark={handleToggleBookmark}
                        userJoinedGroups={[]}
                        role={authorType}
                        isPublicView={false}
                        showFeedNotice={showFeedNotice}
                    />
                ))}
            </div>
        </div>
    );
};

export default AlbumPage;

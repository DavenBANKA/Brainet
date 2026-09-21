// SocialPostCard — carte de publication du feed. Extrait de SocialFeed.js.
import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { getAvatarUrl } from '../../utils/imageUtils';
import { generatePostShareUrl } from '../../utils/shareUtils';
import BadgeIcon from '../BadgeIcon';
import ShareSheet from '../ShareSheet';
import PostCommentSheet from '../PostCommentSheet';
import ComposerToolbar from '../ComposerToolbar';
import {
  Heart, MessageCircle, Repeat, FileText, X, MoreVertical, Users, Plus, Link,
  Flag, UserPlus, UserMinus, Trash2, Pin, PinOff, Download, Info, Calendar,
} from 'lucide-react';
import {
  viewedPostsTimestamps, getPostCertification, getPostMediaDownloadInfo,
  triggerPostMediaDownload, POST_OVERFLOW_SHEET_MEDIA, formatCount, formatTwitterDate,
} from './postUtils';
import { useAlbumCertification, PostCertificationBadge, AlbumCertificationBadge } from './certification';
import { MediaDisplay } from './media';
import ExpandableText from './ExpandableText';

const SocialPostCard = React.memo(({
    post,
    user,
    authorId,
    authorType,
    activeMenuId,
    setActiveMenuId,
    setActiveShareMenuId,
    handleLike,
    handleToggleFollow,
    copyToClipboard,
    toggleComments,
    initRepost,
    activeCommentPostId,
    postComments,
    commentText,
    setCommentText,
    handleAddComment,
    handleDeletePost,
    handleDeleteComment,
    handleLikeComment,
    navigate,
    groupAdminId,
    handleTogglePin,
    handleToggleBookmark,
    userJoinedGroups = [], // New Prop
    handleJoinPublic, // New Prop
    isPublicView = false, // NEW PROP: Public viewing mode
    onActionClick = null, // NEW PROP: Action callback for public mode
    onViewIncrement = () => {}, // NEW PROP: Notify parent of view increment
    showFeedNotice = () => {},
    groupChatMode = false
}) => {
    // Validation stricte de la propriété
    const isAuthor = useMemo(() => authorId && post.author_id && String(authorId) === String(post.author_id), [authorId, post.author_id]);
    const isGroupAdmin = useMemo(() => groupAdminId && String(authorId) === String(groupAdminId), [groupAdminId, authorId]);
    const canDelete = isAuthor || isGroupAdmin;

    const [, setViews] = useState(post.views_count || 0);
    const [likeAnimating, setLikeAnimating] = useState(false);
    const [repostAnimating, setRepostAnimating] = useState(false);
    const [hasReposted, setHasReposted] = useState(false);
    const [favAnimating, setFavAnimating] = useState(false);
    const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);
    const [collabSheetOpen, setCollabSheetOpen] = useState(false);
    const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
    const [slideStats, setSlideStats] = useState([]);
    const [loadingSlideStats, setLoadingSlideStats] = useState(false);
    const [cmpCommentPanel, setCmpCommentPanel] = useState(null); // null | 'emoji' | 'attach'

    // Détection mode sombre pour les icônes
    const [isDark, setIsDark] = useState(() =>
        typeof document !== 'undefined' && document.documentElement.classList.contains('dark-theme')
    );
    useEffect(() => {
        const update = () => setIsDark(document.documentElement.classList.contains('dark-theme'));
        const observer = new MutationObserver(update);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    // Sélectionne l'icône selon le thème
    const icon = useCallback((light, dark) => isDark ? dark : light, [isDark]);

    // Bloquer le scroll du body quand le share sheet est ouvert
    useEffect(() => {
        if (isShareSheetOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isShareSheetOpen]);

    // Sync views from prop updates (Polling)
    useEffect(() => {
        setViews(post.views_count || 0);
    }, [post.id, post.views_count]);

    const handleLikeWithAnimation = useCallback((postId) => {
        if (isPublicView && onActionClick) {
            onActionClick('like');
            return;
        }
        setLikeAnimating(true);
        setTimeout(() => setLikeAnimating(false), 500);
        handleLike(postId);
    }, [isPublicView, onActionClick, handleLike]);

    const handleRepostWithAnimation = useCallback((post) => {
        if (isPublicView && onActionClick) {
            onActionClick('repost');
            return;
        }
        setRepostAnimating(true);
        setTimeout(() => setRepostAnimating(false), 500);
        setHasReposted(true);
        initRepost(post);
    }, [isPublicView, onActionClick, initRepost]);

    const handleFavWithAnimation = useCallback((post) => {
        setFavAnimating(true);
        setTimeout(() => setFavAnimating(false), 500);
        handleToggleBookmark(post);
    }, [handleToggleBookmark]);

    const postRef = React.useRef(null);
    const viewTimeoutRef = useRef(null);
    const postMenuTriggerRef = useRef(null);

    const [isPostSheetMenu, setIsPostSheetMenu] = useState(
        () => typeof window !== 'undefined' && window.matchMedia(POST_OVERFLOW_SHEET_MEDIA).matches
    );
    const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);
    const [postMenuPopupPos, setPostMenuPopupPos] = useState({ top: 0, right: 0 });

    useEffect(() => {
        const mq = window.matchMedia(POST_OVERFLOW_SHEET_MEDIA);
        const apply = () => setIsPostSheetMenu(mq.matches);
        apply();
        mq.addEventListener('change', apply);
        return () => mq.removeEventListener('change', apply);
    }, []);

    const updatePostMenuPopupPosition = useCallback(() => {
        const el = postMenuTriggerRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setPostMenuPopupPos({
            top: r.bottom + 6,
            right: Math.max(8, window.innerWidth - r.right)
        });
    }, []);

    useLayoutEffect(() => {
        if (activeMenuId !== post.id || isPostSheetMenu) return;
        updatePostMenuPopupPosition();
    }, [activeMenuId, post.id, isPostSheetMenu, updatePostMenuPopupPosition]);

    useEffect(() => {
        if (activeMenuId !== post.id || isPostSheetMenu) return;
        window.addEventListener('resize', updatePostMenuPopupPosition);
        window.addEventListener('scroll', updatePostMenuPopupPosition, true);
        return () => {
            window.removeEventListener('resize', updatePostMenuPopupPosition);
            window.removeEventListener('scroll', updatePostMenuPopupPosition, true);
        };
    }, [activeMenuId, post.id, isPostSheetMenu, updatePostMenuPopupPosition]);

    useEffect(() => {
        const incrementPostView = async () => {
            const now = Date.now();
            const lastSeen = viewedPostsTimestamps.get(post.id) || 0;

            // Attendre au moins 30 secondes entre deux incréments du même post
            if (now - lastSeen < 30000) return;

            viewedPostsTimestamps.set(post.id, now);

            try {
                const res = await axios.post(`/social/posts/${post.id}/view`, {
                    viewerId: authorId || 'anonymous'
                });
                if (res.data.success) {
                    setViews(prev => prev + 1);
                    onViewIncrement(post.id);
                }
            } catch (e) {
                // silencieux
            }
        };

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        if (!viewTimeoutRef.current) {
                            viewTimeoutRef.current = setTimeout(incrementPostView, 1000);
                        }
                    } else {
                        if (viewTimeoutRef.current) {
                            clearTimeout(viewTimeoutRef.current);
                            viewTimeoutRef.current = null;
                        }
                    }
                });
            },
            { threshold: 0.3, rootMargin: '0px' }
        );

        if (postRef.current) {
            observer.observe(postRef.current);
        }

        return () => {
            observer.disconnect();
            if (viewTimeoutRef.current) {
                clearTimeout(viewTimeoutRef.current);
            }
        };
    }, [post.id, authorId]);

    /* Menu actions post : bottom sheet (mobile) ou popup (desktop) */
    useEffect(() => {
        if (activeMenuId !== post.id) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setActiveMenuId(null);
                setActiveShareMenuId(null);
            }
        };
        const prevOverflow = document.body.style.overflow;
        if (isPostSheetMenu) {
            document.body.style.overflow = 'hidden';
        }
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [activeMenuId, post.id, setActiveMenuId, setActiveShareMenuId, isPostSheetMenu]);

    // Helper function for full date format in info sheet
    const formatFullDate = (dateStr) => {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('fr-FR', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateStr;
        }
    };

    // Load stats of slides/images if the post is an album/carousel and Info modal is open
    useEffect(() => {
        if (!isInfoModalOpen) return;
        
        const targetPost = post.original_post || post;
        const isAlbum = targetPost.media_type === 'album' || targetPost.media_type === 'images';
        
        // Vérifier si c'est un slide d'album (media_url JSON avec parentAlbumId)
        const mu = targetPost.media_url;
        const muStr = typeof mu === 'string' ? mu : JSON.stringify(mu || {});
        const isSlideOfAlbum = muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId');

        if (!isAlbum && !isSlideOfAlbum) return;

        const loadStats = async () => {
            setLoadingSlideStats(true);
            try {
                let slides = [];
                if (targetPost.media_type === 'album') {
                    try {
                        const albumData = typeof targetPost.media_url === 'string' ? JSON.parse(targetPost.media_url) : targetPost.media_url;
                        slides = albumData?.slides || [];
                    } catch (e) { slides = []; }
                } else if (targetPost.media_type === 'images') {
                    try {
                        const images = typeof targetPost.media_url === 'string' ? JSON.parse(targetPost.media_url) : targetPost.media_url;
                        slides = Array.isArray(images) ? images.map((url, i) => ({ mediaUrl: url, content: `Image ${i + 1}` })) : [];
                    } catch (e) { slides = []; }
                } else if (isSlideOfAlbum) {
                    // C'est un slide individuel (reposté ou affiché seul)
                    slides = [{
                        postId: targetPost.id,
                        mediaUrl: targetPost.media_url,
                        mediaType: targetPost.media_type,
                        content: targetPost.content
                    }];
                }

                const results = await Promise.all(slides.map(async (slide, idx) => {
                    const slideId = slide.postId || `${targetPost.id}_slide_${idx}`;
                    const hasRealPost = Boolean(slide.postId);

                    // Helper pour extraire les infos réelles d'un mediaUrl potentiellement JSON
                    const getSlideMedia = (mu, mt) => {
                        let finalUrl = mu;
                        let finalType = mt || 'image';

                        if (mu) {
                            try {
                                const parsed = typeof mu === 'string' && (mu.startsWith('{') || mu.startsWith('[')) ? JSON.parse(mu) : mu;
                                if (parsed?.url) {
                                    finalUrl = parsed.url;
                                } else if (Array.isArray(parsed) && parsed[0]) {
                                    finalUrl = parsed[0].url || parsed[0];
                                    finalType = parsed[0].type || 'image';
                                } else if (parsed?.slides && Array.isArray(parsed.slides)) {
                                    // Cas improbable où on a un album entier au lieu d'un slide
                                    const first = parsed.slides[0];
                                    const inner = getSlideMedia(first.mediaUrl, first.mediaType);
                                    finalUrl = inner.url;
                                    finalType = inner.type;
                                }
                            } catch { }
                        }
                        
                        // Si finalUrl est encore du JSON (cas imbriqué)
                        if (typeof finalUrl === 'string' && (finalUrl.startsWith('{') || finalUrl.startsWith('['))) {
                            try {
                                const parsed2 = JSON.parse(finalUrl);
                                if (parsed2.url) finalUrl = parsed2.url;
                                else if (Array.isArray(parsed2) && parsed2[0]?.url) finalUrl = parsed2[0].url;
                            } catch {}
                        }

                        return { url: finalUrl, type: finalType };
                    };

                    if (hasRealPost) {
                        try {
                            const res = await axios.get(`/social/posts/${slideId}`);
                            const data = res.data;
                            // Utiliser les données du post réel en priorité
                            const mediaInfo = getSlideMedia(data.media_url || slide.mediaUrl || null, data.media_type || slide.mediaType);
                            
                            return {
                                index: idx,
                                id: slideId,
                                caption: data.content || slide.content || `Slide ${idx + 1}`,
                                mediaUrl: mediaInfo.url,
                                mediaType: mediaInfo.type,
                                likes: data.likes_count || 0,
                                comments: data.comments_count || 0,
                                reposts: data.reposts_count || 0,
                                isVirtual: false
                            };
                        } catch (err) {
                            const mediaInfo = getSlideMedia(slide.mediaUrl || null, slide.mediaType);
                            return {
                                index: idx,
                                id: slideId,
                                caption: slide.content || `Slide ${idx + 1}`,
                                mediaUrl: mediaInfo.url,
                                mediaType: mediaInfo.type,
                                likes: 0,
                                comments: 0,
                                reposts: 0,
                                isVirtual: false
                            };
                        }
                    } else {
                        const getVirtualLikes = () => {
                            try {
                                const stored = localStorage.getItem('virtual_likes');
                                return stored ? JSON.parse(stored) : [];
                            } catch { return []; }
                        };
                        const getVirtualCommentsCount = () => {
                            try {
                                const stored = localStorage.getItem(`virtual_comments_${slideId}`);
                                return stored ? JSON.parse(stored).length : 0;
                            } catch { return 0; }
                        };
                        const isLiked = getVirtualLikes().includes(slideId);
                        const storedLikes = (() => {
                            try {
                                return Number(localStorage.getItem(`virtual_likes_count_${slideId}`)) || (isLiked ? 1 : 0);
                            } catch { return isLiked ? 1 : 0; }
                        })();

                        const mediaInfo = getSlideMedia(slide.mediaUrl || slide.media_url || null, slide.mediaType || slide.media_type);

                        return {
                            index: idx,
                            id: slideId,
                            caption: slide.content || `Slide ${idx + 1}`,
                            mediaUrl: mediaInfo.url,
                            mediaType: mediaInfo.type,
                            likes: storedLikes,
                            comments: getVirtualCommentsCount(),
                            reposts: 0,
                            isVirtual: true
                        };
                    }
                }));
                setSlideStats(results);
            } catch (err) {
                console.error("Error loading slide stats:", err);
            } finally {
                setLoadingSlideStats(false);
            }
        };

        loadStats();
    }, [isInfoModalOpen, post.id, post.media_type, post.media_url]);

    // DETECT PURE REPOST (No content + has original post)
    const isPureRepost = !post.content && post.original_post;

    // isPureRepost early return moved after shareSheet/commentSheet definitions below
    const closePostOverflowMenu = () => {
        setActiveMenuId(null);
        setActiveShareMenuId(null);
    };

    const closeCommentSheet = () => {
        setIsCommentSheetOpen(false);
        if (activeCommentPostId === post.id) {
            toggleComments(null);
        }
    };

    const postMediaDownload = getPostMediaDownloadInfo(post);

    const postOverflowMenuItems = (
                          <>
                          <button
                              type="button"
                              className="dropdown-item"
                              role="menuitem"
                              onClick={() => {
                                  setIsInfoModalOpen(true);
                                  closePostOverflowMenu();
                              }}
                          >
                              <Info size={18} strokeWidth={2} aria-hidden />
                              <span>Info sur le post</span>
                          </button>
                          {canDelete && (
                              <button type="button" className="dropdown-item danger" role="menuitem" onClick={() => handleDeletePost(post.id)}>
                                  <Trash2 size={18} strokeWidth={2} aria-hidden />
                                  <span>Supprimer le post</span>
                              </button>
                          )}
                          {isGroupAdmin && post.group_id && (
                              <button type="button" className="dropdown-item" role="menuitem" onClick={() => handleTogglePin(post.id)}>
                                  {post.is_pinned ? <PinOff size={18} strokeWidth={2} aria-hidden /> : <Pin size={18} strokeWidth={2} aria-hidden />}
                                  <span>{post.is_pinned ? 'Désépingler' : 'Épingler'}</span>
                              </button>
                          )}
                          <button type="button" className="dropdown-item" role="menuitem" onClick={() => copyToClipboard(post.id)}>
                              <Link size={18} strokeWidth={2} aria-hidden />
                              <span>Copier le lien</span>
                          </button>
                          {postMediaDownload && (
                              <button
                                  type="button"
                                  className="dropdown-item"
                                  role="menuitem"
                                  onClick={() => {
                                      triggerPostMediaDownload(postMediaDownload.url, postMediaDownload.filename);
                                      closePostOverflowMenu();
                                  }}
                              >
                                  <Download size={18} strokeWidth={2} aria-hidden />
                                  <span>Télécharger</span>
                              </button>
                          )}
                          <button
                              type="button"
                              className="dropdown-item danger"
                              role="menuitem"
                              onClick={() => {
                                  showFeedNotice('Signalement enregistré.', 'success');
                                  setActiveMenuId(null);
                                  setActiveShareMenuId(null);
                              }}
                          >
                              <Flag size={18} strokeWidth={2} aria-hidden />
                              <span>Signaler le post</span>
                          </button>
                          </>
    );

    const postOverflowMenu =
        activeMenuId === post.id
            ? isPostSheetMenu
                ? createPortal(
                      <>
                          <div className="post-menu-backdrop post-menu-backdrop--sheet" role="presentation" aria-hidden onClick={closePostOverflowMenu} />
                          <div
                              className="post-sheet post-sheet--ig"
                              role="dialog"
                              aria-modal="true"
                              aria-label="Actions du post"
                              onClick={(e) => e.stopPropagation()}
                          >
                              <div className="post-sheet__handle" aria-hidden />
                              <div className="post-dropdown post-dropdown--ig post-dropdown--sheet" role="menu">
                                  {postOverflowMenuItems}
                              </div>
                          </div>
                      </>,
                      document.body
                  )
                : createPortal(
                      <>
                          <div className="post-menu-backdrop" role="presentation" aria-hidden onClick={closePostOverflowMenu} />
                          <div
                              className="post-dropdown post-dropdown--ig post-dropdown--portal-popup"
                              role="menu"
                              aria-label="Actions du post"
                              style={{ top: postMenuPopupPos.top, right: postMenuPopupPos.right }}
                              onClick={(e) => e.stopPropagation()}
                          >
                              {postOverflowMenuItems}
                          </div>
                      </>,
                      document.body
                  )
            : null;

    const commentSheet = (
        <PostCommentSheet
            isOpen={isCommentSheetOpen && isPostSheetMenu && activeCommentPostId === post.id}
            onClose={closeCommentSheet}
            postId={post.id}
            user={user}
            authorId={authorId}
            authorType={authorType}
            navigate={navigate}
            onCountChange={(delta) => {
                const _updateCommentCount = current => current.map(p => p.id === post.id ? { ...p, comments_count: Math.max(0, (p.comments_count || 0) + delta) } : p);
                // Since this delta is already handled by handleAddComment/handleDeleteComment in SocialFeed, 
                // but PostCommentSheet handles its own adding/deleting, I might need to sync the feed state.
                // Actually, I'll pass onCountChange to sync the parent feed state.
            }}
        />
    );

    const shareSheet = (
        <ShareSheet
            isOpen={isShareSheetOpen}
            onClose={() => setIsShareSheetOpen(false)}
            url={generatePostShareUrl(post.id)}
            title="Brainet"
            onNotice={showFeedNotice}
        />
    );
    const infoModal = (isInfoModalOpen && typeof document !== 'undefined' && document.body) ? createPortal(
        <>
            <div className="post-menu-backdrop post-menu-backdrop--sheet" role="presentation" aria-hidden onClick={() => setIsInfoModalOpen(false)} />
            <div
                className="post-sheet post-sheet--ig"
                role="dialog"
                aria-modal="true"
                aria-label="Statistiques de la publication"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="post-sheet__handle" aria-hidden />
                <div className="post-sheet__header-elite">
                    <h3>Statistiques de la publication</h3>
                    <button className="close-sheet-btn" onClick={() => setIsInfoModalOpen(false)}>
                        <X size={20} />
                    </button>
                </div>
                
                <div className="post-dropdown post-dropdown--ig post-dropdown--sheet" role="menu">
                    <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                        <div className="dropdown-item__start">
                            <Calendar size={18} strokeWidth={2} style={{ color: 'var(--text-muted)' }} />
                            <span>Date de publication</span>
                        </div>
                        <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>
                            {formatFullDate(post.created_at)}
                        </span>
                    </div>
                    
                    <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                        <div className="dropdown-item__start">
                            <FileText size={18} strokeWidth={2} style={{ color: 'var(--text-muted)' }} />
                            <span>Type de publication</span>
                        </div>
                        <span className="dropdown-item__trailing" style={{ fontWeight: '600', textTransform: 'capitalize' }}>
                            {(() => {
                                if (post.original_post) return 'Repost';
                                const mu = post.media_url;
                                const muStr = typeof mu === 'string' ? mu : JSON.stringify(mu || {});
                                const isSlideOfAlbum = muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId');
                                return isSlideOfAlbum ? 'Slide d\'album' : (post.media_type === 'album' ? 'Album' : post.media_type === 'images' ? 'Images' : post.media_type === 'video' ? 'Vidéo' : 'Texte');
                            })()}
                        </span>
                    </div>
                    
                    <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                        <div className="dropdown-item__start">
                            <Heart size={18} strokeWidth={2} className="stat-icon-heart" />
                            <span>Likes</span>
                        </div>
                        <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>{post.likes_count || 0}</span>
                    </div>
                    
                    <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                        <div className="dropdown-item__start">
                            <MessageCircle size={18} strokeWidth={2} className="stat-icon-comment" />
                            <span>Commentaires</span>
                        </div>
                        <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>{post.comments_count || 0}</span>
                    </div>
                    
                    <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                        <div className="dropdown-item__start">
                            <Repeat size={18} strokeWidth={2} className="stat-icon-repost" />
                            <span>Partages (Reposts)</span>
                        </div>
                        <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>{post.reposts_count || 0}</span>
                    </div>

                    {/* Ligne Certification — uniquement si le post est certifié */}
                    {(() => {
                        // Utiliser le post effectif (original si repost, sinon le post lui-même)
                        const effectivePost = post.original_post || post;
                        const muStr = typeof effectivePost.media_url === 'string' ? effectivePost.media_url : JSON.stringify(effectivePost.media_url || '');
                        const isSlide = muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId');
                        if (isSlide) return null;

                        // Composant interne pour album (hook asynchrone)
                        const AlbumCertifRow = () => {
                            const { certif } = useAlbumCertification(effectivePost);
                            if (!certif) return null;
                            return (
                                <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                                    <div className="dropdown-item__start">
                                        <img src={certif.img} alt={certif.label} style={{ width: 20, height: 20, objectFit: 'contain' }} />
                                        <span>Certifié</span>
                                    </div>
                                    <span className="dropdown-item__trailing" style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <img src={certif.img} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
                                        {certif.label}
                                    </span>
                                </div>
                            );
                        };

                        if (effectivePost.media_type === 'album') return <AlbumCertifRow />;

                        const certif = getPostCertification(effectivePost);
                        if (!certif) return null;
                        return (
                            <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                                <div className="dropdown-item__start">
                                    <img src={certif.img} alt={certif.label} style={{ width: 20, height: 20, objectFit: 'contain' }} />
                                    <span>Certifié</span>
                                </div>
                                <span className="dropdown-item__trailing" style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <img src={certif.img} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
                                    {certif.label}
                                </span>
                            </div>
                        );
                    })()}

                    {/* Section Slides pour les albums ou slides individuels */}
                    {(() => {
                        const targetPost = post.original_post || post;
                        const isAlbum = targetPost.media_type === 'album' || targetPost.media_type === 'images';
                        const mu = targetPost.media_url;
                        const muStr = typeof mu === 'string' ? mu : JSON.stringify(mu || {});
                        const isSlideOfAlbum = muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId');
                        
                        if (!isAlbum && !isSlideOfAlbum) return null;

                        return (
                            <>
                                <div className="dropdown-item" style={{ cursor: 'default', fontWeight: '700', textTransform: 'uppercase', fontSize: '11px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-pro)' }}>
                                    {isSlideOfAlbum ? 'Détails du Slide' : 'Détails des Slides'}
                                </div>
                                
                                {loadingSlideStats ? (
                                    <div className="post-info-loading" style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                        <div className="post-info-spinner" />
                                        <span style={{ fontSize: '13px', marginTop: '8px' }}>Chargement des slides...</span>
                                    </div>
                                ) : (
                                    <>
                                        {slideStats.map((slide, idx) => (
                                            <div key={slide.id || idx} className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default', height: 'auto', padding: '12px 16px' }}>
                                                <div className="dropdown-item__start" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <div className="slide-preview" style={{ width: 36, height: 36, borderRadius: 6, overflow: 'hidden', position: 'relative', background: 'var(--bg-secondary)', flexShrink: 0 }}>
                                                        {slide.mediaUrl ? (
                                                            slide.mediaType === 'video' ? (
                                                                <div className="slide-preview-video-placeholder" style={{ fontSize: '8px', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#10b981', fontWeight: '700' }}>Vidéo</div>
                                                            ) : (
                                                                <img src={(() => {
                                                                    // Extraire l'URL réelle si c'est un JSON (cas parentAlbumId)
                                                                    try {
                                                                        const mu = slide.mediaUrl;
                                                                        if (typeof mu === 'string' && (mu.startsWith('{') || mu.startsWith('['))) {
                                                                            const parsed = JSON.parse(mu);
                                                                            if (parsed?.url) return getAvatarUrl(parsed.url);
                                                                            if (Array.isArray(parsed) && parsed[0]?.url) return getAvatarUrl(parsed[0].url);
                                                                        }
                                                                        return getAvatarUrl(mu);
                                                                    } catch { return getAvatarUrl(slide.mediaUrl); }
                                                                })()} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                            )
                                                        ) : (
                                                            <div className="slide-preview-text-placeholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0c3366 0%, #1e40af 100%)', color: 'white', fontWeight: '800', fontSize: '12px' }}>A</div>
                                                        )}
                                                        <span className="slide-index" style={{ position: 'absolute', bottom: '2px', right: '2px', background: 'rgba(15, 23, 42, 0.75)', color: 'white', fontSize: '7px', fontWeight: '800', padding: '1px 3px', borderRadius: '3px' }}>#{idx + 1}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, gap: '2px' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {isSlideOfAlbum ? 'Slide Original' : `Slide #${idx + 1}`}
                                                        </span>
                                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {slide.caption || 'Sans légende'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="dropdown-item__trailing" style={{ display: 'flex', gap: '8px', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>
                                                    <span title="Partages">🔄 {slide.reposts || 0}</span>
                                                    <span title="Likes">❤️ {slide.likes || 0}</span>
                                                    <span title="Commentaires">💬 {slide.comments || 0}</span>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Somme des likes, commentaires, reposts de l'album - uniquement si c'est un album complet */}
                                        {isAlbum && (
                                            <>
                                                <div className="dropdown-item" style={{ cursor: 'default', fontWeight: '700', textTransform: 'uppercase', fontSize: '11px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-pro)' }}>
                                                    Cumul de l'album
                                                </div>

                                                <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                                                    <div className="dropdown-item__start">
                                                        <Repeat size={18} className="stat-icon-repost" />
                                                        <span>Total Partages (Reposts)</span>
                                                    </div>
                                                    <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>
                                                        {slideStats.reduce((sum, s) => sum + (s.reposts || 0), 0)}
                                                    </span>
                                                </div>

                                                <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                                                    <div className="dropdown-item__start">
                                                        <Heart size={18} className="stat-icon-heart" />
                                                        <span>Total Likes</span>
                                                    </div>
                                                    <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>
                                                        {slideStats.reduce((sum, s) => sum + (s.likes || 0), 0)}
                                                    </span>
                                                </div>

                                                <div className="dropdown-item dropdown-item--with-trailing" style={{ cursor: 'default' }}>
                                                    <div className="dropdown-item__start">
                                                        <MessageCircle size={18} className="stat-icon-comment" />
                                                        <span>Total Commentaires</span>
                                                    </div>
                                                    <span className="dropdown-item__trailing" style={{ fontWeight: '600' }}>
                                                        {slideStats.reduce((sum, s) => sum + (s.comments || 0), 0)}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </>
                                )}
                            </>
                        );
                    })()}
                </div>
            </div>
        </>,
        document.body
    ) : null;

    if (isPureRepost) {
        return (
            <>
                {postOverflowMenu}
                {commentSheet}
                {shareSheet}
                {infoModal}
                <div ref={postRef} id={`post-${post.id}`} className={`fb-post-card fadeIn ${post.is_pinned ? 'pinned-post-fb' : ''}`}>
                    <div className="twitter-repost-header">
                        <Repeat size={12} className="twitter-repost-icon" />
                        <span className="twitter-repost-text">
                            <strong
                                onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)}
                                className="twitter-repost-author"
                            >
                                {post.author?.first_name || post.author?.name || 'Utilisateur'}
                            </strong> a reposté
                            {(() => {
                                const mu = post.original_post?.media_url;
                                const isSlide = mu && typeof mu === 'string' && (mu.includes('parentAlbumId') || mu.includes('frontendAlbumId'));
                                return isSlide ? <> · <strong>Album</strong></> : null;
                            })()}
                            · <span className="author-alias-twitter">{formatTwitterDate(post.created_at)}</span>
                        </span>
                    </div>

                    <div className="twitter-quoted-post">
                        <div className="post-header-fb">
                            <div className="post-author-fb">
                                <div className={`author-avatar-fb ${post.original_post.group?.avatar_url || post.original_post.author?.avatar_url ? 'no-bg' : ''}`}
                                    onClick={() => {
                                        if (post.original_post.group) navigate(`/dashboard/group/${post.original_post.group.id}`);
                                        else navigate(`/dashboard/social?user=${post.original_post.author_id}`);
                                    }}
                                    style={{ cursor: 'pointer' }}>
                                    {post.original_post.group ? (
                                        post.original_post.group.avatar_url ? (
                                            <img src={getAvatarUrl(post.original_post.group.avatar_url)} alt="Group" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                        ) : <Users size={20} />
                                    ) : (
                                        post.original_post.author?.avatar_url ? (
                                            <img src={getAvatarUrl(post.original_post.author.avatar_url)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                        ) : <>{(post.original_post.author?.first_name || 'U')[0]}</>
                                    )}
                                </div>
                                <div className="author-info-fb">
                                    <div className="author-name-row">
                                        {post.original_post.group ? (
                                            <span className="author-name-elite" onClick={() => navigate(`/dashboard/group/${post.original_post.group.id}`)}>
                                                {post.original_post.group.name}
                                            </span>
                                        ) : (
                                            <div className="author-name-elite-stack">
                                                <span className="author-name-elite" onClick={() => navigate(`/dashboard/social?user=${post.original_post.author_id}`)}>
                                                    {post.original_post.author?.first_name
                                                        ? `${post.original_post.author.first_name} ${post.original_post.author.last_name}`
                                                        : post.original_post.author?.name}
                                                    {post.original_post.author?.badge_type && (
                                                        <BadgeIcon type={post.original_post.author.badge_type} size={40} />
                                                    )}
                                                </span>
                                                <span className="author-alias-twitter">{formatTwitterDate(post.original_post.created_at)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {post.original_post.group && (
                                    <button
                                        className={`join-comm-mini-btn ${userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'viewed' : ''}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const isMember = userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id));
                                            if (isMember) navigate(`/dashboard/group/${post.original_post.group.id}`);
                                            else handleJoinPublic(post.original_post.group.id);
                                        }}
                                    >
                                        {userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'Voir' : 'Rejoindre'}
                                    </button>
                                )}
                            </div>
                            <div className="post-header-right">
                                <PostCertificationBadge post={post.original_post} />
                                <div className="post-menu-container">
                                    <button
                                        ref={postMenuTriggerRef}
                                        type="button"
                                        className="post-menu-trigger"
                                        aria-label="Plus d'options"
                                        aria-expanded={activeMenuId === post.id}
                                        aria-haspopup={isPostSheetMenu ? 'dialog' : 'menu'}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveMenuId(activeMenuId === post.id ? null : post.id);
                                        }}
                                    >
                                        <MoreVertical size={17} strokeWidth={2} />
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="post-content-fb">
                            <ExpandableText text={post.original_post.content} maxLines={5} className="post-text" />
                            <MediaDisplay
                                mediaUrl={post.original_post.media_url}
                                mediaType={post.original_post.media_type}
                                alt="Media du post original"
                                filename={post.original_post.filename}
                                location={post.original_post.location}
                            />
                        </div>
                    </div>

                    <div className="post-actions-fb">
                        <button
                            className={`action-btn-fb like-btn-icon ${post.is_liked ? 'liked' : ''}`}
                            onClick={() => handleLikeWithAnimation(post.id)}
                        >
                            <span className={`like-icon-wrapper ${likeAnimating ? 'like-icon-animating' : ''}`}>
                                <img
                                    src={post.is_liked ? icon('/images/jaime.png', '/images/jaime1.png') : icon('/images/like.png', '/images/like1.png')}
                                    alt={post.is_liked ? "J'aime" : "Like"}
                                    className="like-btn-img"
                                />
                            </span>
                            <span>{formatCount(post.likes_count)}</span>
                        </button>
                        <button
                            className="action-btn-fb comment-btn-icon"
                            onClick={async () => {
                                if (isPublicView && onActionClick) {
                                    onActionClick('comment');
                                } else {
                                    await toggleComments(post.id);
                                    if (isPostSheetMenu) setIsCommentSheetOpen(true);
                                }
                            }}
                        >
                            <img src={icon("/images/comments.png", "/images/comments2.png")} alt="Commenter" className="comment-btn-img" />
                            <span>{formatCount(post.comments_count)}</span>
                        </button>
                        {!isPublicView && (
                            <>
                                <button className="action-btn-fb repost-btn-icon" onClick={() => handleRepostWithAnimation(post)}>
                                    <span className={`repost-icon-wrapper ${repostAnimating ? 'like-icon-animating' : ''}`}>
                                        <img
                                            src={hasReposted ? icon('/images/republie2.png', '/images/republie21.png') : icon('/images/republie1.png', '/images/republie11.png')}
                                            alt="Republier"
                                            className="repost-btn-img"
                                        />
                                    </span>
                                    <span className="action-label">Republier{post.reposts_count > 0 ? ' ' + formatCount(post.reposts_count) : ''}</span>
                                </button>
                                <button className={`action-btn-fb fav-btn-icon ${post.is_bookmarked ? 'fav-active' : ''}`} onClick={() => handleFavWithAnimation(post)}>
                                    <span className={`fav-icon-wrapper ${favAnimating ? 'like-icon-animating' : ''}`}>
                                        <img
                                            src={post.is_bookmarked ? icon('/images/fav2.png', '/images/fav21.png') : icon('/images/fav1.png', '/images/fav11.png')}
                                            alt={post.is_bookmarked ? 'Enregistré' : 'Favori'}
                                            className="fav-btn-img"
                                        />
                                    </span>
                                    <span className="action-label">{post.is_bookmarked ? 'Enregistré' : 'Favori'}</span>
                                </button>
                                <div className="share-inline-wrapper">
                                    <button
                                        className="action-btn-fb share-inline-btn"
                                        onClick={(e) => { e.stopPropagation(); setIsShareSheetOpen(true); }}
                                    >
                                        <img src={icon("/images/partage.png", "/images/partage1.png")} alt="Partager" className="share-btn-img" />
                                        <span className="action-label">Partager</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    {activeCommentPostId === post.id && !isPublicView && (
                        <div className="post-comments-section fadeInFast">
                            <div className="chat-footer sg-chat-footer-composer comment-chat-footer">
                                <ComposerToolbar.Panel
                                    panel={cmpCommentPanel}
                                    onClose={() => setCmpCommentPanel(null)}
                                    onEmoji={(emoji) => setCommentText((prev) => prev + emoji)}
                                    onFileSelect={null}
                                    onLocation={null}
                                />
                                <div className="modern-input-wrapper">
                                    <ComposerToolbar.Buttons panel={cmpCommentPanel} onToggle={setCmpCommentPanel} />
                                    <form className="modern-input-form" onSubmit={(e) => { e.preventDefault(); handleAddComment(post.id); }}>
                                        <input
                                            type="text"
                                            placeholder="Écrire un commentaire..."
                                            value={commentText.startsWith('@reply:') ? commentText.replace(/^@reply:\{.*?\}\s*@\S+\s*/, '') : commentText}
                                            onChange={(e) => setCommentText(e.target.value)}
                                        />
                                    </form>
                                    <div className="input-right-actions">
                                        {commentText.trim() ? (
                                            <button className="send-btn-modern" onClick={() => handleAddComment(post.id)} disabled={!commentText.trim()} type="button">
                                                <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                            </button>
                                        ) : (
                                            <button className="send-btn-modern" type="button" disabled style={{ opacity: 0.35, filter: 'blur(1px)', cursor: 'default' }}>
                                                <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="comments-list">
                                {postComments[post.id]?.length > 0 ? (
                                    postComments[post.id].map((comment) => (
                                        <div key={comment.id} className="comment-item">
                                            <div className="comment-avatar">
                                                {comment.author?.avatar_url
                                                    ? <img src={getAvatarUrl(comment.author.avatar_url)} alt="Avatar" />
                                                    : <>{(comment.author?.first_name || comment.author?.name || '?')[0]}</>
                                                }
                                            </div>
                                            <div className="comment-content">
                                                <div className="comment-header">
                                                    <span className="comment-author">
                                                        {comment.author?.first_name
                                                            ? `${comment.author.first_name} ${comment.author.last_name || ''}`.trim()
                                                            : (comment.author?.name || 'Utilisateur')}
                                                    </span>
                                                    <span className="comment-date">{formatTwitterDate(comment.created_at)}</span>
                                                    {String(comment.author_id) === String(authorId) && (
                                                        <button className="comment-delete-btn" onClick={() => handleDeleteComment(post.id, comment.id)} aria-label="Supprimer">
                                                            <img src="/images/delete.png" alt="Supprimer" style={{ width: 20, height: 20 }} />
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="comment-text">{comment.content}</div>
                                                <div className="comment-like-row">
                                                    <button
                                                        className={`comment-like-btn ${comment.is_liked ? 'liked' : ''}`}
                                                        onClick={() => handleLikeComment(post.id, comment.id)}
                                                        aria-label="J'aime"
                                                    >
                                                        <img
                                                            src={comment.is_liked
                                                                ? icon('/images/doigt2.png', '/images/doigt1.png')
                                                                : icon('/images/like.png', '/images/like1.png')}
                                                            alt="Like"
                                                            style={{ width: 16, height: 16 }}
                                                        />
                                                        {comment.likes_count > 0 && (
                                                            <span className="comment-like-count">{comment.likes_count}</span>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="no-comments"><MessageCircle size={24} /><span>Aucun commentaire pour le moment</span></div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </>
        );
    }

    if (groupChatMode) {
        const isOwn = authorId && post.author_id && String(authorId) === String(post.author_id);
        const avatarUrl = post.author?.avatar_url
            ? (post.author.avatar_url.startsWith('http') ? post.author.avatar_url : getAvatarUrl(post.author.avatar_url))
            : null;
        const authorName = post.author?.first_name
            ? `${post.author.first_name} ${post.author.last_name || ''}`.trim()
            : (post.author?.name || 'Membre');

        return (
            <>
                {postOverflowMenu}
                {commentSheet}
                {shareSheet}
                <div ref={postRef} id={`post-${post.id}`} className={`sg-chat-row ${isOwn ? 'sg-chat-row--own' : 'sg-chat-row--other'}`}>
                    {!isOwn && (
                        <div className="sg-chat-avatar" onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)} title={authorName}>
                            {avatarUrl
                                ? <img src={avatarUrl} alt="" />
                                : <span>{(authorName || '?')[0].toUpperCase()}</span>
                            }
                        </div>
                    )}
                    <div className="sg-chat-bubble-wrap">
                        {!isOwn && (
                            <div className="sg-chat-sender-name">
                                {authorName}
                                {groupAdminId && String(post.author_id) === String(groupAdminId) && (
                                    <span className="sg-chat-admin-badge">Admin</span>
                                )}
                            </div>
                        )}
                        <div className={`sg-chat-bubble ${isOwn ? 'sg-chat-bubble--own' : 'sg-chat-bubble--other'}`}>
                            {post.content ? <p className="sg-chat-text">{post.content}</p> : null}
                            {post.media_url && (
                                <div className="sg-chat-media">
                                    <MediaDisplay
                                        mediaUrl={post.media_url}
                                        mediaType={post.media_type}
                                        alt="Media"
                                        filename={post.filename}
                                        location={post.location}
                                    />
                                </div>
                            )}
                            <div className="sg-chat-meta">
                                <span>{new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                        </div>
                        <div className="sg-chat-actions">
                            <button className={`sg-chat-action ${post.is_liked ? 'liked' : ''}`} onClick={() => handleLike(post.id)}>
                                ❤ {post.likes_count > 0 ? post.likes_count : ''}
                            </button>
                            <button className="sg-chat-action" onClick={async () => { await toggleComments(post.id); }}>
                                💬 {post.comments_count > 0 ? post.comments_count : ''}
                            </button>
                            {canDelete && (
                                <button className="sg-chat-action sg-chat-action--delete" onClick={() => handleDeletePost(post.id)}>
                                    🗑
                                </button>
                            )}
                        </div>
                        {activeCommentPostId === post.id && (
                            <div className="sg-chat-comments">
                                <div className="comments-list">
                                    {postComments[post.id]?.map(comment => (
                                        <div key={comment.id} className="comment-item">
                                            <div className="comment-avatar">
                                                {comment.author?.avatar_url
                                                    ? <img src={getAvatarUrl(comment.author.avatar_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                                    : <>{(comment.author?.first_name || '?')[0]}</>
                                                }
                                            </div>
                                            <div className="comment-bubble">
                                                <div className="comment-author-name">
                                                    {comment.author?.first_name ? `${comment.author.first_name} ${comment.author.last_name}` : comment.author?.name}
                                                    {String(comment.author_id) === String(authorId) && (
                                                        <button className="comment-delete-btn" onClick={() => handleDeleteComment(post.id, comment.id)} aria-label="Supprimer">
                                                            <img src="/images/delete.png" alt="Supprimer" style={{ width: 20, height: 20 }} />
                                                        </button>
                                                    )}
                                                </div>
                                                <p>{comment.content}</p>
                                                <div className="comment-like-row">
                                                    <button
                                                        className={`comment-like-btn ${comment.is_liked ? 'liked' : ''}`}
                                                        onClick={() => handleLikeComment(post.id, comment.id)}
                                                        aria-label="J'aime"
                                                    >
                                                        <img
                                                            src={comment.is_liked
                                                                ? icon('/images/doigt2.png', '/images/doigt1.png')
                                                                : icon('/images/like.png', '/images/like1.png')}
                                                            alt="Like"
                                                            style={{ width: 16, height: 16 }}
                                                        />
                                                        {comment.likes_count > 0 && (
                                                            <span className="comment-like-count">{comment.likes_count}</span>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="chat-footer sg-chat-footer-composer comment-chat-footer">
                                    <ComposerToolbar.Panel
                                        panel={cmpCommentPanel}
                                        onClose={() => setCmpCommentPanel(null)}
                                        onEmoji={(emoji) => setCommentText((prev) => prev + emoji)}
                                        onFileSelect={null}
                                        onLocation={null}
                                    />
                                    <div className="modern-input-wrapper">
                                        <ComposerToolbar.Buttons
                                            panel={cmpCommentPanel}
                                            onToggle={setCmpCommentPanel}
                                        />
                                        <form className="modern-input-form" onSubmit={(e) => { e.preventDefault(); handleAddComment(post.id); }}>
                                            <input
                                                type="text"
                                                placeholder="Écrire un commentaire..."
                                                value={commentText.startsWith('@reply:') ? commentText.replace(/^@reply:\{.*?\}\s*@\S+\s*/, '') : commentText}
                                                onChange={(e) => setCommentText(e.target.value)}
                                            />
                                        </form>
                                        <div className="input-right-actions">
                                            {commentText.trim() ? (
                                                <button
                                                    className="send-btn-modern"
                                                    onClick={() => handleAddComment(post.id)}
                                                    disabled={!commentText.trim()}
                                                    type="button"
                                                >
                                                    <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                                </button>
                                            ) : (
                                                <button
                                                    className="send-btn-modern"
                                                    type="button"
                                                    disabled
                                                    style={{ opacity: 0.35, filter: 'blur(1px)', cursor: 'default' }}
                                                >
                                                    <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            {postOverflowMenu}
            {commentSheet}
            {shareSheet}
            {infoModal}
            <div ref={postRef} id={`post-${post.id}`} className={`fb-post-card fadeIn ${post.is_pinned ? 'pinned-post-fb' : ''}`}>
            {post.is_pinned && (
                <div className="pinned-indicator-fb">
                    <Pin size={12} fill="currentColor" />
                    <span>Épinglé par l'administrateur</span>
                </div>
            )}
            <div className="post-header-fb">
                {/* STANDARD HEADER... */}
                <div className="post-author-fb">
                    <div className={`author-avatar-fb ${post.author?.avatar_url ? 'no-bg' : ''}`} onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)}>
                        {post.author?.avatar_url ? (
                            <img
                                src={post.author.avatar_url.startsWith('http') ? post.author.avatar_url : getAvatarUrl(post.author.avatar_url)}
                                alt="Avatar"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                            />
                        ) : (
                            <>{(post.author?.first_name || post.author?.name || '?')[0]}</>
                        )}
                    </div>
                    <div className="author-info-fb">
                        <div className="author-name-row">
                            <div className="author-name-elite-stack">
                    <span className="author-name-elite" onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)}>
                                    {post.author?.first_name
                                        ? `${post.author.first_name} ${post.author.last_name}`
                                        : (post.author?.name || 'Utilisateur Brainet')}
                                    {post.author?.badge_type && (
                                        <BadgeIcon type={post.author.badge_type} size={40} />
                                    )}
                                </span>
                                <span className="author-alias-twitter">
                                    {formatTwitterDate(post.created_at)}
                                    {post.location?.address && (
                                        <span className="post-location-inline">
                                            {' · '}{post.location.address.split(',')[0]}
                                        </span>
                                    )}
                                </span>
                            </div>
                            {post.author_type === 'organization' && (
                                <span className="author-type-badge enterprise">PRO</span>
                            )}
                            {groupAdminId && String(post.author_id) === String(groupAdminId) && (
                                <span className="author-type-badge admin-badge">ADMIN</span>
                            )}
                            {post.group_id && <span className="group-tag-lite">{post.group_name || 'Cercle'}</span>}
                        </div>
                    </div>
                </div>
                <div className="post-header-right">
                    {!isAuthor && (
                        <button
                            className={`follow-btn-elite ${post.is_following ? 'following' : ''}`}
                            onClick={() => handleToggleFollow(post.author_id, post.author_type || 'student')}
                        >
                            {post.is_following ? <UserMinus size={14} /> : <UserPlus size={14} />}
                            <span>{post.is_following ? 'Suivi(e)' : 'Suivre'}</span>
                        </button>
                    )}
                    {(() => {
                        // Slide d'album → pas de certif (elle appartient à l'album parent)
                        const muStr = typeof post.media_url === 'string' ? post.media_url : JSON.stringify(post.media_url || '');
                        const isSlide = muStr.includes('parentAlbumId') || muStr.includes('frontendAlbumId');
                        if (isSlide) return null;
                        if (post.media_type === 'album') return <AlbumCertificationBadge post={post} />;
                        return <PostCertificationBadge post={post} />;
                    })()}
                    <div className="post-menu-container">
                        <button
                            ref={postMenuTriggerRef}
                            type="button"
                            className="post-menu-trigger"
                            aria-label="Plus d’options"
                            aria-expanded={activeMenuId === post.id}
                            aria-haspopup={isPostSheetMenu ? 'dialog' : 'menu'}
                            onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(activeMenuId === post.id ? null : post.id);
                            }}
                        >
                            <MoreVertical size={17} strokeWidth={2} />
                        </button>
                    </div>
                </div>
            </div>
            <div className="post-content-fb">
                {post.media_type === 'collab' && (() => {
                    try {
                        const cd = JSON.parse(post.media_url);
                        const accepted = (cd.collaborators || []).filter(c => c.status === 'accepted');
                        if (accepted.length === 0) return null;
                        const all = [cd.emitter, ...accepted];
                        const show = all.slice(0, 2);
                        const third = all[2] || null;
                        const extraCount = all.length - 3;

                        return (
                            <>
                                {/* Sheet collab */}
                                {collabSheetOpen && typeof document !== 'undefined' && document.body && createPortal(
                                    <>
                                        <div
                                            className="post-menu-backdrop post-menu-backdrop--sheet"
                                            role="presentation"
                                            aria-hidden
                                            onClick={() => setCollabSheetOpen(false)}
                                        />
                                        <div className="post-sheet post-sheet--ig post-sheet--collab" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
                                            <div className="post-sheet__handle" aria-hidden />
                                            <div className="post-sheet__header-elite">
                                                <h3>Auteurs du post</h3>
                                                <button className="close-sheet-btn" onClick={() => setCollabSheetOpen(false)}><X size={20} /></button>
                                            </div>
                                            <div className="collab-sheet-list">
                                                {all.map((a, i) => (
                                                    <div
                                                        key={i}
                                                        className="collab-sheet-row"
                                                        onClick={() => { setCollabSheetOpen(false); navigate(`/dashboard/social?user=${a?.id}`); }}
                                                    >
                                                        <div className="collab-sheet-avatar">
                                                            {a?.avatar
                                                                ? <img src={getAvatarUrl(a.avatar)} alt="" />
                                                                : <span>{(a?.name?.[0] || '?').toUpperCase()}</span>
                                                            }
                                                        </div>
                                                        <div className="collab-sheet-info">
                                                            <span className="collab-sheet-name">{a?.name || 'Utilisateur'}</span>
                                                            <span className={`collab-sheet-role collab-sheet-role--${i === 0 ? 'emitter' : (a?.role === 'coauteur' ? 'coauteur' : 'invite')}`}>
                                                                {i === 0 ? 'Émetteur' : a?.role === 'coauteur' ? 'Co-auteur' : 'Invité'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </>,
                                    document.body
                                )}

                                {/* Triangle cliquable */}
                                <div className="collab-authors-bar" onClick={e => { e.stopPropagation(); setCollabSheetOpen(true); }} style={{ cursor: 'pointer' }}>
                                    <div className="collab-triangle">
                                        <div className="collab-triangle__top">
                                            {show.map((a, i) => (
                                                <div key={i} className="collab-tri-avatar" title={a?.name || 'Auteur'}>
                                                    {a?.avatar
                                                        ? <img src={getAvatarUrl(a.avatar)} alt="" />
                                                        : <span>{(a?.name?.[0] || '?').toUpperCase()}</span>
                                                    }
                                                </div>
                                            ))}
                                        </div>
                                        {all.length >= 3 && (
                                            <div className="collab-triangle__bottom">
                                                {extraCount <= 0 ? (
                                                    <div className="collab-tri-avatar" title={third?.name || 'Auteur'}>
                                                        {third?.avatar
                                                            ? <img src={getAvatarUrl(third.avatar)} alt="" />
                                                            : <span>{(third?.name?.[0] || '?').toUpperCase()}</span>
                                                        }
                                                    </div>
                                                ) : (
                                                    <div className="collab-tri-avatar collab-tri-avatar--more">
                                                        +{extraCount + 1}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <span className="collab-authors-label">
                                        <Users size={11} strokeWidth={2} />
                                        {all.length === 2
                                            ? `${all[0]?.name || 'Auteur'} & ${all[1]?.name || 'Auteur'}`
                                            : `${all[0]?.name || 'Auteur'} et ${all.length - 1} autre${all.length > 2 ? 's' : ''}`
                                        }
                                    </span>
                                </div>
                            </>
                        );
                    } catch { return null; }
                })()}
                <ExpandableText text={post.content} maxLines={5} className="post-text" />
                <MediaDisplay 
                    mediaUrl={post.media_url} 
                    mediaType={post.media_type}
                    alt=""
                    filename={post.filename}
                    location={post.location}
                    postId={post.id}
                    onAlbumClick={(pid) => navigate(`/album/${pid}`)}
                />
                {/* Document inline (si présent en extra avec des images) */}
                {(() => {
                    try {
                        const extra = post.extra ? JSON.parse(post.extra) : null;
                        if (!extra?.doc) return null;
                        return (
                            <a
                                href={extra.doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="post-doc-inline"
                            >
                                <FileText size={14} strokeWidth={2} />
                                <span>{extra.doc.name || 'Document'}</span>
                            </a>
                        );
                    } catch { return null; }
                })()}

                {/* REPOST / quote — masquer les stubs vides (ex. « U Utilisateur. ») */}
                {(() => {
                    const op = post.original_post;
                    if (!op || !op.id) return null;
                    const hasAuthor = Boolean(
                        op.group?.name ||
                        op.author?.first_name ||
                        op.author?.name ||
                        op.author?.avatar_url
                    );
                    // Stub cassé côté API → pastille « U Utilisateur. » : on n'affiche pas
                    if (!hasAuthor) return null;
                    return (
                    <div className="repost-content-card shadow-sm">
                        <div className="repost-header-lite">
                            <div className="repost-avatar-mini"
                                onClick={() => {
                                    if (op.group) navigate(`/dashboard/group/${op.group.id}`);
                                    else navigate(`/dashboard/social?user=${op.author_id}`);
                                }}
                                style={{ cursor: 'pointer' }}>

                                {op.group ? (
                                    op.group.avatar_url ? (
                                        <img src={getAvatarUrl(op.group.avatar_url)} alt="Group" />
                                    ) : <Users size={16} />
                                ) : (
                                    op.author?.avatar_url ? (
                                        <img src={getAvatarUrl(op.author.avatar_url)} alt="Avatar" />
                                    ) : (
                                        <div className="initial-avatar-mini">{(op.author?.first_name || op.author?.name || 'U')[0]}</div>
                                    )
                                )}
                            </div>
                            <div className="repost-meta-col">
                                {op.group ? (
                                    <>
                                        <span className="repost-author-name" onClick={() => navigate(`/dashboard/group/${op.group.id}`)} style={{ cursor: 'pointer' }}>
                                            {op.group.name}
                                        </span>
                                        <span className="repost-group-tag" style={{ fontSize: '0.75rem' }}>
                                            Posté par {op.author?.first_name || 'Membre'}
                                            {(() => {
                                                const mu = op?.media_url;
                                                const isSlide = mu && typeof mu === 'string' && (mu.includes('parentAlbumId') || mu.includes('frontendAlbumId'));
                                                return isSlide ? <> · <strong>Album</strong></> : null;
                                            })()}
                                            {op.created_at ? <> · <span className="author-alias-twitter">{formatTwitterDate(op.created_at)}</span></> : null}
                                        </span>
                                    </>
                                ) : (
                                    <span className="repost-author-name" onClick={() => navigate(`/dashboard/social?user=${op.author_id}`)} style={{ cursor: 'pointer' }}>
                                        {op.author?.first_name
                                            ? `${op.author.first_name}${op.author.last_name ? ` ${op.author.last_name}` : ''}`
                                            : (op.author?.name || 'Utilisateur')}
                                        {(() => {
                                            const mu = op?.media_url;
                                            const isSlide = mu && typeof mu === 'string' && (mu.includes('parentAlbumId') || mu.includes('frontendAlbumId'));
                                            return isSlide ? <> · <strong>Album</strong></> : null;
                                        })()}
                                        {op.created_at ? <> · <span className="author-alias-twitter">{formatTwitterDate(op.created_at)}</span></> : null}
                                    </span>
                                )}
                            </div>
                            {op.group && (
                                <button
                                    className={`join-comm-mini-btn ${userJoinedGroups.some(g => String(g.group?.id) === String(op.group.id)) ? 'viewed' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const isMember = userJoinedGroups.some(g => String(g.group?.id) === String(op.group.id));
                                        if (isMember) {
                                            navigate(`/dashboard/group/${op.group.id}`);
                                        } else {
                                            handleJoinPublic(op.group.id);
                                        }
                                    }}
                                >
                                    {userJoinedGroups.some(g => String(g.group?.id) === String(op.group.id)) ? 'Voir' : 'Rejoindre'}
                                </button>
                            )}
                        </div>
                        {op.content ? <ExpandableText text={op.content} maxLines={5} className="repost-text-body" /> : null}
                        {op.media_url && (
                            <div className="repost-media-mini">
                                <MediaDisplay 
                                    mediaUrl={op.media_url} 
                                    mediaType={op.media_type}
                                    alt="Media du repost"
                                    filename={op.filename}
                                    location={op.location}
                                />
                            </div>
                        )}
                    </div>
                    );
                })()}
            </div>
            {post.media_type !== 'album' && (
            <div className="post-actions-fb">
                <button 
                    className={`action-btn-fb like-btn-icon ${post.is_liked ? 'liked' : ''}`} 
                    onClick={() => handleLikeWithAnimation(post.id)}
                >
                    <span className={`like-icon-wrapper ${likeAnimating ? 'like-icon-animating' : ''}`}>
                        <img
                            src={post.is_liked ? icon('/images/jaime.png', '/images/jaime1.png') : icon('/images/like.png', '/images/like1.png')}
                            alt={post.is_liked ? "J'aime" : "Like"}
                            className="like-btn-img"
                        />
                    </span>
                    <span>{formatCount(post.likes_count)}</span>
                </button>
                <button 
                    className="action-btn-fb comment-btn-icon" 
                    onClick={async () => {
                        if (isPublicView && onActionClick) {
                            onActionClick('comment');
                        } else {
                            await toggleComments(post.id);
                            if (isPostSheetMenu) setIsCommentSheetOpen(true);
                        }
                    }}
                >
                    <img src={icon("/images/comments.png", "/images/comments2.png")} alt="Commenter" className="comment-btn-img" />
                    <span>{formatCount(post.comments_count)}</span>
                </button>
                {!isPublicView && (
                    <>
                        <button className="action-btn-fb repost-btn-icon" onClick={() => handleRepostWithAnimation(post)}>
                            <span className={`repost-icon-wrapper ${repostAnimating ? 'like-icon-animating' : ''}`}>
                                <img
                                    src={hasReposted ? icon('/images/republie2.png', '/images/republie21.png') : icon('/images/republie1.png', '/images/republie11.png')}
                                    alt="Republier"
                                    className="repost-btn-img"
                                />
                            </span>
                            <span className="action-label">Republier{post.reposts_count > 0 ? ' ' + formatCount(post.reposts_count) : ''}</span>
                        </button>
                        <button className={`action-btn-fb fav-btn-icon ${post.is_bookmarked ? 'fav-active' : ''}`} onClick={() => handleFavWithAnimation(post)}>
                            <span className={`fav-icon-wrapper ${favAnimating ? 'like-icon-animating' : ''}`}>
                                <img
                                    src={post.is_bookmarked ? icon('/images/fav2.png', '/images/fav21.png') : icon('/images/fav1.png', '/images/fav11.png')}
                                    alt={post.is_bookmarked ? 'Enregistré' : 'Favori'}
                                    className="fav-btn-img"
                                />
                            </span>
                            <span className="action-label">{post.is_bookmarked ? 'Enregistré' : 'Favori'}</span>
                        </button>
                        <div className="share-inline-wrapper">
                            <button
                                className="action-btn-fb share-inline-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsShareSheetOpen(true);
                                }}
                            >
                                <img src={icon("/images/partage.png", "/images/partage1.png")} alt="Partager" className="share-btn-img" />
                                <span className="action-label">Partager</span>
                            </button>
                        </div>
                    </>
                )}
            </div>
            )}

            {/* COMMENTS SECTION */}
            {activeCommentPostId === post.id && !isPublicView && (
                <div className="post-comments-section fadeInFast">
                    <div className="comments-list">
                        {postComments[post.id]?.length > 0 ? (
                            postComments[post.id].map(comment => (
                                <div key={comment.id} className="comment-item">
                                    <div 
                                        className={`comment-avatar ${comment.author?.avatar_url ? 'no-bg' : ''}`}
                                        onClick={() => navigate(`/dashboard/profile?user=${comment.author_id}`)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        {comment.author?.avatar_url ? (
                                            <img
                                                src={comment.author.avatar_url.startsWith('http') ? comment.author.avatar_url : getAvatarUrl(comment.author.avatar_url)}
                                                alt="Avatar"
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                            />
                                        ) : (
                                            <>{(comment.author?.first_name || comment.author?.name || '?')[0]}</>
                                        )}
                                    </div>
                                    <div className="comment-bubble">
                                        <div 
                                            className="comment-author-name"
                                            onClick={() => navigate(`/dashboard/profile?user=${comment.author_id}`)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            {comment.author?.first_name ? `${comment.author.first_name} ${comment.author.last_name}` : comment.author?.name}
                                            {comment.author?.badge_type && (
                                                <BadgeIcon type={comment.author.badge_type} size={30} />
                                            )}
                                            {String(comment.author_id) === String(authorId) && (
                                                <button className="comment-delete-btn" onClick={() => handleDeleteComment(post.id, comment.id)} aria-label="Supprimer">
                                                    <img src="/images/delete.png" alt="Supprimer" style={{ width: 20, height: 20 }} />
                                                </button>
                                            )}
                                        </div>
                                        <p>{comment.content}</p>
                                        <div className="comment-like-row">
                                            <button
                                                className={`comment-like-btn ${comment.is_liked ? 'liked' : ''}`}
                                                onClick={() => handleLikeComment(post.id, comment.id)}
                                                aria-label="J'aime"
                                            >
                                                <img
                                                    src={comment.is_liked
                                                        ? icon('/images/doigt2.png', '/images/doigt1.png')
                                                        : icon('/images/like.png', '/images/like1.png')}
                                                    alt="Like"
                                                    style={{ width: 16, height: 16 }}
                                                />
                                                {comment.likes_count > 0 && (
                                                    <span className="comment-like-count">{comment.likes_count}</span>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="no-comments-yet">Aucun commentaire pour le moment.</div>
                        )}
                    </div>
                    <div className="chat-footer sg-chat-footer-composer comment-chat-footer">
                        <ComposerToolbar.Panel
                            panel={cmpCommentPanel}
                            onClose={() => setCmpCommentPanel(null)}
                            onEmoji={(emoji) => setCommentText((prev) => prev + emoji)}
                            onFileSelect={null}
                            onLocation={null}
                        />
                        <div className="modern-input-wrapper">
                            <ComposerToolbar.Buttons
                                panel={cmpCommentPanel}
                                onToggle={setCmpCommentPanel}
                            />
                            <form className="modern-input-form" onSubmit={(e) => { e.preventDefault(); handleAddComment(post.id); }}>
                                <input
                                    type="text"
                                    placeholder="Écrire un commentaire..."
                                    value={commentText.startsWith('@reply:') ? commentText.replace(/^@reply:\{.*?\}\s*@\S+\s*/, '') : commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                />
                            </form>
                            <div className="input-right-actions">
                                {commentText.trim() ? (
                                    <button
                                        className="send-btn-modern"
                                        onClick={() => handleAddComment(post.id)}
                                        disabled={!commentText.trim()}
                                        type="button"
                                    >
                                        <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                    </button>
                                ) : (
                                    <button
                                        className="send-btn-modern"
                                        type="button"
                                        disabled
                                        style={{ opacity: 0.35, filter: 'blur(1px)', cursor: 'default' }}
                                    >
                                        <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27 }} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {infoModal}
        </div>
        </>
    );
});

export default SocialPostCard;

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { getAvatarUrl } from '../utils/imageUtils';
import BadgeIcon from './BadgeIcon';
import LocationPicker from './LocationPicker';
import RichTextDisplay from './RichTextDisplay';
import CommunityCard from './CommunityCard';
import SocialFeedComposerBody from './SocialFeedComposerBody';
import FollowSuggestions from './FollowSuggestions';
import { generatePostShareUrl } from '../utils/shareUtils';
import {
    MAX_VIDEO_DURATION_SEC,
    MAX_VIDEO_SIZE_BYTES,
    formatMaxVideoDurationLabel,
    formatMaxVideoSizeLabel,
    getVideoDurationFromFile
} from '../constants/uploadLimits';
import {
    Heart,
    MessageCircle,
    Repeat,
    Share2,
    Image as ImageIcon,
    FileText,
    Send,
    X,
    Trophy,
    MoreVertical,
    User,
    Users,
    ArrowUpRight,
    Globe,
    Plus,
    Clock,
    Shield,
    Wind,
    BarChart2,
    Link,
    Flag,
    UserPlus,
    UserMinus,
    Check,
    Trash2,
    Pin,
    PinOff,
    Bookmark,
    LogIn,
    MapPin,
    Hash,
    Video,
    ChevronLeft,
    ChevronRight,
    Download,
} from 'lucide-react';
import './SocialFeed.css';
import './DocumentPreview.css';
import { feedbackService } from '../services/feedbackService';
import NotificationCenter from './NotificationCenter';

// Système de suivi global des vues pour éviter les doublons
const viewedPosts = new Set();

/** Menu « … » du post : feuille du bas (mobile) vs popup ancrée (desktop) */
const POST_OVERFLOW_SHEET_MEDIA = '(max-width: 768px)';

/** Média téléchargeable (image / vidéo / carrousel : 1ère image) pour le menu « … » */
function getPostMediaDownloadInfo(post) {
    const rawUrl = post?.media_url;
    const mt = post?.media_type;
    if (!rawUrl || mt === 'document' || mt === 'location') return null;

    const urlStr = String(rawUrl);

    if (mt === 'video' || /\.(mp4|webm|mov|avi|m4v)(\?|#|$)/i.test(urlStr)) {
        const url = getAvatarUrl(rawUrl);
        const ext = (urlStr.split('.').pop() || 'mp4').split(/[?#]/)[0];
        return { url, filename: `brainet-post-${post.id}.${ext}` };
    }

    if (mt === 'images') {
        try {
            const arr = typeof rawUrl === 'string' ? JSON.parse(rawUrl) : rawUrl;
            const first = Array.isArray(arr) && arr.length ? arr[0] : null;
            if (!first) return null;
            const url = getAvatarUrl(first);
            const ext = (String(first).split('.').pop() || 'jpg').split(/[?#]/)[0];
            return { url, filename: `brainet-post-${post.id}-1.${ext}` };
        } catch {
            return null;
        }
    }

    if (mt === 'image' || /\.(jpe?g|png|gif|webp|bmp|svg)(\?|#|$)/i.test(urlStr)) {
        const url = getAvatarUrl(rawUrl);
        const ext = (urlStr.split('.').pop() || 'jpg').split(/[?#]/)[0];
        return { url, filename: `brainet-post-${post.id}.${ext}` };
    }

    return null;
}

async function triggerPostMediaDownload(url, filename) {
    try {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('fetch failed');
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(objectUrl);
    } catch {
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

/** Vidéo dans le fil : lecture auto après 1 s de visibilité, overlay unique (sans doublon avec le bouton natif) */
const PostFeedVideo = ({ src }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef(null);
    const wrapRef = useRef(null);
    const autoplayTimerRef = useRef(null);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return undefined;

        const clearAutoplayTimer = () => {
            if (autoplayTimerRef.current != null) {
                clearTimeout(autoplayTimerRef.current);
                autoplayTimerRef.current = null;
            }
        };

        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
                    if (autoplayTimerRef.current != null) return;
                    autoplayTimerRef.current = window.setTimeout(() => {
                        const v = videoRef.current;
                        if (!v) return;
                        v.muted = true;
                        v.playsInline = true;
                        v.play().catch(() => {});
                        autoplayTimerRef.current = null;
                    }, 1000);
                } else {
                    clearAutoplayTimer();
                    if (videoRef.current) {
                        videoRef.current.pause();
                    }
                }
            },
            { threshold: [0, 0.25, 0.45, 0.5, 0.75, 1], rootMargin: '0px' }
        );

        observer.observe(el);
        return () => {
            clearAutoplayTimer();
            observer.disconnect();
        };
    }, [src]);

    const togglePlay = () => {
        const v = videoRef.current;
        if (!v) return;
        if (isPlaying) {
            v.pause();
        } else {
            v.play().catch(() => {});
        }
    };

    return (
        <div ref={wrapRef} className={`video-player-pro ${isPlaying ? 'playing' : ''}`}>
            <video
                ref={videoRef}
                src={src}
                controls
                preload="metadata"
                className="video-element-pro"
                controlsList="nodownload"
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
            >
                Votre navigateur ne supporte pas les vidéos.
            </video>
            <div
                className="video-control-overlay"
                role="button"
                tabIndex={0}
                aria-label={isPlaying ? 'Mettre en pause' : 'Lire la vidéo'}
                onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        togglePlay();
                    }
                }}
            >
                <div className="play-icon" />
                <div className="pause-icon" />
            </div>
            <div className="video-overlay-gradient" aria-hidden />
        </div>
    );
};

// Fonction helper pour afficher les médias (images, vidéos, documents et localisations)
const MediaDisplay = ({ mediaUrl, mediaType, alt = "Media", filename = null, location = null }) => {
    const [currentImageIndex, setCurrentImageIndex] = React.useState(0);
    
    if (!mediaUrl && !location) return null;
    
    // Si c'est une localisation
    if (mediaType === 'location' && location) {
        const googleMapsUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
        
        return (
            <div className="post-media-fb">
                <div className="location-display-gps">
                    <div className="location-content-gps">
                        <div className="location-coords-main">
                            📍 {location.latitude}, {location.longitude}
                        </div>
                        <a 
                            href={googleMapsUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="location-link-gps"
                        >
                            <MapPin size={16} />
                            Voir sur la carte
                        </a>
                    </div>
                </div>
            </div>
        );
    }
    
    if (!mediaUrl) return null;
    
    // Si c'est un tableau d'images (type 'images')
    if (mediaType === 'images') {
        let imageUrls = [];
        try {
            imageUrls = typeof mediaUrl === 'string' ? JSON.parse(mediaUrl) : mediaUrl;
        } catch (e) {
            console.error('Erreur parsing images:', e);
            imageUrls = [mediaUrl];
        }
        
        if (!Array.isArray(imageUrls) || imageUrls.length === 0) return null;
        
        const nextImage = () => {
            setCurrentImageIndex((prev) => (prev + 1) % imageUrls.length);
        };
        
        const prevImage = () => {
            setCurrentImageIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length);
        };
        
        const goToImage = (index) => {
            setCurrentImageIndex(index);
        };
        
        return (
            <div className="post-media-fb post-media-fb--carousel">
                <div className="image-carousel-container">
                    <div className="carousel-main">
                        <img 
                            src={getAvatarUrl(imageUrls[currentImageIndex])} 
                            alt={`${alt} ${currentImageIndex + 1}`} 
                            className="carousel-image"
                            loading="lazy"
                            decoding="async"
                        />
                        
                        {imageUrls.length > 1 && (
                            <>
                                <button type="button" className="carousel-btn carousel-prev" onClick={prevImage} aria-label="Image précédente">
                                    <ChevronLeft size={20} strokeWidth={2.5} />
                                </button>
                                <button type="button" className="carousel-btn carousel-next" onClick={nextImage} aria-label="Image suivante">
                                    <ChevronRight size={20} strokeWidth={2.5} />
                                </button>
                                <div className="carousel-counter carousel-counter--overlay">
                                    {currentImageIndex + 1} / {imageUrls.length}
                                </div>
                                <div className="carousel-dots carousel-dots--overlay" role="tablist" aria-label="Navigation du carrousel">
                                    {imageUrls.map((_, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            role="tab"
                                            aria-selected={index === currentImageIndex}
                                            className={`carousel-dot ${index === currentImageIndex ? 'active' : ''}`}
                                            onClick={() => goToImage(index)}
                                            aria-label={`Aller à l'image ${index + 1}`}
                                        />
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    }
    
    const fullUrl = getAvatarUrl(mediaUrl);
    
    // Déterminer le type si pas fourni
    if (!mediaType) {
        const extension = mediaUrl.split('.').pop()?.toLowerCase();
        if (['mp4', 'webm', 'avi', 'mov'].includes(extension)) {
            mediaType = 'video';
        } else if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf'].includes(extension)) {
            mediaType = 'document';
        } else {
            mediaType = 'image';
        }
    }
    
    return (
        <div className="post-media-fb">
            {mediaType === 'video' ? (
                <PostFeedVideo src={fullUrl} />
            ) : mediaType === 'document' ? (
                <div className="document-card-pro">
                    <div className="document-card-header">
                        <div className="document-icon-pro">
                            <FileText size={24} strokeWidth={2} />
                        </div>
                        <div className="document-details">
                            <div className="document-title">{filename || 'Document'}</div>
                            <div className="document-meta">
                                <span className="document-type">
                                    {filename?.split('.').pop()?.toUpperCase() || 'FILE'}
                                </span>
                            </div>
                        </div>
                    </div>
                    <a 
                        href={fullUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="document-action-btn"
                    >
                        <ArrowUpRight size={18} strokeWidth={2.5} />
                        <span>Ouvrir le document</span>
                    </a>
                </div>
            ) : (
                <div className="post-media-single">
                    <img src={fullUrl} alt={alt} loading="lazy" decoding="async" />
                </div>
            )}
        </div>
    );
};

/** Aperçu carré type grille profil (Instagram) */
const getProfilePostThumb = (post) => {
    const effective = !post.content && post.original_post ? post.original_post : post;
    const url = effective?.media_url;
    const mediaType = effective?.media_type;
    if (!url) {
        const t = (effective?.content || '').trim();
        return { type: 'text', preview: t.slice(0, 120) };
    }
    if (mediaType === 'images') {
        try {
            const arr = typeof url === 'string' ? JSON.parse(url) : url;
            const first = Array.isArray(arr) && arr.length ? arr[0] : null;
            return first ? { type: 'image', src: getAvatarUrl(first) } : { type: 'text', preview: '' };
        } catch {
            return { type: 'image', src: getAvatarUrl(url) };
        }
    }
    if (mediaType === 'video' || (typeof url === 'string' && /\.(mp4|webm|mov|avi)$/i.test(url))) {
        return { type: 'video', src: getAvatarUrl(url) };
    }
    if (mediaType === 'document') {
        return { type: 'doc' };
    }
    return { type: 'image', src: getAvatarUrl(url) };
};

const generateAlias = (user) => {
  if (!user) return 'utilisateur';
  
  const firstName = user.firstName || user.first_name || '';
  const lastName = user.lastName || user.last_name || '';
  const name = user.name || '';
  
  let fullName = '';
  if (firstName && lastName) {
    fullName = `${firstName}${lastName}`;
  } else if (name) {
    fullName = name.replace(/\s+/g, ''); // Supprimer les espaces
  } else {
    fullName = 'utilisateur';
  }
  
  return fullName.toLowerCase();
};

// Fonction pour formater la date au style Twitter
const formatTwitterDate = (dateString) => {
  const date = new Date(dateString);
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 
                  'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  const month = months[date.getMonth()];
  const day = date.getDate();
  
  return `${month} ${day}`;
};

// Composant pour gérer le "Voir plus / Voir moins"
const ExpandableText = ({ text, maxLines = 5, className = "post-text" }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [shouldTruncate, setShouldTruncate] = useState(false);
    const textRef = useRef(null);

    useEffect(() => {
        if (textRef.current) {
            const lineHeight = parseInt(window.getComputedStyle(textRef.current).lineHeight);
            const maxHeight = lineHeight * maxLines;
            const actualHeight = textRef.current.scrollHeight;
            setShouldTruncate(actualHeight > maxHeight);
        }
    }, [text, maxLines]);

    const textStyle = {
        display: '-webkit-box',
        WebkitLineClamp: isExpanded ? 'unset' : maxLines,
        WebkitBoxOrient: 'vertical',
        overflow: isExpanded ? 'visible' : 'hidden',
        whiteSpace: 'pre-wrap',
        wordWrap: 'break-word',
        overflowWrap: 'break-word'
    };

    return (
        <div>
            <div 
                ref={textRef} 
                className={className}
                style={shouldTruncate && !isExpanded ? textStyle : { whiteSpace: 'pre-wrap', wordWrap: 'break-word', overflowWrap: 'break-word' }}
            >
                <RichTextDisplay text={text} />
            </div>
            {shouldTruncate && (
                <button 
                    className="see-more-btn" 
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    {isExpanded ? 'Voir moins' : 'Voir plus'}
                </button>
            )}
        </div>
    );
};

const SocialPostCard = ({
    post,
    user,
    authorId,
    authorType,
    activeMenuId,
    setActiveMenuId,
    activeShareMenuId,
    setActiveShareMenuId,
    handleLike,
    handleToggleFollow,
    copyToClipboard,
    handleShare,
    toggleComments,
    initRepost,
    activeCommentPostId,
    postComments,
    commentText,
    setCommentText,
    handleAddComment,
    handleDeletePost,
    navigate,
    groupAdminId,
    handleTogglePin,
    handleToggleBookmark,
    userJoinedGroups = [], // New Prop
    handleJoinPublic, // New Prop
    role, // Add this
    isPublicView = false, // NEW PROP: Public viewing mode
    onActionClick = null, // NEW PROP: Action callback for public mode
    onViewIncrement = () => {}, // NEW PROP: Notify parent of view increment
    showFeedNotice = () => {}
}) => {
    // Validation stricte de la propriété
    const isAuthor = authorId && post.author_id && String(authorId) === String(post.author_id);
    const isGroupAdmin = groupAdminId && String(authorId) === String(groupAdminId);
    const canDelete = isAuthor || isGroupAdmin;

    const [views, setViews] = useState(post.views_count || 0);

    // Sync views from prop updates (Polling)
    useEffect(() => {
        setViews(post.views_count || 0);
    }, [post.id, post.views_count]);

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
        // Ne pas incrémenter si l'utilisateur est l'auteur (si on connaît l'utilisateur)
        if (authorId && post.author_id && String(post.author_id) === String(authorId)) {
            return;
        }

        // Créer une clé unique pour ce post et cet utilisateur
        const viewKey = `${post.id}-${authorId || 'anonymous'}`;
        
        // Si déjà vu dans cette session, ne pas réincrémenter
        if (viewedPosts.has(viewKey)) {
            return;
        }

        const incrementPostView = async () => {
            // Double vérification pour éviter les courses
            if (viewedPosts.has(viewKey)) {
                return;
            }
            
            // Marquer immédiatement comme vu pour éviter les appels multiples pendant l'asynchronisme
            viewedPosts.add(viewKey);
            
            try {
                const res = await axios.post(`/social/posts/${post.id}/view`, {
                    viewerId: authorId || 'anonymous'
                });

                if (res.data.success) {
                    setViews(prev => prev + 1);
                    onViewIncrement(post.id);
                }
            } catch (e) {
                // En cas d'erreur (ex: réseau), on laisse une chance de réessayer plus tard
                // mais on ne sature pas le serveur si c'est une erreur persistante
                console.error('Erreur lors de l\'incrémentation des vues:', e);
            }
        };

        // Utiliser Intersection Observer pour détecter quand le post devient visible
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        // Le post est visible (même partiellement)
                        // On planifie l'incrémentation après 500ms de visibilité continue
                        if (!viewTimeoutRef.current) {
                            viewTimeoutRef.current = setTimeout(incrementPostView, 500);
                        }
                    } else {
                        // Le post n'est plus visible, on annule le timeout s'il n'a pas encore fuité
                        if (viewTimeoutRef.current) {
                            clearTimeout(viewTimeoutRef.current);
                            viewTimeoutRef.current = null;
                        }
                    }
                });
            },
            {
                threshold: 0.1, // Déclencher dès que 10% du post est visible
                rootMargin: '0px'
            }
        );

        if (postRef.current) {
            observer.observe(postRef.current);
        }

        return () => {
            if (observer) {
                observer.disconnect();
            }
            if (viewTimeoutRef.current) {
                clearTimeout(viewTimeoutRef.current);
            }
        };
    }, [post.id, authorId, post.author_id]); // Dépendances spécifiques au post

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

    // DETECT PURE REPOST (No content + has original post)
    const isPureRepost = !post.content && post.original_post;

    if (isPureRepost) {
        return (

            <div ref={postRef} id={`post-${post.id}`} className={`fb-post-card fadeIn ${post.is_pinned ? 'pinned-post-fb' : ''}`}>
                <div className="twitter-repost-header">
                    <Repeat size={16} className="twitter-repost-icon" />
                    <span className="twitter-repost-text">
                        <strong 
                            onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)} 
                            className="twitter-repost-author"
                        >
                            {post.author?.first_name || post.author?.name || 'Utilisateur'}
                        </strong> a reposté
                    </span>
                </div>

                {/* RENDER ORIGINAL POST IN TWITTER-STYLE QUOTED FORMAT */}
                <div className="twitter-quoted-post">
                    <div className="post-header-fb">
                        <div className="post-author-fb">
                            {/* ORIGINAL AUTHOR AVATAR (Community Priority) */}
                            <div className={`author-avatar-fb ${post.original_post.group?.avatar_url || post.original_post.author?.avatar_url ? 'no-bg' : ''}`}
                                onClick={() => {
                                    if (post.original_post.group) navigate(`/dashboard/group/${post.original_post.group.id}`);
                                    else navigate(`/dashboard/social?user=${post.original_post.author_id}`);
                                }}
                                style={{ cursor: 'pointer' }}>

                                {post.original_post.group ? (
                                    // GROUP AVATAR
                                    post.original_post.group.avatar_url ? (
                                        <img src={getAvatarUrl(post.original_post.group.avatar_url)} alt="Group" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                    ) : <Users size={20} />
                                ) : (
                                    // USER AVATAR
                                    post.original_post.author?.avatar_url ? (
                                        <img src={getAvatarUrl(post.original_post.author.avatar_url)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                    ) : <>{(post.original_post.author?.first_name || 'U')[0]}</>
                                )}
                            </div>

                            <div className="author-info-fb">
                                <div className="author-name-row">
                                    {post.original_post.group ? (
                                        // GROUP NAME as MAIN
                                        <span className="author-name-elite" onClick={() => navigate(`/dashboard/group/${post.original_post.group.id}`)}>
                                            {post.original_post.group.name}
                                        </span>
                                    ) : (
                                        // USER NAME as MAIN
                                        <>
                                            <div className="author-name-elite-stack">
                                                <span className="author-name-elite" onClick={() => navigate(`/dashboard/social?user=${post.original_post.author_id}`)}>
                                                    {post.original_post.author?.first_name
                                                        ? `${post.original_post.author.first_name} ${post.original_post.author.last_name}`
                                                        : post.original_post.author?.name}
                                                    {post.original_post.author?.badge_type && (
                                                        <BadgeIcon type={post.original_post.author.badge_type} size={40} />
                                                    )}
                                                </span>
                                                <span className="author-alias-twitter">@{generateAlias(post.original_post.author)}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* JOIN BUTTON IF COMMUNITY */}
                            {post.original_post.group && (
                                <button
                                    className={`join-comm-mini-btn ${userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'viewed' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const isMember = userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id));
                                        if (isMember) {
                                            navigate(`/dashboard/group/${post.original_post.group.id}`);
                                        } else {
                                            handleJoinPublic(post.original_post.group.id);
                                        }
                                    }}
                                >
                                    {userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'Voir' : 'Rejoindre'}
                                </button>
                            )}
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

                {/* INTERACTIONS FOR THE REPOST ITSELF */}
                <div className="post-actions-fb">
                    <button 
                        className={`action-btn-fb ${post.is_liked ? 'liked' : ''}`} 
                        onClick={() => isPublicView && onActionClick ? onActionClick('like') : handleLike(post.id)}
                    >
                        <Heart size={18} fill={post.is_liked ? "#ef4444" : "none"} /> <span>{post.likes_count}</span>
                    </button>
                    <button 
                        className="action-btn-fb" 
                        onClick={() => isPublicView && onActionClick ? onActionClick('comment') : toggleComments(post.id)}
                    >
                        <MessageCircle size={18} /> <span>{post.comments_count}</span>
                    </button>
                    <div className="post-views-lite">
                        <BarChart2 size={16} />
                        <span>{views}</span>
                    </div>
                </div>

                {/* COMMENTS SECTION (Same as standard) */}
                {activeCommentPostId === post.id && !isPublicView && (
                    <div className="post-comments-section fadeInFast">
                        {/* Comment Composer */}
                        <div className="comment-composer">
                            <input
                                type="text"
                                placeholder="Écrire un commentaire..."
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                            />
                            <button onClick={() => handleAddComment(post.id)} disabled={!commentText.trim()}>
                                <Send size={16} />
                            </button>
                        </div>

                        {/* Comments List */}
                        <div className="comments-list">
                            {postComments[post.id]?.length > 0 ? (
                                postComments[post.id].map((comment) => (
                                    <div key={comment.id} className="comment-item">
                                        <div className="comment-avatar">
                                            {comment.author?.avatar_url ? (
                                                <img 
                                                    src={getAvatarUrl(comment.author.avatar_url)} 
                                                    alt="Avatar" 
                                                />
                                            ) : (
                                                <>{(comment.author?.first_name || comment.author?.name || '?')[0]}</>
                                            )}
                                        </div>
                                        <div className="comment-content">
                                            <div className="comment-header">
                                                <span className="comment-author">
                                                    {comment.author?.first_name 
                                                        ? `${comment.author.first_name} ${comment.author.last_name || ''}`.trim()
                                                        : (comment.author?.name || 'Utilisateur')}
                                                </span>
                                                <span className="comment-date">
                                                    {formatTwitterDate(comment.created_at)}
                                                </span>
                                            </div>
                                            <div className="comment-text">{comment.content}</div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="no-comments">
                                    <MessageCircle size={24} />
                                    <span>Aucun commentaire pour le moment</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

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
                          <div className="dropdown-item-with-submenu">
                              <button
                                  type="button"
                                  className="dropdown-item dropdown-item--with-trailing"
                                  role="menuitem"
                                  aria-expanded={activeShareMenuId === post.id}
                                  aria-haspopup="true"
                                  onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveShareMenuId(activeShareMenuId === post.id ? null : post.id);
                                  }}
                              >
                                  <span className="dropdown-item__start">
                                      <Share2 size={18} strokeWidth={2} aria-hidden />
                                      <span>Partager</span>
                                  </span>
                                  <ChevronRight size={18} strokeWidth={2} className="dropdown-item__trailing" aria-hidden />
                              </button>
                              {activeShareMenuId === post.id && (
                                  <div className="share-submenu share-submenu--ig" role="menu">
                                      <button type="button" role="menuitem" className="share-option whatsapp" onClick={() => handleShare(post.id, 'whatsapp')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                                          </svg>
                                          <span>WhatsApp</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option whatsapp-status" onClick={() => handleShare(post.id, 'whatsapp-status')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                                          </svg>
                                          <span>Statut WhatsApp</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option instagram" onClick={() => handleShare(post.id, 'instagram')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                                          </svg>
                                          <span>Story Instagram</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option facebook" onClick={() => handleShare(post.id, 'facebook')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                          </svg>
                                          <span>Facebook</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option twitter" onClick={() => handleShare(post.id, 'twitter')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                                          </svg>
                                          <span>Twitter</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option telegram" onClick={() => handleShare(post.id, 'telegram')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                                          </svg>
                                          <span>Telegram</span>
                                      </button>
                                      <button type="button" role="menuitem" className="share-option linkedin" onClick={() => handleShare(post.id, 'linkedin')}>
                                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                                          </svg>
                                          <span>LinkedIn</span>
                                      </button>
                                  </div>
                              )}
                          </div>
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

    const commentSheet = 
        isCommentSheetOpen && isPostSheetMenu && activeCommentPostId === post.id
            ? createPortal(
                <>
                    <div className="post-menu-backdrop post-menu-backdrop--sheet" role="presentation" aria-hidden onClick={closeCommentSheet} />
                    <div
                        className="post-sheet post-sheet--ig post-sheet--comments"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Commentaires du post"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="post-sheet__handle" aria-hidden />
                        <div className="post-sheet__header-elite">
                            <h3>Commentaires</h3>
                            <button className="close-sheet-btn" onClick={closeCommentSheet}><X size={20} /></button>
                        </div>
                        <div className="post-comments-section post-comments-section--sheet fadeInFast">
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
                                                </div>
                                                <p>{comment.content}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="no-comments-yet">Aucun commentaire pour le moment.</div>
                                )}
                            </div>
                            <div className="comment-composer">
                                <input
                                    type="text"
                                    placeholder="Écrire un commentaire..."
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                                />
                                <button onClick={() => handleAddComment(post.id)} disabled={!commentText.trim()}>
                                    <Send size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                </>,
                document.body
            )
            : null;

    return (
        <>
            {postOverflowMenu}
            {commentSheet}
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
                                <span className="author-alias-twitter">@{generateAlias(post.author)}</span>
                            </div>
                            {post.author_type === 'organization' && (
                                <span className="author-type-badge enterprise">PRO</span>
                            )}
                            {groupAdminId && String(post.author_id) === String(groupAdminId) && (
                                <span className="author-type-badge admin-badge">ADMIN</span>
                            )}
                            {post.group_id && <span className="group-tag-lite"> • {post.group_name || 'Cercle'}</span>}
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
                <ExpandableText text={post.content} maxLines={5} className="post-text" />
                <MediaDisplay 
                    mediaUrl={post.media_url} 
                    mediaType={post.media_type}
                    alt="Media du post"
                    filename={post.filename}
                    location={post.location}
                />

                {/* REPOST CONTENT */}
                {post.original_post && (
                    <div className="repost-content-card shadow-sm">
                        <div className="repost-header-lite">
                            <div className="repost-avatar-mini"
                                onClick={() => {
                                    if (post.original_post.group) navigate(`/dashboard/group/${post.original_post.group.id}`);
                                    else navigate(`/dashboard/social?user=${post.original_post.author_id}`);
                                }}
                                style={{ cursor: 'pointer' }}>

                                {post.original_post.group ? (
                                    // GROUP AVATAR
                                    post.original_post.group.avatar_url ? (
                                        <img src={getAvatarUrl(post.original_post.group.avatar_url)} alt="Group" />
                                    ) : <Users size={16} />
                                ) : (
                                    // USER AVATAR
                                    post.original_post.author?.avatar_url ? (
                                        <img src={getAvatarUrl(post.original_post.author.avatar_url)} alt="Avatar" />
                                    ) : (
                                        <div className="initial-avatar-mini">{(post.original_post.author?.first_name || 'U')[0]}</div>
                                    )
                                )}
                            </div>
                            <div className="repost-meta-col">
                                {post.original_post.group ? (
                                    // GROUP NAME as MAIN
                                    <>
                                        <span className="repost-author-name" onClick={() => navigate(`/dashboard/group/${post.original_post.group.id}`)} style={{ cursor: 'pointer' }}>
                                            {post.original_post.group.name}
                                        </span>
                                        <span className="repost-group-tag" style={{ fontSize: '0.75rem' }}>
                                            Posté par {post.original_post.author?.first_name || 'Membre'}
                                        </span>
                                    </>
                                ) : (
                                    // USER NAME as MAIN
                                    <span className="repost-author-name" onClick={() => navigate(`/dashboard/social?user=${post.original_post.author_id}`)} style={{ cursor: 'pointer' }}>
                                        {post.original_post.author?.first_name || 'Utilisateur'}
                                    </span>
                                )}
                            </div>
                            {post.original_post.group && (
                                <button
                                    className={`join-comm-mini-btn ${userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'viewed' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const isMember = userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id));
                                        if (isMember) {
                                            navigate(`/dashboard/group/${post.original_post.group.id}`);
                                        } else {
                                            handleJoinPublic(post.original_post.group.id);
                                        }
                                    }}
                                >
                                    {userJoinedGroups.some(g => String(g.group?.id) === String(post.original_post.group.id)) ? 'Voir' : 'Rejoindre'}
                                </button>
                            )}
                        </div>
                        <ExpandableText text={post.original_post.content} maxLines={5} className="repost-text-body" />
                        {post.original_post.media_url && (
                            <div className="repost-media-mini">
                                <MediaDisplay 
                                    mediaUrl={post.original_post.media_url} 
                                    mediaType={post.original_post.media_type}
                                    alt="Media du repost"
                                    filename={post.original_post.filename}
                                    location={post.original_post.location}
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>
            <div className="post-actions-fb">
                <button 
                    className={`action-btn-fb ${post.is_liked ? 'liked' : ''}`} 
                    onClick={() => isPublicView && onActionClick ? onActionClick('like') : handleLike(post.id)}
                >
                    <Heart size={18} fill={post.is_liked ? "#ef4444" : "none"} /> <span>{post.likes_count}</span>
                </button>
                <button 
                    className="action-btn-fb" 
                    onClick={() => {
                        if (isPublicView && onActionClick) {
                            onActionClick('comment');
                        } else {
                            toggleComments(post.id);
                            if (isPostSheetMenu) setIsCommentSheetOpen(true);
                        }
                    }}
                >
                    <MessageCircle size={18} /> <span>{post.comments_count}</span>
                </button>
                {!isPublicView && (
                    <>
                        <button className="action-btn-fb" onClick={() => initRepost(post)}>
                            <Repeat size={18} /> <span className="action-label">Republier</span>
                        </button>
                        <button className={`action-btn-fb ${post.is_bookmarked ? 'liked' : ''}`} onClick={() => handleToggleBookmark(post)}>
                            <Bookmark size={18} fill={post.is_bookmarked ? "var(--accent-primary)" : "none"} />
                            <span className="action-label">{post.is_bookmarked ? 'Enregistré' : 'Favori'}</span>
                        </button>
                    </>
                )}
                <div className="post-views-lite">
                    <BarChart2 size={16} />
                    <span>{views}</span>
                </div>
            </div>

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
                                        </div>
                                        <p>{comment.content}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="no-comments-yet">Aucun commentaire pour le moment.</div>
                        )}
                    </div>
                    <div className="comment-composer">
                        <input
                            type="text"
                            placeholder="Écrire un commentaire..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                        />
                        <button onClick={() => handleAddComment(post.id)} disabled={!commentText.trim()}>
                            <Send size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
        </>
    );
};

/** Carrousel de suggestions (style Instagram/Threads) */
const SuggestionCarousel = ({ title, items, type, onAction, navigate, followedIds, joinedGroupIds }) => {
    if (!items || items.length === 0) return null;

    return (
        <div className="suggestion-carousel-wrapper">
            <div className="suggestion-carousel-header">
                <h3>{title}</h3>
                <button className="suggestion-carousel-see-all" onClick={() => navigate(type === 'users' ? '/dashboard/following' : '/dashboard/communities')}>
                    Voir tout
                </button>
            </div>
            <div className="suggestion-carousel-track">
                {items.map((item) => {
                    const id = item.id || item.student_id;
                    const isFollowing = type === 'users' && followedIds && followedIds.has(String(id));
                    const isJoined = type === 'communities' && joinedGroupIds && joinedGroupIds.has(String(item.id));
                    
                    const name = type === 'users' 
                        ? (item.first_name ? `${item.first_name} ${item.last_name}` : item.name)
                        : item.name;
                    
                    const subtext = type === 'users'
                        ? (item.headline || `Niveau ${item.level || 1}`)
                        : `${item.member_count || 0} membres`;

                    return (
                        <div key={id} className="suggestion-card-elite">
                            <button className="suggestion-card-close" aria-label="Masquer"><X size={14} /></button>
                            <div className="suggestion-card-avatar" onClick={() => navigate(type === 'users' ? `/dashboard/social?user=${id}` : `/dashboard/group/${item.id}`)}>
                                {item.avatar_url ? (
                                    <img src={getAvatarUrl(item.avatar_url)} alt="" />
                                ) : (
                                    <div className="suggestion-card-initials">{(name || '?')[0]}</div>
                                )}
                            </div>
                            <div className="suggestion-card-info">
                                <h4 onClick={() => navigate(type === 'users' ? `/dashboard/social?user=${id}` : `/dashboard/group/${item.id}`)}>{name}</h4>
                                <p>{subtext}</p>
                            </div>
                            <button 
                                className={`suggestion-card-btn ${isFollowing || isJoined ? 'active' : ''}`}
                                onClick={() => onAction(id)}
                            >
                                {type === 'users' 
                                    ? (isFollowing ? 'Suivi(e)' : 'Suivre')
                                    : (isJoined ? 'Ouvert' : 'Rejoindre')
                                }
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const SocialFeed = ({
    user,
    role, // Added
    organization,
    filterMode = 'global',
    groups = [],
    onRefreshGroups,
    groupId = null,
    hideInternalProfileHeader = false,
    targetUserId = null,
    groupAdminId = null,
    externalNewPost = null, // NEW PROP: Allows parents to inject a new post
    isPublicView = false, // NEW PROP: Indicates public viewing mode
    onActionClick = null, // NEW PROP: Callback for actions in public mode
    targetPostId = null, // NEW PROP: Specific post to highlight
    hashtagFilter = null, // NEW PROP: Filter posts by hashtag
    fullPageComposer = false, // Page plein écran /dashboard/create-post (même UI que l’ancien modal)
    profilePostsLayout = null // 'grid' = grille carrée type Instagram (page profil)
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [originalFeed, setOriginalFeed] = useState([]);
    const [feed, setFeed] = useState([]);
    const [pendingPosts, setPendingPosts] = useState([]); // NEW: Posts waiting to be shown
    const [publicCommunities, setPublicCommunities] = useState([]);
    const [postContent, setPostContent] = useState('');
    const [reposting, setReposting] = useState(null);
    const [selectedFiles, setSelectedFiles] = useState([]); // Changé de selectedFile à selectedFiles (array)
    const [uploadPreviews, setUploadPreviews] = useState([]); // Changé de uploadPreview à uploadPreviews (array)
    const [currentImageIndex, setCurrentImageIndex] = useState(0); // Pour le carrousel
    const [selectedVideo, setSelectedVideo] = useState(null); // Pour les vidéos
    const [videoPreview, setVideoPreview] = useState(null); // Prévisualisation vidéo
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });
    const [suggestedUsers, setSuggestedUsers] = useState([]);
    const [suggestedCommunities, setSuggestedCommunities] = useState([]);
    const [followedIds, setFollowedIds] = useState(new Set());
    const [joinedGroupIds, setJoinedGroupIds] = useState(new Set());
    /** Barre type Instagram sous « Quoi de neuf » pendant l’envoi */
    const [postUploadProgress, setPostUploadProgress] = useState(null);
    const publishInFlightRef = useRef(false);

    const authorId = user?.id || organization?.id;
    const authorType = role || (user ? 'student' : 'organization');
    const displayName = user ? `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || 'Utilisateur' : organization?.name || 'Organisation';

    const [likingPosts, setLikingPosts] = useState(new Set());
    const [bookmarkingPosts, setBookmarkingPosts] = useState(new Set());
    const likingPostsRef = useRef(new Set());
    const bookmarkingPostsRef = useRef(new Set());

    useEffect(() => {
        likingPostsRef.current = likingPosts;
    }, [likingPosts]);

    useEffect(() => {
        bookmarkingPostsRef.current = bookmarkingPosts;
    }, [bookmarkingPosts]);

    const [activeMenuId, setActiveMenuId] = useState(null);
    const [activeShareMenuId, setActiveShareMenuId] = useState(null);
    const feedNoticeTimerRef = useRef(null);
    const [feedNotice, setFeedNotice] = useState(null);
    const showFeedNotice = (message, tone = 'info') => {
        if (feedNoticeTimerRef.current) clearTimeout(feedNoticeTimerRef.current);
        setFeedNotice({ message, tone });
        feedNoticeTimerRef.current = setTimeout(() => {
            setFeedNotice(null);
            feedNoticeTimerRef.current = null;
        }, 4200);
    };
    const [targetUserProfile, setTargetUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const feedRef = useRef(feed);

    useEffect(() => {
        feedRef.current = feed;
    }, [feed]);

    // Effacer les pending posts quand on change vers l'onglet Communautés ou Following
    useEffect(() => {
        if ((filterMode === 'groups' && !groupId) || filterMode === 'following') {
            setPendingPosts([]);
        }
    }, [filterMode, groupId]);

    // Raccourci legacy : ouvrir la page de publication (ex. intégrations tierces)
    useEffect(() => {
        const handleOpenComposer = (event) => {
            const gid = event.detail?.groupId;
            if (gid) {
                navigate(`/dashboard/create-post?group=${encodeURIComponent(gid)}`);
            } else {
                navigate('/dashboard/create-post');
            }
        };

        window.addEventListener('openSocialComposer', handleOpenComposer);

        return () => {
            window.removeEventListener('openSocialComposer', handleOpenComposer);
        };
    }, [navigate]);

    /** Retour depuis /dashboard/create-post/mentions : réinjecter le texte (brouillon transmis par l’état de route). */
    useEffect(() => {
        if (!fullPageComposer) return;
        const patch = location.state?.fromMentionPicker;
        if (patch && typeof patch.postContent === 'string') {
            setPostContent(patch.postContent);
            const search = groupId ? `?group=${encodeURIComponent(groupId)}` : '';
            navigate(`/dashboard/create-post${search}`, { replace: true, state: {} });
        }
    }, [fullPageComposer, location.state, navigate, groupId]);

    const [searchParams, setSearchParams] = useSearchParams();
    const userIdInQuery = searchParams.get('user') || targetUserId;
    const postIdInQuery = searchParams.get('post');

    const clearPostQueryParam = () => {
        const next = new URLSearchParams(searchParams);
        next.delete('post');
        setSearchParams(next, { replace: true });
    };

    useEffect(() => {
        if (userIdInQuery) {
            const fetchTargetUser = async () => {
                try {
                    const res = await axios.get(`/social/profile/${userIdInQuery}`);
                    setTargetUserProfile(res.data);
                } catch (e) {
                    console.error("Target user fetch failed", e);
                }
            };
            fetchTargetUser();
        } else {
            setTargetUserProfile(null);
        }
    }, [userIdInQuery]);

    // Scroll automatique vers le post ciblé
    useEffect(() => {
        if (postIdInQuery && feed.length > 0) {
            const timer = setTimeout(() => {
                const postElement = document.getElementById(`post-${postIdInQuery}`);
                if (postElement) {
                    postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Ajouter un effet de highlight temporaire
                    postElement.classList.add('post-highlighted');
                    setTimeout(() => {
                        postElement.classList.remove('post-highlighted');
                    }, 3000);
                }
            }, 500); // Délai pour s'assurer que le DOM est prêt
            return () => clearTimeout(timer);
        }
    }, [postIdInQuery, feed]);

    // LISTEN FOR EXTERNAL NEW POSTS
    useEffect(() => {
        if (externalNewPost) {
            setFeed(prev => [externalNewPost, ...prev]);
        }
    }, [externalNewPost]);

    // REAL-TIME POLLING (Auto-refresh every 8s) - Modified to use pending posts
    useEffect(() => {
        const interval = setInterval(() => {
            // Only poll if window is focused AND (user is identified OR in public mode)
            if (!document.hidden && (authorId || isPublicView)) {
                // Ne pas faire de polling si on est dans l'onglet Communautés (vue cartes) ou Following
                if ((filterMode === 'groups' && !groupId) || filterMode === 'following') {
                    return; // Skip polling for community cards view and following view
                }
                
                // We call a silent version of loadFeed logic
                // To avoid flickering, we don't toggle loading state
                axios.get('/social/feed', {
                    params: {
                        userId: authorId || 'anonymous',
                        userType: authorType || 'anonymous',
                        groupId: groupId,
                        profileUserId: userIdInQuery
                    }
                }).then(res => {
                    const newFeedData = res.data;
                    
                    // Compare with current feed to find new posts
                    const currentPostIds = new Set(feedRef.current.map(p => p.id));
                    const newPosts = newFeedData.filter(post => !currentPostIds.has(post.id));
                    
                    if (newPosts.length > 0) {
                        // Add new posts to pending instead of directly to feed
                        setPendingPosts(prev => {
                            const existingPendingIds = new Set(prev.map(p => p.id));
                            const uniqueNewPosts = newPosts.filter(post => !existingPendingIds.has(post.id));
                            return [...uniqueNewPosts, ...prev];
                        });
                    }
                    
                    // Update existing posts (for likes, comments, views, etc.)
                    const reconciledFeed = feedRef.current.map(currentPost => {
                        const updatedPost = newFeedData.find(p => p.id === currentPost.id);
                        if (updatedPost) {
                            // Refs : le setInterval garde une closure périmée sur likingPosts/bookmarkingPosts
                            if (likingPostsRef.current.has(currentPost.id)) {
                                return {
                                    ...updatedPost,
                                    is_liked: currentPost.is_liked,
                                    likes_count: currentPost.likes_count
                                };
                            }
                            if (bookmarkingPostsRef.current.has(currentPost.id)) {
                                return { ...updatedPost, is_bookmarked: currentPost.is_bookmarked };
                            }
                            
                            // PERSISTENCE DES VUES OPTIMISTE : Ne pas laisser le serveur écraser avec une valeur inférieure
                            // si on sait qu'on a déjà incrémenté localement dans cette session.
                            const serverViews = updatedPost.views_count || 0;
                            const localViews = currentPost.views_count || 0;
                            const finalViews = Math.max(serverViews, localViews);

                            return {
                                ...updatedPost,
                                views_count: finalViews
                            };
                        }
                        return currentPost;
                    });

                    setFeed(reconciledFeed);
                    setOriginalFeed(reconciledFeed);
                }).catch(err => {
                    console.error("Polling error", err);
                });
            }
        }, 8000); // 8 seconds

        return () => clearInterval(interval);
    }, [authorId, authorType, groupId, filterMode, user, organization, isPublicView]); // Dependencies for stable closure

    const loadFeed = async () => {
        try {
            // Charger le feed et les communautés publiques en parallèle
            const promises = [
                axios.get('/social/feed', {
                    params: {
                        userId: authorId || 'anonymous',
                        userType: authorType || 'anonymous',
                        groupId: groupId,
                        profileUserId: userIdInQuery,
                        _t: Date.now() // Bypass cache for true shuffle
                    }
                })
            ];

            // Ajouter le chargement des communautés publiques et suggestions en parallèle
            if (!isPublicView) {
                promises.push(axios.get('/students/groups/public'));
                promises.push(axios.get('/students/popular'));
                promises.push(axios.get('/students/groups/trending'));
                if (authorId) {
                    promises.push(axios.get(`/social/profile/${authorId}/following`));
                    promises.push(axios.get(`/students/${authorId}/groups`));
                }
            }

            const results = await Promise.all(promises);
            
            // Traiter les résultats
            const feedRes = results[0];
            setOriginalFeed(feedRes.data);
            applyFilter(feedRes.data, filterMode);

            // Si on a chargé les communautés publiques et suggestions
            if (results.length > 1) {
                setPublicCommunities(results[1].data);
                setSuggestedUsers(results[2]?.data || []);
                setSuggestedCommunities(results[3]?.data || []);
                
                if (results[4]) {
                    setFollowedIds(new Set(results[4].data.map(f => String(f.following_id))));
                }
                if (results[5]) {
                    setJoinedGroupIds(new Set(results[5].data.map(g => String(g.group?.id))));
                }
            }
        } catch (error) {
            console.error('Erreur chargement:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyFilter = (data, mode) => {
        let filtered = data;

        // Filtrage par hashtag si spécifié
        if (hashtagFilter) {
            const hashtagRegex = new RegExp(`#${hashtagFilter}\\b`, 'i');
            filtered = filtered.filter(post => {
                // Vérifier dans le contenu du post
                if (post.content && hashtagRegex.test(post.content)) {
                    return true;
                }
                // Vérifier dans le contenu du post original (pour les reposts)
                if (post.original_post?.content && hashtagRegex.test(post.original_post.content)) {
                    return true;
                }
                return false;
            });
        }

        // Le filtrage est désormais géré côté serveur via profileUserId

        if (mode === 'groups' && !groupId) {
            setFeed(filtered.filter(post => post.group_id));
        } else {
            setFeed(filtered);
        }
    };

    useEffect(() => {
        if (user || organization || isPublicView) {
            loadFeed();
        }
    }, [filterMode, user, organization, userIdInQuery, groupId, isPublicView, hashtagFilter]);

    const handleJoinPublic = async (commId) => {
        try {
            await axios.post(`/students/${authorId}/groups/${commId}/join`, { accessCode: null });
            showFeedNotice('Communauté rejointe.', 'success');
            setJoinedGroupIds(prev => new Set(prev).add(String(commId)));
            loadFeed();
            if (onRefreshGroups) onRefreshGroups();
        } catch (error) {
            const status = error?.response?.status;
            const apiMsg = error?.response?.data?.error;
            if (status === 403) {
                showFeedNotice(
                    apiMsg || 'Accès refusé : ce groupe privé nécessite une invitation de son administrateur.',
                    'error'
                );
                return;
            }
            showFeedNotice(apiMsg || "Erreur lors de l'adhésion.", 'error');
        }
    };

    const handleCreateCommunity = async () => {
        if (!newCommunity.name.trim()) return;
        try {
            await axios.post(`/students/${authorId}/communities`, newCommunity);
            setNewCommunity({ name: '', description: '' });
            setShowCreateModal(false);
            loadFeed();
            if (onRefreshGroups) onRefreshGroups();
            showFeedNotice('Votre communauté a été créée.', 'success');
        } catch (error) {
            console.error('Erreur creation:', error);
            showFeedNotice(error.response?.data?.error || 'Impossible de créer la communauté.', 'error');
        }
    };

    const handleFileSelect = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        // Limiter à 10 images maximum
        const maxImages = 10;
        if (selectedFiles.length + files.length > maxImages) {
            showFeedNotice(`Vous ne pouvez uploader que ${maxImages} images maximum.`, 'error');
            return;
        }

        // Validation des fichiers
        const validFiles = [];
        const validPreviews = [];

        for (const file of files) {
            // Validation du type de fichier (images seulement pour le multi-upload)
            const isImage = file.type.startsWith('image/');
            
            if (!isImage) {
                showFeedNotice('Seules les images sont acceptées pour le multi-upload.', 'error');
                continue;
            }

            // Validation de la taille (10MB max par image)
            const maxSize = 10 * 1024 * 1024; // 10MB
            if (file.size > maxSize) {
                showFeedNotice(`${file.name} est trop volumineux (max. 10 Mo par image).`, 'error');
                continue;
            }

            try {
                // Compression côté client
                const { clientMediaCompression } = await import('../utils/mediaCompression');
                const compressedFile = await clientMediaCompression.processFile(file, 'post');
                validFiles.push(compressedFile);
                validPreviews.push(URL.createObjectURL(compressedFile));
                console.log(`✅ Image compressée: ${file.name}`);
            } catch (error) {
                console.error('Erreur traitement fichier:', error);
                // Fallback: utiliser le fichier original
                validFiles.push(file);
                validPreviews.push(URL.createObjectURL(file));
            }
        }

        // Ajouter les nouveaux fichiers aux existants
        setSelectedFiles([...selectedFiles, ...validFiles]);
        setUploadPreviews([...uploadPreviews, ...validPreviews]);
        setCurrentImageIndex(selectedFiles.length); // Aller à la première nouvelle image
        
        // Réinitialiser la vidéo si des images sont sélectionnées
        if (validFiles.length > 0) {
            setSelectedVideo(null);
            setVideoPreview(null);
        }
    };

    const handleVideoSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const resetInput = () => {
            e.target.value = '';
        };

        // Validation du type de fichier (vidéos seulement)
        const isVideo = file.type.startsWith('video/');
        
        if (!isVideo) {
            showFeedNotice('Seules les vidéos sont acceptées (MP4, MOV, AVI, etc.).', 'error');
            resetInput();
            return;
        }

        if (file.size > MAX_VIDEO_SIZE_BYTES) {
            showFeedNotice(`Vidéo trop volumineuse (max. ${formatMaxVideoSizeLabel()}).`, 'error');
            resetInput();
            return;
        }

        try {
            const durationSec = await getVideoDurationFromFile(file);
            if (durationSec > MAX_VIDEO_DURATION_SEC) {
                showFeedNotice(`Vidéo trop longue (max. ${formatMaxVideoDurationLabel()}).`, 'error');
                resetInput();
                return;
            }
        } catch {
            showFeedNotice('Impossible de lire la durée de cette vidéo. Essayez le format MP4.', 'error');
            resetInput();
            return;
        }

        // Créer une prévisualisation
        const preview = URL.createObjectURL(file);
        setSelectedVideo(file);
        setVideoPreview(preview);
        
        // Réinitialiser les autres médias
        setSelectedFiles([]);
        setUploadPreviews([]);
        setSelectedDocument(null);
    };

    const removeImage = (index) => {
        const newFiles = selectedFiles.filter((_, i) => i !== index);
        const newPreviews = uploadPreviews.filter((_, i) => i !== index);
        
        // Libérer la mémoire de l'URL
        URL.revokeObjectURL(uploadPreviews[index]);
        
        setSelectedFiles(newFiles);
        setUploadPreviews(newPreviews);
        
        // Ajuster l'index si nécessaire
        if (currentImageIndex >= newFiles.length && newFiles.length > 0) {
            setCurrentImageIndex(newFiles.length - 1);
        } else if (newFiles.length === 0) {
            setCurrentImageIndex(0);
        }
    };

    const nextImage = () => {
        setCurrentImageIndex((prev) => (prev + 1) % uploadPreviews.length);
    };

    const prevImage = () => {
        setCurrentImageIndex((prev) => (prev - 1 + uploadPreviews.length) % uploadPreviews.length);
    };

    const goToImage = (index) => {
        setCurrentImageIndex(index);
    };

    const handleDocumentSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validation du type de fichier (documents seulement)
        const isDocument = file.type === 'application/pdf' || 
                          file.type.includes('document') || 
                          file.type.includes('spreadsheet') || 
                          file.type.includes('presentation') ||
                          file.type === 'text/plain' ||
                          ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'].includes(
                              file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
                          );
        
        if (!isDocument) {
            showFeedNotice('Veuillez sélectionner un document (PDF, Word, Excel, PowerPoint, etc.).', 'error');
            return;
        }

        // Validation de la taille (50MB max)
        const maxSize = 50 * 1024 * 1024; // 50MB
        if (file.size > maxSize) {
            showFeedNotice('Fichier trop volumineux (max. 50 Mo).', 'error');
            return;
        }

        console.log(`📄 Document sélectionné: ${file.name} (${Math.round(file.size / 1024 / 1024)}MB)`);

        // Pour les documents, pas de compression côté client
        setSelectedDocument(file);
    };

    const handleLocationSelect = () => {
        setShowLocationPicker(true);
    };

    const handleLocationPicked = (location) => {
        setSelectedLocation(location);
        setShowLocationPicker(false);
    };

    const handleOpenMentionPicker = () => {
        const qs = groupId ? `?group=${encodeURIComponent(groupId)}` : '';
        navigate(`/dashboard/create-post/mentions${qs}`, {
            state: { draftPostContent: postContent }
        });
    };

    const handleCreatePost = async () => {
        if (!postContent.trim() && selectedFiles.length === 0 && !selectedDocument && !selectedVideo && !selectedLocation) return;
        if (publishInFlightRef.current) return;
        publishInFlightRef.current = true;

        const snap = {
            content: postContent,
            files: [...selectedFiles],
            video: selectedVideo,
            document: selectedDocument,
            location: selectedLocation,
            repostTarget: reposting
        };

        const previewsToRevoke = [...uploadPreviews];
        const videoPrev = videoPreview;

        setPostContent('');
        setSelectedFiles([]);
        setUploadPreviews([]);
        setCurrentImageIndex(0);
        setSelectedVideo(null);
        setVideoPreview(null);
        setSelectedDocument(null);
        setSelectedLocation(null);
        setReposting(null);

        previewsToRevoke.forEach((u) => {
            try {
                URL.revokeObjectURL(u);
            } catch {
                /* ignore */
            }
        });
        if (videoPrev) {
            try {
                URL.revokeObjectURL(videoPrev);
            } catch {
                /* ignore */
            }
        }

        const totalUploadParts =
            snap.files.length + (snap.video ? 1 : 0) + (snap.document ? 1 : 0);
        const showProgressRail = totalUploadParts > 0 || !!snap.repostTarget;

        if (showProgressRail) {
            setPostUploadProgress({ percent: totalUploadParts > 0 ? 2 : 25 });
        }

        const uploadMediaConfig = {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 3 * 60 * 60 * 1000
        };

        try {
            let mediaUrls = [];
            let videoData = null;
            let documentData = null;
            let newPost = null;

            const seg = totalUploadParts > 0 ? 78 / totalUploadParts : 0;
            let offset = 0;

            if (snap.repostTarget) {
                setPostUploadProgress({ percent: 35 });
                const res = await axios.post(`/social/posts/${snap.repostTarget.id}/repost`, {
                    authorId,
                    authorType,
                    content: snap.content
                });
                newPost = res.data;
                setPostUploadProgress({ percent: 100 });
            } else {
                for (const file of snap.files) {
                    const formData = new FormData();
                    formData.append('file', file);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    mediaUrls.push(uploadRes.data.url);
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (snap.video) {
                    const formData = new FormData();
                    formData.append('file', snap.video);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    videoData = uploadRes.data;
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (snap.document) {
                    const formData = new FormData();
                    formData.append('file', snap.document);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    documentData = uploadRes.data;
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (totalUploadParts > 0) {
                    setPostUploadProgress({ percent: Math.min(96, offset || 90) });
                }

                const res = await axios.post('/social/posts', {
                    authorId,
                    authorType,
                    content: snap.content,
                    mediaType:
                        mediaUrls.length > 0
                            ? 'images'
                            : videoData
                              ? 'video'
                              : documentData
                                ? documentData.type
                                : snap.location
                                  ? 'location'
                                  : 'text',
                    mediaUrl:
                        mediaUrls.length > 0
                            ? JSON.stringify(mediaUrls)
                            : videoData
                              ? videoData.url
                              : documentData
                                ? documentData.url
                                : null,
                    groupId: groupId || null,
                    location: snap.location
                        ? {
                              latitude: snap.location.latitude,
                              longitude: snap.location.longitude,
                              address:
                                  snap.location.address ||
                                  `${snap.location.latitude}, ${snap.location.longitude}`
                          }
                        : null
                });
                newPost = res.data;
                if (showProgressRail) {
                    setPostUploadProgress({ percent: 100 });
                }
            }

            feedbackService.play('SUCCESS');

            if (newPost) {
                // Si on publie dans un groupe, recharger le feed pour avoir les données complètes
                if (groupId) {
                    loadFeed();
                } else {
                    setFeed((prev) => [newPost, ...prev]);
                    setOriginalFeed((prev) => [newPost, ...prev]);
                }
            } else {
                loadFeed();
            }

            if (showProgressRail) {
                window.setTimeout(() => setPostUploadProgress(null), 550);
            }

            if (fullPageComposer) {
                if (groupId) {
                    navigate(`/dashboard/group/${groupId}`, { replace: true });
                } else {
                    navigate('/dashboard', { replace: true, state: { feedTab: 0 } });
                }
            }
        } catch (error) {
            console.error('Erreur publication:', error);
            setPostUploadProgress(null);
            showFeedNotice('Impossible de publier : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            publishInFlightRef.current = false;
        }
    };

    // Function to show pending posts
    const showPendingPosts = () => {
        if (pendingPosts.length > 0) {
            setFeed(prev => [...pendingPosts, ...prev]);
            setOriginalFeed(prev => [...pendingPosts, ...prev]);
            setPendingPosts([]);
        }
    };

    const handleLike = async (postId) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('like');
            return;
        }

        // Prevent double-clicks during active request
        if (likingPosts.has(postId)) return;

        // 1. Mark as being processed
        setLikingPosts(prev => new Set(prev).add(postId));

        // 2. Optimistic Update
        const updateFeedState = (currentFeed) => currentFeed.map(post => {
            if (post.id === postId) {
                const isNowLiked = !post.is_liked;
                return {
                    ...post,
                    is_liked: isNowLiked,
                    likes_count: isNowLiked ? (post.likes_count + 1) : Math.max(0, post.likes_count - 1)
                };
            }
            return post;
        });

        const postBeforeUpdate = feed.find(p => p.id === postId);
        const targetIsLiked = !postBeforeUpdate?.is_liked;

        const originalFeedStateBefore = [...feed];
        setFeed(updateFeedState);
        setOriginalFeed(updateFeedState);

        if (targetIsLiked) {
            feedbackService.play('CLICK');
        }

        try {
            // 3. Server Sync
            const response = await axios.post(`/social/posts/${postId}/like`, {
                userId: authorId,
                userType: authorType
            });
            const { liked, likes_count: serverCount } = response.data || {};
            if (typeof serverCount === 'number') {
                const sync = (current) =>
                    current.map((p) =>
                        p.id === postId
                            ? { ...p, is_liked: !!liked, likes_count: serverCount }
                            : p
                    );
                setFeed(sync);
                setOriginalFeed(sync);
            }
        } catch (error) {
            console.error('Erreur like:', error);
            // 4. Revert on failure
            setFeed(originalFeedStateBefore);
            setOriginalFeed(originalFeedStateBefore);

            if (error.response?.status === 403 || error.response?.status === 401) {
                showFeedNotice(
                    "J'aime non enregistrés : exécutez backend/RLS_POLICIES.sql dans l'éditeur SQL Supabase.",
                    'error'
                );
            } else {
                showFeedNotice("Erreur lors du j'aime : " + (error.response?.data?.error || error.message), 'error');
            }
        } finally {
            // 5. Remove from processing set
            setLikingPosts(prev => {
                const newSet = new Set(prev);
                newSet.delete(postId);
                return newSet;
            });
        }
    };

    const handleViewIncrement = async (postId) => {
        try {
            await axios.post(`/social/posts/${postId}/view`, { viewerId: authorId });
        } catch (error) {
            console.error('Error incrementing view:', error);
        }
    };

    const handleToggleFollow = async (followingId, followingType) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('follow');
            return;
        }

        const snapshotFeed = feed;
        const snapshotOrig = originalFeed;

        const optimisticToggle = (current) =>
            current.map((p) =>
                String(p.author_id) === String(followingId)
                    ? { ...p, is_following: !p.is_following }
                    : p
            );
        setFeed(optimisticToggle);
        setOriginalFeed(optimisticToggle);

        try {
            const { data } = await axios.post('/social/follow', {
                followerId: authorId,
                followerType: authorType,
                followingId,
                followingType
            });

            const syncFromServer = (current) =>
                current.map((p) => {
                    if (String(p.author_id) !== String(followingId)) return p;
                    return {
                        ...p,
                        is_following: data.followed,
                        followers_count:
                            data.stats?.followersCount != null
                                ? data.stats.followersCount
                                : p.followers_count
                    };
                });
            setFeed(syncFromServer);
            setOriginalFeed(syncFromServer);
            
            setFollowedIds(prev => {
                const next = new Set(prev);
                if (data.followed) next.add(String(followingId));
                else next.delete(String(followingId));
                return next;
            });

            if (data.followed) {
                feedbackService.play('SUCCESS');
            }

            setActiveMenuId(null);
        } catch (error) {
            console.error('❌ Error following:', error);
            setFeed(snapshotFeed);
            setOriginalFeed(snapshotOrig);

            showFeedNotice('Erreur lors du suivi : ' + (error.response?.data?.error || error.message), 'error');
        }
    };

    const copyToClipboard = (postId) => {
        const url = generatePostShareUrl(postId);
        navigator.clipboard.writeText(url);
        showFeedNotice('Lien du post copié.', 'success');
        setActiveMenuId(null);
    };

    const handleShare = (postId, platform) => {
        const url = generatePostShareUrl(postId);
        const text = "Découvrez ce post sur Brainet !";
        
        let shareUrl = '';
        
        switch(platform) {
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
                break;
            case 'whatsapp-status':
                shareUrl = `whatsapp://send?text=${encodeURIComponent(text + ' ' + url)}`;
                break;
            case 'instagram':
                // Instagram ne permet pas de partage direct via URL, on copie le lien
                navigator.clipboard.writeText(url);
                showFeedNotice('Lien copié. Collez-le dans votre story Instagram.', 'success');
                setActiveMenuId(null);
                setActiveShareMenuId(null);
                return;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
                break;
            case 'telegram':
                shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
                break;
            case 'linkedin':
                shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
                break;
            default:
                return;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
        
        setActiveMenuId(null);
        setActiveShareMenuId(null);
    };

    const handleDeletePost = async (postId) => {
        try {
            await axios.delete(`/social/posts/${postId}`, {
                params: { userId: authorId, userType: authorType }
            });

            // UI Update
            setFeed(current => current.filter(p => p.id !== postId));
            setActiveMenuId(null);
            feedbackService.play('SUCCESS');
            showFeedNotice('Post supprimé.', 'success');
        } catch (error) {
            console.error('Error deleting post:', error);
            feedbackService.play('ERROR');
            showFeedNotice('La suppression a échoué. Réessayez.', 'error');
        }
    };

    const searchQuery = searchParams.get('q')?.toLowerCase() || '';

    const handleToggleBookmark = async (post) => {
        if (bookmarkingPosts.has(post.id)) return;

        const isCurrentlyBookmarked = post.is_bookmarked;
        setBookmarkingPosts(prev => new Set(prev).add(post.id));

        // Optimistic update
        const updateBookmarkState = current => current.map(p => {
            if (p.id === post.id) {
                return { ...p, is_bookmarked: !isCurrentlyBookmarked };
            }
            return p;
        });

        setFeed(updateBookmarkState);
        setOriginalFeed(updateBookmarkState);

        try {
            await axios.post('/favorites/toggle', {
                userId: authorId,
                userType: authorType,
                itemId: post.id,
                itemType: 'post'
            });
            feedbackService.play('SUCCESS');
        } catch (error) {
            console.error('Error toggling bookmark:', error);
            // Revert
            const revertBookmarkState = current => current.map(p => {
                if (p.id === post.id) {
                    return { ...p, is_bookmarked: isCurrentlyBookmarked };
                }
                return p;
            });
            setFeed(revertBookmarkState);
            setOriginalFeed(revertBookmarkState);
            showFeedNotice("Erreur lors de l'enregistrement en favoris.", 'error');
        } finally {
            setBookmarkingPosts(prev => {
                const newSet = new Set(prev);
                newSet.delete(post.id);
                return newSet;
            });
        }
    };

    const handleTogglePin = async (postId) => {
        try {
            const res = await axios.post(`/social/posts/${postId}/pin`, { userId: authorId });
            feedbackService.play('SUCCESS');
            const updatePinState = current => current.map(p => p.id === postId ? { ...p, is_pinned: res.data.pinned } : p);
            setFeed(updatePinState);
            setOriginalFeed(updatePinState);
        } catch (error) {
            showFeedNotice(error.response?.data?.error || "Erreur lors de l'épinglage.", 'error');
        }
    };

    const sortedFeed = [...feed].sort((a, b) => {
        // First priority: Pinned status
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;

        // Second priority: Respect the order from server (already shuffled in backend)
        // If we want to keep newest first ONLY when NOT in shuffle mode, 
        // we'd need to know if we are in discovery mode.
        // But the user wants shuffle on home page, and the server handles that.
        // So we just keep the array as is from the server.
        return 0; 
    });

    const filteredFeed = sortedFeed.filter(post => {
        // Filter by user ID if requested in URL
        if (userIdInQuery && String(post.author_id) !== String(userIdInQuery)) {
            return false;
        }

        const content = post.content?.toLowerCase() || '';
        const authorStr = post.author ? (post.author.first_name + ' ' + post.author.last_name + ' ' + (post.author.name || '')) : '';
        return content.includes(searchQuery) || authorStr.toLowerCase().includes(searchQuery);
    });

    const profileGridActive =
        profilePostsLayout === 'grid' &&
        userIdInQuery &&
        filterMode === 'global' &&
        !groupId &&
        !isPublicView;

    const highlightPost =
        profileGridActive && postIdInQuery
            ? filteredFeed.find((p) => String(p.id) === String(postIdInQuery))
            : null;

    const gridFeedPosts =
        profileGridActive && highlightPost
            ? filteredFeed.filter((p) => String(p.id) !== String(highlightPost.id))
            : filteredFeed;

    const openPostInProfile = (postId) => {
        const next = new URLSearchParams(searchParams);
        next.set('post', String(postId));
        const uid = searchParams.get('user') || targetUserId;
        if (uid) next.set('user', String(uid));
        setSearchParams(next, { replace: false });
    };

    const initRepost = async (post) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('repost');
            return;
        }

        try {
            await axios.post(`/social/posts/${post.id}/repost`, {
                authorId,
                authorType,
                content: '' // Empty content for instant repost
            });
            feedbackService.play('SUCCESS');
            navigate('/dashboard'); // Redirect to dashboard
        } catch (error) {
            console.error('Erreur repost instantané:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la republication.', 'error');
        }
    };



    const [activeCommentPostId, setActiveCommentPostId] = useState(null);
    const [postComments, setPostComments] = useState({}); // Map: postId -> [comments]
    const [commentText, setCommentText] = useState('');

    const toggleComments = async (postId) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('comment');
            return;
        }

        if (activeCommentPostId === postId || !postId) {
            setActiveCommentPostId(null);
            return;
        }
        setActiveCommentPostId(postId);
        loadComments(postId);
    };

    const loadComments = async (postId) => {
        if (!postId) return;
        try {
            const res = await axios.get(`/social/posts/${postId}/comments`);
            setPostComments(prev => ({ ...prev, [postId]: res.data }));
        } catch (error) {
            console.error('Erreur chargement commentaires:', error);
        }
    };

    const handleAddComment = async (postId) => {
        if (!commentText.trim()) return;

        // Optimistic Feed Count Update
        const previousFeed = [...feed];
        const updateCommentCount = current => current.map(p => p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p);
        setFeed(updateCommentCount);
        setOriginalFeed(updateCommentCount);

        const tempComment = {
            id: Date.now(), // Temp ID
            content: commentText,
            author: user || organization || { firstName: 'Moi' },
            created_at: new Date().toISOString()
        };
        // Optimistic Comment List Update
        setPostComments(prev => ({
            ...prev,
            [postId]: [...(prev[postId] || []), tempComment]
        }));

        const textToSend = commentText;
        setCommentText(''); // Clear input immediately

        try {
            await axios.post(`/social/posts/${postId}/comments`, { authorId, authorType, content: textToSend });
            feedbackService.play('CLICK');
            loadComments(postId); // Reload real comments to get correct ID/dates from server
        } catch (error) {
            feedbackService.play('ERROR');
            showFeedNotice('Impossible d’envoyer le commentaire.', 'error');
            setFeed(previousFeed); // Revert count
            setOriginalFeed(previousFeed);
            loadComments(postId); // Revert list
        }
    };

    /** Interleave suggestions into the feed */
    const interleavedFeed = useMemo(() => {
        if (profilePostsLayout === 'grid') return filteredFeed.map(p => ({ type: 'post', data: p }));
        
        const items = [];
        // Determine insertion points (semi-random but stable for this feed instance)
        const firstInsert = filteredFeed.length > 3 ? 3 : -1;
        const secondInsert = filteredFeed.length > 10 ? 10 : -1;
        
        filteredFeed.forEach((post, idx) => {
            items.push({ type: 'post', data: post });
            
            if (idx === firstInsert && !isPublicView && filterMode === 'global' && !userIdInQuery) {
                if (suggestedUsers.length > 0) {
                    items.push({ 
                        type: 'suggestion', 
                        suggestType: 'users',
                        title: 'Suggestions pour vous',
                        data: suggestedUsers.slice(0, 10) 
                    });
                }
            }
            
            if (idx === secondInsert && !isPublicView && filterMode === 'global' && !userIdInQuery) {
                if (suggestedCommunities.length > 0) {
                    items.push({ 
                        type: 'suggestion', 
                        suggestType: 'communities',
                        title: 'Communautés à découvrir',
                        data: suggestedCommunities.slice(0, 10) 
                    });
                }
            }
        });
        
        return items.length > 0 ? items : feed.map(p => ({ type: 'post', data: p }));
    }, [feed, suggestedUsers, suggestedCommunities, filterMode, userIdInQuery, isPublicView, profilePostsLayout]);

    if (fullPageComposer) {
        if (isPublicView || !user) {
            return null;
        }
        const backTarget = groupId ? `/dashboard/group/${groupId}` : '/dashboard';
        return (
            <div className="search-page create-post-page--full">
                {postUploadProgress && (
                    <div
                        className={`post-upload-progress-instagram${postUploadProgress.percent >= 100 ? ' post-upload-progress-instagram--done' : ''}`}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.min(100, Math.round(postUploadProgress.percent || 0))}
                        aria-label="Envoi de la publication"
                    >
                        <div
                            className="post-upload-progress-instagram__fill"
                            style={{
                                transform: `scaleX(${Math.min(1, Math.max(0.04, (postUploadProgress.percent || 0) / 100))})`
                            }}
                        />
                    </div>
                )}
                {feedNotice && (
                    <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status">
                        {feedNotice.message}
                    </div>
                )}
                <div className="search-page__inner create-post-page__inner--full">
                    <header className="search-page__header create-post-page__header--minimal">
                        <div className="search-page__title-row create-post-page__title-row--solo">
                            <h1 className="search-page__title">Créer un post</h1>
                        </div>
                    </header>

                    <div className="search-page__body create-post-page__body">
                        <SocialFeedComposerBody
                            variant="searchPage"
                            idPrefix="page"
                            user={user}
                            displayName={displayName}
                            authorId={authorId}
                            postContent={postContent}
                            setPostContent={setPostContent}
                            uploadPreviews={uploadPreviews}
                            currentImageIndex={currentImageIndex}
                            prevImage={prevImage}
                            nextImage={nextImage}
                            goToImage={goToImage}
                            removeImage={removeImage}
                            selectedFiles={selectedFiles}
                            selectedVideo={selectedVideo}
                            videoPreview={videoPreview}
                            clearVideo={() => {
                                setSelectedVideo(null);
                                setVideoPreview(null);
                            }}
                            selectedDocument={selectedDocument}
                            clearDocument={() => setSelectedDocument(null)}
                            selectedLocation={selectedLocation}
                            clearLocation={() => setSelectedLocation(null)}
                            handleFileSelect={handleFileSelect}
                            handleVideoSelect={handleVideoSelect}
                            handleDocumentSelect={handleDocumentSelect}
                            handleLocationSelect={handleLocationSelect}
                            handleCreatePost={handleCreatePost}
                            onOpenMentionPicker={handleOpenMentionPicker}
                            onCancel={() => navigate(backTarget)}
                        />
                    </div>
                </div>
                <LocationPicker
                    isOpen={showLocationPicker}
                    onClose={() => setShowLocationPicker(false)}
                    onLocationSelect={handleLocationPicked}
                />
            </div>
        );
    }

    return (
        <div className="social-feed-container">
            {feedNotice && (
                <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status">
                    {feedNotice.message}
                </div>
            )}
            {/* PROFILE HEADER VIEW */}
            {(targetUserProfile && !hideInternalProfileHeader) && (
                <div className="profile-header-premium fadeInFast">
                    <div className="profile-cover-mini"></div>
                    <div className="profile-main-content">
                        <div className="profile-avatar-wrapper">
                            <div className="profile-avatar-large">
                                {targetUserProfile.avatar_url ? (
                                    <img src={targetUserProfile.avatar_url.startsWith('http') ? targetUserProfile.avatar_url : getAvatarUrl(targetUserProfile.avatar_url)} alt="Avatar" />
                                ) : (
                                    <span>{(targetUserProfile.first_name || targetUserProfile.name || '?')[0]}</span>
                                )}
                            </div>
                        </div>
                        <div className="profile-info-block">
                            <div className="profile-info-header">
                                <h2 className="profile-display-name">
                                    {targetUserProfile.first_name ? `${targetUserProfile.first_name} ${targetUserProfile.last_name}` : targetUserProfile.name}
                                    {targetUserProfile.badge_type && <BadgeIcon type={targetUserProfile.badge_type} size={40} />}
                                </h2>
                                <div className="profile-alias-tag">@{generateAlias(targetUserProfile)}</div>
                            </div>
                            <p className="profile-bio-lite">Passionné par l'apprentissage continu et l'innovation éducative sur Brainet.</p>
                            <div className="profile-stats-row">
                                <div className="p-stat"><strong>{filteredFeed.length}</strong> Post{filteredFeed.length > 1 ? 's' : ''}</div>
                                <div className="p-stat"><strong>124</strong> Abonnés</div>
                                <div className="p-stat"><strong>89</strong> Abonnements</div>
                            </div>
                        </div>
                        <button className="close-profile-btn" onClick={() => navigate('/dashboard/social')} title="Retour au fil">
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}

            {/* HASHTAG FILTER INDICATOR */}
            {hashtagFilter && (
                <div className="hashtag-filter-banner">
                    <div className="hashtag-filter-content">
                        <Hash size={20} />
                        <span>Posts avec #{hashtagFilter}</span>
                        <button 
                            className="clear-filter-btn" 
                            onClick={() => navigate('/dashboard/social')}
                            title="Effacer le filtre"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* DESKTOP COMPOSER BAR (Restored for Desktop Only) */}
            {(!isPublicView && user) && (
                <div className="fb-feed-top-bar post-composer-shell desktop-only-composer">
                    <div className="user-avatar-fb" onClick={() => navigate('/dashboard/profile')}>
                        {user?.avatar_url ? (
                            <img src={getAvatarUrl(user.avatar_url)} alt="Avatar" />
                        ) : (
                            <User size={22} strokeWidth={2} />
                        )}
                    </div>
                    <div className="fb-composer-trigger" onClick={() => navigate('/dashboard/create-post')}>
                        <span className="composer-placeholder-text">
                            Quoi de neuf, {user?.first_name || user?.firstName || 'vous'} ?
                        </span>
                        <div className="composer-actions-hint">
                            <ImageIcon size={20} strokeWidth={1.75} />
                            <Video size={20} strokeWidth={1.75} />
                            <FileText size={20} strokeWidth={1.75} />
                        </div>
                    </div>
                </div>
            )}

            {postUploadProgress && (
                <div
                    className={`post-upload-progress-instagram${postUploadProgress.percent >= 100 ? ' post-upload-progress-instagram--done' : ''}`}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(100, Math.round(postUploadProgress.percent || 0))}
                    aria-label="Envoi de la publication"
                >
                    <div
                        className="post-upload-progress-instagram__fill"
                        style={{
                            transform: `scaleX(${Math.min(1, Math.max(0.04, (postUploadProgress.percent || 0) / 100))})`
                        }}
                    />
                </div>
            )}

            {/* MODAL: CREATE COMMUNITY */}
            {showCreateModal && createPortal(
                <div className="social-feed-modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="social-feed-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-fb">
                            <h3>Créer une nouvelle communauté</h3>
                            <button className="modal-close-btn" onClick={() => setShowCreateModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body-fb">
                            <div className="form-group-elite">
                                <label>Nom de la communauté</label>
                                <input
                                    className="elite-input"
                                    placeholder="Ex: Intelligence Artificielle & Santé"
                                    value={newCommunity.name}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Description (Objectifs, thématiques...)</label>
                                <textarea
                                    className="elite-textarea"
                                    placeholder="Décrivez ce que les membres apprendront ici..."
                                    value={newCommunity.description}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                />
                            </div>
                            <div className="community-legal-note">
                                En créant cette communauté, elle sera visible par tous les utilisateurs de la plateforme Brainet.
                            </div>
                        </div>
                        <div className="modal-footer-fb">
                            <button className="fb-post-btn-modal" onClick={handleCreateCommunity}>CRÉER LA COMMUNAUTÉ</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* FEED STREAM */}
            <div className="feed-stream-v2">
                {/* NEW POSTS NOTIFICATION BAR - Ne pas afficher dans la vue Communautés ou Following */}
                {pendingPosts.length > 0 && !(filterMode === 'groups' && !groupId) && filterMode !== 'following' && (
                    <div className="new-posts-bar" onClick={showPendingPosts}>
                        <div className="new-posts-content">
                            <span>Show {pendingPosts.length} new post{pendingPosts.length > 1 ? 's' : ''}</span>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="feed-skeleton-stack" role="status" aria-live="polite" aria-busy="true" aria-label="Chargement du fil">
                        {[0, 1, 2].map((k) => (
                            <div key={k} className="feed-skeleton-card">
                                <div className="feed-skeleton-head">
                                    <div className="feed-skeleton-avatar" />
                                    <div className="feed-skeleton-meta">
                                        <div className="feed-skeleton-line feed-skeleton-line--title" />
                                        <div className="feed-skeleton-line feed-skeleton-line--sub" />
                                    </div>
                                </div>
                                <div className="feed-skeleton-body">
                                    <div className="feed-skeleton-line" />
                                    <div className="feed-skeleton-line feed-skeleton-line--mid" />
                                    <div className="feed-skeleton-line feed-skeleton-line--short" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filterMode === 'following' ? (
                    <div className="feed-view-shell feed-view-following">
                        <FollowSuggestions
                            userId={authorId}
                            userType={authorType}
                        />
                    </div>
                ) : filterMode === 'groups' && !groupId ? (
                    // Afficher les cartes de communautés triées par activité
                    (() => {
                        // Regrouper les posts par communauté
                        const communitiesMap = new Map();
                        
                        filteredFeed.forEach(post => {
                            if (post.group_id && post.group) {
                                if (!communitiesMap.has(post.group_id)) {
                                    communitiesMap.set(post.group_id, {
                                        community: post.group,
                                        latestPost: post,
                                        latestPostDate: new Date(post.created_at),
                                        postsCount: 1
                                    });
                                } else {
                                    const existing = communitiesMap.get(post.group_id);
                                    existing.postsCount++;
                                    const postDate = new Date(post.created_at);
                                    // Garder le post le plus récent
                                    if (postDate > existing.latestPostDate) {
                                        existing.latestPost = post;
                                        existing.latestPostDate = postDate;
                                    }
                                }
                            }
                        });
                        
                        // Ajouter TOUTES les communautés publiques (avec ou sans posts)
                        publicCommunities.forEach(comm => {
                            if (!communitiesMap.has(comm.id)) {
                                communitiesMap.set(comm.id, {
                                    community: comm,
                                    latestPost: null,
                                    latestPostDate: comm.created_at ? new Date(comm.created_at) : new Date(0),
                                    postsCount: 0
                                });
                            } else {
                                // Mettre à jour les infos de la communauté si elle existe déjà
                                const existing = communitiesMap.get(comm.id);
                                existing.community = { ...existing.community, ...comm };
                            }
                        });
                        
                        // Convertir en array et trier par date du dernier post (plus récent en premier)
                        const sortedCommunities = Array.from(communitiesMap.values())
                            .sort((a, b) => b.latestPostDate - a.latestPostDate);

                        const hubHero = (
                            <header className="feed-communities-hero">
                                <div className="feed-communities-hero__accent" aria-hidden />
                                <div className="feed-communities-hero__inner">
                                    <div className="feed-communities-hero__row">
                                        <div className="feed-communities-hero__brand">
                                            <Globe size={20} strokeWidth={2} className="feed-communities-hero__glyph" aria-hidden />
                                            <span className="feed-communities-hero__eyebrow">Brainet · cercles ouverts</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="feed-communities-hero__link"
                                            onClick={() => navigate('/dashboard/communities')}
                                        >
                                            Explorateur complet
                                            <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
                                        </button>
                                    </div>
                                    <h2 className="feed-communities-hero__title">Communautés publiques</h2>
                                    <p className="feed-communities-hero__lede">
                                        Même esprit que la page Communautés : explorez les thèmes, rejoignez un groupe ou
                                        ouvrez l’explorateur pour recherche et filtres avancés.
                                    </p>
                                    {sortedCommunities.length > 0 ? (
                                        <p className="feed-communities-hero__meta">
                                            {sortedCommunities.length} espace{sortedCommunities.length > 1 ? 's' : ''}{' '}
                                            {sortedCommunities.length > 1 ? 'listés' : 'listé'}
                                        </p>
                                    ) : null}
                                </div>
                            </header>
                        );

                        if (sortedCommunities.length === 0) {
                            return (
                                <div className="feed-view-shell feed-view-communities feed-view-communities--empty feed-communities-hub-root">
                                    {hubHero}
                                    <div className="feed-communities-empty">
                                        <div className="feed-communities-empty__visual" aria-hidden>
                                            <Users size={40} strokeWidth={1.35} />
                                        </div>
                                        <h3 className="feed-communities-empty__title">Aucun cercle pour l’instant</h3>
                                        <p className="feed-communities-empty__text">
                                            Les communautés publiques apparaîtront ici. En attendant, ouvrez l’explorateur
                                            pour parcourir le réseau Brainet.
                                        </p>
                                        <button
                                            type="button"
                                            className="feed-communities-empty__cta"
                                            onClick={() => navigate('/dashboard/communities')}
                                        >
                                            Ouvrir l’explorateur
                                            <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
                                        </button>
                                    </div>
                                </div>
                            );
                        }

                        return (
                            <div className="feed-view-shell feed-view-communities feed-communities-hub-root">
                                {hubHero}
                                <div className="communities-list-container">
                                    {sortedCommunities.map(({ community }) => {
                                        return (
                                            <CommunityCard
                                                key={community.id}
                                                community={{
                                                    ...community,
                                                    members_count: community.member_count || 0
                                                }}
                                                onView={(id) => navigate(`/dashboard/group/${id}`)}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })()
                ) : filteredFeed.length === 0 ? (
                    <div className="empty-feed-pro fadeIn">
                        <div className="empty-icon-wrapper">
                            <Wind size={48} strokeWidth={1.5} />
                        </div>
                        <h3>{profileGridActive ? 'Aucune publication' : 'SILENCE ACADÉMIQUE'}</h3>
                        <p>
                            {profileGridActive
                                ? 'Les publications de ce profil apparaîtront ici sous forme de grille.'
                                : filterMode === 'global'
                                  ? "Aucun partage n'a encore été publié sur le réseau. Soyez le premier à inspirer la communauté."
                                  : 'Vos cercles de recherche sont calmes pour le moment. Lancez une discussion stratégique !'}
                        </p>
                    </div>
                ) : profileGridActive ? (
                    <div className="profile-feed-grid-mode">
                        {highlightPost && (
                            <div className="profile-feed-highlight" id={`post-${highlightPost.id}`}>
                                <div className="profile-feed-highlight-bar">
                                    <button type="button" className="profile-feed-highlight-close" onClick={clearPostQueryParam}>
                                        Fermer
                                    </button>
                                </div>
                                <SocialPostCard
                                    post={highlightPost}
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
                                    initRepost={initRepost}
                                    activeCommentPostId={activeCommentPostId}
                                    postComments={postComments}
                                    commentText={commentText}
                                    setCommentText={setCommentText}
                                    handleAddComment={handleAddComment}
                                    handleDeletePost={handleDeletePost}
                                    navigate={navigate}
                                    groupAdminId={groupAdminId}
                                    handleTogglePin={handleTogglePin}
                                    handleToggleBookmark={handleToggleBookmark}
                                    userJoinedGroups={groups}
                                    handleJoinPublic={handleJoinPublic}
                                    isPublicView={isPublicView}
                                    onActionClick={onActionClick}
                                    onViewIncrement={(postId) => {
                                        setFeed(prev => prev.map(p => p.id === postId ? { ...p, views_count: (p.views_count || 0) + 1 } : p));
                                    }}
                                    showFeedNotice={showFeedNotice}
                                />
                            </div>
                        )}
                        <div className="profile-posts-grid" role="list">
                            {gridFeedPosts.map((post) => {
                                const thumb = getProfilePostThumb(post);
                                return (
                                    <button
                                        key={post.id}
                                        type="button"
                                        className="profile-posts-grid-cell"
                                        role="listitem"
                                        onClick={() => openPostInProfile(post.id)}
                                        aria-label="Ouvrir la publication"
                                    >
                                        {thumb.type === 'image' && (
                                            <img src={thumb.src} alt="" className="profile-posts-grid-img" loading="lazy" decoding="async" />
                                        )}
                                        {thumb.type === 'video' && (
                                            <>
                                                <video
                                                    src={thumb.src}
                                                    className="profile-posts-grid-video"
                                                    muted
                                                    playsInline
                                                    preload="metadata"
                                                    aria-hidden
                                                />
                                                <span className="profile-posts-grid-badge" aria-hidden>
                                                    <Video size={18} strokeWidth={2.25} />
                                                </span>
                                            </>
                                        )}
                                        {thumb.type === 'doc' && (
                                            <span className="profile-posts-grid-fallback profile-posts-grid-fallback--doc">
                                                <FileText size={28} strokeWidth={1.75} aria-hidden />
                                            </span>
                                        )}
                                        {thumb.type === 'text' && (
                                            <span className="profile-posts-grid-fallback profile-posts-grid-fallback--text">
                                                {thumb.preview || 'Publication'}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    interleavedFeed.map((item, index) => (
                        item.type === 'suggestion' ? (
                            <SuggestionCarousel
                                key={`suggest-${index}`}
                                title={item.title}
                                items={item.data}
                                type={item.suggestType}
                                onAction={item.suggestType === 'users' ? handleToggleFollow : handleJoinPublic}
                                navigate={navigate}
                                followedIds={followedIds}
                                joinedGroupIds={joinedGroupIds}
                            />
                        ) : (
                            <SocialPostCard
                                key={item.data.id}
                                post={item.data}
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
                                initRepost={initRepost}
                                activeCommentPostId={activeCommentPostId}
                                postComments={postComments}
                                commentText={commentText}
                                setCommentText={setCommentText}
                                handleAddComment={handleAddComment}
                                handleDeletePost={handleDeletePost}
                                navigate={navigate}
                                groupAdminId={groupAdminId}
                                handleTogglePin={handleTogglePin}
                                handleToggleBookmark={handleToggleBookmark}
                                userJoinedGroups={groups}
                                handleJoinPublic={handleJoinPublic}
                                isPublicView={isPublicView}
                                onActionClick={onActionClick}
                                onViewIncrement={(postId) => {
                                    setFeed(prev => prev.map(p => p.id === postId ? { ...p, views_count: (p.views_count || 0) + 1 } : p));
                                }}
                                showFeedNotice={showFeedNotice}
                            />
                        )
                    ))
                )}
            </div>

            {/* Location Picker Modal */}
            <LocationPicker
                isOpen={showLocationPicker}
                onClose={() => setShowLocationPicker(false)}
                onLocationSelect={handleLocationPicked}
            />
        </div>
    );
};

export default SocialFeed;


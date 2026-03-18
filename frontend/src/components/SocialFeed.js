import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getAvatarUrl } from '../utils/imageUtils';
import BadgeIcon from './BadgeIcon';
import {
    Heart,
    MessageCircle,
    Repeat,
    Share2,
    Image as ImageIcon,
    FileText,
    Send,
    Loader2,
    X,
    Trophy,
    ShoppingBag,
    MoreHorizontal,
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
    LogIn
} from 'lucide-react';
import './SocialFeed.css';
import { feedbackService } from '../services/feedbackService';
import NotificationCenter from './NotificationCenter';
import { resolveMediaUrl } from '../utils/mediaUrl';

// Système de suivi global des vues pour éviter les doublons
const viewedPosts = new Set();

// Fonction pour générer l'alias automatiquement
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
            <p 
                ref={textRef} 
                className={className}
                style={shouldTruncate && !isExpanded ? textStyle : { whiteSpace: 'pre-wrap', wordWrap: 'break-word', overflowWrap: 'break-word' }}
            >
                {text}
            </p>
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
    navigate,
    groupAdminId,
    handleTogglePin,
    handleToggleBookmark,
    userJoinedGroups = [], // New Prop
    handleJoinPublic, // New Prop
    role, // Add this
    isPublicView = false, // NEW PROP: Public viewing mode
    onActionClick = null // NEW PROP: Action callback for public mode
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

    useEffect(() => {
        // Ne pas incrémenter si l'utilisateur est l'auteur
        if (!authorId || (post.author_id && String(post.author_id) === String(authorId))) {
            return;
        }

        // Créer une clé unique pour ce post et cet utilisateur
        const viewKey = `${post.id}-${authorId}`;
        
        // Si déjà vu, ne pas réincrémenter
        if (viewedPosts.has(viewKey)) {
            return;
        }

        const incrementPostView = async () => {
            // Double vérification pour éviter les courses
            if (viewedPosts.has(viewKey)) {
                return;
            }
            
            // Marquer immédiatement comme vu
            viewedPosts.add(viewKey);
            
            try {
                const res = await axios.post(`/social/posts/${post.id}/view`, {
                    viewerId: authorId || 'anonymous'
                });

                if (res.data.success) {
                    setViews(prev => prev + 1);
                }
            } catch (e) {
                // En cas d'erreur, retirer de la liste pour permettre un nouvel essai
                viewedPosts.delete(viewKey);
                console.error('Erreur lors de l\'incrémentation des vues:', e);
            }
        };

        // Utiliser Intersection Observer pour détecter quand le post devient visible
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
                        // Le post est visible à plus de 50%
                        setTimeout(incrementPostView, 5000); // Attendre 5 secondes
                    }
                });
            },
            {
                threshold: 0.5, // Déclencher quand 50% du post est visible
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
        };
    }, [post.id, authorId, post.author_id]); // Dépendances spécifiques au post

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
<<<<<<< HEAD
                                        <img src={resolveMediaUrl(post.original_post.group.avatar_url)} alt="Group" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
=======
                                        <img src={getAvatarUrl(post.original_post.group.avatar_url)} alt="Group" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
>>>>>>> origin/main
                                    ) : <Users size={20} />
                                ) : (
                                    // USER AVATAR
                                    post.original_post.author?.avatar_url ? (
<<<<<<< HEAD
                                        <img src={resolveMediaUrl(post.original_post.author.avatar_url)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
=======
                                        <img src={getAvatarUrl(post.original_post.author.avatar_url)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
>>>>>>> origin/main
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
                                            <span className="author-name-elite" onClick={() => navigate(`/dashboard/social?user=${post.original_post.author_id}`)}>
                                                {post.original_post.author?.first_name
                                                    ? `${post.original_post.author.first_name} ${post.original_post.author.last_name}`
                                                    : post.original_post.author?.name}
                                                {post.original_post.author?.badge_type && (
                                                    <BadgeIcon type={post.original_post.author.badge_type} size={40} />
                                                )}
                                                <span className="author-alias-twitter">@{generateAlias(post.original_post.author)}</span>
                                            </span>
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
                        <ExpandableText text={post.original_post.content} maxLines={5} />
                        {post.original_post.media_url && (
                            <div className="post-media-fb">
<<<<<<< HEAD
                                <img src={resolveMediaUrl(post.original_post.media_url)} alt="Media" />
=======
                                <img src={getAvatarUrl(post.original_post.media_url)} alt="Media" />
>>>>>>> origin/main
                            </div>
                        )}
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
                        {/* Simplified Comment Composer for brevity in this view */}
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
        );
    }

    return (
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
<<<<<<< HEAD
                                src={resolveMediaUrl(post.author.avatar_url)}
=======
                                src={post.author.avatar_url.startsWith('http') ? post.author.avatar_url : getAvatarUrl(post.author.avatar_url)}
>>>>>>> origin/main
                                alt="Avatar"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                            />
                        ) : (
                            <>{(post.author?.first_name || post.author?.name || '?')[0]}</>
                        )}
                    </div>
                    <div className="author-info-fb">
                        <div className="author-name-row">
                            <span className="author-name-elite" onClick={() => navigate(`/dashboard/social?user=${post.author_id}`)}>
                                {post.author?.first_name
                                    ? `${post.author.first_name} ${post.author.last_name}`
                                    : (post.author?.name || 'Utilisateur Brainet')}
                                {post.author?.badge_type && (
                                    <BadgeIcon type={post.author.badge_type} size={40} />
                                )}
                                <span className="author-alias-twitter">@{generateAlias(post.author)}</span>
                            </span>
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
                            <span>{post.is_following ? 'Désabonné' : 'Suivre'}</span>
                        </button>
                    )}
                    <div className="post-menu-container">
                        <button className="post-menu-trigger" onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === post.id ? null : post.id);
                        }}>
                            <MoreHorizontal size={20} />
                        </button>

                        {activeMenuId === post.id && (
                            <div className="post-dropdown shadow-pro bounceIn">
                                {canDelete && (
                                    <button className="dropdown-item danger" onClick={() => handleDeletePost(post.id)}>
                                        <Trash2 size={16} />
                                        <span>Supprimer le post</span>
                                    </button>
                                )}
                                {isGroupAdmin && post.group_id && (
                                    <button className="dropdown-item" onClick={() => handleTogglePin(post.id)}>
                                        {post.is_pinned ? <PinOff size={16} /> : <Pin size={16} />}
                                        <span>{post.is_pinned ? 'Désépingler' : 'Épingler'}</span>
                                    </button>
                                )}
                                <button className="dropdown-item" onClick={() => copyToClipboard(post.id)}>
                                    <Link size={16} />
                                    <span>Copier le lien</span>
                                </button>
                                <button className="dropdown-item" onClick={() => alert('Post signalé')}>
                                    <Flag size={16} />
                                    <span>Signaler le post</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="post-content-fb">
                <ExpandableText text={post.content} maxLines={5} />
                {post.media_url && (
                    <div className="post-media-fb">
<<<<<<< HEAD
                        <img src={resolveMediaUrl(post.media_url)} alt="Media" />
=======
                        <img src={getAvatarUrl(post.media_url)} alt="Media" />
>>>>>>> origin/main
                    </div>
                )}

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
<<<<<<< HEAD
                                        <img src={resolveMediaUrl(post.original_post.group.avatar_url)} alt="Group" />
=======
                                        <img src={getAvatarUrl(post.original_post.group.avatar_url)} alt="Group" />
>>>>>>> origin/main
                                    ) : <Users size={16} />
                                ) : (
                                    // USER AVATAR
                                    post.original_post.author?.avatar_url ? (
<<<<<<< HEAD
                                        <img src={resolveMediaUrl(post.original_post.author.avatar_url)} alt="Avatar" />
=======
                                        <img src={getAvatarUrl(post.original_post.author.avatar_url)} alt="Avatar" />
>>>>>>> origin/main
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
<<<<<<< HEAD
                                <img src={resolveMediaUrl(post.original_post.media_url)} alt="RepostMedia" />
=======
                                <img src={getAvatarUrl(post.original_post.media_url)} alt="RepostMedia" />
>>>>>>> origin/main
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
                    onClick={() => isPublicView && onActionClick ? onActionClick('comment') : toggleComments(post.id)}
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
<<<<<<< HEAD
                                                src={resolveMediaUrl(comment.author.avatar_url)}
=======
                                                src={comment.author.avatar_url.startsWith('http') ? comment.author.avatar_url : getAvatarUrl(comment.author.avatar_url)}
>>>>>>> origin/main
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
    targetPostId = null // NEW PROP: Specific post to highlight
}) => {
    const navigate = useNavigate();
    const [originalFeed, setOriginalFeed] = useState([]);
    const [feed, setFeed] = useState([]);
    const [pendingPosts, setPendingPosts] = useState([]); // NEW: Posts waiting to be shown
    const [publicCommunities, setPublicCommunities] = useState([]);
    const [postContent, setPostContent] = useState('');
    const [reposting, setReposting] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadPreview, setUploadPreview] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });

    const authorId = user?.id || organization?.id;
    const authorType = role || (user ? 'student' : 'organization');
    const displayName = user ? `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || 'Utilisateur' : organization?.name || 'Organisation';

    const [likingPosts, setLikingPosts] = useState(new Set());
    const [bookmarkingPosts, setBookmarkingPosts] = useState(new Set());
    const [activeMenuId, setActiveMenuId] = useState(null);
    const [targetUserProfile, setTargetUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const feedRef = useRef(feed);

    useEffect(() => {
        feedRef.current = feed;
    }, [feed]);

    const [searchParams] = useSearchParams();
    const userIdInQuery = searchParams.get('user') || targetUserId;
    const postIdInQuery = searchParams.get('post');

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
                    
                    // Update existing posts (for likes, comments, etc.)
                    const reconciledFeed = feedRef.current.map(currentPost => {
                        const updatedPost = newFeedData.find(p => p.id === currentPost.id);
                        if (updatedPost) {
                            // Si un post est en cours de "like", préserver son état optimiste
                            if (likingPosts.has(currentPost.id)) {
                                return {
                                    ...updatedPost,
                                    is_liked: currentPost.is_liked,
                                    likes_count: currentPost.likes_count
                                };
                            }
                            // Si un post est en cours de "favori", préserver son état optimiste
                            if (bookmarkingPosts.has(currentPost.id)) {
                                return { ...updatedPost, is_bookmarked: currentPost.is_bookmarked };
                            }
                            return updatedPost;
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
            const feedRes = await axios.get('/social/feed', {
                params: {
                    userId: authorId || 'anonymous',
                    userType: authorType || 'anonymous',
                    groupId: groupId, // Pass groupId if present
                    profileUserId: userIdInQuery
                }
            });
            setOriginalFeed(feedRes.data);
            applyFilter(feedRes.data, filterMode);

            if (filterMode === 'groups' && !groupId && !isPublicView) {
                const publicRes = await axios.get('/students/groups/public');
                setPublicCommunities(publicRes.data);
            }
        } catch (error) {
            console.error('Erreur chargement:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyFilter = (data, mode) => {
        let filtered = data;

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
    }, [filterMode, user, organization, userIdInQuery, groupId, isPublicView]);

    const handleJoinPublic = async (commId) => {
        try {
            await axios.post(`/students/${authorId}/groups/${commId}/join`, { accessCode: null });
            alert("Communauté rejointe !");
            loadFeed();
            if (onRefreshGroups) onRefreshGroups();
        } catch (error) {
            alert(error.response?.data?.error || "Erreur lors de l'adhésion.");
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
            alert("Votre communauté a été créée avec succès !");
        } catch (error) {
            console.error('Erreur creation:', error);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setUploadPreview(URL.createObjectURL(file));
        }
    };

    const handleCreatePost = async () => {
        if (!postContent.trim() && !selectedFile) return;

        try {
            let mediaData = null;
            if (selectedFile) {
                const formData = new FormData();
                formData.append('file', selectedFile);
                const uploadRes = await axios.post('/upload/media', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                mediaData = uploadRes.data;
            }

            let newPost = null;

            if (reposting) {
                const res = await axios.post(`/social/posts/${reposting.id}/repost`, {
                    authorId,
                    authorType,
                    content: postContent
                });
                newPost = res.data;
                setReposting(null);
            } else {
                const res = await axios.post('/social/posts', {
                    authorId,
                    authorType,
                    content: postContent,
                    mediaType: mediaData ? mediaData.type : 'text',
                    mediaUrl: mediaData ? mediaData.url : null
                });
                newPost = res.data;
            }

            setPostContent('');
            setSelectedFile(null);
            setUploadPreview(null);
            setShowModal(false);
            feedbackService.play('SUCCESS');

            // OPTIMISTIC UPDATE: Add new post to feed immediately (user's own post)
            if (newPost) {
                setFeed(prev => [newPost, ...prev]);
                setOriginalFeed(prev => [newPost, ...prev]);
            } else {
                loadFeed();
            }
        } catch (error) {
            console.error('Erreur publication:', error);
            alert('Impossible de publier: ' + (error.response?.data?.error || error.message));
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
            console.log('Like response:', response.data);
        } catch (error) {
            console.error('Erreur like:', error);
            // 4. Revert on failure
            setFeed(originalFeedStateBefore);
            setOriginalFeed(originalFeedStateBefore);

            if (error.response?.status === 403 || error.response?.status === 401) {
                alert("⚠️ ERREUR DE PERMISSIONS\n\nLes 'likes' ne sont pas enregistrés en base de données.\n\n👉 Solution : Exécutez le fichier 'backend/RLS_POLICIES.sql' dans votre Dashboard Supabase (SQL Editor).");
            } else {
                alert("Erreur lors de l'action J'aime : " + (error.response?.data?.error || error.message));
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

        console.log('🔵 handleToggleFollow called with:', { followingId, followingType, authorId, authorType });

        try {
            const { data } = await axios.post('/social/follow', {
                followerId: authorId,
                followerType: authorType,
                followingId,
                followingType
            });

            console.log('✅ Follow response:', data);

            // UI Update
            const updateFollowState = current => current.map(p => {
                if (String(p.author_id) === String(followingId)) {
                    return { ...p, is_following: data.followed };
                }
                return p;
            });
            setFeed(updateFollowState);
            setOriginalFeed(updateFollowState);

            // Feedback sonore
            if (data.followed) {
                feedbackService.play('SUCCESS');
            }

            setActiveMenuId(null);
        } catch (error) {
            console.error('❌ Error following:', error);
            alert('Erreur lors du suivi de l\'utilisateur: ' + (error.response?.data?.error || error.message));
        }
    };

    const copyToClipboard = (postId) => {
        const url = `${window.location.origin}/social?post=${postId}`;
        navigator.clipboard.writeText(url);
        alert('Lien du post copié !');
        setActiveMenuId(null);
    };

    const handleDeletePost = async (postId) => {
        if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce post ?")) return;

        try {
            await axios.delete(`/social/posts/${postId}`, {
                params: { userId: authorId, userType: authorType }
            });

            // UI Update
            setFeed(current => current.filter(p => p.id !== postId));
            setActiveMenuId(null);
            alert("Post supprimé avec succès.");
        } catch (error) {
            console.error('Error deleting post:', error);
            alert("Erreur lors de la suppression.");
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
            alert("Erreur lors de l'enregistrement en favoris.");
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
            alert(error.response?.data?.error || "Erreur lors de l'épinglage.");
        }
    };

    const sortedFeed = [...feed].sort((a, b) => {
        // First priority: Pinned status
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;

        // Second priority: Date (newest first)
        return new Date(b.created_at) - new Date(a.created_at);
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

    const initRepost = async (post) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('repost');
            return;
        }

        if (!window.confirm("Voulez-vous republier ce post sur votre mur ?")) return;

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
            alert("Erreur lors de la republication.");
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

        if (activeCommentPostId === postId) {
            setActiveCommentPostId(null);
            return;
        }
        setActiveCommentPostId(postId);
        loadComments(postId);
    };

    const loadComments = async (postId) => {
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
            alert('Impossible de commenter.');
            setFeed(previousFeed); // Revert count
            setOriginalFeed(previousFeed);
            loadComments(postId); // Revert list
        }
    };

    return (
        <div className="social-feed-container">
            {/* PROFILE HEADER VIEW */}
            {(targetUserProfile && !hideInternalProfileHeader) && (
                <div className="profile-header-premium fadeInFast">
                    <div className="profile-cover-mini"></div>
                    <div className="profile-main-content">
                        <div className="profile-avatar-wrapper">
                            <div className="profile-avatar-large">
                                {targetUserProfile.avatar_url ? (
<<<<<<< HEAD
                                    <img src={resolveMediaUrl(targetUserProfile.avatar_url)} alt="Avatar" />
=======
                                    <img src={targetUserProfile.avatar_url.startsWith('http') ? targetUserProfile.avatar_url : getAvatarUrl(targetUserProfile.avatar_url)} alt="Avatar" />
>>>>>>> origin/main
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

            {/* CONDITIONAL TOP BAR: Only in Global view AND when no profile is selected AND not in public mode */}
            {(filterMode === 'global' && !targetUserProfile && !isPublicView) ? (
                <div className="fb-feed-top-bar">
                    <div className="fb-composer-trigger" onClick={() => setShowModal(true)}>
                        <div className="trigger-left">
                            <div className="user-avatar-fb sm">
                                <User size={18} />
                            </div>
                            <div className="trigger-input-placeholder">
                                Quoi de neuf, {user?.first_name || user?.firstName || user?.name?.split(' ')[0] || 'vous'} ?
                            </div>
                        </div>
                        <div className="trigger-right">
                            <div className="trigger-tool">
                                <ImageIcon size={20} color="#378fe9" />
                                <span>Photo</span>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (!groupId && !isPublicView) ? (
                /* EXPERTISE HUB HEADER: Specialized navigation for groups - Hidden if inside a specific group */
                <div className="expertise-hub-header fadeInFast">
                    <div className="hub-top-row">
                        <div className="hub-info-row">
                            <div className="hub-label">VOS ESPACES DE COLLABORATION</div>
                            <p className="hub-desc">Accédez à vos cercles privés d'entreprise et à vos communautés publiques.</p>
                        </div>
                        <button className="create-community-btn" onClick={() => setShowCreateModal(true)}>
                            <Plus size={16} /> CRÉER UNE COMMUNAUTÉ
                        </button>
                    </div>

                    <div className="hub-management-grid">
                        {/* 1. CORPORATE GROUPS SECTION */}
                        {groups.some(g => g.group.type === 'private') && (
                            <div className="hub-category-block">
                                <div className="hub-mini-divider">GROUPES D'ENTREPRISE</div>
                                <div className="hub-circles-grid">
                                    {groups.filter(g => g.group.type === 'private').map(g => (
                                        <div key={g.group.id} className="hub-circle-card shadow-pro" onClick={() => navigate(`/dashboard/group/${g.group.id}`)}>
                                            <div className="circle-avatar-box private">
                                                <Shield size={16} />
                                            </div>
                                            <div className="circle-mini-info">
                                                <h4>{g.group.name}</h4>
                                                <span className="badge-status private">Salon Privé</span>
                                            </div>
                                            <button className="circle-join-mini">ENTRER</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 2. PUBLIC COMMUNITIES SECTION */}
                        {groups.some(g => g.group.type === 'public') && (
                            <div className="hub-category-block">
                                <div className="hub-mini-divider">VOS COMMUNAUTÉS</div>
                                <div className="hub-circles-grid">
                                    {groups.filter(g => g.group.type === 'public').map(g => (
                                        <div key={g.group.id} className="hub-circle-card shadow-pro" onClick={() => navigate(`/dashboard/group/${g.group.id}`)}>
                                            <div className="circle-avatar-box public">
                                                <Globe size={16} />
                                            </div>
                                            <div className="circle-mini-info">
                                                <h4>{g.group.name}</h4>
                                                <span className="badge-status public">Communauté Libre</span>
                                            </div>
                                            <button className="circle-join-mini">VOIR</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {groups.length === 0 && (
                            <div className="hub-empty-circles">
                                Vous n'avez pas encore rejoint d'espaces de collaboration.
                            </div>
                        )}
                    </div>

                    <div className="hub-divider-text">DÉCOUVRIR LES COMMUNAUTÉS PUBLIQUES</div>
                    <div className="hub-public-discovery">
                        {publicCommunities.slice(0, 3).map(pc => {
                            const isJoined = groups.some(g => String(g.group.id) === String(pc.id));
                            return (
                                <div key={pc.id} className="discovery-card">
                                    <div className="discovery-header">
                                        <Globe size={14} color="var(--accent-primary)" />
                                        <strong>{pc.name}</strong>
                                    </div>
                                    <p>{pc.description || "Aucune description disponible."}</p>
                                    <button
                                        className={`discovery-join-btn ${isJoined ? 'viewed' : ''}`}
                                        onClick={() => isJoined ? navigate(`/dashboard/group/${pc.id}`) : handleJoinPublic(pc.id)}
                                    >
                                        {isJoined ? 'VOIR' : 'REJOINDRE LIBREMENT'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : null}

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

            {/* MODAL: POST COMPOSER */}
            {showModal && createPortal(
                <div className="social-feed-modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="social-feed-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-fb">
                            <h3>Créer un post</h3>
                            <button className="modal-close-btn" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body-fb">
                            <div className="modal-user-row">
                                <div className="user-avatar-fb">
<<<<<<< HEAD
                                    {user?.avatar_url ? <img src={resolveMediaUrl(user.avatar_url)} alt="Avatar" /> : <User size={24} />}
=======
                                    {user?.avatar_url ? <img src={getAvatarUrl(user.avatar_url)} alt="Avatar" /> : <User size={24} />}
>>>>>>> origin/main
                                </div>
                                <div className="modal-user-info">
                                    <strong>{displayName}</strong>
                                    <span className="post-visibility">Tout le monde</span>
                                </div>
                            </div>
                            <textarea
                                className="modal-input-fb"
                                placeholder={`Quoi de neuf, ${user?.first_name || user?.firstName || user?.name?.split(' ')[0] || 'vous'} ?`}
                                value={postContent}
                                onChange={(e) => setPostContent(e.target.value)}
                            />
                            {uploadPreview && (
                                <div className="preview-container">
                                    <img src={uploadPreview} alt="Preview" />
                                    <button className="remove-btn" onClick={() => { setSelectedFile(null); setUploadPreview(null); }}><X size={14} /></button>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer-fb">
                            <div className="modal-tool-btn">
                                <input type="file" id="modal-media" hidden accept="image/*" onChange={handleFileSelect} />
                                <label htmlFor="modal-media"><ImageIcon size={20} color="#378fe9" /></label>
                            </div>
                            <button className="fb-post-btn-modal" disabled={!postContent.trim() && !selectedFile} onClick={handleCreatePost}>PUBLIER</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* FEED STREAM */}
            <div className="feed-stream-v2">
                {/* NEW POSTS NOTIFICATION BAR */}
                {pendingPosts.length > 0 && (
                    <div className="new-posts-bar" onClick={showPendingPosts}>
                        <div className="new-posts-content">
                            <span>Show {pendingPosts.length} new post{pendingPosts.length > 1 ? 's' : ''}</span>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="feed-loading-state">
                        <Loader2 className="spinner-large" size={48} />
                        <p>Chargement du fil d'actualité...</p>
                    </div>
                ) : filteredFeed.length === 0 ? (
                    <div className="empty-feed-pro fadeIn">
                        <div className="empty-icon-wrapper">
                            <Wind size={48} strokeWidth={1.5} />
                        </div>
                        <h3>SILENCE ACADÉMIQUE</h3>
                        <p>
                            {filterMode === 'global'
                                ? "Aucun partage n'a encore été publié sur le réseau. Soyez le premier à inspirer la communauté."
                                : "Vos cercles de recherche sont calmes pour le moment. Lancez une discussion stratégique !"}
                        </p>
                    </div>
                ) : (
                    filteredFeed.map(post => (
                        <SocialPostCard
                            key={post.id}
                            post={post}
                            user={user}
                            authorId={authorId}
                            authorType={authorType}
                            activeMenuId={activeMenuId}
                            setActiveMenuId={setActiveMenuId}
                            handleLike={handleLike}
                            handleToggleFollow={handleToggleFollow}
                            copyToClipboard={copyToClipboard}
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
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default SocialFeed;


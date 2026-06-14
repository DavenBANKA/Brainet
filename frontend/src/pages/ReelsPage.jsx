import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAvatarUrl } from '../utils/imageUtils';
import { 
    Heart, 
    MessageCircle, 
    Share2, 
    Volume2, 
    VolumeX, 
    ChevronLeft, 
    Play, 
    Pause, 
    Music, 
    X, 
    Send,
    MoreHorizontal,
    Video,
    Trash2,
    Smile
} from 'lucide-react';
import ShareSheet from '../components/ShareSheet';
import PostCommentSheet from '../components/PostCommentSheet';
import './ReelsPage.css';

/* ── Helpers ────────────────────────────────────────────────────────── */
const formatCount = (n) => {
    if (!n || n < 1000) return String(n || 0);
    if (n < 1_000_000) return parseFloat((n / 1000).toFixed(1)) + 'K';
    return parseFloat((n / 1_000_000).toFixed(1)) + 'M';
};

const ReelCard = React.memo(({
    reel, isActive, user, authorId, authorType,
    onLike, onFollow, onComment, onShare,
}) => {
    const videoRef = useRef(null);
    const [muted, setMuted] = useState(false);
    const [paused, setPaused] = useState(false);
    const [progress, setProgress] = useState(0);
    const [showHeart, setShowHeart] = useState(false);
    const [showPauseIcon, setShowPauseIcon] = useState(false);
    const lastTap = useRef(0);
    const heartTimer = useRef(null);

    // Auto-play/pause logic
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        if (isActive) {
            video.currentTime = 0;
            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise.catch(() => {
                    video.muted = true;
                    setMuted(true);
                    video.play().catch(() => {});
                });
            }
            setPaused(false);
        } else {
            video.pause();
        }
    }, [isActive]);

    // Progress tracking
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleTimeUpdate = () => {
            if (video.duration) {
                setProgress((video.currentTime / video.duration) * 100);
            }
        };

        video.addEventListener('timeupdate', handleTimeUpdate);
        return () => video.removeEventListener('timeupdate', handleTimeUpdate);
    }, []);

    const handleVideoPress = (e) => {
        const now = Date.now();
        const DOUBLE_TAP_DELAY = 300;

        if (now - lastTap.current < DOUBLE_TAP_DELAY) {
            // Double tap -> Like
            if (!reel.is_liked) onLike(reel.id);
            setShowHeart(true);
            clearTimeout(heartTimer.current);
            heartTimer.current = setTimeout(() => setShowHeart(false), 800);
        } else {
            // Single tap -> Play/Pause
            lastTap.current = now;
            setTimeout(() => {
                if (Date.now() - lastTap.current >= DOUBLE_TAP_DELAY - 20) {
                    const video = videoRef.current;
                    if (!video) return;
                    
                    if (video.paused) {
                        video.play().catch(() => {});
                        setPaused(false);
                    } else {
                        video.pause();
                        setPaused(true);
                    }
                    setShowPauseIcon(true);
                    setTimeout(() => setShowPauseIcon(false), 500);
                }
            }, DOUBLE_TAP_DELAY);
        }
        lastTap.current = now;
    };

    const authorName = reel.author?.first_name 
        ? `${reel.author.first_name} ${reel.author.last_name || ''}`.trim()
        : (reel.author?.name || 'User');
    const avatarUrl = reel.author?.avatar_url ? getAvatarUrl(reel.author.avatar_url) : null;
    const isOwn = authorId && String(reel.author_id) === String(authorId);

    return (
        <div className="reel-card">
            <div className="reel-video-container" onClick={handleVideoPress}>
                <video
                    ref={videoRef}
                    src={reel.media_url}
                    className="reel-video"
                    loop
                    playsInline
                    muted={muted}
                    preload={isActive ? "auto" : "metadata"}
                />
            </div>

            <div className="reel-overlay" />

            {/* Content Info */}
            <div className="reel-content">
                <div className="reel-user-info">
                    <img 
                        src={avatarUrl || '/images/default-avatar.png'} 
                        alt={authorName}
                        className="reel-avatar"
                        onClick={() => window.location.href = `/dashboard/social?user=${reel.author_id}`}
                    />
                    <span className="reel-author-name" onClick={() => window.location.href = `/dashboard/social?user=${reel.author_id}`}>
                        {authorName}
                    </span>
                    {!isOwn && (
                        <button 
                            className={`reel-follow-btn ${reel.is_following ? 'on' : ''}`}
                            onClick={(e) => { e.stopPropagation(); onFollow(reel.author_id, reel.author_type || 'student'); }}
                        >
                            {reel.is_following ? 'Suivi' : 'Suivre'}
                        </button>
                    )}
                </div>
                
                <p className="reel-caption">{reel.content}</p>
                
                <div className="reel-music">
                    <Music size={14} className="reel-music-icon" />
                    <span>Son original • {authorName}</span>
                </div>
            </div>

            {/* Sidebar Actions */}
            <div className="reel-sidebar">
                <button 
                    className={`reel-action-btn ${reel.is_liked ? 'liked' : ''}`}
                    onClick={() => onLike(reel.id)}
                >
                    <div className="reel-icon-box">
                        <Heart size={28} fill={reel.is_liked ? "currentColor" : "none"} strokeWidth={2} />
                    </div>
                    <span className="reel-action-count">{formatCount(reel.likes_count)}</span>
                </button>

                <button className="reel-action-btn" onClick={() => onComment(reel)}>
                    <div className="reel-icon-box">
                        <MessageCircle size={28} strokeWidth={2} />
                    </div>
                    <span className="reel-action-count">{formatCount(reel.comments_count)}</span>
                </button>

                <button className="reel-action-btn" onClick={() => onShare(reel)}>
                    <div className="reel-icon-box">
                        <Share2 size={26} strokeWidth={2} />
                    </div>
                    <span className="reel-action-count">Partager</span>
                </button>

                <button className="reel-action-btn" onClick={() => setMuted(!muted)}>
                    <div className="reel-icon-box">
                        {muted ? <VolumeX size={24} /> : <Volume2 size={24} />}
                    </div>
                </button>

                <button className="reel-action-btn">
                    <div className="reel-icon-box">
                        <MoreHorizontal size={24} />
                    </div>
                </button>
            </div>

            {/* Animations Overlays */}
            {showHeart && (
                <div className="reel-heart-animation">
                    <Heart size={100} fill="currentColor" />
                </div>
            )}

            {showPauseIcon && (
                <div className="reel-play-pause-icon">
                    {paused ? <Pause size={40} fill="currentColor" /> : <Play size={40} fill="currentColor" />}
                </div>
            )}

            {/* Progress Bar */}
            <div className="reel-progress-container">
                <div className="reel-progress-fill" style={{ width: `${progress}%` }} />
            </div>
        </div>
    );
});

/* ── Main Reels Page ────────────────────────────────────────────────── */
const ReelsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const authorId = user?.id;
    const authorType = user?.role === 'organization' ? 'organization' : 'student';

    const [reels, setReels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeIdx, setActiveIdx] = useState(0);
    const [commentReel, setCommentReel] = useState(null);
    const [shareReel, setShareReel] = useState(null);

    const containerRef = useRef(null);
    const obsRef = useRef(null);

    // Fetch Reels
    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        axios.get('/social/feed', {
            params: { userId: authorId || 'anonymous', userType: authorType || 'student', mediaType: 'reel', limit: 50 }
        })
        .then(res => {
            if (isMounted) {
                const filtered = (res.data || []).filter(p => p.media_type === 'reel');
                setReels(filtered);
            }
        })
        .catch(err => console.error('Reels Fetch Error:', err))
        .finally(() => {
            if (isMounted) setLoading(false);
        });
        return () => { isMounted = false; };
    }, [authorId, authorType]);

    // Active Reel Detection
    useEffect(() => {
        if (!containerRef.current) return;
        
        obsRef.current?.disconnect();
        const cards = containerRef.current.querySelectorAll('.reel-card');
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
                    const idx = Array.from(cards).indexOf(entry.target);
                    if (idx !== -1) setActiveIdx(idx);
                }
            });
        }, { threshold: 0.6 });

        cards.forEach(card => observer.observe(card));
        obsRef.current = observer;

        return () => observer.disconnect();
    }, [reels]);

    // Handlers
    const handleLike = useCallback(async (postId) => {
        if (!authorId) return;
        setReels(prev => prev.map(r => r.id === postId ? {
            ...r,
            is_liked: !r.is_liked,
            likes_count: r.is_liked ? Math.max(0, (r.likes_count || 1) - 1) : (r.likes_count || 0) + 1
        } : r));
        try {
            await axios.post(`/social/posts/${postId}/like`, { userId: authorId, userType: authorType });
        } catch {
            // Revert on error
            setReels(prev => prev.map(r => r.id === postId ? {
                ...r,
                is_liked: !r.is_liked,
                likes_count: r.is_liked ? Math.max(0, (r.likes_count || 1) - 1) : (r.likes_count || 0) + 1
            } : r));
        }
    }, [authorId, authorType]);

    const handleFollow = useCallback(async (followingId, followingType) => {
        if (!authorId) return;
        setReels(prev => prev.map(r => String(r.author_id) === String(followingId) ? {
            ...r, is_following: !r.is_following
        } : r));
        try {
            await axios.post('/social/follow', {
                followerId: authorId, followerType: authorType,
                followingId, followingType
            });
        } catch {}
    }, [authorId, authorType]);

    const handleCommentCount = useCallback((postId, delta) => {
        setReels(prev => prev.map(r => r.id === postId ? {
            ...r, comments_count: Math.max(0, (r.comments_count || 0) + delta)
        } : r));
    }, []);

    if (loading) return (
        <div className="reels-fullscreen reels-center">
            <div className="premium-spinner" />
        </div>
    );

    if (reels.length === 0) return (
        <div className="reels-fullscreen reels-center">
            <div style={{ textAlign: 'center', padding: 40 }}>
                <Video size={64} color="rgba(255,255,255,0.2)" style={{ marginBottom: 20 }} />
                <h2 style={{ color: '#fff', marginBottom: 10 }}>Aucun Reel</h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 30 }}>Soyez le premier à publier un Reel sur Brainet !</p>
                <button className="reels-header-back" style={{ width: 'auto', padding: '0 24px', borderRadius: 24 }} onClick={() => navigate('/dashboard')}>
                    Retour au flux
                </button>
            </div>
        </div>
    );

    return (
        <div className="reels-fullscreen">
            <header className="reels-header">
                <button className="reels-header-back" onClick={() => navigate('/dashboard')}>
                    <ChevronLeft size={24} />
                </button>
                <span className="reels-header-title">Reels</span>
                <div style={{ width: 44 }} />
            </header>

            <div className="reels-scroll" ref={containerRef}>
                {reels.map((reel, idx) => (
                    <ReelCard
                        key={reel.id}
                        reel={reel}
                        isActive={idx === activeIdx}
                        user={user}
                        authorId={authorId}
                        authorType={authorType}
                        onLike={handleLike}
                        onFollow={handleFollow}
                        onComment={setCommentReel}
                        onShare={setShareReel}
                    />
                ))}
            </div>

            <ShareSheet
                isOpen={!!shareReel}
                onClose={() => setShareReel(null)}
                url={shareReel ? `${window.location.origin}/post/${shareReel.id}` : ''}
                title="Brainet Reel"
            />

            <PostCommentSheet
                isOpen={!!commentReel}
                onClose={() => setCommentReel(null)}
                postId={commentReel?.id}
                user={user}
                authorId={authorId}
                authorType={authorType}
                navigate={navigate}
                onCountChange={(delta) => handleCommentCount(commentReel?.id, delta)}
            />
        </div>
    );
};

export default ReelsPage;

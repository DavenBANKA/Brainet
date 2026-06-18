import React, {
    useState, useEffect, useRef, useCallback, useMemo
} from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAvatarUrl } from '../utils/imageUtils';
import { X, Heart, Send, ChevronLeft, ChevronRight, UserPlus, UserMinus } from 'lucide-react';
import './MomentsPage.css';

/* ── helpers ─────────────────────────────────────────────────── */
const fmt = (n) => {
    if (!n || n < 1000) return String(n || 0);
    if (n < 1_000_000) return parseFloat((n / 1000).toFixed(1)) + 'K';
    return parseFloat((n / 1_000_000).toFixed(1)) + 'M';
};
const getAvUrl = (url) => {
    if (!url) return null;
    return url.startsWith('http') ? url : getAvatarUrl(url);
};
const relTime = (d) => {
    if (!d) return '';
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60)  return 'À l\'instant';
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}j`;
};

/* ── Groupe les moments par auteur ─────────────────────────────
   Retourne [ { authorId, authorName, avatarUrl, moments:[] } ]
 ─────────────────────────────────────────────────────────────── */
const groupByAuthor = (moments) => {
    const map = new Map();
    moments.forEach(m => {
        const key = m.author_id;
        if (!map.has(key)) {
            const name = m.author?.first_name
                ? `${m.author.first_name} ${m.author.last_name || ''}`.trim()
                : (m.author?.name || 'Brainet');
            map.set(key, {
                authorId:   key,
                authorName: name,
                avatarUrl:  getAvUrl(m.author?.avatar_url),
                moments:    [],
                is_following: m.is_following || false,
            });
        }
        map.get(key).moments.push(m);
    });
    return Array.from(map.values());
};

/* Extraire les URLs d'images d'un moment */
const getMomentImages = (moment) => {
    const url = moment.media_url;
    if (!url) return [];
    try {
        const parsed = typeof url === 'string' && (url.startsWith('[') || url.startsWith('{'))
            ? JSON.parse(url) : url;
        if (Array.isArray(parsed)) return parsed.map(u => (typeof u === 'string' ? u : u.url));
        if (typeof parsed === 'string') return [parsed];
    } catch {}
    return [url];
};

/* ── Viewer d'un story (un auteur, N images) ────────────────── */
const StoryViewer = ({
    group, allGroups, groupIdx,
    user, authorId, authorType,
    onClose, onPrev, onNext,
    onFollow, onLike,
}) => {
    const { moments, authorName, avatarUrl, is_following } = group;

    /* Aplatir toutes les images de tous les moments de cet auteur */
    const slides = useMemo(() => {
        const out = [];
        moments.forEach(m => {
            const imgs = getMomentImages(m);
            imgs.forEach((imgUrl, i) => out.push({ url: imgUrl, moment: m, imgIdx: i }));
        });
        return out;
    }, [moments]);

    const [slideIdx, setSlideIdx] = useState(0);
    const [paused,   setPaused]   = useState(false);
    const [liked,    setLiked]    = useState(slides[0]?.moment?.is_liked || false);
    const [showReply, setShowReply] = useState(false);
    const [replyText, setReplyText] = useState('');
    const timerRef  = useRef(null);
    const DURATION  = 5000; // ms par slide

    /* Progression */
    const [progress, setProgress] = useState(0);
    const startTs = useRef(Date.now());
    const rafRef  = useRef(null);

    const startTimer = useCallback(() => {
        startTs.current = Date.now();
        const tick = () => {
            const elapsed = Date.now() - startTs.current;
            const pct = Math.min(100, (elapsed / DURATION) * 100);
            setProgress(pct);
            if (pct < 100) {
                rafRef.current = requestAnimationFrame(tick);
            } else {
                goNext();
            }
        };
        rafRef.current = requestAnimationFrame(tick);
    }, [slideIdx]); // eslint-disable-line

    const stopTimer = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
    }, []);

    useEffect(() => {
        setProgress(0);
        if (!paused) startTimer();
        return stopTimer;
    }, [slideIdx, paused]); // eslint-disable-line

    const goNext = useCallback(() => {
        if (slideIdx < slides.length - 1) {
            setSlideIdx(i => i + 1);
            setProgress(0);
            setLiked(slides[slideIdx + 1]?.moment?.is_liked || false);
        } else {
            onNext();
        }
    }, [slideIdx, slides, onNext]);

    const goPrev = useCallback(() => {
        if (slideIdx > 0) {
            setSlideIdx(i => i - 1);
            setProgress(0);
        } else {
            onPrev();
        }
    }, [slideIdx, onPrev]);

    /* Tap zones */
    const handleTap = (e) => {
        if (showReply) return;
        const x = e.clientX;
        const w = e.currentTarget.offsetWidth;
        if (x < w * 0.35) goPrev();
        else if (x > w * 0.65) goNext();
        else {
            setPaused(p => !p);
        }
    };

    /* Like */
    const handleLike = async () => {
        if (!authorId) return;
        const m = slides[slideIdx]?.moment;
        if (!m) return;
        setLiked(l => !l);
        try {
            await axios.post(`/social/posts/${m.id}/like`, { userId: authorId, userType: authorType });
        } catch { setLiked(l => !l); }
    };

    /* Réponse */
    const sendReply = async () => {
        if (!replyText.trim() || !authorId) return;
        const m = slides[slideIdx]?.moment;
        if (!m) return;
        try {
            await axios.post(`/social/posts/${m.id}/comments`, {
                authorId, authorType, content: replyText.trim()
            });
        } catch {}
        setReplyText('');
        setShowReply(false);
    };

    const current = slides[slideIdx];
    const isOwn = authorId && String(group.authorId) === String(authorId);

    return createPortal(
        <div className="mv-overlay">
            <div
                className="mv-card"
                onClick={handleTap}
                onTouchStart={() => setPaused(true)}
                onTouchEnd={() => setPaused(false)}
            >
                {/* Barres de progression */}
                <div className="mv-bars">
                    {slides.map((_, i) => (
                        <div key={i} className="mv-bar-track">
                            <div
                                className="mv-bar-fill"
                                style={{
                                    width: i < slideIdx ? '100%'
                                         : i === slideIdx ? `${progress}%`
                                         : '0%'
                                }}
                            />
                        </div>
                    ))}
                </div>

                {/* Header */}
                <div className="mv-header">
                    <div className="mv-author">
                        <div
                            className="mv-av"
                            style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : {}}
                        >
                            {!avatarUrl && (authorName[0] || '?').toUpperCase()}
                        </div>
                        <div className="mv-author-info">
                            <span className="mv-author-name">{authorName}</span>
                            <span className="mv-time">{relTime(current?.moment?.created_at)}</span>
                        </div>
                        {!isOwn && (
                            <button
                                className={`mv-follow-btn ${is_following ? 'on' : ''}`}
                                onClick={e => { e.stopPropagation(); onFollow(group.authorId); }}
                            >
                                {is_following ? <UserMinus size={13} /> : <UserPlus size={13} />}
                                {is_following ? 'Suivi' : 'Suivre'}
                            </button>
                        )}
                    </div>
                    <button className="mv-close-btn" onClick={e => { e.stopPropagation(); onClose(); }}>
                        <X size={20} strokeWidth={2} />
                    </button>
                </div>

                {/* Image */}
                {current?.url ? (
                    <img
                        key={current.url}
                        src={getAvUrl(current.url) || current.url}
                        className="mv-img"
                        alt="moment"
                        draggable={false}
                    />
                ) : (
                    <div className="mv-img-fallback">
                        <span>{current?.moment?.content || ''}</span>
                    </div>
                )}

                {/* Caption */}
                {current?.moment?.content && current?.url && (
                    <div className="mv-caption">{current.moment.content}</div>
                )}

                {/* Flèches (desktop) */}
                {groupIdx > 0 && (
                    <button className="mv-arrow mv-arrow--left" onClick={e => { e.stopPropagation(); onPrev(); }}>
                        <ChevronLeft size={22} />
                    </button>
                )}
                {groupIdx < allGroups.length - 1 && (
                    <button className="mv-arrow mv-arrow--right" onClick={e => { e.stopPropagation(); onNext(); }}>
                        <ChevronRight size={22} />
                    </button>
                )}

                {/* Actions bas */}
                {!showReply ? (
                    <div className="mv-footer" onClick={e => e.stopPropagation()}>
                        <button className="mv-reply-field" onClick={() => { setPaused(true); setShowReply(true); }}>
                            Répondre à {authorName.split(' ')[0]}…
                        </button>
                        <button
                            className={`mv-like-btn ${liked ? 'liked' : ''}`}
                            onClick={handleLike}
                        >
                            <Heart
                                size={22}
                                fill={liked ? '#fe2c55' : 'none'}
                                color={liked ? '#fe2c55' : '#fff'}
                                strokeWidth={1.8}
                            />
                        </button>
                    </div>
                ) : (
                    <div className="mv-reply-composer" onClick={e => e.stopPropagation()}>
                        <input
                            autoFocus
                            className="mv-reply-input"
                            placeholder={`Répondre à ${authorName.split(' ')[0]}…`}
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && sendReply()}
                        />
                        <button
                            className={`mv-send-btn ${replyText.trim() ? 'active' : ''}`}
                            onClick={sendReply}
                            disabled={!replyText.trim()}
                        >
                            <Send size={16} />
                        </button>
                        <button className="mv-cancel-reply" onClick={() => { setShowReply(false); setPaused(false); }}>
                            <X size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

/* ── Page Moments ─────────────────────────────────────────────── */
const MomentsPage = () => {
    const { user }   = useAuth();
    const navigate   = useNavigate();
    const [searchParams] = useSearchParams();
    const momentId   = searchParams.get('momentId'); // depuis la notif like_moment
    const authorId   = user?.id;
    const authorType = user?.role === 'organization' ? 'organization' : 'student';

    const [groups,  setGroups]  = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewIdx, setViewIdx] = useState(null);
    const [seenIds, setSeenIds] = useState(new Set());

    /* Charger les moments */
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        axios.get('/social/feed', {
            params: { userId: authorId || 'anonymous', userType: authorType || 'student', mediaType: 'moment', limit: 100 }
        })
        .then(r => {
            if (!cancelled) {
                const filtered = (r.data || []).filter(p =>
                    p.media_type === 'moment' &&
                    new Date(p.created_at).getTime() > cutoff &&
                    (String(p.author_id) === String(authorId) || p.is_following)
                );
                const g = groupByAuthor(filtered);
                setGroups(g);

                // Si un momentId est passé en URL, ouvrir directement le bon groupe
                if (momentId) {
                    const idx = g.findIndex(gr => gr.moments.some(m => m.id === momentId));
                    if (idx >= 0) setViewIdx(idx);
                }
            }
        })
        .catch(e => console.error('Moments:', e))
        .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [authorId, momentId]);

    /* Follow */
    const handleFollow = useCallback(async (followingId) => {
        setGroups(prev => prev.map(g =>
            String(g.authorId) === String(followingId)
                ? { ...g, is_following: !g.is_following }
                : g
        ));
        try {
            await axios.post('/social/follow', {
                followerId: authorId, followerType: authorType,
                followingId, followingType: 'student'
            });
        } catch {}
    }, [authorId, authorType]);

    const openViewer = (idx) => {
        setViewIdx(idx);
        // Marquer tous les moments de ce groupe comme vus
        const g = groups[idx];
        if (g) setSeenIds(prev => new Set([...prev, ...g.moments.map(m => m.id)]));
    };

    const closeViewer = () => setViewIdx(null);

    const goNextGroup = useCallback(() => {
        if (viewIdx !== null && viewIdx < groups.length - 1) {
            openViewer(viewIdx + 1);
        } else {
            closeViewer();
        }
    }, [viewIdx, groups]);

    const goPrevGroup = useCallback(() => {
        if (viewIdx !== null && viewIdx > 0) {
            openViewer(viewIdx - 1);
        }
    }, [viewIdx, groups]);

    /* ── Render ── */
    return (
        <div className="moments-page">

            {/* Header */}
            <header className="moments-header">
                <button className="moments-back" onClick={() => navigate('/dashboard')}>
                    <ChevronLeft size={24} strokeWidth={2} />
                </button>
                <span className="moments-title">Moments</span>
                <div style={{ width: 36 }} />
            </header>

            {/* Liste des bulles stories */}
            {loading ? (
                <div className="moments-loading">
                    <div className="moments-spinner" />
                </div>
            ) : groups.length === 0 ? (
                <div className="moments-empty">
                    <span style={{ fontSize: 48 }}>📸</span>
                    <p>Aucun moment pour l'instant</p>
                    <p style={{ fontSize: 13, opacity: 0.6 }}>Publie le premier depuis l'onglet MOMENT</p>
                </div>
            ) : (
                <div className="moments-list">
                    {groups.map((g, idx) => {
                        const isSeen = g.moments.every(m => seenIds.has(m.id));
                        const thumb  = getMomentImages(g.moments[0])[0];
                        return (
                            <button
                                key={g.authorId}
                                className={`moment-bubble ${isSeen ? 'seen' : ''}`}
                                onClick={() => openViewer(idx)}
                            >
                                <div
                                    className="moment-bubble-ring"
                                >
                                    <div
                                        className="moment-bubble-av"
                                        style={thumb ? { backgroundImage: `url(${getAvUrl(thumb) || thumb})` } : {}}
                                    >
                                        {!thumb && (g.avatarUrl
                                            ? <img src={g.avatarUrl} alt="" className="moment-bubble-user-av" />
                                            : <span>{(g.authorName[0] || '?').toUpperCase()}</span>
                                        )}
                                    </div>
                                </div>
                                <span className="moment-bubble-name">
                                    {g.authorName.split(' ')[0]}
                                </span>
                                <span className="moment-bubble-count">
                                    {g.moments.length > 1 ? `${g.moments.length}` : ''}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Viewer */}
            {viewIdx !== null && groups[viewIdx] && (
                <StoryViewer
                    group={groups[viewIdx]}
                    allGroups={groups}
                    groupIdx={viewIdx}
                    user={user}
                    authorId={authorId}
                    authorType={authorType}
                    onClose={closeViewer}
                    onNext={goNextGroup}
                    onPrev={goPrevGroup}
                    onFollow={handleFollow}
                    onLike={() => {}}
                />
            )}
        </div>
    );
};

export default MomentsPage;

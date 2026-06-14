/**
 * StoriesBar — barre de moments horizontale style Instagram
 * Affichée en tête du feed. Réutilise StoryViewer de MomentsPage.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { getAvatarUrl } from '../utils/imageUtils';
import { X, Heart, Send, ChevronLeft, ChevronRight, UserPlus, UserMinus } from 'lucide-react';
import './StoriesBar.css';

/* ── helpers ─────────────────────────────────────────────────── */
const getAvUrl = (url) => {
    if (!url) return null;
    return url.startsWith('http') ? url : getAvatarUrl(url);
};
const relTime = (d) => {
    if (!d) return '';
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60)   return 'À l\'instant';
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}j`;
};

export const groupByAuthor = (moments) => {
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

export const getMomentImages = (moment) => {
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

/* ── StoryViewer ─────────────────────────────────────────────── */
export const StoryViewer = ({
    group, allGroups, groupIdx,
    user, authorId, authorType,
    onClose, onPrev, onNext, onFollow,
}) => {
    const { moments, authorName, avatarUrl, is_following } = group;

    const slides = React.useMemo(() => {
        const out = [];
        moments.forEach(m => {
            const imgs = getMomentImages(m);
            imgs.forEach((imgUrl, i) => out.push({ url: imgUrl, moment: m, imgIdx: i }));
        });
        return out;
    }, [moments]);

    const [slideIdx, setSlideIdx] = useState(0);
    const [paused,   setPaused]   = useState(false);
    const [liked,    setLiked]    = useState(false);
    const [showReply, setShowReply] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [progress, setProgress]   = useState(0);
    const rafRef  = React.useRef(null);
    const startTs = React.useRef(Date.now());
    const DURATION = 5000;

    const goNext = useCallback(() => {
        if (slideIdx < slides.length - 1) {
            setSlideIdx(i => i + 1);
            setProgress(0);
        } else {
            onNext();
        }
    }, [slideIdx, slides.length, onNext]);

    const stopTimer = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
    }, []);

    const startTimer = useCallback(() => {
        startTs.current = Date.now();
        const tick = () => {
            const pct = Math.min(100, ((Date.now() - startTs.current) / DURATION) * 100);
            setProgress(pct);
            if (pct < 100) rafRef.current = requestAnimationFrame(tick);
            else goNext();
        };
        rafRef.current = requestAnimationFrame(tick);
    }, [goNext]);

    useEffect(() => {
        setProgress(0);
        if (!paused) startTimer();
        return stopTimer;
    }, [slideIdx, paused]); // eslint-disable-line

    const goPrev = useCallback(() => {
        if (slideIdx > 0) { setSlideIdx(i => i - 1); setProgress(0); }
        else onPrev();
    }, [slideIdx, onPrev]);

    const handleTap = (e) => {
        if (showReply) return;
        const x = e.clientX;
        const w = e.currentTarget.offsetWidth;
        if (x < w * 0.35) goPrev();
        else if (x > w * 0.65) goNext();
        else setPaused(p => !p);
    };

    const handleLike = async () => {
        if (!authorId) return;
        const m = slides[slideIdx]?.moment;
        if (!m) return;
        setLiked(l => !l);
        try { await axios.post(`/social/posts/${m.id}/like`, { userId: authorId, userType: authorType }); }
        catch { setLiked(l => !l); }
    };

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
        setPaused(false);
    };

    const current = slides[slideIdx];
    const isOwn = authorId && String(group.authorId) === String(authorId);

    return createPortal(
        <div className="sv-overlay" onClick={onClose}>
            <div className="sv-card" onClick={e => e.stopPropagation()}>

                {/* ── Barres de progression ── */}
                <div className="sv-bars" onClick={handleTap}>
                    {slides.map((_, i) => (
                        <div key={i} className="sv-bar-track">
                            <div className="sv-bar-fill" style={{
                                width: i < slideIdx ? '100%' : i === slideIdx ? `${progress}%` : '0%'
                            }} />
                        </div>
                    ))}
                </div>

                {/* ── Header ── */}
                <div className="sv-header">
                    <div className="sv-author">
                        <div className="sv-av" style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : {}}>
                            {!avatarUrl && (authorName[0] || '?').toUpperCase()}
                        </div>
                        <div className="sv-author-info">
                            <span className="sv-author-name">{authorName}</span>
                            <span className="sv-time">{relTime(current?.moment?.created_at)}</span>
                        </div>
                        {!isOwn && (
                            <button
                                className={`sv-follow-btn ${is_following ? 'on' : ''}`}
                                onClick={e => { e.stopPropagation(); onFollow(group.authorId); }}
                            >
                                {is_following ? <UserMinus size={12} /> : <UserPlus size={12} />}
                                {is_following ? 'Suivi' : 'Suivre'}
                            </button>
                        )}
                    </div>
                    <button className="sv-close" onClick={e => { e.stopPropagation(); onClose(); }}>
                        <X size={20} strokeWidth={2} />
                    </button>
                </div>

                {/* ── Image ── */}
                <div className="sv-media-area" onClick={handleTap}
                    onTouchStart={() => setPaused(true)}
                    onTouchEnd={() => setPaused(false)}>
                    {current?.url ? (
                        <img key={current.url} src={getAvUrl(current.url) || current.url}
                            className="sv-img" alt="" draggable={false} />
                    ) : (
                        <div className="sv-text-fallback">
                            <span>{current?.moment?.content || ''}</span>
                        </div>
                    )}
                    {current?.moment?.content && current?.url && (
                        <div className="sv-caption">{current.moment.content}</div>
                    )}
                    {/* Flèches auteur (desktop) */}
                    {groupIdx > 0 && (
                        <button className="sv-arrow sv-arrow--left" onClick={e => { e.stopPropagation(); onPrev(); }}>
                            <ChevronLeft size={20} />
                        </button>
                    )}
                    {groupIdx < allGroups.length - 1 && (
                        <button className="sv-arrow sv-arrow--right" onClick={e => { e.stopPropagation(); onNext(); }}>
                            <ChevronRight size={20} />
                        </button>
                    )}
                </div>

                {/* ── Footer ── */}
                {!showReply ? (
                    <div className="sv-footer">
                        <button className="sv-reply-placeholder"
                            onClick={e => { e.stopPropagation(); setPaused(true); setShowReply(true); }}>
                            Répondre à {authorName.split(' ')[0]}…
                        </button>
                        <button className={`sv-like-btn ${liked ? 'liked' : ''}`}
                            onClick={e => { e.stopPropagation(); handleLike(); }}>
                            <img
                                src={liked ? '/images/jaime1.png' : '/images/like1.png'}
                                alt={liked ? "J'aime" : 'Like'}
                                style={{ width: 27, height: 27, objectFit: 'contain' }}
                            />
                        </button>
                    </div>
                ) : (
                    <div className="sv-reply-row" onClick={e => e.stopPropagation()}>
                        <input autoFocus className="sv-reply-input"
                            placeholder={`Répondre à ${authorName.split(' ')[0]}…`}
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && sendReply()} />
                        <button className={`sv-send ${replyText.trim() ? 'active' : ''}`}
                            onClick={sendReply} disabled={!replyText.trim()}>
                            <img src="/images/send.png" alt="Envoyer" style={{ width: 27, height: 27, objectFit: 'contain' }} />
                        </button>
                        <button className="sv-cancel"
                            onClick={() => { setShowReply(false); setPaused(false); }}>
                            <X size={15} />
                        </button>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

/* ── StoriesBar ─────────────────────────────────────────────────
   Barre horizontale de bulles + viewer intégré
 ─────────────────────────────────────────────────────────────── */
const StoriesBar = ({ user }) => {
    const authorId   = user?.id;
    const authorType = user?.role === 'organization' ? 'organization' : 'student';

    const [groups,  setGroups]  = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewIdx, setViewIdx] = useState(null);
    const [seenIds, setSeenIds] = useState(() => {
        try { return new Set(JSON.parse(localStorage.getItem('sb_seen') || '[]')); }
        catch { return new Set(); }
    });

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setGroups([]);
        // On récupère tous les posts et on filtre côté client sur media_type='moment'
        // (fonctionne que le backend soit redémarré ou non)
        axios.get('/social/feed', {
            params: {
                userId:    authorId || 'anonymous',
                userType:  authorType || 'student',
                mediaType: 'moment',   // hint backend si disponible
                limit:     100,
                _t:        Date.now(), // cache-bust
            }
        })
        .then(r => {
            if (!cancelled) {
                const all = r.data || [];
                // Filtre strict côté client — indépendant de l'état du backend
                // + expiration 24h pour les moments (comme les stories)
                const cutoff = Date.now() - 24 * 60 * 60 * 1000;
                const moments = all.filter(p =>
                    p.media_type === 'moment' &&
                    new Date(p.created_at).getTime() > cutoff &&
                    // Afficher uniquement ses propres moments + ceux des personnes suivies
                    (String(p.author_id) === String(authorId) || p.is_following)
                );
                setGroups(groupByAuthor(moments));
            }
        })
        .catch(() => {})
        .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [authorId]); // StoriesBar se remonte via key= quand un moment est publié

    const markSeen = (idx) => {
        const g = groups[idx];
        if (!g) return;
        setSeenIds(prev => {
            const next = new Set([...prev, ...g.moments.map(m => m.id)]);
            try { localStorage.setItem('sb_seen', JSON.stringify([...next])); } catch {}
            return next;
        });
    };

    const openViewer = (idx) => {
        setViewIdx(idx);
        markSeen(idx);
    };

    const handleFollow = useCallback(async (followingId) => {
        setGroups(prev => prev.map(g =>
            String(g.authorId) === String(followingId)
                ? { ...g, is_following: !g.is_following } : g
        ));
        try {
            await axios.post('/social/follow', {
                followerId: authorId, followerType: authorType,
                followingId, followingType: 'student'
            });
        } catch {}
    }, [authorId, authorType]);

    /* Toujours rendu (même vide) pour maintenir la hauteur */
    return (
        <div className="stories-bar">
            {loading ? (
                <div className="stories-bar__loading">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="stories-bar__skeleton" />
                    ))}
                </div>
            ) : groups.length === 0 ? (
                <div className="stories-bar__empty">
                    <span>Pas de moment pour l'instant</span>
                </div>
            ) : (
                <div className="stories-bar__track">
                    {groups.map((g, idx) => {
                        const isSeen = g.moments.every(m => seenIds.has(m.id));
                        const thumb  = getMomentImages(g.moments[0])[0];
                        return (
                            <button
                                key={g.authorId}
                                className={`stories-bubble ${isSeen ? 'seen' : ''}`}
                                onClick={() => openViewer(idx)}
                            >
                                <div className="stories-bubble__ring">
                                    <div
                                        className="stories-bubble__av"
                                        style={thumb
                                            ? { backgroundImage: `url(${getAvUrl(thumb) || thumb})` }
                                            : g.avatarUrl
                                                ? { backgroundImage: `url(${g.avatarUrl})` }
                                                : {}
                                        }
                                    >
                                        {!thumb && !g.avatarUrl && (g.authorName[0] || '?').toUpperCase()}
                                    </div>
                                </div>
                                <span className="stories-bubble__name">
                                    {String(g.authorId) === String(authorId) ? 'Vous' : g.authorName.split(' ')[0]}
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
                    onClose={() => setViewIdx(null)}
                    onNext={() => {
                        if (viewIdx < groups.length - 1) { openViewer(viewIdx + 1); }
                        else setViewIdx(null);
                    }}
                    onPrev={() => {
                        if (viewIdx > 0) openViewer(viewIdx - 1);
                    }}
                    onFollow={handleFollow}
                />
            )}
        </div>
    );
};

export default StoriesBar;

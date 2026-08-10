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
import AlbumComposer from './AlbumComposer';
import CollabComposer from './CollabComposer';
import CreatePostComposer from './CreatePostComposer';
import FollowSuggestions from './FollowSuggestions';
import StoriesBar from './StoriesBar';
import ShareSheet from './ShareSheet';
import PostCommentSheet from './PostCommentSheet';
import { generatePostShareUrl } from '../utils/shareUtils';
import {
  getPersonalizedFeed,
  getSuggestionsByType,
  mergeFeedItems,
} from '../services/recommendationService';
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
    Link,
    Flag,
    UserPlus,
    UserMinus,
    Check,
    Trash2,
    Pin,
    PinOff,
    Bookmark,
    Copy,
    LogIn,
    MapPin,
    Hash,
    Video,
    ChevronLeft,
    ChevronRight,
    Download,
    BookImage,
    Layers,
    Mic,
    Info,
    Calendar,
    Volume2,
    VolumeX,
} from 'lucide-react';
import './SocialFeed.css';
import './DocumentPreview.css';
import { feedbackService } from '../services/feedbackService';
import { getFeedSummary } from '../services/aiService';
import NotificationCenter from './NotificationCenter';
import ComposerToolbar from './ComposerToolbar';

// Système de suivi des vues — délai par post pour éviter spam pendant le scroll
// On garde une Map avec le timestamp du dernier incrément par postId
const viewedPostsTimestamps = new Map();

// ── Certification de post (calculée à la volée, sans DB) ───────────────────
// Points : like=1, commentaire=5, repost=7, partage=10
// Niveaux : Bronze ≥500 | Argent ≥5000 | Or ≥50000 | Diamant ≥500000
const POST_CERTIF_LEVELS = [
    { key: 'diamond', label: 'Diamant', threshold: 500000, img: '/images/diamant.png' },
    { key: 'gold',    label: 'Or',      threshold: 50000,  img: '/images/or.png'      },
    { key: 'silver',  label: 'Argent',  threshold: 5000,   img: '/images/argent.png'  },
    { key: 'bronze',  label: 'Bronze',  threshold: 500,    img: '/images/bronze.png'  },
];

const getPostPoints = (post) => {
    const likes    = post.likes_count    || 0;
    const comments = post.comments_count || 0;
    const reposts  = post.reposts_count  || 0;
    const shares   = post.shares_count   || 0;
    return likes * 1 + comments * 5 + reposts * 7 + shares * 10;
};

const getCertificationFromPoints = (pts) =>
    POST_CERTIF_LEVELS.find(l => pts >= l.threshold) || null;

const getPostCertification = (post) =>
    getCertificationFromPoints(getPostPoints(post));

// Extrait les postIds des slides depuis le media_url d'un album
const getAlbumSlideIds = (post) => {
    if (post.media_type !== 'album') return null;
    try {
        const data = typeof post.media_url === 'string' ? JSON.parse(post.media_url) : post.media_url;
        const slides = data?.slides;
        if (!Array.isArray(slides)) return null;
        const ids = slides.map(s => s.postId).filter(Boolean);
        return ids.length > 0 ? ids : null;
    } catch {
        return null;
    }
};

// Hook : pour un album, charge les stats de tous les slides et additionne les points
const useAlbumCertification = (post) => {
    const [certif, setCertif] = useState(null);
    const [totalPts, setTotalPts] = useState(0);

    useEffect(() => {
        const slideIds = getAlbumSlideIds(post);
        if (!slideIds) return;

        let cancelled = false;
        (async () => {
            try {
                const results = await Promise.all(
                    slideIds.map(id =>
                        axios.get(`/social/posts/${id}`)
                            .then(r => r.data)
                            .catch(() => null)
                    )
                );
                if (cancelled) return;
                const total = results.reduce((sum, p) => sum + (p ? getPostPoints(p) : 0), 0);
                setTotalPts(total);
                setCertif(getCertificationFromPoints(total));
            } catch {
                // silencieux
            }
        })();

        return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [post.id]);

    return { certif, totalPts };
};

// Badge pour un post normal (points directs)
const PostCertificationBadge = React.memo(({ post }) => {
    const certif = getPostCertification(post);
    if (!certif) return null;
    const pts = getPostPoints(post);
    return (
        <img
            src={certif.img}
            alt={`Certification ${certif.label}`}
            className={`post-certif-badge post-certif-badge--${certif.key}`}
            title={`Certification ${certif.label} · ${pts.toLocaleString('fr-FR')} points`}
            aria-label={`Publication certifiée ${certif.label}`}
            draggable={false}
        />
    );
});

// Badge pour un album (points cumulés de tous les slides)
const AlbumCertificationBadge = React.memo(({ post }) => {
    const { certif, totalPts } = useAlbumCertification(post);
    if (!certif) return null;
    return (
        <img
            src={certif.img}
            alt={`Certification Album ${certif.label}`}
            className={`post-certif-badge post-certif-badge--${certif.key}`}
            title={`Certification Album ${certif.label} · ${totalPts.toLocaleString('fr-FR')} pts cumulés`}
            aria-label={`Album certifié ${certif.label}`}
            draggable={false}
        />
    );
});
// ────────────────────────────────────────────────────────────────────────────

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

/** Vidéo fil — autoplay muet, tap play/pause, mute IG-style */
const PostFeedVideo = ({ src, className = '' }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const [showChrome, setShowChrome] = useState(true);
    const videoRef = useRef(null);
    const wrapRef = useRef(null);
    const autoplayTimerRef = useRef(null);
    const chromeTimerRef = useRef(null);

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
                        setIsMuted(true);
                        v.playsInline = true;
                        v.play().catch(() => {});
                        autoplayTimerRef.current = null;
                    }, 650);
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
            if (chromeTimerRef.current) clearTimeout(chromeTimerRef.current);
            observer.disconnect();
        };
    }, [src]);

    const flashChrome = () => {
        setShowChrome(true);
        if (chromeTimerRef.current) clearTimeout(chromeTimerRef.current);
        chromeTimerRef.current = window.setTimeout(() => setShowChrome(false), 1600);
    };

    const togglePlay = () => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) {
            v.play().catch(() => {});
        } else {
            v.pause();
        }
        flashChrome();
    };

    const toggleMute = (e) => {
        e.stopPropagation();
        const v = videoRef.current;
        if (!v) return;
        const next = !v.muted;
        v.muted = next;
        setIsMuted(next);
        flashChrome();
    };

    return (
        <div
            ref={wrapRef}
            className={`ig-video ${isPlaying ? 'is-playing' : ''} ${showChrome ? 'is-chrome' : ''} ${className}`.trim()}
            onClick={(e) => {
                e.stopPropagation();
                togglePlay();
            }}
        >
            <video
                ref={videoRef}
                src={src}
                preload="metadata"
                className="ig-video__el"
                playsInline
                muted={isMuted}
                loop
                onPlay={() => {
                    setIsPlaying(true);
                    flashChrome();
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
            />
            <div className={`ig-video__play ${isPlaying ? 'is-hidden' : ''}`} aria-hidden>
                <span className="ig-video__play-icon" />
            </div>
            <button
                type="button"
                className="ig-video__mute"
                aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                onClick={toggleMute}
            >
                {isMuted ? <VolumeX size={16} strokeWidth={2.4} /> : <Volume2 size={16} strokeWidth={2.4} />}
            </button>
        </div>
    );
};

/** Ratios Instagram feed : portrait max 4:5, paysage max 1.91:1 */
const IG_ASPECT_MIN = 4 / 5;   // 0.8  — le plus haut
const IG_ASPECT_MAX = 1.91;    // paysage large
const clampIgAspect = (w, h) => {
    if (!w || !h) return 1;
    const raw = w / h;
    return Math.min(IG_ASPECT_MAX, Math.max(IG_ASPECT_MIN, raw));
};

/**
 * Cadre image feed — architecture Instagram :
 * largeur 100% → hauteur dérivée du ratio clampé → object-fit: cover
 */
const PostImageFrame = ({
    src,
    alt = '',
    className = '',
    lockedAspect = null,
    onAspect = null,
    priority = false,
}) => {
    const [status, setStatus] = useState('loading'); // loading | ready | error
    const [aspect, setAspect] = useState(lockedAspect || 1);

    useEffect(() => {
        if (lockedAspect) setAspect(lockedAspect);
    }, [lockedAspect]);

    useEffect(() => {
        setStatus('loading');
    }, [src]);

    const handleLoad = (e) => {
        const img = e.currentTarget;
        const next = lockedAspect || clampIgAspect(img.naturalWidth, img.naturalHeight);
        setAspect(next);
        if (!lockedAspect && typeof onAspect === 'function') onAspect(next);
        setStatus('ready');
    };

    return (
        <div
            className={`pm-frame ${status === 'ready' ? 'is-ready' : ''} ${status === 'error' ? 'is-error' : ''} ${className}`.trim()}
            style={{ aspectRatio: `${aspect}` }}
        >
            {status === 'loading' && <div className="pm-frame__skeleton" aria-hidden />}
            {status === 'error' ? (
                <div className="pm-frame__fallback" role="img" aria-label="Image indisponible">
                    <ImageIcon size={28} strokeWidth={1.5} />
                </div>
            ) : (
                <img
                    src={src}
                    alt={alt}
                    className="pm-frame__img"
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                    onLoad={handleLoad}
                    onError={() => setStatus('error')}
                />
            )}
        </div>
    );
};

/** Carrousel multi-images — viewport verrouillé sur le ratio de la 1re slide */
const PostImageCarousel = ({ items }) => {
    const [index, setIndex] = useState(0);
    const [frameAspect, setFrameAspect] = useState(1);
    const [touchStartX, setTouchStartX] = useState(null);
    const [touchEndX, setTouchEndX] = useState(null);
    const total = items.length;

    const go = (next) => setIndex(Math.max(0, Math.min(total - 1, next)));
    const prev = () => go(index - 1);
    const next = () => go(index + 1);

    const onTouchStart = (e) => {
        setTouchStartX(e.targetTouches[0].clientX);
        setTouchEndX(null);
    };
    const onTouchMove = (e) => setTouchEndX(e.targetTouches[0].clientX);
    const onTouchEnd = () => {
        if (touchStartX == null || touchEndX == null) return;
        const dist = touchStartX - touchEndX;
        if (Math.abs(dist) < 42) return;
        if (dist > 0) next();
        else prev();
    };

    if (!total) return null;

    return (
        <div className="pm-carousel" style={{ '--pm-aspect': frameAspect }}>
            <div
                className="pm-carousel__viewport"
                style={{ aspectRatio: `${frameAspect}` }}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
            >
                <div
                    className="pm-carousel__track"
                    style={{ transform: `translate3d(-${index * 100}%,0,0)` }}
                >
                    {items.map((item, i) => (
                        <div key={i} className="pm-carousel__slide">
                            {item.type === 'video' ? (
                                <PostFeedVideo src={getAvatarUrl(item.url)} />
                            ) : (
                                <PostImageFrame
                                    src={getAvatarUrl(item.url)}
                                    alt=""
                                    lockedAspect={i === 0 ? null : frameAspect}
                                    onAspect={i === 0 ? setFrameAspect : null}
                                    priority={i === 0}
                                    className="pm-carousel__media"
                                />
                            )}
                        </div>
                    ))}
                </div>

                {total > 1 && (
                    <>
                        <span className="pm-carousel__counter" aria-hidden>
                            {index + 1}/{total}
                        </span>
                        <button
                            type="button"
                            className={`pm-carousel__chev pm-carousel__chev--prev${index === 0 ? ' is-disabled' : ''}`}
                            aria-label="Précédent"
                            disabled={index === 0}
                            onClick={(e) => { e.stopPropagation(); prev(); }}
                        >
                            <ChevronLeft size={16} strokeWidth={2.25} />
                        </button>
                        <button
                            type="button"
                            className={`pm-carousel__chev pm-carousel__chev--next${index === total - 1 ? ' is-disabled' : ''}`}
                            aria-label="Suivant"
                            disabled={index === total - 1}
                            onClick={(e) => { e.stopPropagation(); next(); }}
                        >
                            <ChevronRight size={16} strokeWidth={2.25} />
                        </button>
                        <div className="pm-carousel__dots" role="tablist" aria-label="Images">
                            {items.map((_, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    role="tab"
                                    aria-selected={i === index}
                                    aria-label={`Image ${i + 1}`}
                                    className={`pm-carousel__dot${i === index ? ' is-active' : ''}`}
                                    onClick={(e) => { e.stopPropagation(); go(i); }}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

// Fonction helper pour afficher les médias (images, vidéos, documents et localisations)
const MediaDisplay = React.memo(({ mediaUrl, mediaType, alt = '', filename = null, location = null, postId = null, onAlbumClick = null }) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [touchStart, setTouchStart] = React.useState(null);
    const [touchEnd, setTouchEnd] = React.useState(null);
    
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

    // Helper pour extraire les données réelles d'un mediaUrl potentiellement enveloppé dans du JSON d'album
    const resolveMedia = (mu, mt) => {
        let finalUrl = mu;
        let finalType = mt;

        try {
            const parsed = typeof mu === 'string' && (mu.startsWith('{') || mu.startsWith('[')) ? JSON.parse(mu) : mu;
            
            if (parsed?.slides) return { type: 'album', data: parsed };
            if (parsed?.url) {
                finalUrl = parsed.url;
                if (typeof finalUrl === 'string' && (finalUrl.startsWith('[') || finalUrl.startsWith('{'))) {
                    const inner = JSON.parse(finalUrl);
                    if (Array.isArray(inner)) return { type: 'mixed', data: inner };
                }
            }
            if (Array.isArray(parsed)) return { type: 'mixed', data: parsed };
        } catch (e) { }

        if (!finalType && typeof finalUrl === 'string') {
            const ext = finalUrl.split('.').pop()?.toLowerCase();
            if (['mp4', 'webm', 'avi', 'mov'].includes(ext)) finalType = 'video';
            else if (['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) finalType = 'document';
            else finalType = 'image';
        }

        return { type: finalType || 'image', data: finalUrl };
    };

    const resolved = resolveMedia(mediaUrl, mediaType);
    const mType = resolved.type;
    const mData = resolved.data;

    // ── Album : effet pile de cartes ──
    if (mType === 'album') {
        const slides = mData?.slides;
        if (!Array.isArray(slides) || slides.length === 0) return null;

        const minSwipeDistance = 30;
        const slide = slides[currentImageIndex];
        const nextSlide = () => setCurrentImageIndex(prev => (prev + 1) % slides.length);
        const prevSlide = () => setCurrentImageIndex(prev => (prev - 1 + slides.length) % slides.length);

        const onTouchStartAlbum = (e) => { setTouchStart(e.targetTouches[0].clientX); setTouchEnd(null); };
        const onTouchMoveAlbum  = (e) => setTouchEnd(e.targetTouches[0].clientX);
        const onTouchEndAlbum   = () => {
            if (!touchStart || !touchEnd) return;
            const dist = touchStart - touchEnd;
            if (Math.abs(dist) > minSwipeDistance) dist > 0 ? nextSlide() : prevSlide();
        };

        const hasNext1 = slides.length > 1;
        const hasNext2 = slides.length > 2;

        const slideRes = resolveMedia(slide.mediaUrl, slide.mediaType);

        return (
            <div className="album-stack-wrapper">
                {hasNext2 && <div className="album-stack__card album-stack__card--back2" />}
                {hasNext1 && <div className="album-stack__card album-stack__card--back1" />}
                <div
                    className="album-stack__card album-stack__card--front"
                    onTouchStart={onTouchStartAlbum}
                    onTouchMove={onTouchMoveAlbum}
                    onTouchEnd={onTouchEndAlbum}
                    onClick={() => {
                        if (onAlbumClick) onAlbumClick(postId);
                        else if (postId) window.location.href = `/album/${postId}`;
                    }}
                    style={{ cursor: 'pointer' }}
                >
                    {slideRes.type === 'image' && (
                        <img src={getAvatarUrl(slideRes.data)} alt="" className="album-stack__img" loading="lazy" />
                    )}
                    {slideRes.type === 'video' && (
                        <PostFeedVideo src={slideRes.data} className="album-stack__img" />
                    )}
                    {slideRes.type === 'mixed' && (
                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                            {slideRes.data[0]?.type === 'video'
                                ? <PostFeedVideo src={slideRes.data[0].url} className="album-stack__img" />
                                : <img src={getAvatarUrl(slideRes.data[0]?.url)} alt="" className="album-stack__img" />
                            }
                            {slideRes.data.length > 1 && (
                                <div className="album-stack__multi-indicator">
                                    <Copy size={14} style={{ marginRight: 4 }} />
                                    +{slideRes.data.length - 1}
                                </div>
                            )}
                        </div>
                    )}
                    {!slideRes.data && slide.content && (
                        <div className="album-stack__text-only">
                            <RichTextDisplay text={slide.content} />
                        </div>
                    )}
                    {slideRes.data && slide.content && (
                        <div className="album-stack__caption">
                            <RichTextDisplay text={slide.content} />
                        </div>
                    )}
                    {slides.length > 1 && <div className="album-stack__counter">{currentImageIndex + 1}/{slides.length}</div>}
                    {slides.length > 1 && (
                        <div className="album-stack__nav" onClick={e => e.stopPropagation()}>
                            <button className="album-stack__nav-btn" onClick={prevSlide}><ChevronLeft size={16} /></button>
                            <button className="album-stack__nav-btn" onClick={nextSlide}><ChevronRight size={16} /></button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ── Type 'mixed', 'images' (Carousel) ──
    if (mType === 'mixed' || mType === 'images') {
        let items = [];
        if (mType === 'images') {
            try { items = typeof mData === 'string' && (mData.startsWith('[') || mData.startsWith('{')) ? JSON.parse(mData) : mData; } catch { items = [mData]; }
            if (!Array.isArray(items)) items = [items];
            items = items.map(url => ({ url, type: 'image' }));
        } else {
            items = mData;
        }
        if (!Array.isArray(items) || items.length === 0) return null;
        if (items.length === 1 && items[0].type !== 'video') {
            return (
                <div className="pm-shell">
                    <PostImageFrame src={getAvatarUrl(items[0].url)} alt={alt || ''} priority />
                </div>
            );
        }
        return <PostImageCarousel items={items} />;
    }
    
    const fullUrl = getAvatarUrl(mData);
    return (
        <div className={`post-media-fb${mType === 'document' ? ' post-media-fb--no-style' : ''} ${mType === 'image' || !mType ? 'pm-shell' : ''}`.trim()}>
            {mType === 'video' ? (
                <PostFeedVideo src={fullUrl} />
            ) : mType === 'document' ? (
                <a href={fullUrl} target="_blank" rel="noopener noreferrer" className="post-doc-pill">
                    <img src="/images/doc.png" alt="doc" className="post-doc-pill__icon" />
                    <span className="post-doc-pill__name">{filename || 'Document'}</span>
                </a>
            ) : (
                <PostImageFrame src={fullUrl} alt={alt || ''} priority />
            )}
        </div>
    );
});

/** Aperçu carré type grille profil (Instagram) */
const getProfilePostThumb = (post) => {
    const effective = !post.content && post.original_post ? post.original_post : post;
    let url = effective?.media_url;
    const mediaType = effective?.media_type;

    // Extraire l'URL si c'est du JSON (cas des slides d'album)
    if (url && typeof url === 'string' && (url.startsWith('{') || url.startsWith('['))) {
        try {
            const parsed = JSON.parse(url);
            if (parsed.url) url = parsed.url;
            else if (Array.isArray(parsed) && parsed[0]?.url) url = parsed[0].url;
            else if (parsed.slides && Array.isArray(parsed.slides) && parsed.slides[0]?.mediaUrl) {
                // Cas d'un album complet
                const firstSlide = parsed.slides[0];
                if (typeof firstSlide.mediaUrl === 'string' && (firstSlide.mediaUrl.startsWith('{') || firstSlide.mediaUrl.startsWith('['))) {
                    const inner = JSON.parse(firstSlide.mediaUrl);
                    url = inner.url || (Array.isArray(inner) ? inner[0]?.url : null);
                } else {
                    url = firstSlide.mediaUrl;
                }
            }
        } catch (e) { }
    }

    if (!url) {
        const t = (effective?.content || '').trim();
        return { type: 'text', preview: t.slice(0, 120) };
    }
    if (mediaType === 'images' || mediaType === 'album') {
        try {
            const arr = typeof url === 'string' ? JSON.parse(url) : url;
            const first = Array.isArray(arr) && arr.length ? arr[0] : (arr.slides ? arr.slides[0]?.mediaUrl : null);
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

// Formate un nombre en format compact (1K, 1.5K, 1M...)
const formatCount = (n) => {
    if (!n || n < 1000) return n || 0;
    if (n < 1000000) {
        const k = n / 1000;
        return (k % 1 === 0 ? k : parseFloat(k.toFixed(1))) + 'K';
    }
    const m = n / 1000000;
    return (m % 1 === 0 ? m : parseFloat(m.toFixed(1))) + 'M';
};

// Fonction pour formater la date au style Twitter
const formatTwitterDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  
  const diffMs = now - date;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  // Si posté il y a moins de 24h
  if (diffHours < 24) {
    if (diffHours < 1) {
        const diffMins = Math.floor(diffMs / (1000 * 60));
        if (diffMins < 1) return 'À l\'instant';
        return `${diffMins}m`;
    }
    return `${diffHours}h`;
  }
  
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 
                  'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  
  const month = months[date.getMonth()];
  const day = date.getDate();
  
  return `${month}, ${day}`;
};

// Composant pour gérer le "Voir plus / Voir moins"
const ExpandableText = ({ text, maxLines = 5, className = "post-text" }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [shouldTruncate, setShouldTruncate] = useState(false);
    const textRef = useRef(null);

    // Mesurer si le texte dépasse avant le rendu (évite le flash)
    useLayoutEffect(() => {
        if (textRef.current) {
            const actualHeight = textRef.current.scrollHeight;
            const clientHeight = textRef.current.clientHeight;
            if (actualHeight > clientHeight) {
                setShouldTruncate(true);
            }
        }
    }, [text, maxLines]);

    const textStyle = {
        display: '-webkit-box',
        WebkitLineClamp: isExpanded ? 'unset' : maxLines,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
        whiteSpace: 'pre-wrap',
        wordWrap: 'break-word',
        overflowWrap: 'break-word',
        cursor: shouldTruncate ? 'pointer' : 'default'
    };

    return (
        <div 
            ref={textRef} 
            className={`${className} ${shouldTruncate && !isExpanded ? 'is-truncated' : ''}`}
            style={textStyle}
            onClick={() => shouldTruncate && setIsExpanded(!isExpanded)}
        >
            <RichTextDisplay text={text} />
            {shouldTruncate && !isExpanded && (
                <div className="expand-text-hint" style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: '600', marginTop: '4px' }}>
                    Voir plus...
                </div>
            )}
        </div>
    );
};

const filterAlbumSlides = (posts) => {
    if (!Array.isArray(posts)) return [];
    return posts.filter(p => {
        // Exclure les reels et moments du feed normal (fallback frontend si backend pas redémarré)
        if (p.media_type === 'reel' || p.media_type === 'moment' || p.media_type === 'live') return false;
        if (!p.media_url) return true;
        try {
            const muStr = typeof p.media_url === 'string' ? p.media_url : JSON.stringify(p.media_url);
            return !muStr.includes('parentAlbumId') && !muStr.includes('frontendAlbumId');
        } catch {
            return true;
        }
    });
};

const SocialPostCard = React.memo(({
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
    handleDeleteComment,
    handleLikeComment,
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
    showFeedNotice = () => {},
    groupChatMode = false
}) => {
    // Validation stricte de la propriété
    const isAuthor = useMemo(() => authorId && post.author_id && String(authorId) === String(post.author_id), [authorId, post.author_id]);
    const isGroupAdmin = useMemo(() => groupAdminId && String(authorId) === String(groupAdminId), [groupAdminId, authorId]);
    const canDelete = isAuthor || isGroupAdmin;

    const [views, setViews] = useState(post.views_count || 0);
    const [likeAnimating, setLikeAnimating] = useState(false);
    const [repostAnimating, setRepostAnimating] = useState(false);
    const [hasReposted, setHasReposted] = useState(false);
    const [favAnimating, setFavAnimating] = useState(false);
    const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);
    const [collabSheetOpen, setCollabSheetOpen] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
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
                const updateCommentCount = current => current.map(p => p.id === post.id ? { ...p, comments_count: Math.max(0, (p.comments_count || 0) + delta) } : p);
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
}, (prev, next) => {
    if (prev.post.id !== next.post.id) return false;
    if (prev.post.likes_count !== next.post.likes_count) return false;
    if (prev.post.comments_count !== next.post.comments_count) return false;
    if (prev.post.is_liked !== next.post.is_liked) return false;
    if (prev.post.is_bookmarked !== next.post.is_bookmarked) return false;
    if (prev.post.is_pinned !== next.post.is_pinned) return false;
    if (prev.post.views_count !== next.post.views_count) return false;
    if (prev.post.reposts_count !== next.post.reposts_count) return false;

    const wasActiveMenu = prev.activeMenuId === prev.post.id;
    const isActiveMenu = next.activeMenuId === next.post.id;
    if (wasActiveMenu !== isActiveMenu) return false;

    const wasShare = prev.activeShareMenuId === prev.post.id;
    const isShare = next.activeShareMenuId === next.post.id;
    if (wasShare !== isShare) return false;

    const wasCommenting = prev.activeCommentPostId === prev.post.id;
    const isCommenting = next.activeCommentPostId === next.post.id;
    if (wasCommenting !== isCommenting) return false;

    if (isCommenting && prev.commentText !== next.commentText) return false;

    if (prev.postComments[prev.post.id] !== next.postComments[next.post.id]) return false;

    return true;
});

/** Carrousel suggestions — Instagram-grade */
const SuggestionCarousel = ({ title, items, type, onAction, navigate, followedIds, joinedGroupIds }) => {
    const [dismissed, setDismissed] = useState(() => new Set());

    const visible = useMemo(
        () => (items || []).filter((item) => {
            const id = String(item.id || item.student_id);
            return id && !dismissed.has(id);
        }),
        [items, dismissed]
    );

    if (visible.length === 0) return null;

    const seeAllPath = type === 'users' ? '/dashboard/following' : '/dashboard/communities';
    const defaultSub =
        type === 'users' ? 'Suggestions pour vous' : 'Communautés à découvrir';

    return (
        <section className="ig-suggest" aria-label={title || defaultSub}>
            <header className="ig-suggest__header">
                <h3 className="ig-suggest__title">{title || defaultSub}</h3>
                <button
                    type="button"
                    className="ig-suggest__see-all"
                    onClick={() => navigate(seeAllPath)}
                >
                    Voir tout
                </button>
            </header>

            <div className="ig-suggest__track">
                {visible.map((item) => {
                    const id = item.id || item.student_id;
                    const idStr = String(id);
                    const isFollowing = type === 'users' && followedIds?.has(idStr);
                    const isJoined = type === 'communities' && joinedGroupIds?.has(String(item.id));
                    const active = isFollowing || isJoined;

                    const name = type === 'users'
                        ? (item.first_name
                            ? `${item.first_name}${item.last_name ? ` ${item.last_name}` : ''}`
                            : (item.name || 'Utilisateur'))
                        : (item.name || 'Communauté');

                    const handle = type === 'users'
                        ? (item.username
                            ? `@${String(item.username).replace(/^@/, '')}`
                            : (item.headline || defaultSub))
                        : `${item.member_count || 0} membre${(item.member_count || 0) > 1 ? 's' : ''}`;

                    const profilePath = type === 'users'
                        ? `/dashboard/social?user=${id}`
                        : `/dashboard/group/${item.id}`;

                    return (
                        <article key={idStr} className="ig-suggest__card">
                            <button
                                type="button"
                                className="ig-suggest__dismiss"
                                aria-label="Masquer"
                                onClick={() => setDismissed((prev) => new Set(prev).add(idStr))}
                            >
                                <X size={14} strokeWidth={2.4} />
                            </button>

                            <button
                                type="button"
                                className="ig-suggest__avatar"
                                onClick={() => navigate(profilePath)}
                                aria-label={name}
                            >
                                {item.avatar_url ? (
                                    <img src={getAvatarUrl(item.avatar_url)} alt="" />
                                ) : (
                                    <span className="ig-suggest__initials" aria-hidden>
                                        {(name || '?').trim().charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                className="ig-suggest__name"
                                onClick={() => navigate(profilePath)}
                                title={name}
                            >
                                {name}
                            </button>
                            <p className="ig-suggest__meta" title={handle}>{handle}</p>

                            <button
                                type="button"
                                className={`ig-suggest__cta${active ? ' is-active' : ''}`}
                                onClick={() => onAction(id)}
                            >
                                {type === 'users'
                                    ? (isFollowing ? 'Suivi(e)' : 'Suivre')
                                    : (isJoined ? 'Rejoint' : 'Rejoindre')}
                            </button>
                        </article>
                    );
                })}
            </div>
        </section>
    );
};

// Helper functions for frontend post deletion persistence (localStorage)
const getDeletedPostIds = () => {
    try {
        const stored = localStorage.getItem('deleted_post_ids');
        return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (e) {
        return new Set();
    }
};

const addDeletedPostId = (postId) => {
    try {
        const stored = localStorage.getItem('deleted_post_ids');
        const list = stored ? JSON.parse(stored) : [];
        if (!list.includes(postId)) {
            list.push(postId);
            localStorage.setItem('deleted_post_ids', JSON.stringify(list));
        }
    } catch (e) {}
};

const filterDeletedPosts = (postsList) => {
    if (!postsList || !Array.isArray(postsList)) return postsList;
    const deletedIds = getDeletedPostIds();
    if (deletedIds.size === 0) return postsList;
    return postsList.filter(p => p && !deletedIds.has(p.id));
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
    profilePostsLayout = null, // 'grid' = grille carrée type Instagram (page profil)
    initialPosts = null, // ALBUM: si fourni, skip le fetch API et affiche ces posts directement
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [originalFeedState, setOriginalFeedState] = useState([]);
    const [feedState, setFeedState] = useState([]);

    const originalFeed = filterDeletedPosts(originalFeedState);
    const feed = filterDeletedPosts(feedState);

    const setOriginalFeed = (val) => {
        setOriginalFeedState(prev => {
            const raw = typeof val === 'function' ? val(prev) : val;
            return filterDeletedPosts(raw);
        });
    };

    const setFeed = (val) => {
        setFeedState(prev => {
            const raw = typeof val === 'function' ? val(prev) : val;
            return filterDeletedPosts(raw);
        });
    };
    const [publicCommunities, setPublicCommunities] = useState([]);
    const [postContent, setPostContent] = useState('');
    const [reposting, setReposting] = useState(null);
    const [showAlbumComposer, setShowAlbumComposer] = useState(false);
    const [albumPublishing, setAlbumPublishing] = useState(false);
    const [showCollabComposer, setShowCollabComposer] = useState(false);
    const [collabCollaborators, setCollabCollaborators] = useState([]); // invités confirmés
    const [collabPublishing, setCollabPublishing] = useState(false);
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

    // PAGINATION
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const loaderRef = useRef(null);
    const LIMIT = 20;

    // SMART FEED (Recommandations IA)
    const [smartFeedEnabled, setSmartFeedEnabled] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState([]);
    const [aiPattern, setAiPattern] = useState(null);
    const [aiLoading, setAiLoading] = useState(false);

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
    const [storiesRefreshKey, setStoriesRefreshKey] = useState(0);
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
            setFeed(prev => prev.some(p => p.id === externalNewPost.id) ? prev : [externalNewPost, ...prev]);
        }
    }, [externalNewPost]);

    // REAL-TIME POLLING (Auto-refresh every 8s) - Optimized with setTimeout
    useEffect(() => {
        let timerId;
        
        const poll = async () => {
            if (initialPosts !== null) return;
            
            if (!document.hidden && (authorId || isPublicView)) {
                if ((filterMode === 'groups' && !groupId) || filterMode === 'following') {
                    timerId = setTimeout(poll, 8000);
                    return;
                }
                
                const pollParams = {
                    userId: authorId || 'anonymous',
                    userType: authorType || 'anonymous',
                    groupId: groupId || undefined,
                };
                if (userIdInQuery) pollParams.profileUserId = userIdInQuery;

                try {
                    const res = await axios.get('/social/feed', { params: pollParams });
                    const newFeedData = filterAlbumSlides(filterDeletedPosts(res.data));
                    
                    const currentPostIds = new Set(feedRef.current.map(p => p.id));
                    const newPosts = newFeedData.filter(post => !currentPostIds.has(post.id));
                    
                    let hasChanges = newPosts.length > 0;
                    
                    let reconciledFeed = feedRef.current.map(currentPost => {
                        const updatedPost = newFeedData.find(p => p.id === currentPost.id);
                        if (updatedPost) {
                            // Check if stats changed significantly to justify re-render
                            if (updatedPost.likes_count !== currentPost.likes_count || 
                                updatedPost.comments_count !== currentPost.comments_count ||
                                updatedPost.views_count !== currentPost.views_count) {
                                hasChanges = true;
                            }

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
                            
                            const serverViews = updatedPost.views_count || 0;
                            const localViews = currentPost.views_count || 0;
                            const finalViews = Math.max(serverViews, localViews);

                            return { ...updatedPost, views_count: finalViews };
                        }
                        return currentPost;
                    });

                    if (newPosts.length > 0) {
                        reconciledFeed = [...newPosts, ...reconciledFeed];
                    }

                    if (hasChanges) {
                        setFeed(reconciledFeed);
                        setOriginalFeed(reconciledFeed);
                    }
                } catch (err) {
                    console.error("Polling error", err);
                }
            }
            timerId = setTimeout(poll, 8000);
        };

        timerId = setTimeout(poll, 8000);
        return () => clearTimeout(timerId);
    }, [authorId, authorType, groupId, filterMode, user, organization, isPublicView, userIdInQuery, initialPosts]);

    const loadFeed = async (isInitial = true) => {
        // Si le mode Smart Feed est activé, utiliser le chargement IA
        if (smartFeedEnabled && !isPublicView && filterMode === 'global') {
            await loadSmartFeed(isInitial);
            return;
        }

        if (isInitial) {
            setLoading(true);
            setOffset(0);
            setHasMore(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const currentOffset = isInitial ? 0 : offset;
            
            const feedParams = {
                userId: authorId || 'anonymous',
                userType: authorType || 'anonymous',
                groupId: groupId || undefined,
                _t: Date.now(),
                limit: LIMIT,
                offset: currentOffset
            };
            if (userIdInQuery) feedParams.profileUserId = userIdInQuery;

            const promises = [
                axios.get('/social/feed', { params: feedParams })
            ];

            if (isInitial && !isPublicView) {
                promises.push(axios.get('/students/groups/public'));
                promises.push(axios.get('/students/popular'));
                promises.push(axios.get('/students/groups/trending'));
                if (authorId) {
                    promises.push(axios.get(`/social/profile/${authorId}/following`));
                    promises.push(axios.get(`/students/${authorId}/groups`));
                }
            }

            const results = await Promise.all(promises);
            
            const feedRes = results[0];
            const rawData = feedRes.data || [];
            const feedData = filterAlbumSlides(rawData);
            
            if (isInitial) {
                setOriginalFeed(feedData);
                applyFilter(feedData, filterMode);
                setOffset(LIMIT);
            } else {
                let addedCount = 0;
                setOriginalFeed(prev => {
                    const ids = new Set(prev.map(p => p.id));
                    const newPosts = feedData.filter(p => !ids.has(p.id));
                    addedCount = newPosts.length;
                    return [...prev, ...newPosts];
                });
                setFeed(prev => {
                    const ids = new Set(prev.map(p => p.id));
                    return [...prev, ...feedData.filter(p => !ids.has(p.id))];
                });
                setOffset(prev => prev + LIMIT);
                // Si aucun nouveau post après déduplication → plus rien à charger
                if (addedCount === 0) {
                    setHasMore(false);
                }
            }

            // Si le backend retourne moins que LIMIT → plus de posts disponibles
            if (rawData.length < LIMIT) {
                setHasMore(false);
            }

            // Si le backend retourne 0 posts → stopper immédiatement
            if (rawData.length === 0) {
                setHasMore(false);
            }

            if (isInitial && results.length > 1) {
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
            setLoadingMore(false);
        }
    };

    // ─────────────────────────────────────────────────────────────
    // SMART FEED (Recommandations IA)
    // ─────────────────────────────────────────────────────────────

    const loadSmartFeed = async (isInitial = true) => {
        if (isInitial) {
            setLoading(true);
            setAiLoading(true);
            setOffset(0);
            setHasMore(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const currentOffset = isInitial ? 0 : offset;

            const result = await getPersonalizedFeed(currentOffset, LIMIT);

            if (result.success) {
                const feedData = filterAlbumSlides(result.posts || []);

                if (isInitial) {
                    setOriginalFeed(feedData);
                    setFeed(feedData);
                    setAiSuggestions(result.suggestions || []);
                    setAiPattern(result.pattern);
                    setOffset(LIMIT);
                } else {
                    let addedCount = 0;
                    setOriginalFeed(prev => {
                        const ids = new Set(prev.map(p => p.id));
                        const newPosts = feedData.filter(p => !ids.has(p.id));
                        addedCount = newPosts.length;
                        return [...prev, ...newPosts];
                    });
                    setFeed(prev => {
                        const ids = new Set(prev.map(p => p.id));
                        return [...prev, ...feedData.filter(p => !ids.has(p.id))];
                    });
                    // Ajouter les nouvelles suggestions
                    setAiSuggestions(prev => [...prev, ...(result.suggestions || [])]);
                    setOffset(prev => prev + LIMIT);
                    if (addedCount === 0) {
                        setHasMore(false);
                    }
                }

                // Si pas assez de posts → plus de contenu disponible
                if (feedData.length < LIMIT / 2) {
                    setHasMore(false);
                }
            } else {
                // Fallback: désactiver le smart feed et charger le feed normal
                setSmartFeedEnabled(false);
                await loadFeed(isInitial);
            }
        } catch (error) {
            console.error('[SmartFeed] Erreur chargement:', error);
            // Fallback: désactiver le smart feed
            setSmartFeedEnabled(false);
            await loadFeed(isInitial);
        } finally {
            setLoading(false);
            setLoadingMore(false);
            setAiLoading(false);
        }
    };

    useEffect(() => {
        if (initialPosts !== null || !hasMore || loading || loadingMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadFeed(false);
                }
            },
            { threshold: 0.1 }
        );

        if (loaderRef.current) {
            observer.observe(loaderRef.current);
        }

        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore, initialPosts, offset]);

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

    // Si initialPosts fourni (mode album), injecter directement sans fetch
    useEffect(() => {
        if (initialPosts !== null) {
            setFeed(initialPosts);
            setOriginalFeed(initialPosts);
            setLoading(false);
            return;
        }
        if (user || organization || isPublicView) {
            loadFeed();
        }
    }, [filterMode, user, organization, userIdInQuery, groupId, isPublicView, hashtagFilter, initialPosts]);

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

    // Live en pause — démarrage désactivé
    // (handler retiré volontairement)

    /**
     * Publication d'un album : upload des médias de chaque slide,
     * puis création d'un post réel par slide + 1 post parent album.
     * Les slides sont de vrais posts social_posts avec extra.parent_album_id.
     */
    const handlePublishAlbum = async (slides, albumCaption = '') => {
        setAlbumPublishing(true);
        try {
            const uploadMediaConfig = {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            };

            // 1. Upload les médias de chaque slide
            const resolvedSlides = [];
            for (const slide of slides) {
                const mediaItems = [];
                const slideFiles = slide.files || (slide.file ? [slide.file] : []);

                if (slideFiles.length > 0) {
                    for (const file of slideFiles) {
                        const formData = new FormData();
                        formData.append('file', file);
                        const uploadRes = await axios.post('/upload/media', formData, uploadMediaConfig);
                        mediaItems.push({
                            url: uploadRes.data.url,
                            type: file.type.startsWith('video/') ? 'video' : 'image'
                        });
                    }
                }

                let mediaUrl = null;
                let mediaType = slide.mediaType || 'text';

                if (mediaItems.length === 1) {
                    mediaUrl = mediaItems[0].url;
                    mediaType = mediaItems[0].type;
                } else if (mediaItems.length > 1) {
                    mediaUrl = JSON.stringify(mediaItems);
                    mediaType = 'mixed';
                }

                resolvedSlides.push({
                    content: slide.content || '',
                    mediaUrl,
                    mediaType
                });
            }

            // 2. Générer un ID d'album côté frontend (évite le besoin d'un PATCH)
            //    Cet ID est stocké dans le media_url de chaque slide pour les filtrer du feed global.
            const frontendAlbumId = `alb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // 3. Créer un vrai post par slide AVANT le post album
            //    Chaque slide stocke frontendAlbumId pour être filtré du feed global.
            const slidePostIds = [];
            for (const slide of resolvedSlides) {
                const slideMediaUrl = JSON.stringify({
                    url: slide.mediaUrl || null,
                    parentAlbumId: frontendAlbumId
                });
                const slideRes = await axios.post('/social/posts', {
                    authorId,
                    authorType,
                    content: slide.content || '',
                    mediaType: slide.mediaType || 'text',
                    mediaUrl: slideMediaUrl,
                    groupId: groupId || null,
                    location: null,
                });
                slidePostIds.push(slideRes.data.id);
            }

            // 4. Créer le post album EN DERNIER avec tous les IDs slides déjà inclus
            //    → Aucun PATCH nécessaire, tout est complet dès la création
            const slidesWithIds = resolvedSlides.map((s, i) => ({
                ...s,
                postId: slidePostIds[i]
            }));
            const albumRes = await axios.post('/social/posts', {
                authorId,
                authorType,
                content: albumCaption,
                mediaType: 'album',
                mediaUrl: JSON.stringify({ slides: slidesWithIds }),
                groupId: groupId || null,
                location: null
            });
            const albumPost = albumRes.data;
            const albumPostId = albumPost.id;

            // Ajouter au feed local
            if (albumPost) {
                setFeed(prev => [albumPost, ...prev]);
                setOriginalFeed(prev => [albumPost, ...prev]);
            }

            setShowAlbumComposer(false);
            feedbackService.play('SUCCESS');
            showFeedNotice('Album publié avec succès.', 'success');

            // Naviguer vers la page album après création
            if (fullPageComposer) {
                navigate(`/album/${albumPostId}`, { replace: true });
            }
        } catch (error) {
            console.error('Erreur publication album:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la publication de l\'album : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            setAlbumPublishing(false);
        }
    };

    /**
     * Publication d'un post collab : upload du média si présent,
     * puis POST /social/collab avec les collaborateurs.
     */
    const handlePublishCollab = async () => {
        if (collabCollaborators.length === 0) return;
        setCollabPublishing(true);
        try {
            const uploadMediaConfig = {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            };

            let uploadedMediaUrl  = null;
            let uploadedMediaType = 'text';

            // Upload du média si présent dans le composeur normal
            if (selectedFiles.length > 0) {
                const formData = new FormData();
                formData.append('file', selectedFiles[0]);
                const res = await axios.post('/upload/media', formData, uploadMediaConfig);
                uploadedMediaUrl  = res.data.url;
                uploadedMediaType = 'image';
            } else if (selectedVideo) {
                const formData = new FormData();
                formData.append('file', selectedVideo);
                const res = await axios.post('/upload/media', formData, uploadMediaConfig);
                uploadedMediaUrl  = res.data.url;
                uploadedMediaType = 'video';
            }

            const res = await axios.post('/social/collab', {
                authorId:      authorId,
                authorType:    authorType,
                content:       postContent,
                mediaUrl:      uploadedMediaUrl,
                mediaType:     uploadedMediaType,
                collaborators: collabCollaborators,
            });

            // Réinitialiser le composeur
            setPostContent('');
            setSelectedFiles([]);
            setUploadPreviews([]);
            setSelectedVideo(null);
            setVideoPreview(null);
            setCollabCollaborators([]);
            setShowCollabComposer(false);

            feedbackService.play('SUCCESS');
            showFeedNotice(
                `Post collab créé — en attente de ${collabCollaborators.length} collaborateur(s).`,
                'success'
            );
        } catch (error) {
            console.error('Erreur publication collab:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la création du post collab : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            setCollabPublishing(false);
        }
    };

    // === handleCreatePostDirect : version directe pour CreatePostComposer ===
    // Accepte { files, videoFile, caption } sans passer par l'état React
    const handleCreatePostDirect = React.useCallback(async ({ files = [], videoFile = null, caption = '', location = null, doc = null, isReel = false, isMoment = false }) => {
        if (!caption.trim() && files.length === 0 && !videoFile && !doc) return;
        if (publishInFlightRef.current) return;
        publishInFlightRef.current = true;

        const uploadMediaConfig = {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 3 * 60 * 60 * 1000
        };

        // Tous les médias (images + vidéos) dans un seul tableau
        const allMediaFiles = [
            ...files,
            ...(videoFile ? [videoFile] : [])
        ];
        const totalParts = allMediaFiles.length + (doc ? 1 : 0);
        if (totalParts > 0) setPostUploadProgress({ percent: 2 });

        try {
            const mediaItems = []; // [{url, type}]
            let docData = null;
            const seg = totalParts > 0 ? 78 / totalParts : 0;
            let offset = 0;

            // Uploader tous les médias (images + vidéos mélangés) — indépendamment
            for (const file of allMediaFiles) {
                try {
                    const fd = new FormData();
                    fd.append('file', file);
                    const r = await axios.post('/upload/media', fd, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total) return;
                            setPostUploadProgress({ percent: Math.min(92, offset + (ev.loaded / ev.total) * seg) });
                        }
                    });
                    mediaItems.push({
                        url:  r.data.url,
                        type: file.type.startsWith('video/') ? 'video' : 'image'
                    });
                } catch (err) {
                    console.warn(`Upload échoué pour ${file.name}:`, err.message);
                    // On continue avec les autres fichiers
                }
                offset += seg;
                setPostUploadProgress({ percent: Math.min(92, offset) });
            }

            if (doc) {
                const fd = new FormData();
                fd.append('file', doc);
                const r = await axios.post('/upload/media', fd, {
                    ...uploadMediaConfig,
                    onUploadProgress: (ev) => {
                        if (!ev.total) return;
                        setPostUploadProgress({ percent: Math.min(92, offset + (ev.loaded / ev.total) * seg) });
                    }
                });
                docData = r.data;
                offset += seg;
                setPostUploadProgress({ percent: Math.min(92, offset) });
            }

            if (totalParts > 0) setPostUploadProgress({ percent: 96 });

            // Déterminer le type de média
            let mediaType, mediaUrl, filename;
            const hasVideo = mediaItems.some(m => m.type === 'video');
            const hasImage = mediaItems.some(m => m.type === 'image');

            if (mediaItems.length === 0 && docData) {
                // Uniquement un document
                mediaType = docData.type || 'document';
                mediaUrl  = docData.url;
                filename  = doc.name;
            } else if (mediaItems.length === 1 && !hasVideo) {
                // Une seule image — moment si publié depuis l'onglet MOMENT
                mediaType = isMoment ? 'moment' : 'image';
                mediaUrl  = mediaItems[0].url;
            } else if (mediaItems.length === 1 && hasVideo) {
                // Une seule vidéo — reel si publié depuis l'onglet REEL
                mediaType = isReel ? 'reel' : 'video';
                mediaUrl  = mediaItems[0].url;
            } else if (hasVideo || (hasImage && mediaItems.length > 1)) {
                // Mélange ou plusieurs images → mixed/images
                if (hasVideo && hasImage) {
                    // Vrai mélange : mixed avec metadata de type
                    mediaType = 'mixed';
                    mediaUrl  = JSON.stringify(mediaItems); // [{url, type}]
                } else {
                    // Plusieurs images seulement — moment si onglet MOMENT
                    mediaType = isMoment ? 'moment' : 'images';
                    mediaUrl  = JSON.stringify(mediaItems.map(m => m.url));
                }
            } else {
                mediaType = 'text';
                mediaUrl  = null;
            }

            const res = await axios.post('/social/posts', {
                authorId,
                authorType,
                content: caption,
                mediaType,
                mediaUrl,
                filename: filename || null,
                groupId: groupId || null,
                location: location ? {
                    latitude:  location.latitude,
                    longitude: location.longitude,
                    address:   location.address || `${location.latitude}, ${location.longitude}`
                } : null,
                extra: (mediaItems.length > 0 && docData)
                    ? JSON.stringify({ doc: { url: docData.url, name: doc.name, type: docData.type } })
                    : null
            });

            const newPost = res.data;
            feedbackService.play('SUCCESS');
            if (totalParts > 0) {
                setPostUploadProgress({ percent: 100 });
                window.setTimeout(() => setPostUploadProgress(null), 550);
            }

            if (newPost) {
                if (groupId) loadFeed();
                else if (isMoment) {
                    // Un moment ne doit PAS apparaître dans le feed des posts
                    // (il est filtré côté backend via media_type='moment')
                } else {
                    setFeed(prev => [newPost, ...prev]);
                    setOriginalFeed(prev => [newPost, ...prev]);
                }
            } else {
                if (!isMoment) loadFeed();
            }
            // Navigation gérée par CreatePostComposer (timer 3s)
        } catch (error) {
            console.error('Erreur publication directe:', error);
            setPostUploadProgress(null);
            showFeedNotice('Impossible de publier : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            publishInFlightRef.current = false;
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authorId, authorType, groupId, navigate]);



    const handleLike = useCallback(async (postId) => {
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
    }, [authorId, authorType, isPublicView, onActionClick, likingPosts, feed, showFeedNotice]);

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

            // Sauvegarder dans le localStorage pour filtrage persistant côté frontend
            addDeletedPostId(postId);

            // Recharger le feed complet avec un nouvel ordre mélangé
            // (pas de filtre local — on veut un ordre totalement nouveau)
            setActiveMenuId(null);
            feedbackService.play('SUCCESS');
            showFeedNotice('Post supprimé.', 'success');
            await loadFeed(true);
        } catch (error) {
            console.error('Error deleting post:', error);
            const msg = error.response?.data?.error || error.message || 'Erreur inconnue';
            feedbackService.play('ERROR');
            showFeedNotice(`Suppression échouée : ${msg}`, 'error');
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

    // Scroll lock quand la modal de post est ouverte
    useEffect(() => {
        if (highlightPost) {
            document.body.classList.add('profile-post-open');
        } else {
            document.body.classList.remove('profile-post-open');
        }
        return () => document.body.classList.remove('profile-post-open');
    }, [highlightPost]);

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

        // Optimistic increment
        const updateCount = curr => curr.map(p =>
            p.id === post.id ? { ...p, reposts_count: (p.reposts_count || 0) + 1 } : p
        );
        setFeed(updateCount);
        setOriginalFeed(updateCount);

        try {
            await axios.post(`/social/posts/${post.id}/repost`, {
                authorId,
                authorType,
                content: ''
            });
            feedbackService.play('SUCCESS');
            showFeedNotice('Publication republicée.', 'success');
        } catch (error) {
            // Revert
            const revert = curr => curr.map(p =>
                p.id === post.id ? { ...p, reposts_count: Math.max(0, (p.reposts_count || 1) - 1) } : p
            );
            setFeed(revert);
            setOriginalFeed(revert);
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
        // Charger d'abord les commentaires, puis ouvrir
        await loadComments(postId);
        setActiveCommentPostId(postId);
    };

    const loadComments = async (postId) => {
        if (!postId) return;
        try {
            const res = await axios.get(`/social/posts/${postId}/comments`, {
                params: { userId: authorId, userType: authorType }
            });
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

    const handleDeleteComment = async (postId, commentId) => {
        // Optimistic remove
        setPostComments(prev => ({
            ...prev,
            [postId]: (prev[postId] || []).filter(c => c.id !== commentId)
        }));
        setFeed(curr => curr.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p));
        setOriginalFeed(curr => curr.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p));
        try {
            await axios.delete(`/social/posts/${postId}/comments/${commentId}`, { data: { authorId, authorType } });
            feedbackService.play('CLICK');
        } catch (error) {
            feedbackService.play('ERROR');
            loadComments(postId); // Revert on error
        }
    };

    const handleLikeComment = async (postId, commentId) => {
        // Optimistic toggle
        setPostComments(prev => ({
            ...prev,
            [postId]: (prev[postId] || []).map(c =>
                c.id === commentId
                    ? { ...c, is_liked: !c.is_liked, likes_count: (c.likes_count || 0) + (c.is_liked ? -1 : 1) }
                    : c
            )
        }));
        try {
            await axios.post(`/social/posts/${postId}/comments/${commentId}/like`, { userId: authorId, userType: authorType });
            feedbackService.play('CLICK');
        } catch (error) {
            feedbackService.play('ERROR');
            // Revert
            setPostComments(prev => ({
                ...prev,
                [postId]: (prev[postId] || []).map(c =>
                    c.id === commentId
                        ? { ...c, is_liked: !c.is_liked, likes_count: Math.max(0, (c.likes_count || 0) + (c.is_liked ? -1 : 1)) }
                        : c
                )
            }));
        }
    };

    /** Interleave suggestions into the feed */
    const interleavedFeed = useMemo(() => {
        if (profilePostsLayout === 'grid') return filteredFeed.map(p => ({ type: 'post', data: p }));

        // Mode Smart Feed activé: utiliser le merge avec suggestions IA
        if (smartFeedEnabled && !isPublicView && filterMode === 'global' && aiSuggestions.length > 0) {
            const merged = mergeFeedItems(filteredFeed, aiSuggestions, aiPattern);
            return merged.map(item => {
                if (item.type === 'suggestion') {
                    // Spaces en pause — ne pas afficher
                    if (item.suggestionType === 'space') return null;
                    // Convertir au format attendu par le rendu
                    return {
                        type: 'suggestion',
                        suggestType: item.suggestionType,
                        title: item.suggestionType === 'reel' ? '🎬 Reels pour vous' :
                               '🏘️ Communautés recommandées',
                        data: item.suggestionType === 'community' ? [item.data] :
                               [item.data],
                        aiReason: item.reason,
                    };
                }
                return item;
            }).filter(Boolean);
        }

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
    }, [feed, suggestedUsers, suggestedCommunities, filterMode, userIdInQuery, isPublicView, profilePostsLayout, smartFeedEnabled, aiSuggestions, aiPattern]);

    if (fullPageComposer) {
        if (isPublicView || !user) {
            return null;
        }
        return (
            <>
                {postUploadProgress && (
                    <div
                        className={`post-upload-progress-instagram${postUploadProgress.percent >= 100 ? ' post-upload-progress-instagram--done' : ''}`}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.min(100, Math.round(postUploadProgress.percent || 0))}
                        aria-label="Envoi de la publication"
                        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999 }}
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
                    <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status"
                        style={{ position: 'fixed', top: 48, left: 0, right: 0, zIndex: 9998 }}>
                        {feedNotice.message}
                    </div>
                )}
                <CreatePostComposer
                    user={user}
                    groupId={groupId}
                    isPublishing={albumPublishing || publishInFlightRef.current}
                    onPublishPost={({ files, caption, location, doc }) => {
                        handleCreatePostDirect({
                            files: files || [],
                            videoFile: null, // tous les fichiers passent via files[]
                            caption: caption || '',
                            location: location || null,
                            doc: doc || null,
                        });
                    }}
                    onPublishAlbum={({ files, caption, slides: combineSlides }) => {
                        // Format Combiné : { slides: [{files, caption, location, doc}] }
                        if (combineSlides && combineSlides.length > 0) {
                            // Convertir chaque slide combiné au format handlePublishAlbum
                            const albumSlides = combineSlides.map((slide, i) => {
                                if (slide.files && slide.files.length > 0) {
                                    // Garder tous les fichiers dans un seul slide
                                    return {
                                        id: Date.now() + i * 100,
                                        files: slide.files,
                                        preview: URL.createObjectURL(slide.files[0]),
                                        mediaType: slide.files.length > 1 ? 'mixed' : (slide.files[0].type.startsWith('video/') ? 'video' : 'image'),
                                        content: slide.caption || '',
                                    };
                                } else {
                                    // Slide texte pur (Mémo)
                                    return {
                                        id: Date.now() + i * 100,
                                        files: [],
                                        file: null,
                                        preview: null,
                                        mediaType: 'text',
                                        content: slide.caption || '',
                                    };
                                }
                            });
                            handlePublishAlbum(albumSlides, '');
                            return;
                        }
                        // Format classique : { files, caption }
                        if (!files || files.length === 0) return;
                        const slides = files.map((f, i) => ({
                            id: Date.now() + i,
                            file: f,
                            preview: URL.createObjectURL(f),
                            mediaType: f.type.startsWith('video/') ? 'video' : 'image',
                            content: i === 0 ? caption : '',
                        }));
                        handlePublishAlbum(slides, caption);
                    }}
                    onPublishReel={({ file, caption }) => {
                        if (!file) return;
                        handleCreatePostDirect({ files: [], videoFile: file, caption: caption || '', isReel: true });
                    }}
                    onPublishMoment={({ files, caption }) => {
                        if (!files?.length) return;
                        handleCreatePostDirect({ files, caption: caption || '', isMoment: true });
                        // Rafraîchir la StoriesBar après publication
                        setTimeout(() => setStoriesRefreshKey(k => k + 1), 3500);
                    }}
                />
            </>
        );
    }

    return (
        <div className="social-feed-container">
            {feedNotice && (
                <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status">
                    {feedNotice.message}
                </div>
            )}
            {/* ── BARRE DE MOMENTS (stories) — visible sur le feed global uniquement ── */}
            {!userIdInQuery && !groupId && !isPublicView && (
                <StoriesBar key={storiesRefreshKey} user={user} />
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
                            <p className="profile-bio-lite">Passionné par les connexions professionnelles et le networking sur Brainet.</p>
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
                        <h3>{profileGridActive ? 'Aucune publication' : 'FIL SILENCIEUX'}</h3>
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
                            <div className="profile-feed-highlight" id={`post-${highlightPost.id}`} onClick={clearPostQueryParam}>
                                <div onClick={e => e.stopPropagation()}>
                                <div className="profile-feed-highlight-bar">
                                    <button type="button" className="profile-feed-highlight-close" onClick={clearPostQueryParam}>
                                        ✕ Fermer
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
                                    handleDeleteComment={handleDeleteComment}
                                    handleLikeComment={handleLikeComment}
                                    navigate={navigate}
                                    groupAdminId={groupAdminId}
                                    handleTogglePin={handleTogglePin}
                                    handleToggleBookmark={handleToggleBookmark}
                                    userJoinedGroups={groups}
                                    handleJoinPublic={handleJoinPublic}
                                groupChatMode={!!groupId}
                                    isPublicView={isPublicView}
                                    onActionClick={onActionClick}
                                    onViewIncrement={(postId) => {
                                        setFeed(prev => prev.map(p => p.id === postId ? { ...p, views_count: (p.views_count || 0) + 1 } : p));
                                    }}
                                    showFeedNotice={showFeedNotice}
                                />
                                </div>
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
                                handleDeleteComment={handleDeleteComment}
                                handleLikeComment={handleLikeComment}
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

                {/* INFINITE SCROLL LOADER */}
                {hasMore && initialPosts === null && (
                    <div ref={loaderRef} className="feed-infinite-loader">
                        {loadingMore && <div className="spinner-ios-pro" />}
                    </div>
                )}
                {!hasMore && initialPosts === null && feed.length > 0 && (
                    <div className="feed-end-indicator">
                        Vous avez tout vu 👋
                    </div>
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

export { SocialPostCard };
export default SocialFeed;


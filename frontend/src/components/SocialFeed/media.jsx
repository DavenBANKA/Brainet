// Composants d'affichage média du feed — extraits de SocialFeed.js.
// PostFeedVideo, PostImageFrame, PostImageCarousel, MediaDisplay.
import React, { useState, useEffect, useRef } from 'react';
import {
  VolumeX,
  Volume2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Copy,
} from 'lucide-react';
import RichTextDisplay from '../RichTextDisplay';
import { getAvatarUrl } from '../../utils/imageUtils';
import { clampIgAspect } from './postUtils';

/** Vidéo fil — autoplay muet, tap play/pause, mute IG-style */
export const PostFeedVideo = ({ src, className = '' }) => {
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

/**
 * Cadre image feed — architecture Instagram :
 * largeur 100% → hauteur dérivée du ratio clampé → object-fit: cover
 */
export const PostImageFrame = ({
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
export const PostImageCarousel = ({ items }) => {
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
export const MediaDisplay = React.memo(({ mediaUrl, mediaType, alt = '', filename = null, location = null, postId = null, onAlbumClick = null }) => {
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

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Play, Pause } from 'lucide-react';
import { getMediaUrl } from '../utils/imageUtils';
import './AudioPlayer.css';

/** Les vocaux WebM (Opus) : <video playsInline> est plus fiable que <audio> sur certains navigateurs. */
function useWebmPlayback(resolvedSrc) {
    return useMemo(() => {
        if (!resolvedSrc) return false;
        return /\.webm($|\?|#)/i.test(resolvedSrc);
    }, [resolvedSrc]);
}

const AudioPlayer = ({ src, isSent }) => {
    const resolvedSrc = getMediaUrl(src);
    const useVideo = useWebmPlayback(resolvedSrc);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [loadError, setLoadError] = useState(false);
    const mediaRef = useRef(null);
    const progressRef = useRef(null);
    const blobUrlRef = useRef(null);
    const fallbackTriedRef = useRef(false);

    useEffect(() => {
        const media = mediaRef.current;
        if (!media || !resolvedSrc) return undefined;

        fallbackTriedRef.current = false;
        setLoadError(false);
        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
        }

        const clearBlob = () => {
            if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current);
                blobUrlRef.current = null;
            }
        };

        const applySrc = (url) => {
            media.src = url;
            media.muted = false;
            if ('volume' in media) media.volume = 1;
            media.load();
        };

        const tryFetchBlobFallback = () => {
            if (fallbackTriedRef.current) return;
            if (!/^https?:\/\//i.test(resolvedSrc)) {
                setLoadError(true);
                return;
            }
            fallbackTriedRef.current = true;

            fetch(resolvedSrc, { mode: 'cors', credentials: 'omit', cache: 'default' })
                .then((res) => {
                    if (!res.ok) throw new Error('fetch');
                    return res.blob();
                })
                .then((blob) => {
                    const mime = blob.type && blob.type !== 'application/octet-stream' ? blob.type : 'audio/webm';
                    const typed = new Blob([blob], { type: mime });
                    const url = URL.createObjectURL(typed);
                    clearBlob();
                    blobUrlRef.current = url;
                    applySrc(url);
                })
                .catch(() => {
                    setLoadError(true);
                });
        };

        const handleLoadedMetadata = () => {
            const d = media.duration;
            if (Number.isFinite(d) && d > 0 && d < 1e12 && d !== Infinity) {
                setDuration(d);
            } else {
                setDuration(0);
            }
        };

        const handleTimeUpdate = () => {
            setCurrentTime(media.currentTime);
        };

        const handleEnded = () => {
            setIsPlaying(false);
            setCurrentTime(0);
        };

        const handleError = () => {
            const err = media.error;
            if (process.env.NODE_ENV === 'development' && err) {
                console.warn('AudioPlayer:', resolvedSrc, 'code', err.code);
            }
            if (!err) return;
            if ((err.code === 3 || err.code === 4) && !fallbackTriedRef.current) {
                tryFetchBlobFallback();
                return;
            }
            setLoadError(true);
        };

        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);

        media.addEventListener('loadedmetadata', handleLoadedMetadata);
        media.addEventListener('timeupdate', handleTimeUpdate);
        media.addEventListener('ended', handleEnded);
        media.addEventListener('error', handleError);
        media.addEventListener('play', handlePlay);
        media.addEventListener('pause', handlePause);

        applySrc(resolvedSrc);

        return () => {
            media.removeEventListener('loadedmetadata', handleLoadedMetadata);
            media.removeEventListener('timeupdate', handleTimeUpdate);
            media.removeEventListener('ended', handleEnded);
            media.removeEventListener('error', handleError);
            media.removeEventListener('play', handlePlay);
            media.removeEventListener('pause', handlePause);
            clearBlob();
        };
    }, [resolvedSrc]);

    const togglePlay = () => {
        const media = mediaRef.current;
        if (!media || !resolvedSrc || loadError) return;
        if (media.paused) {
            media.play().catch((err) => console.warn('Lecture:', err));
        } else {
            media.pause();
        }
    };

    const handleProgressClick = (e) => {
        const media = mediaRef.current;
        const progressBar = progressRef.current;
        if (!media || !progressBar || !duration) return;
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percentage = Math.min(1, Math.max(0, clickX / rect.width));
        media.currentTime = percentage * duration;
        setCurrentTime(media.currentTime);
    };

    const formatTime = (time) => {
        if (!Number.isFinite(time) || time < 0) return '0:00';
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const progress = safeDuration > 0 ? (currentTime / safeDuration) * 100 : 0;
    const waveformBars = [3, 7, 4, 8, 5, 9, 6, 8, 4, 7, 5, 8, 6, 9, 5, 7, 4, 8, 6, 7];

    const timeLabel = () => {
        if (loadError) return '—';
        if (safeDuration > 0) return formatTime(isPlaying ? currentTime : safeDuration);
        return formatTime(currentTime);
    };

    if (!resolvedSrc) {
        return (
            <div className={`audio-player-whatsapp ${isSent ? 'sent' : 'received'}`}>
                <span className="audio-unavailable">Audio indisponible</span>
            </div>
        );
    }

    return (
        <div className={`audio-player-whatsapp ${isSent ? 'sent' : 'received'} ${loadError ? 'audio-load-error' : ''}`}>
            {useVideo ? (
                <video
                    ref={mediaRef}
                    className="wa-voice-media-hidden"
                    playsInline
                    preload="metadata"
                />
            ) : (
                <audio ref={mediaRef} className="wa-voice-audio-hidden" preload="metadata" />
            )}

            <button
                type="button"
                className="play-button"
                onClick={togglePlay}
                disabled={loadError}
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
            >
                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            </button>

            <div className="audio-content">
                <div
                    className="waveform-container"
                    ref={progressRef}
                    onClick={handleProgressClick}
                    role="slider"
                    aria-valuenow={Math.round(progress)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                        const m = mediaRef.current;
                        if (!m || !safeDuration) return;
                        if (e.key === 'ArrowRight') {
                            m.currentTime = Math.min(safeDuration, m.currentTime + 5);
                        }
                        if (e.key === 'ArrowLeft') {
                            m.currentTime = Math.max(0, m.currentTime - 5);
                        }
                    }}
                >
                    {waveformBars.map((height, index) => (
                        <div
                            key={index}
                            className={`waveform-bar ${index < (progress / 100) * waveformBars.length ? 'active' : ''} ${isPlaying ? 'playing' : ''}`}
                            style={{ height: `${height * 2}px` }}
                        />
                    ))}
                </div>

                <div className="audio-time">{timeLabel()}</div>
            </div>
        </div>
    );
};

export default AudioPlayer;

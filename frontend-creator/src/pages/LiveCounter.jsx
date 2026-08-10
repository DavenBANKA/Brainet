import './LiveCounter.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveSignupCount } from '../hooks/useLiveSignupCount.js';

const LONG_PRESS_MS = 2000;

/** Max entre deux appuis pour compter comme « double » plein écran (ms). */
const DOUBLE_TAP_MAX_MS = 450;
/** Pause sans appui avant de valider un double seul (ms). */
const IDLE_AFTER_CLICK_MS = 480;

function toggleFullscreen() {
  const root = document.documentElement;
  const active =
    document.fullscreenElement ??
    document.webkitFullscreenElement ??
    document.msFullscreenElement;

  if (!active) {
    const enter =
      root.requestFullscreen?.bind(root) ??
      root.webkitRequestFullscreen?.bind(root) ??
      root.msRequestFullscreen?.bind(root);
    enter?.()?.catch(() => {});
  } else {
    const exit =
      document.exitFullscreen?.bind(document) ??
      document.webkitExitFullscreen?.bind(document) ??
      document.msExitFullscreen?.bind(document);
    exit?.()?.catch(() => {});
  }
}

/**
 * Compteur public d'inscriptions Brainet, en temps réel (SSE + polling).
 * Route publique — pensé pour un écran de présentation / affichage salle.
 *
 * Interactions :
 *   · Appui long 2 s  → afficher / masquer le compteur
 *   · Double appui    → basculer en plein écran
 */
export default function LiveCounter() {
  const { shown } = useLiveSignupCount();
  const [showCounter, setShowCounter] = useState(false);
  const clicksRef = useRef([]);
  const idleTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressPointerIdRef = useRef(null);
  const suppressClickRef = useRef(false);

  // Cette route s'affiche sur fond noir plein écran : on neutralise le fond
  // clair global du portail le temps que le compteur est monté.
  useEffect(() => {
    const prev = document.body.style.background;
    document.body.style.background = '#000';
    return () => {
      document.body.style.background = prev;
    };
  }, []);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressPointerIdRef.current = null;
  }, []);

  // Nettoyage des timers au démontage (évite les fuites / setState après unmount).
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  const handlePointerDown = useCallback(
    (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      clearLongPress();
      longPressPointerIdRef.current = e.pointerId;

      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        longPressPointerIdRef.current = null;
        suppressClickRef.current = true;
        setShowCounter((v) => !v);
        clicksRef.current = [];
        if (idleTimerRef.current) {
          clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
      }, LONG_PRESS_MS);
    },
    [clearLongPress],
  );

  const endLongPressIfMatching = useCallback(
    (e) => {
      if (longPressPointerIdRef.current !== e.pointerId) return;
      clearLongPress();
    },
    [clearLongPress],
  );

  const handleClick = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    const now = Date.now();
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }

    clicksRef.current.push(now);

    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      const seq = clicksRef.current;
      clicksRef.current = [];
      if (seq.length === 2 && seq[1] - seq[0] <= DOUBLE_TAP_MAX_MS) {
        toggleFullscreen();
      }
    }, IDLE_AFTER_CLICK_MS);
  }, []);

  return (
    <div
      className="following-page"
      onPointerDown={handlePointerDown}
      onPointerUp={endLongPressIfMatching}
      onPointerCancel={clearLongPress}
      onLostPointerCapture={clearLongPress}
      onClick={handleClick}
      title="Appui long 2 s : afficher ou masquer le compteur · Double appui rapide : plein écran"
    >
      <div className="following-page__gloss" aria-hidden />
      <div className="following-page__vignette" aria-hidden />
      <main className="following-page__main">
        {showCounter ? (
          <>
            <div className="following-page__center">
              <p className="following-page__count" aria-live="polite">
                {shown}
              </p>
            </div>
            <footer className="following-page__footer">
              <p className="following-page__taglines">
                Utilisateurs inscrits au total · Apprentissage collaboratif · Réseau social Brainet
              </p>
              <span className="following-page__brand" translate="no">
                Brainet
              </span>
            </footer>
          </>
        ) : (
          <div className="following-page__splash">
            <span className="following-page__brand following-page__brand--splash" translate="no">
              Brainet
            </span>
          </div>
        )}
      </main>
    </div>
  );
}

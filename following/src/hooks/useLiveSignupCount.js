import { useEffect, useRef, useState } from 'react';

/** Filet de sécurité si le SSE est coupé ou indisponible */
const POLL_MS = 1000;
const ANIM_MS = 720;

function apiUrl(path) {
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  return `${base}${path}`;
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * SSE pour mise à jour immédiate à chaque inscription + polling léger en parallèle.
 * Animation fluide quand le nombre change (ex. 47 → 48).
 */
export function useLiveSignupCount() {
  const [rawCount, setRawCount] = useState(null);
  const [display, setDisplay] = useState(null);
  const [error, setError] = useState(null);

  const displayRef = useRef(null);
  const rafRef = useRef(null);
  const initialDone = useRef(false);

  useEffect(() => {
    const applyCount = (n) => {
      if (typeof n === 'number') {
        setRawCount(n);
        setError(null);
      }
    };

    const fetchOnce = async () => {
      try {
        const res = await fetch(apiUrl('/api/public/signups-count'), { cache: 'no-store' });
        if (!res.ok) throw new Error('network');
        const data = await res.json();
        applyCount(data.count);
      } catch {
        setError('—');
      }
    };

    fetchOnce();

    const pollId = setInterval(fetchOnce, POLL_MS);

    let es;
    try {
      es = new EventSource(apiUrl('/api/public/signups-stream'));
      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (typeof data.count === 'number') applyCount(data.count);
        } catch {
          /* ignore */
        }
      };
    } catch {
      /* SSE indisponible : le polling suffit */
    }

    return () => {
      clearInterval(pollId);
      try {
        es?.close();
      } catch {
        /* ignore */
      }
    };
  }, []);

  useEffect(() => {
    if (rawCount === null) return;

    if (!initialDone.current) {
      initialDone.current = true;
      displayRef.current = rawCount;
      setDisplay(rawCount);
      return;
    }

    if (rawCount === displayRef.current) return;

    cancelAnimationFrame(rafRef.current);
    const start = displayRef.current;
    const end = rawCount;
    const t0 = performance.now();

    const step = (now) => {
      const elapsed = Math.min(1, (now - t0) / ANIM_MS);
      const v = Math.round(start + (end - start) * easeOutCubic(elapsed));
      displayRef.current = v;
      setDisplay(v);
      if (elapsed < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        displayRef.current = end;
        setDisplay(end);
      }
    };
    rafRef.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafRef.current);
  }, [rawCount]);

  const shown = error ?? (display !== null ? String(display) : '…');
  return { shown };
}

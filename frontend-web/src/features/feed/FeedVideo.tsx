/**
 * Vidéo du fil : démarre en sourdine quand elle est visible (≥ 60 %), se met en pause hors de l’écran.
 * Le membre garde la main : s’il met en pause, elle ne redémarre pas toute seule ; il peut activer le son.
 * Une seule vidéo du fil joue à la fois.
 */
import { useEffect, useRef } from 'react'

let current: HTMLVideoElement | null = null

export function FeedVideo({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const userPaused = useRef(false)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.6) {
          if (!userPaused.current) {
            if (current && current !== v) current.pause()
            current = v
            v.play().catch(() => undefined)
          }
        } else if (!v.paused) {
          v.dataset.auto = '1'
          v.pause()
        }
      },
      { threshold: [0, 0.6, 1] },
    )
    io.observe(v)
    return () => { io.disconnect(); if (current === v) current = null }
  }, [])
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      controls
      preload="metadata"
      onPlay={(e) => {
        userPaused.current = false
        if (current && current !== e.currentTarget) current.pause()
        current = e.currentTarget
      }}
      onPause={(e) => {
        const v = e.currentTarget
        // Pause automatique (sortie d’écran, autre vidéo) ≠ pause choisie par le membre.
        if (v.dataset.auto === '1' || current !== v) { v.dataset.auto = ''; return }
        userPaused.current = true
      }}
      style={{ width: '100%', display: 'block', background: '#000', maxHeight: '80vh' }}
    />
  )
}

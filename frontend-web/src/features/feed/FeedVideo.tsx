/**
 * Vidéo du fil : démarre en sourdine quand elle est visible (≥ 60 %), se met en pause hors de l’écran.
 * Le membre garde la main : s’il met en pause, elle ne redémarre pas toute seule ; il peut activer le son.
 * Une seule vidéo du fil joue à la fois.
 */
import { Maximize2 } from 'lucide-react'
import { useEffect, useRef } from 'react'

let current: HTMLVideoElement | null = null

export function FeedVideo({ src, poster, onExpand }: { src: string; poster?: string; onExpand?: () => void }) {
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
    <div className="bn-feedvideo">
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      controls
      // Pas de téléchargement ni de plein écran natif : « Agrandir » ouvre la publication avec ses commentaires.
      controlsList="nodownload nofullscreen noremoteplayback"
      disablePictureInPicture
      onContextMenu={(e) => e.preventDefault()}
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
    {onExpand ? (
      <button type="button" className="bn-feedvideo__expand" aria-label="Agrandir : ouvrir la publication et ses commentaires" title="Agrandir" onClick={() => { ref.current?.pause(); onExpand() }}>
        <Maximize2 size={18} />
      </button>
    ) : null}
    </div>
  )
}

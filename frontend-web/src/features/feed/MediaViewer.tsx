import { BadgeCheck, ChevronLeft, ChevronRight, Ellipsis, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Person } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import { VideoControls } from './FeedParts'
import './viewer.css'

type MediaViewerProps = {
  author: Person
  meta: string
  media: { src: string; alt: string; caption: string; position: string }
  onClose: () => void
  /** W-016 : vidéo en chargement, en erreur ou indisponible. */
  state?: string
}

/**
 * W-016 — Visionneuse photo et vidéo.
 * Entièrement noire, y compris en thème clair (annotation Figma). Échap ferme, ← / → parcourent,
 * zoom + / − avec restauration à 100 %.
 */
export function MediaViewer({ author, meta, media, onClose, state }: MediaViewerProps) {
  const video = state === 'chargement' || state === 'erreur' || state === 'indisponible' ? state : undefined
  const [zoom, setZoom] = useState(100)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div ref={ref} className="bn-viewer" role="dialog" aria-modal="true" aria-label={`Photo de ${author.name}`} tabIndex={-1}>
      <header className="bn-viewer__header">
        <div className="bn-viewer__author">
          <Avatar person={author} size={42} />
          <div className="bn-post__identity">
            <div className="bn-post__name">
              <span>{author.name}</span>
              {author.verified ? (
                <span className="bn-post__badge">
                  <Icon icon={BadgeCheck} size={17} />
                </span>
              ) : null}
            </div>
            <p className="bn-viewer__muted bn-viewer__meta">{meta}</p>
          </div>
          <IconButton icon={Ellipsis} label="Menu de la publication" />
        </div>
        <span className="bn-viewer__logo" aria-hidden="true" />
        <p className="bn-viewer__muted bn-viewer__position">{video ? 'Vidéo · Cape Coast' : media.position}</p>
        <IconButton className="bn-viewer__close" icon={X} label="Fermer" onClick={onClose} />
      </header>

      <div className="bn-viewer__stage">
        {video ? (
          <div className={'bn-viewer__state is-' + video} role="status">
            <p className="bn-viewer__state-title">
              {video === 'chargement' ? 'Chargement de la vidéo…' : video === 'erreur' ? 'La vidéo n’a pas pu être lue' : 'Cette vidéo n’est plus disponible'}
            </p>
            {video === 'chargement' ? <span className="bn-spinner bn-spinner--36" aria-hidden="true" /> : null}
            {video === 'erreur' ? (
              <button type="button" className="bn-viewer__retry" onClick={() => window.location.reload()}>
                Réessayer
              </button>
            ) : null}
            {video === 'indisponible' ? <p className="bn-viewer__state-hint">Fermer pour revenir à la publication</p> : null}
          </div>
        ) : (
          <img src={media.src} alt={media.alt} style={{ transform: `scale(${zoom / 100})` }} />
        )}
        <IconButton className="bn-viewer__prev" icon={ChevronLeft} label="Média précédent" />
        <IconButton className="bn-viewer__next" icon={ChevronRight} label="Média suivant" />
      </div>

      {video ? (
        <VideoControls className="bn-viewer__video" elapsed={1} time="00:00 / 01:24" paused={false} />
      ) : (
      <footer className="bn-viewer__footer">
        <p className="bn-viewer__muted bn-viewer__caption">{media.caption}</p>
        <div className="bn-viewer__zoom">
          <IconButton icon={ZoomOut} label="Réduire" onClick={() => setZoom((z) => Math.max(100, z - 25))} />
          <button type="button" className="bn-viewer__zoom-value" onClick={() => setZoom(100)} aria-label="Restaurer à 100 %">
            {zoom} %
          </button>
          <IconButton icon={ZoomIn} label="Agrandir" onClick={() => setZoom((z) => Math.min(300, z + 25))} />
        </div>
      </footer>
      )}
    </div>
  )
}


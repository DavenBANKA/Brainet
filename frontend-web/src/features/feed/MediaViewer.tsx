import { BadgeCheck, ChevronLeft, ChevronRight, Ellipsis, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Person } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import './viewer.css'

type MediaViewerProps = {
  author: Person
  meta: string
  media: { src: string; alt: string; caption: string; position: string }
  onClose: () => void
}

/**
 * W-016 — Visionneuse photo et vidéo.
 * Entièrement noire, y compris en thème clair (annotation Figma). Échap ferme, ← / → parcourent,
 * zoom + / − avec restauration à 100 %.
 */
export function MediaViewer({ author, meta, media, onClose }: MediaViewerProps) {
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
        <p className="bn-viewer__muted bn-viewer__position">{media.position}</p>
        <IconButton className="bn-viewer__close" icon={X} label="Fermer" onClick={onClose} />
      </header>

      <div className="bn-viewer__stage">
        <img src={media.src} alt={media.alt} style={{ transform: `scale(${zoom / 100})` }} />
        <IconButton className="bn-viewer__prev" icon={ChevronLeft} label="Média précédent" />
        <IconButton className="bn-viewer__next" icon={ChevronRight} label="Média suivant" />
      </div>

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
    </div>
  )
}


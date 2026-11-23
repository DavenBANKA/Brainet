import { BadgeCheck, ChevronLeft, ChevronRight, Ellipsis, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Person } from '../../data/people'
import { feedPosts } from '../../data/feed'
import { appUrl, copyText, toast, useFlag } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { Bookmark, Download, Link as LinkIcon } from 'lucide-react'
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
  const [menu, setMenu] = useState(false)
  const [, , setSaved] = useFlag(`favori:${feedPosts[0].id}`)
  /** Galerie : le média ouvert puis les autres photos du fil. */
  const gallery = [media, ...feedPosts.filter((p) => p.media && p.media.src !== media.src).map((p) => ({ src: p.media!.src, alt: p.media!.alt, caption: p.caption, position: '' }))]
  const [index, setIndex] = useState(0)
  const shown = gallery[index]
  const go = (d: number) => {
    setZoom(100)
    setIndex((i) => (i + d + gallery.length) % gallery.length)
  }

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') document.querySelector<HTMLButtonElement>('.bn-viewer__next')?.click()
      if (e.key === 'ArrowLeft') document.querySelector<HTMLButtonElement>('.bn-viewer__prev')?.click()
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
          <IconButton icon={Ellipsis} label="Menu de la publication" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} />
          {menu ? (
            <Menu
              compact
              label="Menu du média"
              className="bn-viewer__menu"
              onClose={() => setMenu(false)}
              entries={[
                { label: 'Ajouter aux favoris', icon: Bookmark, onSelect: () => (setMenu(false), setSaved(true), toast('Ajouté aux favoris')) },
                { label: 'Copier le lien', icon: LinkIcon, onSelect: () => (setMenu(false), void copyText(appUrl(`/publication/${feedPosts[0].id}`))) },
                {
                  label: 'Télécharger',
                  icon: Download,
                  onSelect: () => {
                    setMenu(false)
                    const a = document.createElement('a')
                    a.href = shown.src
                    a.download = shown.src.split('/').pop() ?? 'photo'
                    a.click()
                  },
                },
              ]}
            />
          ) : null}
        </div>
        <span className="bn-viewer__logo" aria-hidden="true" />
        <p className="bn-viewer__muted bn-viewer__position">{video ? 'Vidéo · Cape Coast' : index > 0 ? `${index + 1} / ${gallery.length}` : media.position}</p>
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
          <img src={shown.src} alt={shown.alt} style={{ transform: `scale(${zoom / 100})` }} />
        )}
        <IconButton className="bn-viewer__prev" icon={ChevronLeft} label="Média précédent" onClick={() => go(-1)} />
        <IconButton className="bn-viewer__next" icon={ChevronRight} label="Média suivant" onClick={() => go(1)} />
      </div>

      {video ? (
        <VideoControls className="bn-viewer__video" elapsed={1} time="00:00 / 01:24" paused={false} />
      ) : (
      <footer className="bn-viewer__footer">
        <p className="bn-viewer__muted bn-viewer__caption">{shown.caption}</p>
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


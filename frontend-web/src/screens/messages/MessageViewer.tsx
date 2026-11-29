import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { viewerStates } from '../../features/messages/messageStates'
import '../../features/messages/messages.css'

const media = [
  { src: '/media/messages/chemin-cotier.webp', alt: 'Une personne sur un chemin côtier bordé de palmiers.' },
  { src: '/media/messages/accra-photo.webp', alt: 'Vue d’une ville côtière, d’une plage et de la mer.' },
  { src: '/media/messages/chemin-cotier.webp', alt: 'Chemin côtier au lever du jour.' },
]

/** W-043 — Visionneuse des médias d’une conversation : plein écran noir, zoom, déplacement, téléchargement. */
export function MessageViewer({ state }: { state?: string }) {
  const vs = state ? viewerStates[state] : undefined
  const navigate = useNavigate()
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(100)
  const [pan, setPan] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const close = useCallback(() => navigate('/messages/conversations/amam'), [navigate])
  const prev = () => setI((x) => (x + media.length - 1) % media.length)
  const next = () => setI((x) => (x + 1) % media.length)

  useEffect(() => {
    root.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') setI((x) => (x + media.length - 1) % media.length)
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % media.length)
      if (e.key === '+') setZoom((z) => Math.min(300, z + 25))
      if (e.key === '-') setZoom((z) => Math.max(50, z - 25))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const m = media[i]
  return (
    <div ref={root} className="bn-msg-viewer" role="dialog" aria-modal="true" aria-label="Visionneuse de médias" tabIndex={-1}>
      <button type="button" className="bn-msg-viewer__ctl bn-msg-viewer__close" onClick={close}>
        Fermer
      </button>
      <p className="bn-msg-viewer__meta">Ama Mensah · 5 octobre 2026, 14:23</p>
      <p className="bn-msg-viewer__pos" aria-live="polite">
        {i + 1} / {media.length}
      </p>
      {vs ? (
        <>
          <p className="bn-msg-viewer__state" role="status">
            {vs.title}
          </p>
          {vs.progress ? (
            <span className="bn-msg-progress bn-msg-viewer__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={42}>
              <span style={{ width: 202 }} />
            </span>
          ) : null}
          <button type="button" className="bn-msg-viewer__ctl bn-msg-viewer__back" onClick={vs.retry ? () => window.location.reload() : close}>
            {vs.retry ? 'Réessayer' : 'Retour à la conversation'}
          </button>
        </>
      ) : (
      <>
      <div className={'bn-msg-viewer__stage' + (pan ? ' is-pan' : '')}>
        <img src={m.src} alt={m.alt} style={{ transform: `scale(${zoom / 100})` }} />
      </div>
      <button type="button" className="bn-msg-viewer__ctl bn-msg-viewer__prev" onClick={prev}>
        Précédent
      </button>
      <button type="button" className="bn-msg-viewer__ctl bn-msg-viewer__next" onClick={next}>
        Suivant
      </button>
      <div className="bn-msg-viewer__tools">
        <button type="button" className="bn-msg-viewer__ctl" onClick={() => setZoom((z) => Math.max(50, z - 25))}>
          − Zoom
        </button>
        <span className="bn-msg-viewer__ctl" aria-live="polite">
          {zoom} %
        </span>
        <button type="button" className="bn-msg-viewer__ctl" onClick={() => setZoom((z) => Math.min(300, z + 25))}>
          + Zoom
        </button>
        <button type="button" className="bn-msg-viewer__ctl" aria-pressed={pan} onClick={() => setPan((p) => !p)}>
          Déplacer
        </button>
      </div>
      <a className="bn-msg-viewer__ctl bn-msg-viewer__download" href={m.src} download="accra-photo.jpg">
        Télécharger
      </a>
      </>
      )}
    </div>
  )
}

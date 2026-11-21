import { BadgeCheck, ChevronLeft, ChevronRight, Ellipsis, Heart, Send, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { people } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import { useFeedState } from './feedState'
import './moments.css'

/** W-025 — Lecteur de Moments : toujours noir, progression par segments, Moments voisins floutés. */
export function MomentsViewer({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const progress = [100, 35, 0, 0]
  const st = useFeedState()
  const blank = st === 'photo-chargement' || st === 'photo-indisponible' || st === 'photo-erreur'
  const replyFailed = st === 'photo-echec-reponse'
  return (
    <div ref={ref} className="bn-moments-viewer" role="dialog" aria-modal="true" aria-label="Moment de Ama Mensah" tabIndex={-1}>
      <span className="bn-moments-viewer__logo" aria-hidden="true" />
      <IconButton className="bn-moments-viewer__close" icon={X} label="Fermer le lecteur" onClick={onClose} />

      <button type="button" className="bn-moments-viewer__side is-prev" aria-label="Moment précédent de Léa Martin">
        <img src="/media/photos/moment-prev-lea.png" alt="" />
      </button>
      <IconButton className="bn-moments-viewer__nav is-prev" icon={ChevronLeft} label="Moment précédent" />

      <article className={'bn-moment-card' + (replyFailed ? ' is-reply-failed' : '')}>
        {blank ? (
          <div className="bn-moment-card__state" role={st === 'photo-erreur' ? 'alert' : 'status'}>
            <p className="bn-moment-card__state-title">
              {st === 'photo-chargement' ? 'Chargement du Moment…' : st === 'photo-indisponible' ? 'Moment indisponible' : 'Impossible de charger ce Moment'}
            </p>
            {st === 'photo-chargement' ? (
              <svg className="bn-moment-card__loader" width={28} height={28} viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M14 1V14H27A13 13 0 1 1 14 1Z" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
              </svg>
            ) : (
              <button type="button" className="bn-moment-card__state-action" onClick={() => (st === 'photo-erreur' ? window.location.reload() : undefined)}>
                {st === 'photo-indisponible' ? 'Passer au Moment suivant' : 'Réessayer'}
              </button>
            )}
          </div>
        ) : (
          <img className="bn-moment-card__photo" src="/media/photos/moment-ama.png" alt="Architecture et océan — Moment photo" />
        )}
        <header className="bn-moment-card__header">
          <div className="bn-moment-card__progress" aria-label="Moment 2 sur 4">
            {progress.map((p, i) => (
              <span key={i}>
                <span style={{ width: `${p}%` }} />
              </span>
            ))}
          </div>
          <div className="bn-moment-card__author">
            <Avatar person={people.ama} size={32} />
            <div className="bn-moment-card__id">
              <span className="bn-moment-card__name">
                Ama Mensah
                <Icon icon={BadgeCheck} size={17} />
              </span>
              <span className="bn-moment-card__meta">@pseudo · il y a 12 min</span>
            </div>
            <IconButton icon={Ellipsis} label="Menu du Moment" />
          </div>
        </header>
        {replyFailed ? <span className="bn-moment-card__paused" aria-label="En pause">Ⅱ</span> : null}
        {blank ? null : replyFailed ? (
          <footer className="bn-moment-card__footer bn-moment-card__footer--failed">
            <p className="bn-moment-card__reply-label">Réponse au Moment de @pseudo</p>
            <textarea className="bn-moment-card__reply is-draft" defaultValue="Cette lumière est magnifique !" aria-label="Répondre au Moment" />
            <button type="button" className="bn-moment-card__retry">Réessayer</button>
            <p className="bn-moment-card__reply-error" role="alert">
              Échec de l’envoi. Votre brouillon est conservé.
            </p>
          </footer>
        ) : (
          <footer className="bn-moment-card__footer">
            <input className="bn-moment-card__reply" placeholder="Répondre à @pseudo…" aria-label="Répondre au Moment" />
            <IconButton icon={Heart} label="Réagir" />
            <IconButton icon={Send} label="Partager" />
          </footer>
        )}
      </article>

      <IconButton className="bn-moments-viewer__nav is-next" icon={ChevronRight} label="Moment suivant" />
      <button type="button" className="bn-moments-viewer__side is-next" aria-label="Moment suivant de Malik Diallo">
        <img src="/media/photos/moment-next-malik.png" alt="" />
      </button>
    </div>
  )
}

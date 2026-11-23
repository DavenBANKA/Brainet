import { BadgeCheck, ChevronLeft, ChevronRight, Ellipsis, Heart, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { EyeOff, Flag, Link as LinkIcon } from 'lucide-react'
import { appUrl, copyText, toast, useFlag } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { people, type Person } from '../../data/people'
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') document.querySelector<HTMLButtonElement>('.bn-moments-viewer__nav.is-next')?.click()
      if (e.key === 'ArrowLeft') document.querySelector<HTMLButtonElement>('.bn-moments-viewer__nav.is-prev')?.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const slides: { person: Person; src: string; side: string }[] = [
    { person: people.lea, src: '/media/photos/moment-prev-lea.webp', side: '/media/photos/moment-prev-lea.webp' },
    { person: people.ama, src: '/media/photos/moment-ama.webp', side: '/media/photos/moment-ama.webp' },
    { person: people.malik, src: '/media/photos/moment-next-malik.webp', side: '/media/photos/moment-next-malik.webp' },
  ]
  const [index, setIndex] = useState(1)
  const slide = slides[index]
  const prev = slides[index - 1]
  const next = slides[index + 1]
  const go = (d: number) => {
    const i = index + d
    if (i < 0 || i >= slides.length) onClose()
    else setIndex(i)
  }
  const progress = [100, index === 0 ? 0 : index === 1 ? 35 : 100, index === 2 ? 35 : 0, 0]
  const [liked, toggleLike] = useFlag(`moment-aime:${slide.person.id}`)
  const [menu, setMenu] = useState(false)
  const [reply, setReply] = useState('')
  const sendReply = () => {
    if (!reply.trim()) return
    setReply('')
    toast(`Réponse envoyée à ${slide.person.firstName}`)
  }
  const st = useFeedState()
  const blank = st === 'photo-chargement' || st === 'photo-indisponible' || st === 'photo-erreur'
  const replyFailed = st === 'photo-echec-reponse'
  return (
    <div ref={ref} className="bn-moments-viewer" role="dialog" aria-modal="true" aria-label={`Moment de ${slide.person.name}`} tabIndex={-1}>
      <span className="bn-moments-viewer__logo" aria-hidden="true" />
      <IconButton className="bn-moments-viewer__close" icon={X} label="Fermer le lecteur" onClick={onClose} />

      {prev ? (
        <button type="button" className="bn-moments-viewer__side is-prev" aria-label={`Moment précédent de ${prev.person.name}`} onClick={() => go(-1)}>
          <img src={prev.side} alt="" />
        </button>
      ) : null}
      <IconButton className="bn-moments-viewer__nav is-prev" icon={ChevronLeft} label="Moment précédent" onClick={() => go(-1)} />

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
              <button type="button" className="bn-moment-card__state-action" onClick={() => (st === 'photo-erreur' ? window.location.reload() : go(1))}>
                {st === 'photo-indisponible' ? 'Passer au Moment suivant' : 'Réessayer'}
              </button>
            )}
          </div>
        ) : (
          <img className="bn-moment-card__photo" src={slide.src} alt={`Moment photo de ${slide.person.name}`} />
        )}
        <header className="bn-moment-card__header">
          <div className="bn-moment-card__progress" aria-label={`Moment ${index + 1} sur ${slides.length}`}>
            {progress.map((p, i) => (
              <span key={i}>
                <span style={{ width: `${p}%` }} />
              </span>
            ))}
          </div>
          <div className="bn-moment-card__author">
            <Avatar person={slide.person} size={32} />
            <div className="bn-moment-card__id">
              <span className="bn-moment-card__name">
                {slide.person.name}
                {index === 1 || slide.person.verified ? <Icon icon={BadgeCheck} size={17} /> : null}
              </span>
              <span className="bn-moment-card__meta">{index === 1 ? '@pseudo' : `@${slide.person.handle}`} · il y a 12 min</span>
            </div>
            <IconButton icon={Ellipsis} label="Menu du Moment" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} />
            {menu ? (
              <Menu
                compact
                label="Menu du Moment"
                className="bn-moment-card__menu"
                onClose={() => setMenu(false)}
                entries={[
                  { label: 'Copier le lien', icon: LinkIcon, onSelect: () => (setMenu(false), void copyText(appUrl(`/home?moment=${slide.person.handle}`))) },
                  { label: `Masquer les Moments de ${slide.person.firstName}`, icon: EyeOff, onSelect: () => (setMenu(false), toast('Moments masqués'), go(1)) },
                  { label: 'Signaler', icon: Flag, danger: true, onSelect: () => (setMenu(false), toast('Moment signalé. Merci.')) },
                ]}
              />
            ) : null}
          </div>
        </header>
        {replyFailed ? <span className="bn-moment-card__paused" aria-label="En pause">Ⅱ</span> : null}
        {blank ? null : replyFailed ? (
          <footer className="bn-moment-card__footer bn-moment-card__footer--failed">
            <p className="bn-moment-card__reply-label">Réponse au Moment de @pseudo</p>
            <textarea className="bn-moment-card__reply is-draft" defaultValue="Cette lumière est magnifique !" aria-label="Répondre au Moment" />
            <button type="button" className="bn-moment-card__retry" onClick={() => toast('Réponse envoyée')}>Réessayer</button>
            <p className="bn-moment-card__reply-error" role="alert">
              Échec de l’envoi. Votre brouillon est conservé.
            </p>
          </footer>
        ) : (
          <footer className="bn-moment-card__footer">
            <input
              className="bn-moment-card__reply"
              placeholder={index === 1 ? 'Répondre à @pseudo…' : `Répondre à @${slide.person.handle}…`}
              aria-label="Répondre au Moment"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendReply()}
            />
            <IconButton icon={Heart} label={liked ? 'Retirer la réaction' : 'Réagir'} aria-pressed={liked} className={liked ? 'is-liked' : undefined} onClick={toggleLike} />
            <IconButton icon={Send} label={reply.trim() ? 'Envoyer la réponse' : 'Partager'} onClick={() => (reply.trim() ? sendReply() : void copyText(appUrl(`/home?moment=${slide.person.handle}`)))} />
          </footer>
        )}
      </article>

      <IconButton className="bn-moments-viewer__nav is-next" icon={ChevronRight} label="Moment suivant" onClick={() => go(1)} />
      {next ? (
        <button type="button" className="bn-moments-viewer__side is-next" aria-label={`Moment suivant de ${next.person.name}`} onClick={() => go(1)}>
          <img src={next.side} alt="" />
        </button>
      ) : null}
    </div>
  )
}

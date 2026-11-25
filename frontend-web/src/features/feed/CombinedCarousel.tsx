import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { mediaUrl, type FeedPost } from '../../lib/brainet'
import { parseCombined } from '../../lib/combined'

/** Combiné dans le fil : couverture puis chaque partie, à faire défiler à gauche / à droite. */
export function CombinedCarousel({ post }: { post: FeedPost }) {
  const data = parseCombined(post)
  const parts = data?.parts || []
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const total = parts.length + 1
  const go = (to: number) => {
    const el = track.current
    if (!el) return
    const i = Math.max(0, Math.min(total - 1, to))
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }
  const link = `/combine/lecture?id=${post.id}`
  return (
    <div className="bn-cc">
      <div
        ref={track}
        className="bn-cc__track"
        onScroll={(e) => { const el = e.currentTarget; setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))) }}
        aria-roledescription="carrousel"
        aria-label={`Combiné ${data?.title || ''}`}
      >
        <Link to={link} className="bn-cc__slide bn-post-combined" aria-label={`Lire le Combiné ${data?.title || ''}`}>
          {post.media ? <img src={post.media.src} alt="" loading="lazy" /> : null}
          <span className="bn-post-combined__text">
            <p className="bn-post-combined__kicker">COMBINÉ · {parts.length} PARTIES</p>
            <p className="bn-post-combined__title">{data?.title || post.text}</p>
            <span className="bn-post-combined__cta">{parts.length ? 'Faites défiler →' : 'Lire le Combiné'}</span>
          </span>
        </Link>
        {parts.map((part, i) => (
          <div key={i} className={`bn-cc__slide bn-cc__part is-${part.kind}`} aria-label={`Partie ${i + 1} sur ${parts.length}`}>
            {part.kind === 'image' && part.url ? <img src={mediaUrl(part.url)} alt={part.text || `Partie ${i + 1}`} loading="lazy" />
              : part.kind === 'video' && part.url ? <video src={mediaUrl(part.url)} controls playsInline preload="metadata" />
                : <p className="bn-cc__text">{part.text}</p>}
            {part.kind !== 'text' && part.text ? <p className="bn-cc__caption">{part.text}</p> : null}
          </div>
        ))}
      </div>
      {total > 1 ? (
        <>
          <span className="bn-cc__count" aria-hidden="true">{index + 1}/{total}</span>
          {index > 0 ? <button type="button" className="bn-cc__nav is-prev" aria-label="Précédent" onClick={() => go(index - 1)}><ChevronLeft size={20} /></button> : null}
          {index < total - 1 ? <button type="button" className="bn-cc__nav is-next" aria-label="Suivant" onClick={() => go(index + 1)}><ChevronRight size={20} /></button> : null}
          <span className="bn-cc__dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i === index ? 'is-on' : ''} />)}</span>
        </>
      ) : null}
      <Link to={link} className="bn-cc__open">Ouvrir le Combiné</Link>
    </div>
  )
}

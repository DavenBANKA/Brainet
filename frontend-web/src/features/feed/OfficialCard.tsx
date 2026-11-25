/** Annonce officielle de Brainet (créée dans la console d'administration), affichée dans le fil comme une publicité. */
import { BadgeCheck, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { mediaUrl } from '../../lib/brainet'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { logoOfficiel } from '../../lib/brandAssets'
import type { Official } from '../../lib/official'
import './official.css'

const seen = new Set<string>()
const isVideo = (u: string) => /\.(mp4|mov|webm|m4v|ogv)(\?|#|$)/i.test(u) || /\/videos?\//i.test(u)

/** Vidéo de l’annonce : lecture automatique en silence quand elle est visible, son au choix. */
function OfficialVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void v.play().catch(() => undefined); else v.pause() }, { threshold: 0.6 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <div className="bn-official__video">
      <video ref={ref} className="bn-official__media" src={src} muted={muted} loop playsInline preload="metadata" controls />
      <button type="button" className="bn-official__mute" aria-label={muted ? 'Activer le son' : 'Couper le son'} title={muted ? 'Activer le son' : 'Couper le son'} onClick={() => setMuted((m) => !m)}>
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
    </div>
  )
}

export function OfficialCard({ ad }: { ad: Official }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || seen.has(ad.id)) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !seen.has(ad.id)) {
        seen.add(ad.id)
        void api(`/social/official/${ad.id}/event`, { method: 'POST', body: JSON.stringify({ type: 'impression' }) }).catch(() => undefined)
        io.disconnect()
      }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [ad.id])
  const click = () => { void api(`/social/official/${ad.id}/event`, { method: 'POST', body: JSON.stringify({ type: 'click' }) }).catch(() => undefined) }
  const external = ad.cta_url && /^https?:/.test(ad.cta_url)
  const cta = ad.cta_label && ad.cta_url ? (
    external
      ? <a className="bn-official__cta" href={ad.cta_url} target="_blank" rel="noopener noreferrer" onClick={click}>{ad.cta_label}</a>
      : <Link className="bn-official__cta" to={ad.cta_url!} onClick={click}>{ad.cta_label}</Link>
  ) : null
  return (
    <article ref={ref} className="bn-official" aria-label={`Annonce officielle : ${ad.title}`}>
      <header className="bn-official__head">
        <span className="bn-official__logo"><img src={logoOfficiel} alt="" /></span>
        <span className="bn-official__id">
          <strong>Brainet <BadgeCheck size={15} aria-label="Compte officiel" /></strong>
          <small>Annonce officielle · Sponsorisé</small>
        </span>
      </header>
      {ad.media_url ? (isVideo(ad.media_url)
        ? <OfficialVideo src={mediaUrl(ad.media_url) || ad.media_url} />
        : <img className="bn-official__media" src={mediaUrl(ad.media_url) || ad.media_url} alt={ad.title} loading="lazy" />) : null}
      <div className="bn-official__body">
        <h3>{ad.title}</h3>
        {ad.body ? <p>{ad.body}</p> : null}
        {cta}
      </div>
    </article>
  )
}

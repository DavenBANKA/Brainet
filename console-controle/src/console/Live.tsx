/** Flux en direct A036–A051. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleAlert, ImageOff, Radio, Users } from 'lucide-react'
import { api, type ApiError } from '../lib/api'
import { hm, initials, longDate, n, time } from '../lib/format'
import { FigmaIcon, LinkButton, Lucide, Spinner } from '../components/ui'
import { FullState, useShell } from './Shell'

type Content = { id: string; author?: { id: string; name: string; avatarUrl?: string | null; handle?: string | null } | null; author_id?: string; media_type?: string; media_url?: string | null; content?: string; created_at: string; likes_count?: number; comments_count?: number }
type LiveEvent = { id: string; event_type: string; target_type?: string | null; metadata?: { media_type?: string } | null; actor_name?: string | null; summary?: string; created_at: string }

const FILTERS = [
  ['all', 'Tous'], ['publications', 'Publications'], ['reels', 'Reels'], ['moments', 'Moments'], ['memos', 'Mémos'],
  ['combined', 'Combinés'], ['communities', 'Communautés'], ['reports', 'Signalements'],
] as const
const EVENT_LABEL: Record<string, string> = { publication: 'Publication', reel: 'Reel', moment: 'Moment', memo: 'Mémo', combined: 'Combiné', community: 'Communauté', report: 'Signalement' }
const KIND_LABEL: Record<string, string> = { image: 'Photo', video: 'Vidéo', text: 'Mémo', pdf: 'Document' }
/** Libellé sous l’événement (maquette : « Photo », « Combiné », « Reel »…). */
const eventLabel = (e: LiveEvent) => {
  const t = (e.metadata?.media_type || e.target_type || '').toLowerCase()
  if (e.event_type === 'publication') return KIND_LABEL[t] || (t === 'photo' ? 'Photo' : t === 'vidéo' ? 'Vidéo' : 'Publication')
  return EVENT_LABEL[e.event_type] || e.event_type
}

export function LivePage() {
  const navigate = useNavigate()
  const { expanded } = useShell()
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [items, setItems] = useState<Content[] | null>(null)
  const [events, setEvents] = useState<LiveEvent[] | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState<string | null>(null)
  const [pending, setPending] = useState<LiveEvent[]>([])
  const [opened, setOpened] = useState<Content | null>(null)
  const [author, setAuthor] = useState<Content['author'] | null>(null)
  const [updatedAt, setUpdatedAt] = useState(new Date())
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const load = useCallback(() => {
    setError(null)
    const q = filter === 'all' ? '' : `&type=${filter}`
    Promise.all([api<{ items: Content[] }>(`/admin/live/contents?limit=20${q}`), api<{ items: LiveEvent[] }>(`/admin/live/events?limit=12${q}`)])
      .then(([c, e]) => { setItems(c.items); setEvents(e.items); setIndex(0); setUpdatedAt(new Date()) })
      .catch(setError)
  }, [filter])
  useEffect(() => { setItems(null); setEvents(null); load() }, [load])

  // Nouvelles activités toutes les 10 s ; en pause elles sont mises de côté (A043/A044).
  useEffect(() => {
    const timer = setInterval(() => {
      api<{ items: LiveEvent[] }>(`/admin/live/events?limit=12${filter === 'all' ? '' : `&type=${filter}`}`).then(({ items: fresh }) => {
        setUpdatedAt(new Date())
        setEvents((current) => {
          const known = new Set((current || []).map((e) => e.id))
          const added = fresh.filter((e) => !known.has(e.id))
          if (!added.length) return current
          if (pausedRef.current) { setPending((p) => [...added.filter((a) => !p.some((x) => x.id === a.id)), ...p]); return current }
          return [...added, ...(current || [])].slice(0, 12)
        })
      }).catch(() => {})
    }, 10_000)
    return () => clearInterval(timer)
  }, [filter])

  function resume() {
    setEvents((current) => [...pending, ...(current || [])].slice(0, 12))
    setPending([])
    setPaused(null)
  }

  const content = items?.[index]
  const prev = items && items.length > 1 ? items[(index - 1 + items.length) % items.length] : null
  const next = items && items.length > 1 ? items[(index + 1) % items.length] : null

  const header = (
    <>
      {!expanded && <h1 className="live__title">Flux en direct</h1>}
      {!expanded && <time className="live__updated">Actualisé à {time(updatedAt)}</time>}
      <div className="live__tools">
        <button type="button" className="round" aria-label={paused ? 'Reprendre le défilement' : 'Mettre le flux en pause'} title={paused ? 'Reprendre' : 'Pause'} onClick={() => (paused ? resume() : setPaused(new Date().toISOString()))}>
          <FigmaIcon name={paused ? 'fl-resume' : 'fl-pause'} size={24} />
        </button>
        <button type="button" className={`round${showFilters ? ' is-selected' : ''}`} aria-label="Filtres" aria-expanded={showFilters} title="Filtres" onClick={() => setShowFilters(!showFilters)}>
          <FigmaIcon name="fl-filters" size={24} />
        </button>
      </div>
      {showFilters && (
        <div className="live__filters" role="tablist" aria-label="Types de contenus">
          {FILTERS.map(([key, label]) => <button key={key} role="tab" aria-selected={filter === key} className={`pill${filter === key ? ' is-selected' : ''}`} onClick={() => setFilter(key)}>{label}</button>)}
        </div>
      )}
    </>
  )

  const eventsColumn = !expanded && (
    <aside className="events" aria-label="Activité en direct" aria-live="polite">
      {paused && <div className="events__pause"><b>Défilement en pause</b><span>{hm(paused)}</span></div>}
      {paused && pending.length > 0 && <button type="button" className="pill events__new" onClick={resume}>{pending.length} nouvelle{pending.length > 1 ? 's' : ''} activité{pending.length > 1 ? 's' : ''}</button>}
      {!events && !error && Array.from({ length: 5 }, (_, i) => <span key={i} className="events__skeleton">—                        —</span>)}
      {events && events.length === 0 && <p className="events__empty">Aucune activité récente</p>}
      {events?.slice(0, paused ? 5 : 6).map((e) => (
        <article key={e.id} className="event">
          <span className="event__who" aria-hidden="true">
            {e.event_type === 'report' ? <FigmaIcon name="fl-report" size={20} /> : e.event_type === 'community' ? <Lucide icon={Users} size={20} /> : initials(e.actor_name || '')}
          </span>
          <div>
            <p className="event__text" style={{ margin: 0 }}>{e.summary || `${e.actor_name || 'Un membre'} a publié un contenu.`}</p>
            <div className="event__meta"><span>{eventLabel(e)}</span><time>{hm(e.created_at)}</time></div>
          </div>
        </article>
      ))}
    </aside>
  )

  if (error && !items) return (
    <div className="page live">
      {header}
      <FullState icon={<Lucide icon={CircleAlert} size={32} />} title="Le flux n’a pas pu être chargé" text="Les contenus publics ne sont pas disponibles pour le moment." actions={<LinkButton onClick={load}>Réessayer</LinkButton>} />
    </div>
  )

  if (author) return (
    <div className="page live">
      <button type="button" className="round opened__back" aria-label="Retour au flux" onClick={() => setAuthor(null)}><FigmaIcon name="fl-back" size={24} /></button>
      <section className="author">
        <div className="author__initial">{author.avatarUrl ? <img src={author.avatarUrl} alt="" width={80} height={80} style={{ borderRadius: '50%' }} /> : initials(author.name).slice(0, 1)}</div>
        <h2>{author.name}</h2>
        <div className="author__stats">
          <div><strong>{n(items?.filter((i) => i.author?.id === author.id).length ?? 0)}</strong><span>Publications récentes</span></div>
        </div>
        <button type="button" className="pill" onClick={() => navigate(`/gestion?onglet=users&id=${author.id}`)}>Ouvrir le profil</button>
      </section>
      {eventsColumn}
    </div>
  )

  return (
    <div className={`page live${showFilters ? ' has-filters' : ''}`}>
      {header}
      {opened && <button type="button" className="round opened__back" aria-label="Retour au flux" onClick={() => setOpened(null)}><FigmaIcon name="fl-back" size={24} /></button>}
      {!items && !error && <><span className="silhouette" style={{ left: 180 }} /><span className="silhouette" style={{ left: 988 }} /><div className="live-loading"><Spinner size={40} /></div></>}
      {items && items.length === 0 && (
        <FullState icon={<Lucide icon={Radio} size={32} />} title="Aucun contenu à afficher" text="Aucun contenu public ne correspond à la sélection actuelle." actions={filter !== 'all' && <button type="button" className="pill" onClick={() => setFilter('all')}>Afficher tous les contenus</button>} />
      )}
      {content && (
        <section className="stage" aria-roledescription="carrousel" aria-label="Contenus publics">
          {!opened && prev && <Side item={prev} where="prev" />}
          {!opened && next && <Side item={next} where="next" />}
          <Card item={content} opened={Boolean(opened)} onAuthor={() => content.author && setAuthor(content.author)} onUnavailable={() => setItems((list) => list && list.filter((x) => x.id !== content.id))} />
          {!opened && (
            <div className="stage__nav">
              {items!.length > 1 && <button type="button" className="round round--prev" aria-label="Contenu précédent" onClick={() => setIndex((i) => (i - 1 + items!.length) % items!.length)}><FigmaIcon name="fl-prev" size={24} /></button>}
              <button type="button" className="pill stage__open" onClick={() => setOpened(content)}>Ouvrir</button>
              {items!.length > 1 && <button type="button" className="round round--next" aria-label="Contenu suivant" onClick={() => setIndex((i) => (i + 1) % items!.length)}><FigmaIcon name="fl-next" size={24} /></button>}
            </div>
          )}
          {opened && content.author && <div className="stage__nav"><button type="button" className="pill" onClick={() => navigate(`/gestion?onglet=users&id=${content.author!.id}`)}>Ouvrir le profil</button></div>}
          {!opened && <p className="stage__count">{index + 1} / {items!.length}</p>}
        </section>
      )}
      {eventsColumn}
    </div>
  )
}

function Side({ item, where }: { item: Content; where: 'prev' | 'next' }) {
  return (
    <>
      <div className={`stage__side stage__side--${where}`} aria-hidden="true">{item.media_url && item.media_type === 'image' && <img src={item.media_url} alt="" />}</div>
      <span className="stage__side-name" style={{ left: where === 'prev' ? 0 : 808 }}>{item.author?.name || 'Membre'}</span>
    </>
  )
}

function Card({ item, opened, onAuthor, onUnavailable }: { item: Content; opened: boolean; onAuthor: () => void; onUnavailable: () => void }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [item.id])
  const kind = item.media_type || 'text'
  const label = KIND_LABEL[kind] || 'Publication'
  const when = opened ? `${label} · ${longDate(item.created_at)} · ${hm(item.created_at)}` : `${label} · ${hm(item.created_at)}`
  if (broken) return (
    <FullState icon={<Lucide icon={ImageOff} size={32} />} title="Contenu indisponible" text="Ce contenu a été supprimé, rendu privé ou n’est plus accessible." actions={<button type="button" className="pill" onClick={onUnavailable}>Passer au contenu suivant</button>} />
  )
  return (
    <article className="card">
      <header className="card__head">
        <span className="card__avatar" aria-hidden="true">{item.author?.avatarUrl ? <img src={item.author.avatarUrl} alt="" /> : initials(item.author?.name || '').slice(0, 2)}</span>
        <button type="button" className="card__who" onClick={onAuthor}>
          <b>{item.author?.name || 'Membre'}{item.author?.handle && <small>@{item.author.handle}</small>}</b>
          <span>{when}</span>
        </button>
      </header>
      {kind === 'image' && item.media_url && <div className="card__media"><img src={item.media_url} alt={item.content || 'Photo publiée'} onError={() => setBroken(true)} /></div>}
      {kind === 'video' && item.media_url && <Video src={item.media_url} onError={() => setBroken(true)} />}
      {kind === 'text' || !item.media_url
        ? <p className="card__memo">{item.content}</p>
        : item.content && <p className="card__text">{item.content}</p>}
    </article>
  )
}

function Video({ src, onError }: { src: string; onError: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [t, setT] = useState({ current: 0, total: 0 })
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  return (
    <>
      <div className="card__media card__media--video">
        <video ref={ref} src={src} muted={muted} playsInline preload="metadata" onError={onError} onTimeUpdate={(e) => setT({ current: e.currentTarget.currentTime, total: e.currentTarget.duration || 0 })} onLoadedMetadata={(e) => setT({ current: 0, total: e.currentTarget.duration || 0 })} onEnded={() => setPlaying(false)} />
      </div>
      <div className="player">
        <div className="player__track" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (ref.current && t.total) ref.current.currentTime = ((e.clientX - r.left) / r.width) * t.total }}>
          <span style={{ width: t.total ? `${(t.current / t.total) * 100}%` : 0 }} />
        </div>
        <div className="player__bar">
          <button type="button" className="round" aria-label={playing ? 'Pause' : 'Lire'} onClick={() => { if (!ref.current) return; if (playing) ref.current.pause(); else ref.current.play().catch(() => {}); setPlaying(!playing) }}><FigmaIcon name={playing ? 'fl-pause' : 'fl-play'} size={24} /></button>
          <span className="player__time">{fmt(t.current)} / {fmt(t.total)}</span>
          <button type="button" className="round" aria-label={muted ? 'Activer le son' : 'Couper le son'} onClick={() => setMuted(!muted)}><FigmaIcon name="fl-volume" size={24} style={{ opacity: muted ? 0.42 : 1 }} /></button>
          <button type="button" className="round" aria-label="Plein écran" onClick={() => ref.current?.requestFullscreen?.()}><FigmaIcon name="fl-fullscreen" size={24} /></button>
        </div>
      </div>
    </>
  )
}

/** Flux en direct A036–A051. */
import { useRealtime } from '../lib/realtime'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleAlert, Users } from 'lucide-react'
import { api, type ApiError } from '../lib/api'
import { hm, initials, longDate, n, time } from '../lib/format'
import { FigmaIcon, Lucide, Spinner } from '../components/ui'
import { useShell } from './Shell'
import { VerifiedMark } from '../components/VerifiedMark'

type Content = { id: string; author?: { id: string; name: string; avatarUrl?: string | null; handle?: string | null; verified?: boolean } | null; author_id?: string; media_type?: string; media_url?: string | null; media_kind?: 'image' | 'video' | null; cover_url?: string | null; title?: string | null; parts?: number | null; expires_at?: string | null; content?: string; created_at: string; likes_count?: number; comments_count?: number; views_count?: number }
type LiveEvent = { id: string; event_type: string; target_type?: string | null; metadata?: { media_type?: string } | null; actor_name?: string | null; summary?: string; created_at: string }

const FILTERS = [
  ['all', 'Tous'], ['publications', 'Publications'], ['reels', 'Reels'], ['moments', 'Moments'], ['memos', 'Mémos'],
  ['combined', 'Combinés'], ['communities', 'Communautés'], ['reports', 'Signalements'],
] as const
const EVENT_LABEL: Record<string, string> = { publication: 'Publication', reel: 'Reel', moment: 'Moment', memo: 'Mémo', combined: 'Combiné', community: 'Communauté', report: 'Signalement' }
const KIND_LABEL: Record<string, string> = { image: 'Photo', video: 'Vidéo', text: 'Mémo', memo: 'Mémo', pdf: 'Document', audio: 'Audio', reel: 'Reel', moment: 'Moment', combined: 'Combiné' }
const API_ORIGIN = String(import.meta.env.VITE_BRAINET_API_URL || '').replace(/\/api\/?$/, '')
/** URL de média absolue (les fichiers locaux sont servis par l’API). */
const src = (u?: string | null) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : `${API_ORIGIN}${u.startsWith('/') ? '' : '/'}${u}`)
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
  const [brokenId, setBrokenId] = useState<string | null>(null)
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

  // Nouvelles activités : à chaque événement temps réel (et toutes les 30 s en secours) ;
  // en pause elles sont mises de côté (A043/A044).
  const [nudge, setNudge] = useState(0)
  useRealtime(['post:', 'comment:', 'admin:', 'group:'], () => setNudge((n) => n + 1), 800)
  useEffect(() => {
    const tick = () => {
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
    }
    if (nudge) tick()
    const timer = setInterval(tick, 30_000)
    return () => clearInterval(timer)
  }, [filter, nudge])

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

  const eventsColumn = (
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
      <ContentState icon={<Lucide icon={CircleAlert} size={32} />} title="Le flux n’a pas pu être chargé" text="Les contenus publics ne sont pas disponibles pour le moment." action="Réessayer" onAction={load} />
    </div>
  )

  return (
    <div className={`page live${showFilters ? ' has-filters' : ''}`}>
      {header}
      {opened && !author && <button type="button" className="round opened__back" aria-label="Retour au flux" onClick={() => setOpened(null)}><FigmaIcon name="fl-back" size={24} /></button>}
      {!items && !error && <><span className="silhouette silhouette--prev" /><span className="silhouette silhouette--next" /><div className="live-loading"><Spinner size={40} /></div></>}
      {items && items.length === 0 && (
        <ContentState icon={<FigmaIcon name="fl-radio" size={32} />} title="Aucun contenu à afficher" text="Aucun contenu public ne correspond à la sélection actuelle." action="Afficher tous les contenus" onAction={() => { setFilter('all'); load() }} />
      )}
      {content && (
        <section className="stage" aria-roledescription="carrousel" aria-label="Contenus publics">
          {prev && <Side item={prev} where="prev" />}
          {next && <Side item={next} where="next" />}
          {author
            ? <AuthorPanel author={author} onProfile={() => navigate(`/gestion/membres/users?id=${author.id}`)} />
            : brokenId === content.id
              ? <ContentState icon={<FigmaIcon name="an-unavailable" size={32} />} title="Contenu indisponible" text="Ce contenu a été supprimé, rendu privé ou n’est plus accessible." action="Passer au contenu suivant" onAction={() => { setBrokenId(null); setIndex((i) => (i + 1) % items!.length) }} />
              : <Card item={content} opened={Boolean(opened)} onAuthor={() => content.author && setAuthor(content.author)} onUnavailable={() => setBrokenId(content.id)} />}
          {opened && !author && content.author && <button type="button" className="pill card__profile" onClick={() => navigate(`/gestion/membres/users?id=${content.author!.id}`)}>Ouvrir le profil</button>}
          <div className="stage__nav">
            {items!.length > 1 && <button type="button" className="round round--prev" aria-label="Contenu précédent" onClick={() => { setAuthor(null); setOpened(null); setIndex((i) => (i - 1 + items!.length) % items!.length) }}><FigmaIcon name="fl-prev" size={24} /></button>}
            {!opened && !author && brokenId !== content.id && <button type="button" className="pill stage__open" onClick={() => setOpened(content)}>Ouvrir</button>}
            {items!.length > 1 && <button type="button" className="round round--next" aria-label="Contenu suivant" onClick={() => { setAuthor(null); setOpened(null); setIndex((i) => (i + 1) % items!.length) }}><FigmaIcon name="fl-next" size={24} /></button>}
          </div>
          <p className="stage__count">{index + 1} / {items!.length}</p>
        </section>
      )}
      {eventsColumn}
    </div>
  )
}

function Side({ item, where }: { item: Content; where: 'prev' | 'next' }) {
  return (
    <>
      <div className={`stage__side stage__side--${where}`} aria-hidden="true">
        {item.media_url && item.media_kind === 'video' ? <video src={`${src(item.media_url)}#t=0.5`} muted playsInline preload="metadata" /> : item.media_url ? <img src={src(item.cover_url || item.media_url)} alt="" /> : null}
      </div>
      <span className={`stage__side-name stage__side-name--${where}`}>{item.author?.name || 'Membre'}<VerifiedMark show={item.author?.verified} size={13} /></span>
    </>
  )
}

function Card({ item, opened, onAuthor, onUnavailable }: { item: Content; opened: boolean; onAuthor: () => void; onUnavailable: () => void }) {
  const setBroken = (v: boolean) => { if (v) onUnavailable() }
  const type = item.media_type || 'text'
  const label = KIND_LABEL[type] || 'Publication'
  const when = opened ? `${longDate(item.created_at)} · ${hm(item.created_at)}` : hm(item.created_at)
  const expired = type === 'moment' && item.expires_at && new Date(item.expires_at) < new Date()
  return (
    <article className="card">
      <header className="card__head">
        <span className="card__avatar" aria-hidden="true">{item.author?.avatarUrl ? <img src={src(item.author.avatarUrl)} alt="" /> : initials(item.author?.name || '').slice(0, 2)}</span>
        <button type="button" className="card__who" onClick={onAuthor}>
          <b>{item.author?.name || 'Membre'}<VerifiedMark show={item.author?.verified} />{item.author?.handle && <small>@{item.author.handle}</small>}</b>
          <span>{when}</span>
        </button>
        <span className={`card__type card__type--${type}`}>{label}{type === 'combined' && item.parts ? ` · ${item.parts} parties` : ''}{type === 'moment' ? (expired ? ' · expiré' : ' · 24 h') : ''}</span>
      </header>
      {type === 'combined' && item.title ? <p className="card__title">{item.title}</p> : null}
      {item.media_url && item.media_kind === 'video' && <Video src={src(item.media_url)} onError={() => setBroken(true)} />}
      {item.media_url && item.media_kind !== 'video' && <div className="card__media"><img src={src(item.media_url)} alt={item.content || `${label} publié`} onError={() => setBroken(true)} /></div>}
      {!item.media_url
        ? <p className="card__memo">{item.content}</p>
        : item.content && <p className="card__text">{item.content}</p>}
      <p className="card__stats">{n(item.likes_count)} j’aime · {n(item.comments_count)} commentaires{item.views_count ? ` · ${n(item.views_count)} vues` : ''}</p>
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

type Author = { id: string; name: string; avatarUrl?: string | null; handle?: string | null; bio?: string | null; verified?: boolean; counts?: { publications: number | null; followers: number | null; following: number | null } }

/** A047 : informations publiques de l’auteur, à la place de la carte. */
function AuthorPanel({ author, onProfile }: { author: NonNullable<Content['author']>; onProfile: () => void }) {
  const [info, setInfo] = useState<Author | null>(null)
  useEffect(() => { api<Author>(`/admin/live/authors/${author.id}`).then(setInfo).catch(() => setInfo(null)) }, [author.id])
  const a: Author = info || author
  const c = info?.counts
  return (
    <section className="author" aria-label={`Auteur : ${a.name}`}>
      <div className="author__initial">{a.avatarUrl ? <img src={a.avatarUrl} alt="" width={80} height={80} /> : initials(a.name).slice(0, 1)}</div>
      <h2>{a.name}<VerifiedMark show={a.verified} size={18} /></h2>
      {a.handle && <p className="author__handle">@{a.handle}</p>}
      {a.bio && <p className="author__bio">{a.bio}</p>}
      <dl className="author__stats">
        <div><dd>{c?.publications != null ? n(c.publications) : '—'}</dd><dt>Publications</dt></div>
        <div><dd>{c?.followers != null ? n(c.followers) : '—'}</dd><dt>Abonnés</dt></div>
        <div><dd>{c?.following != null ? n(c.following) : '—'}</dd><dt>Abonnements</dt></div>
      </dl>
      <button type="button" className="pill" onClick={onProfile}>Ouvrir le profil</button>
    </section>
  )
}

/** A049 / A050 : état centré sur la zone de la carte (icône 32, titre 24, texte 15, bouton 56). */
function ContentState({ icon, title, text, action, onAction }: { icon: ReactNode; title: string; text: string; action: string; onAction: () => void }) {
  return (
    <div className="content-state" role="status">
      {icon}
      <h2>{title}</h2>
      <p>{text}</p>
      <button type="button" className="content-state__action" onClick={onAction}>{action}</button>
    </div>
  )
}

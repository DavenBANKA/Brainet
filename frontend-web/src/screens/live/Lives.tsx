/**
 * Lives (façon TikTok) : liste des lives en cours dans l'onglet « Live » des
 * Reels, studio de l'animateur (aperçu, titre, passage en direct) et salle du
 * spectateur (vidéo plein cadre, commentaires en direct, cœurs, spectateurs).
 * Le flux vidéo va directement de l'animateur aux spectateurs (WebRTC).
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Eye, Heart, Mic, MicOff, Radio, RefreshCw, Send, Video, VideoOff, X } from 'lucide-react'
import { api } from '../../lib/api'
import { onRealtime } from '../../lib/realtime'
import { useApi, revalidate } from '../../lib/useApi'
import { mediaUrl, toggleFollow } from '../../lib/yann'
import { toast } from '../../lib/store'
import { Mesh, type Signal } from '../../features/calls/rtc'
import { AppLayout } from '../../layout/AppLayout'
import './lives.css'

type Host = { id: string; name: string; username?: string | null; avatar_url?: string | null }
type LiveInfo = { id: string; title: string; host: Host; viewers: number; startedAt: string; likes: number; following?: boolean }
type Comment = { id: string; text: string; author: Host; at: string }

const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
function Face({ who, size }: { who: Host; size: number }) {
  return who.avatar_url
    ? <img className="bn-live-face" style={{ width: size, height: size }} src={mediaUrl(who.avatar_url)} alt="" />
    : <span className="bn-live-face is-ini" style={{ width: size, height: size, fontSize: size / 2.5 }}>{initials(who.name)}</span>
}
const since = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60}` }

/** Onglet « Live » des Reels : lives en cours et accès au studio. */
export function LivesHub({ tabs }: { tabs: React.ReactNode }) {
  const lives = useApi('lives', () => api<LiveInfo[]>('/rtc/lives'), 20_000)
  const navigate = useNavigate()
  useEffect(() => onRealtime((e) => { if (e.type.startsWith('live:')) revalidate('lives') }), [])
  const list = lives.data || []
  return (
    <AppLayout section="reels" variant="immersive" navTone="reels">
      <div className="bn-lives">
        <header className="bn-reels__header">
          <h1 className="bn-reels__title">Reels</h1>
          {tabs}
        </header>
        <section className="bn-lives__hero">
          <div>
            <p className="bn-lives__kicker"><span className="bn-live-badge">LIVE</span> En direct sur Yann</p>
            <h2 className="bn-lives__title">Partagez ce moment, maintenant.</h2>
            <p className="bn-lives__text">Lancez un live : vos abonnés sont prévenus et peuvent commenter et réagir en temps réel.</p>
          </div>
          <button type="button" className="bn-lives__go" onClick={() => navigate('/live/studio')}><Radio size={18} aria-hidden="true" /> Lancer un live</button>
        </section>
        {lives.loading && !list.length ? <p className="bn-lives__empty">Chargement des lives…</p> : !list.length ? (
          <div className="bn-lives__empty">
            <Radio size={36} aria-hidden="true" />
            <p><strong>Aucun live en ce moment</strong><span>Revenez plus tard, ou lancez le vôtre.</span></p>
            <button type="button" className="bn-lives__ghost" onClick={lives.refresh}><RefreshCw size={16} aria-hidden="true" /> Actualiser</button>
          </div>
        ) : (
          <ul className="bn-lives__grid">
            {list.map((l) => (
              <li key={l.id}>
                <Link to={`/live/${l.id}`} className="bn-live-card" aria-label={`Live de ${l.host.name} : ${l.title}, ${l.viewers} spectateurs`}>
                  <span className="bn-live-card__bg">{l.host.avatar_url ? <img src={mediaUrl(l.host.avatar_url)} alt="" /> : null}</span>
                  <span className="bn-live-card__top"><span className="bn-live-badge">LIVE</span><span className="bn-live-pill"><Eye size={13} aria-hidden="true" /> {l.viewers}</span></span>
                  <span className="bn-live-card__center"><Face who={l.host} size={84} /></span>
                  <span className="bn-live-card__info">
                    <strong>{l.title}</strong>
                    <span>{l.host.name}{l.following ? ' · Abonnement' : ''} · {since(l.startedAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppLayout>
  )
}

/** Cœurs qui montent (réactions). */
function useHearts() {
  const [hearts, setHearts] = useState<{ id: number; e: string; x: number }[]>([])
  const add = (e = '❤️') => {
    const id = Date.now() + Math.random()
    setHearts((h) => [...h.slice(-24), { id, e, x: Math.random() * 40 - 20 }])
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 2200)
  }
  const view = <div className="bn-live-hearts" aria-hidden="true">{hearts.map((h) => <span key={h.id} style={{ '--x': `${h.x}px` } as React.CSSProperties}>{h.e}</span>)}</div>
  return { add, view }
}

function Chat({ liveId, comments, onLike, likes }: { liveId: string; comments: Comment[]; onLike: () => void; likes: number }) {
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [comments.length])
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setText('')
    await api(`/rtc/lives/${liveId}/comment`, { method: 'POST', body: JSON.stringify({ text: t }) }).catch((er) => toast(er instanceof Error ? er.message : 'Commentaire non envoyé'))
  }
  return (
    <>
      <div className="bn-live-chat" aria-live="polite" aria-label="Commentaires du live">
        {comments.slice(-30).map((c) => (
          <p key={c.id} className="bn-live-chat__row"><Face who={c.author} size={26} /><span><strong>{c.author.name}</strong> {c.text}</span></p>
        ))}
        <div ref={end} />
      </div>
      <form className="bn-live-input" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ajouter un commentaire…" aria-label="Commenter le live" maxLength={300} />
        {text.trim() ? <button type="submit" aria-label="Envoyer"><Send size={18} /></button> : null}
        <button type="button" className="bn-live-like" aria-label={`J’aime (${likes})`} onClick={onLike}><Heart size={22} fill="currentColor" /></button>
      </form>
    </>
  )
}

function Stage({ stream, muted, mirror, poster }: { stream: MediaStream | null; muted?: boolean; mirror?: boolean; poster: Host }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (ref.current && stream && ref.current.srcObject !== stream) ref.current.srcObject = stream }, [stream])
  return (
    <div className="bn-live-stage__media">
      {stream ? <video ref={ref} autoPlay playsInline muted={muted} className={mirror ? 'is-mirror' : ''} /> : (
        <div className="bn-live-stage__wait"><Face who={poster} size={96} /><p>Connexion au live…</p></div>
      )}
    </div>
  )
}

/** Salle du spectateur. */
export function LiveWatch() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [live, setLive] = useState<LiveInfo | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [viewers, setViewers] = useState(0)
  const [likes, setLikes] = useState(0)
  const [ended, setEnded] = useState<string | null>(null)
  const [following, setFollowing] = useState(false)
  const hearts = useHearts()
  const mesh = useRef<Mesh | null>(null)
  useEffect(() => {
    let alive = true
    api<{ live: LiveInfo; iceServers: RTCIceServer[] }>(`/rtc/lives/${id}/join`, { method: 'POST', body: '{}' }).then((r) => {
      if (!alive) return
      setLive(r.live); setViewers(r.live.viewers); setLikes(r.live.likes); setFollowing(Boolean(r.live.following))
      const m = new Mesh({ liveId: id }, r.iceServers)
      m.onChange = () => setStream(m.remote.get(r.live.host.id) || [...m.remote.values()][0] || null)
      mesh.current = m
    }).catch((e) => setEnded(e instanceof Error ? e.message : 'Ce live n’est plus disponible.'))
    const off = onRealtime((e) => {
      const d = e.data as Record<string, unknown>
      if (d.liveId !== id) return
      if (e.type === 'live:signal') void mesh.current?.handle(String(d.from), d.data as Signal, true)
      if (e.type === 'live:comment') setComments((c) => [...c, d.comment as Comment])
      if (e.type === 'live:count') setViewers(Number(d.viewers) || 0)
      if (e.type === 'live:react') { setLikes(Number(d.likes) || 0); hearts.add(String(d.emoji || '❤️')) }
      if (e.type === 'live:ended') setEnded('Le live est terminé.')
    })
    return () => {
      alive = false
      off()
      mesh.current?.close()
      void api(`/rtc/lives/${id}/leave`, { method: 'POST', body: '{}' }).catch(() => undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  const host = live?.host || { id: '', name: '…' }
  return (
    <div className="bn-live-room" role="dialog" aria-modal="true" aria-label={live ? `Live de ${host.name}` : 'Live'}>
      <div className="bn-live-stage">
        <Stage stream={stream} poster={host} />
        <div className="bn-live-stage__shade" aria-hidden="true" />
        <header className="bn-live-top">
          <div className="bn-live-host">
            <Face who={host} size={36} />
            <span><strong>{host.name}</strong><small>{live?.title}</small></span>
            {live && !following ? <button type="button" onClick={async () => { try { const r = await toggleFollow(host.id); setFollowing(Boolean(r.followed || r.requested)) } catch { toast('Action impossible') } }}>Suivre</button> : null}
          </div>
          <div className="bn-live-top__right">
            <span className="bn-live-badge">LIVE</span>
            <span className="bn-live-pill"><Eye size={13} aria-hidden="true" /> {viewers}</span>
            <button type="button" className="bn-live-close" aria-label="Quitter le live" onClick={() => navigate(-1)}><X size={22} /></button>
          </div>
        </header>
        {hearts.view}
        {live && !ended ? <Chat liveId={id} comments={comments} likes={likes} onLike={() => { hearts.add(); void api(`/rtc/lives/${id}/react`, { method: 'POST', body: JSON.stringify({ emoji: '❤️' }) }).catch(() => undefined) }} /> : null}
        {ended ? (
          <div className="bn-live-ended" role="alert">
            <Face who={host} size={88} />
            <h2>{ended}</h2>
            <p>{host.name !== '…' ? `Merci d’avoir suivi ${host.name}.` : ''}</p>
            <button type="button" onClick={() => navigate('/reels?tab=live')}>Voir d’autres lives</button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** Studio de l'animateur. */
export function LiveStudio() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [preview, setPreview] = useState<MediaStream | null>(null)
  const [live, setLive] = useState<LiveInfo | null>(null)
  const [viewers, setViewers] = useState(0)
  const [peak, setPeak] = useState(0)
  const [likes, setLikes] = useState(0)
  const [comments, setComments] = useState<Comment[]>([])
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [summary, setSummary] = useState<{ minutes: number; peak: number; likes: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const hearts = useHearts()
  const mesh = useRef<Mesh | null>(null)
  const liveRef = useRef<LiveInfo | null>(null)
  liveRef.current = live

  useEffect(() => {
    const m = new Mesh({}, [])
    mesh.current = m
    m.startLocal(true).then(setPreview).catch(() => setError('Autorisez la caméra et le micro pour lancer un live.'))
    return () => {
      m.close()
      const l = liveRef.current
      if (l) void api(`/rtc/lives/${l.id}/end`, { method: 'POST', body: '{}' }).catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (!live) return
    const ping = window.setInterval(() => void api(`/rtc/lives/${live.id}/ping`, { method: 'POST', body: '{}' }).catch(() => undefined), 20_000)
    const off = onRealtime((e) => {
      const d = e.data as Record<string, unknown>
      if (d.liveId !== live.id) return
      const m = mesh.current
      if (e.type === 'live:viewer' && m) void m.call(String((d.viewer as Host).id))
      if (e.type === 'live:left') m?.drop(String(d.viewerId))
      if (e.type === 'live:signal') void m?.handle(String(d.from), d.data as Signal)
      if (e.type === 'live:count') { const n = Number(d.viewers) || 0; setViewers(n); setPeak((p) => Math.max(p, n)) }
      if (e.type === 'live:comment') setComments((c) => [...c, d.comment as Comment])
      if (e.type === 'live:react') { setLikes(Number(d.likes) || 0); hearts.add(String(d.emoji || '❤️')) }
    })
    return () => { window.clearInterval(ping); off() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live?.id])

  const go = async () => {
    try {
      const r = await api<{ live: LiveInfo; iceServers: RTCIceServer[] }>('/rtc/lives', { method: 'POST', body: JSON.stringify({ title }) })
      const old = mesh.current
      const m = new Mesh({ liveId: r.live.id }, r.iceServers)
      m.local = old?.local || null
      mesh.current = m
      setLive(r.live)
    } catch (e) { toast(e instanceof Error ? e.message : 'Impossible de lancer le live') }
  }
  const end = async () => {
    const l = live
    if (!l) return navigate(-1)
    const minutes = Math.max(1, Math.round((Date.now() - Date.parse(l.startedAt)) / 60000))
    await api(`/rtc/lives/${l.id}/end`, { method: 'POST', body: '{}' }).catch(() => undefined)
    liveRef.current = null
    setLive(null)
    setSummary({ minutes, peak, likes })
    mesh.current?.close()
  }
  const me: Host = { id: 'me', name: 'Vous' }
  return (
    <div className="bn-live-room" role="dialog" aria-modal="true" aria-label="Studio live">
      <div className="bn-live-stage">
        <Stage stream={preview} muted mirror poster={me} />
        <div className="bn-live-stage__shade" aria-hidden="true" />
        {summary ? (
          <div className="bn-live-ended" role="status">
            <h2>Live terminé</h2>
            <div className="bn-live-stats">
              <span><strong>{summary.minutes} min</strong>Durée</span>
              <span><strong>{summary.peak}</strong>Spectateurs max.</span>
              <span><strong>{summary.likes}</strong>J’aime</span>
            </div>
            <button type="button" onClick={() => navigate('/reels?tab=live')}>Terminer</button>
          </div>
        ) : live ? (
          <>
            <header className="bn-live-top">
              <div className="bn-live-host"><span><strong>{live.title}</strong><small>En direct · {since(live.startedAt)}</small></span></div>
              <div className="bn-live-top__right">
                <span className="bn-live-badge">LIVE</span>
                <span className="bn-live-pill"><Eye size={13} aria-hidden="true" /> {viewers}</span>
                <button type="button" className="bn-live-end" onClick={() => void end()}>Terminer</button>
              </div>
            </header>
            {hearts.view}
            <Chat liveId={live.id} comments={comments} likes={likes} onLike={() => hearts.add()} />
            <div className="bn-live-tools">
              <button type="button" aria-label={mic ? 'Couper le micro' : 'Activer le micro'} aria-pressed={!mic} onClick={() => { mesh.current?.setMic(!mic); setMic(!mic) }}>{mic ? <Mic size={20} /> : <MicOff size={20} />}</button>
              <button type="button" aria-label={cam ? 'Couper la caméra' : 'Activer la caméra'} aria-pressed={!cam} onClick={() => { mesh.current?.setCam(!cam); setCam(!cam) }}>{cam ? <Video size={20} /> : <VideoOff size={20} />}</button>
            </div>
          </>
        ) : (
          <form className="bn-live-setup" onSubmit={(e) => { e.preventDefault(); void go() }}>
            <button type="button" className="bn-live-close" aria-label="Fermer le studio" onClick={() => navigate(-1)}><X size={22} /></button>
            <div className="bn-live-setup__card">
              <p className="bn-live-setup__kicker"><span className="bn-live-badge">LIVE</span> Studio</p>
              <label htmlFor="bn-live-title">Titre du live</label>
              <input id="bn-live-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Questions-réponses du soir" maxLength={120} />
              {error ? <p className="bn-live-error" role="alert">{error}</p> : <p className="bn-live-hint">Vos abonnés seront prévenus dès le début du live.</p>}
              <button type="submit" className="bn-lives__go" disabled={!preview}><Radio size={18} aria-hidden="true" /> Passer en direct</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

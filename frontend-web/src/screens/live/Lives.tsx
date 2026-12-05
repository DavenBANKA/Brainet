/**
 * Lives (façon TikTok) : liste des lives en cours dans l'onglet « Live » des
 * Reels, studio de l'animateur (aperçu, titre, passage en direct) et salle du
 * spectateur (vidéo plein cadre, commentaires en direct, cœurs, spectateurs).
 * Le flux vidéo va directement de l'animateur aux spectateurs (WebRTC).
 * Un spectateur peut demander à monter sur le live : accepté, il partage l'écran
 * (et la parole) avec l'animateur, et tout le monde le voit.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Eye, Hand, Heart, MessageCircle, Mic, MicOff, Radio, RefreshCw, Send, Share2, UserMinus, Users, Video, VideoOff, X } from 'lucide-react'
import { api } from '../../lib/api'
import { onRealtime } from '../../lib/realtime'
import { useApi, revalidate } from '../../lib/useApi'
import { mediaUrl, toggleFollow } from '../../lib/yann'
import { toast } from '../../lib/store'
import { Mesh, type Signal } from '../../features/calls/rtc'
import { LikeLayer, useLikes, type LikeLayerApi } from './LiveLikes'
import { AppLayout } from '../../layout/AppLayout'
import './lives.css'

type Host = { id: string; name: string; username?: string | null; avatar_url?: string | null }
type LiveInfo = { id: string; title: string; host: Host; viewers: number; startedAt: string; likes: number; following?: boolean; guests?: Host[] }
type Comment = { id: string; text: string; author: Host; at: string }

const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
function Face({ who, size }: { who: Host; size: number }) {
  return who.avatar_url
    ? <img className="bn-live-face" style={{ width: size, height: size }} src={mediaUrl(who.avatar_url)} alt="" />
    : <span className="bn-live-face is-ini" style={{ width: size, height: size, fontSize: size / 2.5 }}>{initials(who.name)}</span>
}
const since = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60}` }
const fmtChrono = (sec: number) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
const shareLive = async (liveId: string, title?: string) => {
  const url = `${window.location.origin}/live/${liveId}`
  try {
    if (navigator.share) await navigator.share({ title: title || 'Live sur Yann', url })
    else { await navigator.clipboard.writeText(url); toast('Lien du live copié') }
  } catch { /* annulé */ }
}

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

/** Commentaires qui montent sur la vidéo puis s'effacent (comme les cœurs). */
function FloatingComments({ items }: { items: Comment[] }) {
  return (
    <div className="bn-live-flow" aria-hidden="true">
      {items.map((c) => (
        <p key={c.id} className="bn-live-flow__row"><Face who={c.author} size={28} /><span><strong>{c.author.name}</strong>{c.text}</span></p>
      ))}
    </div>
  )
}

/** Fil : historique complet + commentaires flottants (6 s chacun). */
function useComments(initial: Comment[] = []) {
  const [all, setAll] = useState<Comment[]>(initial)
  const [flow, setFlow] = useState<Comment[]>([])
  const add = (c: Comment) => {
    setAll((l) => (l.some((x) => x.id === c.id) ? l : [...l.slice(-199), c]))
    setFlow((l) => [...l.slice(-5), c])
    window.setTimeout(() => setFlow((l) => l.filter((x) => x.id !== c.id)), 6500)
  }
  return { all, flow, add, reset: setAll }
}

/** Panneau « Commentaires » : tout l'historique du live. */
function CommentsPanel({ comments, onClose }: { comments: Comment[]; onClose: () => void }) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [comments.length])
  return (
    <div className="bn-live-sheet" role="dialog" aria-label="Commentaires du live" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bn-live-sheet__card">
        <span className="bn-live-sheet__grip" aria-hidden="true" />
        <header><h3>Commentaires <small>{comments.length}</small></h3><button type="button" aria-label="Fermer" onClick={onClose}><X size={20} /></button></header>
        <div className="bn-live-sheet__list">
          {comments.length ? comments.map((c) => (
            <p key={c.id} className="bn-live-sheet__row"><Face who={c.author} size={32} /><span><strong>{c.author.name}</strong>{c.text}</span></p>
          )) : <p className="bn-live-sheet__empty">Aucun commentaire pour l’instant. Lancez la conversation !</p>}
          <div ref={end} />
        </div>
      </div>
    </div>
  )
}

function CommentInput({ liveId }: { liveId: string }) {
  const [text, setText] = useState('')
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setText('')
    await api(`/rtc/lives/${liveId}/comment`, { method: 'POST', body: JSON.stringify({ text: t }) }).catch((er) => toast(er instanceof Error ? er.message : 'Commentaire non envoyé'))
  }
  return (
    <form className="bn-live-input" onSubmit={send}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ajouter un commentaire…" aria-label="Commenter le live" maxLength={300} />
      {text.trim() ? <button type="submit" aria-label="Envoyer"><Send size={18} /></button> : null}
    </form>
  )
}

/** Colonne d'actions (façon TikTok) : j'aime, commentaires, participation / demandes. */
function SideActions({ likes, comments, onLike, onComments, extra }: { likes: number; comments: number; onLike: (e: React.MouseEvent) => void; onComments: () => void; extra?: React.ReactNode }) {
  const n = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace('.', ',')} k` : String(v))
  return (
    <div className="bn-live-side">
      <button type="button" className="bn-live-side__btn is-like" aria-label={`J’aime (${likes})`} onClick={onLike}><span><Heart size={26} fill="currentColor" /></span><small>{n(likes)}</small></button>
      <button type="button" className="bn-live-side__btn" aria-label={`Commentaires (${comments})`} onClick={onComments}><span><MessageCircle size={26} /></span><small>{n(comments)}</small></button>
      {extra}
    </div>
  )
}

type Tile = { id: string; stream: MediaStream | null; who: Host; mirror?: boolean; muted?: boolean; host?: boolean; onRemove?: () => void }

function StageTile({ t }: { t: Tile }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (ref.current && t.stream && ref.current.srcObject !== t.stream) ref.current.srcObject = t.stream }, [t.stream])
  return (
    <div className="bn-live-tile">
      {t.stream ? <video ref={ref} autoPlay playsInline muted={t.muted} className={t.mirror ? 'is-mirror' : ''} /> : (
        <div className="bn-live-stage__wait"><Face who={t.who} size={84} /><p>Connexion…</p></div>
      )}
      {!t.host ? <span className="bn-live-tile__name">{t.who.name}</span> : null}
      {t.onRemove ? <button type="button" className="bn-live-tile__x" aria-label={`Retirer ${t.who.name} du live`} onClick={t.onRemove}><UserMinus size={16} /></button> : null}
    </div>
  )
}

/** Scène : plein cadre seul, écran partagé à deux (haut / bas), grille au-delà. */
function StageGrid({ tiles, onTap }: { tiles: Tile[]; onTap: (e: React.MouseEvent) => void }) {
  return (
    <div className={`bn-live-grid n${Math.min(tiles.length, 4)}`} onDoubleClick={onTap}>
      {tiles.map((t) => <StageTile key={t.id} t={t} />)}
    </div>
  )
}

function useLiveLike(liveId: string, likes: LikeLayerApi, send: boolean) {
  const last = useRef(0)
  return (e?: React.MouseEvent) => {
    likes.burst(e ? { x: e.clientX, y: e.clientY } : undefined)
    if (!send) return
    const now = Date.now()
    if (now - last.current < 250) return
    last.current = now
    void api(`/rtc/lives/${liveId}/react`, { method: 'POST', body: JSON.stringify({ emoji: '❤️' }) }).catch(() => undefined)
  }
}

/** Salle du spectateur (et de l'invité monté sur le live). */
export function LiveWatch() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [live, setLive] = useState<LiveInfo | null>(null)
  const [, setTick] = useState(0)
  const [viewers, setViewers] = useState(0)
  const [likes, setLikes] = useState(0)
  const [ended, setEnded] = useState<string | null>(null)
  const [following, setFollowing] = useState(false)
  const [guests, setGuests] = useState<Host[]>([])
  const [onStage, setOnStage] = useState(false)
  const [asked, setAsked] = useState(false)
  const [panel, setPanel] = useState(false)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const comments = useComments()
  const layer = useLikes()
  const mesh = useRef<Mesh | null>(null)
  const ice = useRef<RTCIceServer[]>([])
  const me = useRef('')
  const stageRef = useRef(false)
  stageRef.current = onStage
  const like = useLiveLike(id, layer, true)

  const newMesh = () => {
    const m = new Mesh({ liveId: id }, ice.current)
    m.onChange = () => setTick((t) => t + 1)
    mesh.current = m
    return m
  }

  // Monter sur le live : on repart de connexions neuves et on envoie son image à tout le monde.
  const goOnStage = async (members: string[]) => {
    mesh.current?.close()
    const m = newMesh()
    try {
      await m.startLocal(true)
    } catch {
      toast('Autorisez la caméra et le micro pour participer.')
      void api(`/rtc/lives/${id}/guests/${me.current}/leave`, { method: 'POST', body: '{}' }).catch(() => undefined)
      return
    }
    setOnStage(true); setAsked(false); setMic(true); setCam(true)
    for (const x of members) if (x !== me.current) void m.call(x, true)
  }
  const leaveStage = (notify = true) => {
    if (notify) void api(`/rtc/lives/${id}/guests/${me.current}/leave`, { method: 'POST', body: '{}' }).catch(() => undefined)
    mesh.current?.close()
    newMesh()
    setOnStage(false)
  }

  useEffect(() => {
    let alive = true
    api<{ live: LiveInfo; iceServers: RTCIceServer[]; me: string; comments?: Comment[] }>(`/rtc/lives/${id}/join`, { method: 'POST', body: '{}' }).then((r) => {
      if (!alive) return
      ice.current = r.iceServers
      me.current = r.me
      setLive(r.live); setViewers(r.live.viewers); setLikes(r.live.likes); setFollowing(Boolean(r.live.following)); setGuests(r.live.guests || [])
      comments.reset(r.comments || [])
      newMesh()
    }).catch((e) => setEnded(e instanceof Error ? e.message : 'Ce live n’est plus disponible.'))
    const off = onRealtime((e) => {
      const d = e.data as Record<string, unknown>
      if (d.liveId !== id) return
      const m = mesh.current
      if (e.type === 'live:signal') void m?.handle(String(d.from), d.data as Signal, !stageRef.current)
      if (e.type === 'live:comment') comments.add(d.comment as Comment)
      if (e.type === 'live:count') setViewers(Number(d.viewers) || 0)
      if (e.type === 'live:react') { setLikes(Number(d.likes) || 0); layer.float() }
      if (e.type === 'live:ended') { setEnded('Le live est terminé.'); mesh.current?.close() }
      if (e.type === 'live:guest') {
        setGuests((d.guests as Host[]) || [])
        if ((d.member as Host).id === me.current) void goOnStage((d.members as string[]) || [])
      }
      if (e.type === 'live:guest-left') {
        setGuests((d.guests as Host[]) || [])
        const x = String(d.memberId)
        if (x === me.current) { if (stageRef.current) { leaveStage(false); toast('Vous êtes redescendu(e) parmi les spectateurs.') } }
        else if (stageRef.current) void m?.call(x, true)
        else m?.drop(x)
      }
      if (e.type === 'live:viewer' && stageRef.current) void m?.call(String((d.viewer as Host).id))
      if (e.type === 'live:left' && stageRef.current) m?.drop(String(d.viewerId))
      if (e.type === 'live:request-declined') { setAsked(false); toast('L’animateur n’a pas accepté votre demande pour le moment.') }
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
  const m = mesh.current
  const tiles: Tile[] = [{ id: host.id || 'host', stream: m?.remote.get(host.id) || null, who: host, host: true }]
  for (const g of guests) {
    if (g.id === me.current) tiles.push({ id: g.id, stream: m?.local || null, who: { ...g, name: 'Vous' }, mirror: true, muted: true })
    else tiles.push({ id: g.id, stream: m?.remote.get(g.id) || null, who: g })
  }
  const demander = async () => {
    try { await api(`/rtc/lives/${id}/request`, { method: 'POST', body: '{}' }); setAsked(true); toast('Demande envoyée à l’animateur') }
    catch (e) { toast(e instanceof Error ? e.message : 'Demande impossible') }
  }
  return (
    <div className="bn-live-room" role="dialog" aria-modal="true" aria-label={live ? `Live de ${host.name}` : 'Live'}>
      <div className="bn-live-stage">
        <StageGrid tiles={tiles} onTap={(e) => like(e)} />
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
        <LikeLayer api={layer} />
        {live && !ended ? (
          <>
            <FloatingComments items={comments.flow} />
            <SideActions likes={likes} comments={comments.all.length} onLike={(e) => like(e)} onComments={() => setPanel(true)} extra={
              <>
                <button type="button" className="bn-live-side__btn" aria-label="Partager le live" onClick={() => void shareLive(id, live.title)}><span><Share2 size={22} /></span><small>Partager</small></button>
                {onStage ? (
                  <>
                    <button type="button" className={'bn-live-side__btn' + (mic ? '' : ' is-off')} aria-pressed={!mic} aria-label={mic ? 'Couper le micro' : 'Activer le micro'} onClick={() => { m?.setMic(!mic); setMic(!mic) }}><span>{mic ? <Mic size={22} /> : <MicOff size={22} />}</span><small>Micro</small></button>
                    <button type="button" className={'bn-live-side__btn' + (cam ? '' : ' is-off')} aria-pressed={!cam} aria-label={cam ? 'Couper la caméra' : 'Activer la caméra'} onClick={() => { m?.setCam(!cam); setCam(!cam) }}><span>{cam ? <Video size={22} /> : <VideoOff size={22} />}</span><small>Caméra</small></button>
                    <button type="button" className="bn-live-side__btn is-leave" aria-label="Quitter la scène" onClick={() => leaveStage()}><span><UserMinus size={22} /></span><small>Quitter</small></button>
                  </>
                ) : (
                  <button type="button" className={'bn-live-side__btn' + (asked ? ' is-on' : '')} disabled={asked} aria-label={asked ? 'Demande envoyée' : 'Demander à participer'} onClick={() => void demander()}><span><Hand size={24} /></span><small>{asked ? 'Envoyée' : 'Participer'}</small></button>
                )}
              </>
            } />
            <CommentInput liveId={id} />
          </>
        ) : null}
        {panel ? <CommentsPanel comments={comments.all} onClose={() => setPanel(false)} /> : null}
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
  const [, setTick] = useState(0)
  const [viewers, setViewers] = useState(0)
  const [peak, setPeak] = useState(0)
  const [likes, setLikes] = useState(0)
  const [guests, setGuests] = useState<Host[]>([])
  const [requests, setRequests] = useState<Host[]>([])
  const [showRequests, setShowRequests] = useState(false)
  const [panel, setPanel] = useState(false)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [summary, setSummary] = useState<{ minutes: number; peak: number; likes: number; comments: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const comments = useComments()
  const layer = useLikes()
  const mesh = useRef<Mesh | null>(null)
  const liveRef = useRef<LiveInfo | null>(null)
  liveRef.current = live
  const like = useLiveLike(live?.id || '', layer, false)

  useEffect(() => {
    const m = new Mesh({}, [])
    mesh.current = m
    m.startLocal(true).then(setPreview).catch(() => setError('Autorisez la caméra et le micro pour lancer un live.'))
    return () => {
      mesh.current?.close()
      const l = liveRef.current
      if (l) void api(`/rtc/lives/${l.id}/end`, { method: 'POST', body: '{}' }).catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (!live) { setElapsed(0); return }
    const startMs = Date.parse(live.startedAt) || Date.now()
    const chrono = window.setInterval(() => setElapsed(Math.max(0, Math.floor((Date.now() - startMs) / 1000))), 1000)
    const ping = window.setInterval(() => void api(`/rtc/lives/${live.id}/ping`, { method: 'POST', body: '{}' }).catch(() => undefined), 20_000)
    const off = onRealtime((e) => {
      const d = e.data as Record<string, unknown>
      if (d.liveId !== live.id) return
      const m = mesh.current
      if (e.type === 'live:viewer' && m) void m.call(String((d.viewer as Host).id))
      if (e.type === 'live:left') { m?.drop(String(d.viewerId)); setRequests((r) => r.filter((x) => x.id !== String(d.viewerId))) }
      if (e.type === 'live:signal') void m?.handle(String(d.from), d.data as Signal)
      if (e.type === 'live:count') { const n = Number(d.viewers) || 0; setViewers(n); setPeak((p) => Math.max(p, n)) }
      if (e.type === 'live:comment') comments.add(d.comment as Comment)
      if (e.type === 'live:react') { setLikes(Number(d.likes) || 0); layer.float() }
      if (e.type === 'live:request') { setRequests((d.requests as Host[]) || []); toast(`${(d.member as Host).name} demande à participer`) }
      if (e.type === 'live:guest') setGuests((d.guests as Host[]) || [])
      if (e.type === 'live:guest-left') { setGuests((d.guests as Host[]) || []); void m?.call(String(d.memberId), true) }
    })
    return () => { window.clearInterval(chrono); window.clearInterval(ping); off() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live?.id])

  const go = async () => {
    try {
      const r = await api<{ live: LiveInfo; iceServers: RTCIceServer[] }>('/rtc/lives', { method: 'POST', body: JSON.stringify({ title }) })
      const old = mesh.current
      const m = new Mesh({ liveId: r.live.id }, r.iceServers)
      m.local = old?.local || null
      m.onChange = () => setTick((t) => t + 1)
      mesh.current = m
      setLive(r.live)
    } catch (e) { toast(e instanceof Error ? e.message : 'Impossible de lancer le live') }
  }
  const respond = async (who: Host, accept: boolean) => {
    if (!live) return
    try {
      const r = await api<{ requests: Host[]; guests?: Host[] }>(`/rtc/lives/${live.id}/guests/${who.id}`, { method: 'POST', body: JSON.stringify({ accept }) })
      setRequests(r.requests || [])
      if (r.guests) setGuests(r.guests)
    } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') }
  }
  const remove = (who: Host) => { if (live) void api(`/rtc/lives/${live.id}/guests/${who.id}/leave`, { method: 'POST', body: '{}' }).catch(() => undefined) }
  const end = async () => {
    const l = live
    if (!l) return navigate(-1)
    const minutes = Math.max(1, Math.round((Date.now() - Date.parse(l.startedAt)) / 60000))
    await api(`/rtc/lives/${l.id}/end`, { method: 'POST', body: '{}' }).catch(() => undefined)
    liveRef.current = null
    setLive(null)
    setConfirmEnd(false)
    setSummary({ minutes, peak, likes, comments: comments.all.length })
    mesh.current?.close()
  }
  const me: Host = { id: 'me', name: 'Vous' }
  const m = mesh.current
  const tiles: Tile[] = [{ id: 'me', stream: preview, who: me, mirror: true, muted: true, host: true },
    ...guests.map((g) => ({ id: g.id, stream: m?.remote.get(g.id) || null, who: g, onRemove: () => remove(g) }))]
  return (
    <div className="bn-live-room" role="dialog" aria-modal="true" aria-label="Studio live">
      <div className="bn-live-stage">
        <StageGrid tiles={live ? tiles : tiles.slice(0, 1)} onTap={(e) => { if (live) like(e) }} />
        <div className="bn-live-stage__shade" aria-hidden="true" />
        {summary ? (
          <div className="bn-live-ended" role="status">
            <h2>Live terminé</h2>
            <div className="bn-live-stats">
              <span><strong>{summary.minutes} min</strong>Durée</span>
              <span><strong>{summary.peak}</strong>Spectateurs max.</span>
              <span><strong>{summary.likes}</strong>J’aime</span>
              <span><strong>{summary.comments}</strong>Commentaires</span>
            </div>
            <button type="button" onClick={() => navigate('/reels?tab=live')}>Terminer</button>
          </div>
        ) : live ? (
          <>
            <header className="bn-live-top">
              <div className="bn-live-host"><span><strong>{live.title}</strong><small>{m?.reconnecting ? 'Reconnexion…' : `En direct · ${fmtChrono(elapsed)}`}</small></span></div>
              <div className="bn-live-top__right">
                <span className="bn-live-badge">LIVE</span>
                <span className="bn-live-pill"><Eye size={13} aria-hidden="true" /> {viewers}</span>
                {confirmEnd ? (
                  <>
                    <button type="button" className="bn-live-end" onClick={() => void end()}>Confirmer</button>
                    <button type="button" className="bn-live-close" aria-label="Annuler" onClick={() => setConfirmEnd(false)}><X size={18} /></button>
                  </>
                ) : (
                  <button type="button" className="bn-live-end" onClick={() => setConfirmEnd(true)}>Terminer</button>
                )}
              </div>
            </header>
            <LikeLayer api={layer} />
            <FloatingComments items={comments.flow} />
            <SideActions likes={likes} comments={comments.all.length} onLike={(e) => like(e)} onComments={() => setPanel(true)} extra={
              <>
                <button type="button" className="bn-live-side__btn" aria-label="Partager le live" onClick={() => void shareLive(live.id, live.title)}><span><Share2 size={22} /></span><small>Partager</small></button>
                <button type="button" className="bn-live-side__btn" aria-label={`Demandes de participation (${requests.length})`} onClick={() => setShowRequests(true)}><span><Users size={22} />{requests.length ? <b className="bn-live-side__dot">{requests.length}</b> : null}</span><small>Invités</small></button>
                <button type="button" className={'bn-live-side__btn' + (mic ? '' : ' is-off')} aria-pressed={!mic} aria-label={mic ? 'Couper le micro' : 'Activer le micro'} onClick={() => { m?.setMic(!mic); setMic(!mic) }}><span>{mic ? <Mic size={22} /> : <MicOff size={22} />}</span><small>Micro</small></button>
                <button type="button" className={'bn-live-side__btn' + (cam ? '' : ' is-off')} aria-pressed={!cam} aria-label={cam ? 'Couper la caméra' : 'Activer la caméra'} onClick={() => { m?.setCam(!cam); setCam(!cam) }}><span>{cam ? <Video size={22} /> : <VideoOff size={22} />}</span><small>Caméra</small></button>
              </>
            } />
            <CommentInput liveId={live.id} />
            {panel ? <CommentsPanel comments={comments.all} onClose={() => setPanel(false)} /> : null}
            {showRequests ? (
              <div className="bn-live-sheet" role="dialog" aria-label="Invités du live" onClick={(e) => { if (e.target === e.currentTarget) setShowRequests(false) }}>
                <div className="bn-live-sheet__card">
                  <span className="bn-live-sheet__grip" aria-hidden="true" />
                  <header><h3>Invités <small>{guests.length} / 3 sur scène</small></h3><button type="button" aria-label="Fermer" onClick={() => setShowRequests(false)}><X size={20} /></button></header>
                  <div className="bn-live-sheet__list">
                    {guests.map((g) => (
                      <div key={g.id} className="bn-live-req"><Face who={g} size={40} /><span><strong>{g.name}</strong><small>Sur scène</small></span><button type="button" className="is-ghost" onClick={() => remove(g)}>Retirer</button></div>
                    ))}
                    {requests.map((r) => (
                      <div key={r.id} className="bn-live-req"><Face who={r} size={40} /><span><strong>{r.name}</strong><small>Demande à participer</small></span>
                        <button type="button" className="is-ghost" aria-label={`Refuser ${r.name}`} onClick={() => void respond(r, false)}><X size={16} /></button>
                        <button type="button" aria-label={`Accepter ${r.name}`} disabled={guests.length >= 3} onClick={() => void respond(r, true)}><Check size={16} /> Accepter</button>
                      </div>
                    ))}
                    {!guests.length && !requests.length ? <p className="bn-live-sheet__empty">Aucune demande pour l’instant. Les spectateurs peuvent demander à participer.</p> : null}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <form className="bn-live-setup" onSubmit={(e) => { e.preventDefault(); void go() }}>
            <button type="button" className="bn-live-close" aria-label="Fermer le studio" onClick={() => navigate(-1)}><X size={22} /></button>
            <div className="bn-live-setup__card">
              <p className="bn-live-setup__kicker"><span className="bn-live-badge">LIVE</span> Studio</p>
              <label htmlFor="bn-live-title">Titre du live</label>
              <input id="bn-live-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Questions-réponses du soir" maxLength={120} />
              {preview ? (
                <div style={{ display: 'flex', gap: 10, margin: '8px 0 4px' }}>
                  <button type="button" className="bn-lives__ghost" onClick={() => { m?.setMic(!mic); setMic(!mic) }}>
                    {mic ? <Mic size={16} /> : <MicOff size={16} />} {mic ? 'Micro actif' : 'Micro coupé'}
                  </button>
                  <button type="button" className="bn-lives__ghost" onClick={() => { m?.setCam(!cam); setCam(!cam) }}>
                    {cam ? <Video size={16} /> : <VideoOff size={16} />} {cam ? 'Caméra active' : 'Caméra coupée'}
                  </button>
                </div>
              ) : null}
              {error ? <p className="bn-live-error" role="alert">{error}</p> : <p className="bn-live-hint">Vos abonnés seront prévenus dès le début du live.</p>}
              <button type="submit" className="bn-lives__go" disabled={!preview}><Radio size={18} aria-hidden="true" /> Passer en direct</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

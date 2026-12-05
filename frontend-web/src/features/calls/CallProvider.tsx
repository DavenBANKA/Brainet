/**
 * Appels audio / vidéo (tête-à-tête et groupe), façon WhatsApp : sonnerie
 * entrante, écran d'appel plein écran, grille vidéo, image dans l'image,
 * micro, caméra (aussi en appel audio : on peut s'afficher sans que l'autre le
 * fasse), partage d'écran, invitation d'abonnés mutuels, durée, fin d'appel.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Mic, MicOff, MonitorUp, Phone, PhoneOff, Search, UserPlus, Users, Video, VideoOff, X } from 'lucide-react'
import { api } from '../../lib/api'
import { onRealtime } from '../../lib/realtime'
import { mediaUrl } from '../../lib/yann'
import { Mesh, ringtone, type Signal } from './rtc'
import { toast } from '../../lib/store'
import './calls.css'

type Who = { id: string; name: string; avatar_url?: string | null }
type CallInfo = { id: string; kind: 'audio' | 'video'; group: { id: string; name: string; avatar_url?: string | null } | null; from: Who; participants: string[]; joined: string[]; invited?: string[] }
type Mutual = Who & { username?: string | null }
type Phase = 'idle' | 'incoming' | 'outgoing' | 'connecting' | 'active' | 'ended'
type Start = { conversationId?: string; groupId?: string; kind: 'audio' | 'video'; title: string; avatar?: string | null }

const Ctx = createContext<{ start: (s: Start) => void; busy: boolean }>({ start: () => {}, busy: false })
export const useCalls = () => useContext(Ctx)

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function Face({ who, size }: { who?: { name: string; avatar_url?: string | null } | null; size: number }) {
  const ini = (who?.name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
  return who?.avatar_url
    ? <img className="bn-call__face" style={{ width: size, height: size }} src={mediaUrl(who.avatar_url)} alt="" />
    : <span className="bn-call__face bn-call__face--ini" style={{ width: size, height: size, fontSize: size / 2.6 }}>{ini}</span>
}

function Tile({ stream, name, muted, mirror, video, label }: { stream: MediaStream; name?: string; muted?: boolean; mirror?: boolean; video?: boolean; label?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream }, [stream])
  const hasVideo = video ?? stream.getVideoTracks().some((t) => t.enabled && t.readyState === 'live')
  return (
    <div className="bn-call__tile">
      <video ref={ref} autoPlay playsInline muted={muted} className={mirror ? 'is-mirror' : ''} hidden={!hasVideo} />
      {!hasVideo ? <div className="bn-call__tile-off"><Face who={{ name: name || '?' }} size={72} /></div> : null}
      {name ? <span className="bn-call__tile-name">{name}{label ? ` · ${label}` : ''}</span> : null}
    </div>
  )
}

export function CallProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [call, setCall] = useState<CallInfo | null>(null)
  const [title, setTitle] = useState<{ name: string; avatar_url?: string | null }>({ name: '' })
  const [, setTick] = useState(0)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [sharing, setSharing] = useState(false)
  const [invite, setInvite] = useState(false)
  const [by, setBy] = useState<Who | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [note, setNote] = useState('')
  const mesh = useRef<Mesh | null>(null)
  const me = useRef('')
  const names = useRef(new Map<string, string>())
  const stopRing = useRef<() => void>(() => {})
  const callRef = useRef<CallInfo | null>(null)
  callRef.current = call

  const reset = useCallback((message = 'Appel terminé') => {
    stopRing.current()
    mesh.current?.close()
    mesh.current = null
    setNote(message)
    setPhase('ended')
    setInvite(false)
    window.setTimeout(() => { setPhase('idle'); setCall(null); setSeconds(0); setSharing(false); setMic(true); setCam(true); setBy(null) }, 1600)
  }, [])

  const engine = useCallback((c: CallInfo, ice: RTCIceServer[]) => {
    const m = new Mesh({ callId: c.id }, ice, true)
    m.onChange = () => {
      setTick((t) => t + 1)
      if (m.remote.size && callRef.current) { stopRing.current(); setPhase('active') }
    }
    mesh.current = m
    return m
  }, [])

  const start = useCallback(async (s: Start) => {
    if (phase !== 'idle') return
    setTitle({ name: s.title, avatar_url: s.avatar })
    setPhase('outgoing')
    setNote('')
    try {
      const r = await api<{ call: CallInfo; me: string; iceServers: RTCIceServer[]; existing?: boolean }>('/rtc/calls', { method: 'POST', body: JSON.stringify({ conversationId: s.conversationId, groupId: s.groupId, kind: s.kind }) })
      me.current = r.me
      setCall(r.call)
      setCam(s.kind === 'video')
      const m = engine(r.call, r.iceServers)
      await m.startLocal(s.kind === 'video')
      if (r.existing) {
        const j = await api<{ peers: Who[]; iceServers: RTCIceServer[] }>(`/rtc/calls/${r.call.id}/accept`, { method: 'POST', body: '{}' })
        for (const p of j.peers) { names.current.set(p.id, p.name); void m.call(p.id) }
        setPhase('connecting')
      } else {
        stopRing.current = ringtone()
      }
    } catch (e) {
      reset(e instanceof Error && e.message ? e.message : 'Appel impossible')
    }
  }, [phase, engine, reset])

  const accept = useCallback(async () => {
    const c = callRef.current
    if (!c) return
    stopRing.current()
    setPhase('connecting')
    try {
      const r = await api<{ me: string; peers: Who[]; iceServers: RTCIceServer[] }>(`/rtc/calls/${c.id}/accept`, { method: 'POST', body: '{}' })
      me.current = r.me
      const m = engine(c, r.iceServers)
      setCam(c.kind === 'video')
      await m.startLocal(c.kind === 'video')
      for (const p of r.peers) { names.current.set(p.id, p.name); await m.call(p.id) }
    } catch (e) {
      reset(e instanceof Error && e.message ? e.message : 'Connexion impossible')
    }
  }, [engine, reset])

  const decline = useCallback(() => {
    const c = callRef.current
    if (c) void api(`/rtc/calls/${c.id}/decline`, { method: 'POST', body: '{}' }).catch(() => undefined)
    reset('Appel refusé')
  }, [reset])

  const hangup = useCallback(() => {
    const c = callRef.current
    if (c) void api(`/rtc/calls/${c.id}/leave`, { method: 'POST', body: '{}' }).catch(() => undefined)
    reset()
  }, [reset])

  // Événements temps réel.
  useEffect(() => onRealtime((e) => {
    const d = e.data as Record<string, unknown>
    const c = callRef.current
    if (e.type === 'call:incoming') {
      const info = d.call as CallInfo
      if (c || phase !== 'idle') { void api(`/rtc/calls/${info.id}/decline`, { method: 'POST', body: '{}' }).catch(() => undefined); return }
      const hote = (d.invitedBy as Who | undefined) || null
      names.current.set(info.from.id, info.from.name)
      setCall(info)
      setBy(hote)
      setTitle(info.group ? { name: info.group.name, avatar_url: info.group.avatar_url } : hote ? { name: hote.name, avatar_url: hote.avatar_url } : { name: info.from.name, avatar_url: info.from.avatar_url })
      setPhase('incoming')
      stopRing.current = ringtone()
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(`${info.from.name}`, { body: info.kind === 'video' ? 'Appel vidéo entrant' : 'Appel audio entrant' })
      return
    }
    if (!c || d.callId !== c.id) return
    if (e.type === 'call:signal') void mesh.current?.handle(String(d.from), d.data as Signal)
    if (e.type === 'call:joined') {
      const m = d.member as Who
      names.current.set(m.id, m.name)
      setCall((prev) => (prev ? { ...prev, joined: [...new Set([...prev.joined, m.id])], invited: (prev.invited || []).filter((x) => x !== m.id) } : prev))
      if (m.id !== me.current) setPhase((p) => (p === 'outgoing' ? 'connecting' : p))
    }
    if (e.type === 'call:left') {
      const mid = String(d.memberId)
      mesh.current?.drop(mid)
      setCall((prev) => (prev ? { ...prev, joined: prev.joined.filter((x) => x !== mid) } : prev))
      if (!c.group && !mesh.current?.peers.size) reset()
    }
    if (e.type === 'call:invited') {
      const m = d.member as Who
      names.current.set(m.id, m.name)
      setCall((prev) => (prev ? { ...prev, invited: [...new Set([...(prev.invited || []), m.id])] } : prev))
      toast(`${m.name} est invité(e) à l’appel`)
    }
    if (e.type === 'call:invite-expired') {
      const mid = String(d.memberId)
      setCall((prev) => (prev ? { ...prev, invited: (prev.invited || []).filter((x) => x !== mid) } : prev))
      toast(`${names.current.get(mid) || 'L’invité'} n’a pas répondu`)
    }
    if (e.type === 'call:declined' && d.memberId !== me.current) {
      if (!c.group && !mesh.current?.peers.size) reset('Appel refusé')
      else toast(`${names.current.get(String(d.memberId)) || 'L’invité'} a refusé l’appel`)
    }
    if (e.type === 'call:ended') reset(d.reason === 'no-answer' ? 'Pas de réponse' : 'Appel terminé')
  }), [phase, reset])

  // Durée de l'appel.
  useEffect(() => {
    if (phase !== 'active') return
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [phase])

  /** Caméra : aussi en appel audio (on s'affiche sans que l'autre ait à le faire). */
  const toggleCam = async () => {
    const m = mesh.current
    if (!m) return
    if (cam) {
      if (!sharing) { const t = m.video; await m.setVideo(null); t?.stop() }
      setCam(false)
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } })
      const t = s.getVideoTracks()[0]
      if (!sharing) await m.setVideo(t)
      else camTrack.current = t
      setCam(true)
    } catch { toast('Autorisez la caméra pour l’activer.') }
  }

  const camTrack = useRef<MediaStreamTrack | null>(null)
  const share = async () => {
    const m = mesh.current
    if (!m) return
    const stop = async () => {
      const ecran = m.video
      const back = camTrack.current
      camTrack.current = null
      await m.setVideo(cam && back ? back : null)
      ecran?.stop()
      setSharing(false)
    }
    if (sharing) return stop()
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const track = s.getVideoTracks()[0]
      camTrack.current = m.video
      await m.setVideo(track, true)
      setSharing(true)
      track.onended = () => { void stop() }
    } catch { /* partage annulé */ }
  }

  const value = useMemo(() => ({ start: (s: Start) => void start(s), busy: phase !== 'idle' }), [start, phase])
  const m = mesh.current
  const remotes = m ? [...m.remote.entries()] : []
  const remoteVideo = remotes.some(([id]) => m?.hasVideo(id))
  const localVideo = Boolean(m?.video)
  const visio = remoteVideo || localVideo || (call?.kind === 'video' && remotes.length > 0)
  const video = call?.kind === 'video'
  const status = phase === 'incoming' ? (by ? `vous invite à un appel ${video ? 'vidéo' : 'audio'}` : video ? 'Appel vidéo entrant…' : 'Appel audio entrant…')
    : phase === 'outgoing' ? 'Sonnerie…' : phase === 'connecting' ? 'Connexion…' : phase === 'ended' ? note : m?.reconnecting ? 'Reconnexion…' : fmt(seconds)
  const canShare = typeof navigator !== 'undefined' && 'getDisplayMedia' in (navigator.mediaDevices || {})

  return (
    <Ctx.Provider value={value}>
      {children}
      {phase === 'incoming' && call ? (
        <div className="bn-call-in" role="alertdialog" aria-label={`${title.name} vous appelle`}>
          <div className="bn-call-in__who">
            <span className="bn-call-in__pulse"><Face who={title} size={64} /></span>
            <div>
              <p className="bn-call-in__name">{title.name}</p>
              <p className="bn-call-in__kind">{call.group ? `${call.from.name} · ` : ''}{status}</p>
            </div>
          </div>
          <div className="bn-call-in__actions">
            <button type="button" className="bn-call__btn is-red" aria-label="Refuser" onClick={decline}><PhoneOff size={24} /></button>
            <button type="button" className="bn-call__btn is-green" aria-label="Accepter" onClick={() => void accept()}>{video ? <Video size={24} /> : <Phone size={24} />}</button>
          </div>
        </div>
      ) : null}
      {phase !== 'idle' && phase !== 'incoming' ? (
        <div className={'bn-call' + (visio && remotes.length ? ' is-video' : '')} role="dialog" aria-modal="true" aria-label={`Appel avec ${title.name}`}>
          <div className="bn-call__bg" aria-hidden="true">{title.avatar_url ? <img src={mediaUrl(title.avatar_url)} alt="" /> : null}</div>
          {visio && remotes.length ? (
            <div className={`bn-call__grid n${Math.min(remotes.length, 4)}`}>
              {remotes.map(([id, s]) => <Tile key={id} stream={s} name={names.current.get(id)} video={m?.hasVideo(id)} label={m?.states.get(id)?.screen ? 'écran partagé' : undefined} />)}
            </div>
          ) : (
            <div className="bn-call__center">
              <Face who={title} size={132} />
              <h2 className="bn-call__name">{title.name}</h2>
              <p className="bn-call__status" aria-live="polite">{status}</p>
              {remotes.length > 1 || call?.group ? <p className="bn-call__count"><Users size={15} aria-hidden="true" /> {remotes.length + 1} participants</p> : null}
            </div>
          )}
          {/* Audio des participants (toujours joué, même sans vidéo à l'écran). */}
          {!(visio && remotes.length) ? remotes.map(([id, s]) => <AudioOut key={id} stream={s} />) : null}
          {visio && remotes.length ? <p className="bn-call__badge" aria-live="polite">{title.name} · {status}</p> : null}
          {localVideo && m?.local ? <div className="bn-call__pip"><Tile stream={m.local} muted mirror={!sharing} video name="Vous" label={sharing ? 'écran partagé' : undefined} /></div> : null}
          {phase !== 'ended' ? (
            <div className="bn-call__bar" role="toolbar" aria-label="Commandes de l’appel">
              <button type="button" className={'bn-call__btn' + (mic ? '' : ' is-off')} aria-pressed={!mic} aria-label={mic ? 'Couper le micro' : 'Activer le micro'} onClick={() => { m?.setMic(!mic); setMic(!mic) }}>{mic ? <Mic size={22} /> : <MicOff size={22} />}</button>
              <button type="button" className={'bn-call__btn' + (cam ? ' is-on' : '')} aria-pressed={cam} aria-label={cam ? 'Couper ma caméra' : 'Activer ma caméra'} onClick={() => void toggleCam()}>{cam ? <Video size={22} /> : <VideoOff size={22} />}</button>
              {canShare ? <button type="button" className={'bn-call__btn' + (sharing ? ' is-on' : '')} aria-pressed={sharing} aria-label={sharing ? 'Arrêter le partage d’écran' : 'Partager l’écran'} onClick={() => void share()}><MonitorUp size={22} /></button> : null}
              <button type="button" className="bn-call__btn" aria-label="Inviter quelqu’un" disabled={phase !== 'active' && phase !== 'connecting'} onClick={() => setInvite(true)}><UserPlus size={22} /></button>
              <button type="button" className="bn-call__btn is-red" aria-label="Raccrocher" onClick={hangup}><PhoneOff size={24} /></button>
            </div>
          ) : null}
          {invite && call ? <InvitePanel callId={call.id} exclude={new Set([...remotes.map(([id]) => id), ...call.joined, me.current])} pending={new Set(call.invited || [])} onClose={() => setInvite(false)} /> : null}
        </div>
      ) : null}
    </Ctx.Provider>
  )
}

/** Fenêtre « Inviter » : abonnés mutuels ; un clic fait sonner la personne. */
function InvitePanel({ callId, exclude, pending, onClose }: { callId: string; exclude: Set<string>; pending: Set<string>; onClose: () => void }) {
  const [list, setList] = useState<Mutual[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [sent, setSent] = useState<Set<string>>(() => new Set(pending))
  useEffect(() => {
    api<Mutual[]>('/rtc/mutuals').then(setList).catch((e) => { setList([]); setError(e instanceof Error ? e.message : 'Liste indisponible') })
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const inviter = async (p: Mutual) => {
    try {
      await api(`/rtc/calls/${callId}/invite`, { method: 'POST', body: JSON.stringify({ memberId: p.id }) })
      setSent((s) => new Set(s).add(p.id))
    } catch (e) { toast(e instanceof Error ? e.message : 'Invitation impossible') }
  }
  const t = q.trim().toLowerCase()
  const shown = (list || []).filter((p) => !exclude.has(p.id)).filter((p) => !t || p.name.toLowerCase().includes(t) || String(p.username || '').toLowerCase().includes(t))
  return (
    <div className="bn-call-invite" role="dialog" aria-modal="true" aria-label="Inviter dans l’appel" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bn-call-invite__card">
        <header>
          <div><h3>Inviter dans l’appel</h3><p>Vos abonnés mutuels</p></div>
          <button type="button" className="bn-call-invite__x" aria-label="Fermer" onClick={onClose}><X size={20} /></button>
        </header>
        <label className="bn-call-invite__search"><Search size={16} aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher un abonné mutuel" autoFocus /></label>
        <ul>
          {list === null ? <li className="bn-call-invite__empty">Chargement…</li> : error ? <li className="bn-call-invite__empty">{error}</li> : !shown.length ? (
            <li className="bn-call-invite__empty">{t ? 'Aucun résultat' : 'Aucun abonné mutuel à inviter. Il faut se suivre l’un l’autre.'}</li>
          ) : shown.map((p) => (
            <li key={p.id}>
              <Face who={p} size={44} />
              <span className="bn-call-invite__who"><strong>{p.name}</strong>{p.username ? <small>@{p.username}</small> : null}</span>
              <button type="button" className={sent.has(p.id) ? 'is-sent' : ''} disabled={sent.has(p.id)} onClick={() => void inviter(p)}>{sent.has(p.id) ? 'Sonnerie…' : 'Inviter'}</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function AudioOut({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null)
  useEffect(() => { if (ref.current) ref.current.srcObject = stream }, [stream])
  return <audio ref={ref} autoPlay />
}

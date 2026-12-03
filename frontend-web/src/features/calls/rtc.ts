/**
 * Moteur WebRTC (appels et lives) : un RTCPeerConnection par participant
 * (maillage), signalisation par l'API (/rtc/signal) et le flux temps réel.
 * Celui qui arrive envoie les offres ; les présents répondent.
 *
 * Chaque connexion d'appel garde une voie vidéo, même en appel audio : ouvrir sa
 * caméra ou partager son écran remplace simplement la piste envoyée (sans
 * renégociation), et un message « state » prévient les autres.
 */
import { api } from '../../lib/api'

export type Signal =
  | { type: 'offer'; sdp: string; reset?: boolean }
  | { type: 'answer'; sdp: string }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }
  | { type: 'state'; cam: boolean; screen: boolean }

export type RemoteState = { cam: boolean; screen: boolean }

export class Mesh {
  peers = new Map<string, RTCPeerConnection>()
  remote = new Map<string, MediaStream>()
  states = new Map<string, RemoteState>()
  local: MediaStream | null = null
  /** Piste vidéo envoyée (caméra ou écran), null si aucune. */
  video: MediaStreamTrack | null = null
  screen = false
  onChange: () => void = () => {}
  private pending = new Map<string, RTCIceCandidateInit[]>()
  private reconnectTimers = new Map<string, number>()
  private restarted = new Set<string>()

  /** `videoSlot` : réserver une voie vidéo (appels), pour ouvrir la caméra en cours d'appel. */
  constructor(private target: { callId?: string; liveId?: string }, private ice: RTCIceServer[], private videoSlot = false) {}

  get reconnecting() {
    for (const pc of this.peers.values()) {
      if (pc.iceConnectionState === 'disconnected' || pc.connectionState === 'disconnected') return true
    }
    return false
  }

  async startLocal(video: boolean, audio = true) {
    this.local = await navigator.mediaDevices.getUserMedia({
      audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false,
      video: video ? { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' } : false,
    })
    this.video = this.local.getVideoTracks()[0] || null
    this.onChange()
    return this.local
  }

  private send(to: string, data: Signal) {
    return api('/rtc/signal', { method: 'POST', body: JSON.stringify({ ...this.target, to, data }) }).catch(() => undefined)
  }

  private clearReconnect(id: string) {
    const t = this.reconnectTimers.get(id)
    if (t) { window.clearTimeout(t); this.reconnectTimers.delete(id) }
  }

  private scheduleIceRestart(id: string, pc: RTCPeerConnection) {
    if (this.reconnectTimers.has(id) || this.restarted.has(id)) return
    const timer = window.setTimeout(async () => {
      this.reconnectTimers.delete(id)
      if (this.peers.get(id) !== pc) return
      if (!['disconnected', 'failed'].includes(pc.iceConnectionState) && !['disconnected', 'failed'].includes(pc.connectionState)) return
      this.restarted.add(id)
      try {
        const offer = await pc.createOffer({ iceRestart: true })
        await pc.setLocalDescription(offer)
        await this.send(id, { type: 'offer', sdp: offer.sdp || '' })
      } catch {
        this.drop(id)
      }
    }, 2500)
    this.reconnectTimers.set(id, timer)
  }

  private peer(id: string, receiveOnly = false) {
    let pc = this.peers.get(id)
    if (pc) return pc
    pc = new RTCPeerConnection({
      iceServers: this.ice,
      iceCandidatePoolSize: 4,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
    })
    this.peers.set(id, pc)
    if (this.local) for (const t of this.local.getTracks()) pc.addTrack(t, this.local)
    else if (receiveOnly) { pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' }) }
    pc.onicecandidate = (e) => { if (e.candidate) void this.send(id, { type: 'candidate', candidate: e.candidate.toJSON() }) }
    pc.ontrack = (e) => {
      const s = this.remote.get(id) || e.streams[0] || new MediaStream()
      if (!s.getTracks().includes(e.track)) s.addTrack(e.track)
      e.track.onmute = () => this.onChange()
      e.track.onunmute = () => this.onChange()
      e.track.onended = () => this.onChange()
      this.remote.set(id, s)
      this.onChange()
    }
    pc.oniceconnectionstatechange = () => {
      if (!pc) return
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        this.clearReconnect(id)
        this.restarted.delete(id)
      } else if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
        this.scheduleIceRestart(id, pc)
      }
      this.onChange()
    }
    pc.onconnectionstatechange = () => {
      if (!pc) return
      if (pc.connectionState === 'connected') {
        this.clearReconnect(id)
        this.restarted.delete(id)
      } else if (pc.connectionState === 'disconnected') {
        this.scheduleIceRestart(id, pc)
      } else if (pc.connectionState === 'failed') {
        if (!this.restarted.has(id)) this.scheduleIceRestart(id, pc)
        else this.drop(id)
      } else if (pc.connectionState === 'closed') {
        this.drop(id)
      }
      this.onChange()
    }
    return pc
  }

  private videoTransceiver(pc: RTCPeerConnection) {
    return pc.getTransceivers().find((t) => t.receiver.track?.kind === 'video' && t.currentDirection !== 'stopped')
  }

  /** Arrivant : offre vers un participant déjà présent (`reset` : on repart d'une connexion neuve). */
  async call(id: string, reset = false) {
    if (reset) this.drop(id)
    const pc = this.peer(id)
    if (this.videoSlot && !this.local?.getVideoTracks().length && !this.videoTransceiver(pc)) {
      const t = pc.addTransceiver('video', { direction: 'sendrecv' })
      if (this.video) await t.sender.replaceTrack(this.video)
    }
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await this.send(id, { type: 'offer', sdp: offer.sdp || '', ...(reset && { reset: true }) })
  }

  async handle(from: string, s: Signal, receiveOnly = false) {
    if (s.type === 'state') {
      this.states.set(from, { cam: s.cam, screen: s.screen })
      this.onChange()
      return
    }
    if (s.type === 'offer' && s.reset) this.drop(from)
    const pc = this.peer(from, receiveOnly)
    if (s.type === 'offer') {
      // Protection glare SDP : si une offre locale est déjà en cours, rollback propre.
      if (pc.signalingState !== 'stable') {
        await pc.setLocalDescription({ type: 'rollback' }).catch(() => undefined)
      }
      await pc.setRemoteDescription({ type: 'offer', sdp: s.sdp })
      // Voie vidéo réservée par l'autre : on peut y envoyer notre caméra plus tard.
      if (this.videoSlot) {
        const t = this.videoTransceiver(pc)
        if (t && t.direction === 'recvonly') t.direction = 'sendrecv'
        if (t && this.video && t.sender.track !== this.video) await t.sender.replaceTrack(this.video)
      }
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await this.send(from, { type: 'answer', sdp: answer.sdp || '' })
      for (const c of this.pending.get(from) || []) await pc.addIceCandidate(c).catch(() => undefined)
      this.pending.delete(from)
      if (this.videoSlot) void this.send(from, { type: 'state', cam: Boolean(this.video) && !this.screen, screen: this.screen })
    } else if (s.type === 'answer') {
      if (pc.signalingState !== 'have-local-offer') return
      await pc.setRemoteDescription({ type: 'answer', sdp: s.sdp })
      for (const c of this.pending.get(from) || []) await pc.addIceCandidate(c).catch(() => undefined)
      this.pending.delete(from)
      if (this.videoSlot) void this.send(from, { type: 'state', cam: Boolean(this.video) && !this.screen, screen: this.screen })
    } else if (s.type === 'candidate') {
      if (pc.remoteDescription) await pc.addIceCandidate(s.candidate).catch(() => undefined)
      else this.pending.set(from, [...(this.pending.get(from) || []), s.candidate])
    }
  }

  drop(id: string) {
    this.clearReconnect(id)
    this.restarted.delete(id)
    this.peers.get(id)?.close()
    this.peers.delete(id)
    this.remote.delete(id)
    this.states.delete(id)
    this.pending.delete(id)
    this.onChange()
  }

  setMic(on: boolean) { this.local?.getAudioTracks().forEach((t) => { t.enabled = on }) }
  setCam(on: boolean) { this.local?.getVideoTracks().forEach((t) => { t.enabled = on }) }

  /** Remote : a-t-il une image à montrer ? */
  hasVideo(id: string) {
    const st = this.states.get(id)
    if (st && !st.cam && !st.screen) return false
    return Boolean(this.remote.get(id)?.getVideoTracks().some((t) => t.readyState === 'live' && !t.muted))
  }

  /**
   * Envoie une autre image (caméra, écran) ou rien (`null`) à tout le monde,
   * puis prévient les autres. La piste précédente n'est pas arrêtée ici.
   */
  async setVideo(track: MediaStreamTrack | null, screen = false) {
    this.video = track
    this.screen = Boolean(track) && screen
    for (const pc of this.peers.values()) {
      const t = this.videoTransceiver(pc)
      const sender = t?.sender || pc.getSenders().find((x) => x.track?.kind === 'video')
      await sender?.replaceTrack(track).catch(() => undefined)
    }
    if (this.local) {
      for (const t of this.local.getVideoTracks()) this.local.removeTrack(t)
      if (track) this.local.addTrack(track)
    }
    for (const id of this.peers.keys()) void this.send(id, { type: 'state', cam: Boolean(track) && !screen, screen: this.screen })
    this.onChange()
  }

  /** Remplace la piste vidéo envoyée (lives : partage d'écran, autre caméra). */
  async replaceVideo(track: MediaStreamTrack) {
    for (const pc of this.peers.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
      await sender?.replaceTrack(track)
    }
  }

  close() {
    for (const id of [...this.peers.keys()]) this.drop(id)
    this.local?.getTracks().forEach((t) => t.stop())
    this.video?.stop()
    this.local = null
    this.video = null
  }
}

/** Petite sonnerie générée (pas de fichier audio). */
export function ringtone() {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return () => {}
  const ctx = new AC()
  let stopped = false
  const beep = () => {
    if (stopped) return
    for (const [f, t] of [[880, 0], [660, 0.18]] as const) {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = f; o.type = 'sine'
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16)
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.17)
    }
  }
  beep()
  const timer = window.setInterval(beep, 1600)
  return () => { stopped = true; window.clearInterval(timer); void ctx.close() }
}

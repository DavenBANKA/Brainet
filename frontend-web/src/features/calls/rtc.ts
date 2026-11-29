/**
 * Moteur WebRTC (appels et lives) : un RTCPeerConnection par participant
 * (maillage), signalisation par l'API (/rtc/signal) et le flux temps réel.
 * Celui qui arrive envoie les offres ; les présents répondent.
 */
import { api } from '../../lib/api'

export type Signal = { type: 'offer' | 'answer'; sdp: string } | { type: 'candidate'; candidate: RTCIceCandidateInit }

export class Mesh {
  peers = new Map<string, RTCPeerConnection>()
  remote = new Map<string, MediaStream>()
  local: MediaStream | null = null
  onChange: () => void = () => {}
  private pending = new Map<string, RTCIceCandidateInit[]>()

  constructor(private target: { callId?: string; liveId?: string }, private ice: RTCIceServer[]) {}

  async startLocal(video: boolean, audio = true) {
    this.local = await navigator.mediaDevices.getUserMedia({
      audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false,
      video: video ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false,
    })
    this.onChange()
    return this.local
  }

  private send(to: string, data: Signal) {
    return api('/rtc/signal', { method: 'POST', body: JSON.stringify({ ...this.target, to, data }) }).catch(() => undefined)
  }

  private peer(id: string, receiveOnly = false) {
    let pc = this.peers.get(id)
    if (pc) return pc
    pc = new RTCPeerConnection({ iceServers: this.ice })
    this.peers.set(id, pc)
    if (this.local) for (const t of this.local.getTracks()) pc.addTrack(t, this.local)
    else if (receiveOnly) { pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' }) }
    pc.onicecandidate = (e) => { if (e.candidate) void this.send(id, { type: 'candidate', candidate: e.candidate.toJSON() }) }
    pc.ontrack = (e) => {
      const s = e.streams[0] || new MediaStream([e.track])
      this.remote.set(id, s)
      this.onChange()
    }
    pc.onconnectionstatechange = () => {
      if (pc && ['failed', 'closed'].includes(pc.connectionState)) this.drop(id)
      this.onChange()
    }
    return pc
  }

  /** Arrivant : offre vers un participant déjà présent. */
  async call(id: string) {
    const pc = this.peer(id)
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await this.send(id, { type: 'offer', sdp: offer.sdp || '' })
  }

  async handle(from: string, s: Signal, receiveOnly = false) {
    const pc = this.peer(from, receiveOnly)
    if (s.type === 'offer') {
      await pc.setRemoteDescription({ type: 'offer', sdp: s.sdp })
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await this.send(from, { type: 'answer', sdp: answer.sdp || '' })
      for (const c of this.pending.get(from) || []) await pc.addIceCandidate(c).catch(() => undefined)
      this.pending.delete(from)
    } else if (s.type === 'answer') {
      await pc.setRemoteDescription({ type: 'answer', sdp: s.sdp })
      for (const c of this.pending.get(from) || []) await pc.addIceCandidate(c).catch(() => undefined)
      this.pending.delete(from)
    } else if (s.type === 'candidate') {
      if (pc.remoteDescription) await pc.addIceCandidate(s.candidate).catch(() => undefined)
      else this.pending.set(from, [...(this.pending.get(from) || []), s.candidate])
    }
  }

  drop(id: string) {
    this.peers.get(id)?.close()
    this.peers.delete(id)
    this.remote.delete(id)
    this.onChange()
  }

  setMic(on: boolean) { this.local?.getAudioTracks().forEach((t) => { t.enabled = on }) }
  setCam(on: boolean) { this.local?.getVideoTracks().forEach((t) => { t.enabled = on }) }

  /** Remplace la piste vidéo envoyée (partage d'écran, autre caméra). */
  async replaceVideo(track: MediaStreamTrack) {
    for (const pc of this.peers.values()) {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
      await sender?.replaceTrack(track)
    }
  }

  close() {
    for (const id of [...this.peers.keys()]) this.drop(id)
    this.local?.getTracks().forEach((t) => t.stop())
    this.local = null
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

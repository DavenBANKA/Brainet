/**
 * Fonctions de la messagerie reprises de l'app mobile :
 * panneau d'émojis complet, messages vocaux (enregistrement + lecteur), visionneuse plein écran,
 * liens cliquables (liens Yann ouverts dans le site), menu des pièces jointes.
 */
import { Camera, FileText, Image as ImageIcon, Mic, Pause, Play, Send, Trash2, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

/* ───────── Émojis ───────── */

const Picker = lazy(() => import('emoji-picker-react'))

export function EmojiPanel({ onPick }: { onPick: (emoji: string) => void }) {
  const sombre = typeof document !== 'undefined' && document.documentElement.dataset.theme !== 'light'
  return (
    <div className="bn-wa-emojis">
      <Suspense fallback={<p className="bn-wa-note">Chargement des émojis…</p>}>
        <Picker
          onEmojiClick={(e) => onPick(e.emoji)}
          width="100%"
          height={320}
          lazyLoadEmojis
          emojiStyle={"native" as never}
          searchPlaceholder="Rechercher un émoji"
          previewConfig={{ showPreview: false }}
          skinTonesDisabled={false}
          theme={(sombre ? 'dark' : 'light') as never}
          categories={[
            { category: 'suggested', name: 'Récents' },
            { category: 'smileys_people', name: 'Smileys et personnes' },
            { category: 'animals_nature', name: 'Animaux et nature' },
            { category: 'food_drink', name: 'Nourriture et boissons' },
            { category: 'travel_places', name: 'Voyages et lieux' },
            { category: 'activities', name: 'Activités' },
            { category: 'objects', name: 'Objets' },
            { category: 'symbols', name: 'Symboles' },
            { category: 'flags', name: 'Drapeaux' },
          ] as never}
        />
      </Suspense>
    </div>
  )
}

/* ───────── Messages vocaux ───────── */

const duree = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Enregistreur vocal (micro du navigateur). */
export function useVoiceRecorder() {
  const [state, setState] = useState<'idle' | 'recording'>('idle')
  const [seconds, setSeconds] = useState(0)
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const timer = useRef<number | undefined>(undefined)
  const done = useRef<((b: Blob | null) => void) | null>(null)

  const stopTracks = () => rec.current?.stream.getTracks().forEach((t) => t.stop())

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('Votre navigateur ne permet pas d’enregistrer un message vocal.')
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) }
    catch { throw new Error('Autorisez l’accès au micro pour enregistrer un message vocal.') }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m)) || ''
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    chunks.current = []
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data) }
    r.onstop = () => {
      const blob = chunks.current.length ? new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }) : null
      done.current?.(blob)
      done.current = null
    }
    rec.current = r
    r.start(250)
    setSeconds(0)
    setState('recording')
    const t0 = Date.now()
    timer.current = window.setInterval(() => setSeconds((Date.now() - t0) / 1000), 200)
  }

  function finish(keep: boolean): Promise<Blob | null> {
    window.clearInterval(timer.current)
    setState('idle')
    const r = rec.current
    rec.current = null
    if (!r || r.state === 'inactive') { return Promise.resolve(null) }
    return new Promise((resolve) => {
      done.current = (b) => { r.stream.getTracks().forEach((t) => t.stop()); resolve(keep ? b : null) }
      r.stop()
    })
  }

  useEffect(() => () => { window.clearInterval(timer.current); stopTracks() }, [])
  return { state, seconds, start, send: () => finish(true), cancel: () => finish(false) }
}

/** Barre d'enregistrement (remplace la saisie pendant l'enregistrement). */
export function VoiceBar({ seconds, onCancel, onSend }: { seconds: number; onCancel: () => void; onSend: () => void }) {
  return (
    <div className="bn-wa-voicebar" role="group" aria-label="Enregistrement d’un message vocal">
      <button type="button" className="bn-wa-icon" aria-label="Annuler l’enregistrement" title="Annuler" onClick={onCancel}><Trash2 size={20} /></button>
      <span className="bn-wa-voicebar__dot" aria-hidden="true" />
      <span className="bn-wa-voicebar__time">{duree(seconds)}</span>
      <span className="bn-wa-voicebar__hint">Enregistrement…</span>
      <button type="button" className="bn-wa-send" aria-label="Envoyer le message vocal" title="Envoyer" onClick={onSend}><Send size={19} /></button>
    </div>
  )
}

export const MicButton = ({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) => (
  <button type="button" className="bn-wa-send" aria-label="Enregistrer un message vocal" title="Message vocal" onClick={onClick} disabled={disabled}><Mic size={20} /></button>
)

const BARRES = 36
/** Lecteur de message vocal : lecture/pause, onde, durée (comme l'app). */
export function VoiceNote({ url, mine }: { url: string; mine: boolean }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [len, setLen] = useState(0)
  // Onde stable dérivée de l'adresse (pas d'analyse du son).
  const barres = useRef<number[]>([])
  if (!barres.current.length) {
    let h = 0
    for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) | 0
    barres.current = Array.from({ length: BARRES }, (_, i) => { h = (h * 1103515245 + 12345 + i) | 0; return 0.25 + (Math.abs(h) % 75) / 100 })
  }
  const ratio = len ? Math.min(1, pos / len) : 0
  const toggle = () => { const a = audio.current; if (!a) return; if (a.paused) void a.play(); else a.pause() }
  return (
    <div className={'bn-wa-voice' + (mine ? ' is-mine' : '')}>
      <button type="button" className="bn-wa-voice__play" aria-label={playing ? 'Pause' : 'Écouter'} onClick={toggle}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <div className="bn-wa-voice__wave" role="slider" aria-label="Position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} tabIndex={0}
        onClick={(e) => { const a = audio.current; if (!a || !len) return; const r = e.currentTarget.getBoundingClientRect(); a.currentTime = ((e.clientX - r.left) / r.width) * len }}>
        {barres.current.map((b, i) => <span key={i} style={{ height: `${Math.round(b * 100)}%` }} className={i / BARRES < ratio ? 'is-on' : ''} />)}
      </div>
      <span className="bn-wa-voice__time">{duree(playing || pos ? pos : len)}</span>
      <audio ref={audio} src={url} preload="metadata"
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) setLen(d) }}
        onDurationChange={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) setLen(d) }}
        onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setPos(0) }} />
    </div>
  )
}

/* ───────── Visionneuse plein écran ───────── */

export function MediaViewer({ url, type, onClose }: { url: string; type: 'image' | 'video'; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return createPortal(
    <div className="bn-wa-viewer" role="dialog" aria-modal="true" aria-label="Média" onClick={onClose}>
      <button type="button" className="bn-wa-viewer__close" aria-label="Fermer" onClick={onClose}><X size={24} /></button>
      <div onClick={(e) => e.stopPropagation()}>
        {type === 'image' ? <img src={url} alt="" /> : <video src={url} controls autoPlay playsInline />}
      </div>
    </div>,
    document.body,
  )
}

/* ───────── Liens ───────── */

const LIEN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"»])/gi
const SITES_YANN = ['yann.horyzonshq.tech', 'lebrainet.com', 'www.lebrainet.com']

/** Texte avec liens cliquables ; un lien Yann s'ouvre dans le site (comme l'app). */
export function Linkified({ text }: { text: string }) {
  const navigate = useNavigate()
  const parts: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LIEN)) {
    const i = m.index ?? 0
    if (i > last) parts.push(text.slice(last, i))
    const href = m[0]
    let interne: string | null = null
    try { const u = new URL(href); if (SITES_YANN.includes(u.hostname) || u.origin === window.location.origin) interne = u.pathname + u.search + u.hash } catch { /* lien invalide */ }
    parts.push(
      <a key={i} href={href} target={interne ? undefined : '_blank'} rel="noopener noreferrer" className="bn-wa-linktext"
        onClick={(e) => { e.stopPropagation(); if (interne) { e.preventDefault(); navigate(interne) } }}>{href}</a>,
    )
    last = i + href.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

/* ───────── Pièces jointes ───────── */

export function AttachMenu({ onPick, onClose }: { onPick: (accept: string, capture?: boolean) => void; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const tactile = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  return (
    <>
      <div className="bn-wa-menu-voile is-clear" onClick={onClose} />
      <div role="menu" className="bn-wa-attach">
        <button type="button" role="menuitem" onClick={() => onPick('image/*,video/*')}><ImageIcon size={18} /> Photo ou vidéo</button>
        {tactile ? <button type="button" role="menuitem" onClick={() => onPick('image/*', true)}><Camera size={18} /> Prendre une photo</button> : null}
        <button type="button" role="menuitem" onClick={() => onPick('.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,audio/*')}><FileText size={18} /> Document</button>
      </div>
    </>
  )
}

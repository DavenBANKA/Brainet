/** Moments réels (publications « moment » des dernières 24 h), regroupés par auteur, avec visionneuse. */
import { MomentCaption } from './MomentCaption'
import { ChevronLeft, ChevronRight, Pause, Play, Send, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import './moments.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { invalidate, useApi } from '../../lib/useApi'
import { toast } from '../../lib/store'
import { deletePost, fetchFeed, relativeTime, replyToMoment, type FeedPost } from '../../lib/yann'
import { useMe } from '../../lib/session'
import type { Person } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { MomentsRow } from './FeedParts'
import { VerifiedMark } from '../../ui/VerifiedMark'
import { prefStorage } from '../../lib/consent'

type Story = { person: Person; items: FeedPost[]; mine: boolean }
const DAY = 24 * 3600 * 1000

async function fetchMoments() {
  const posts = await fetchFeed({ mediaType: 'moment', limit: 60 })
  const now = Date.now()
  return posts.filter((p) => {
    const exp = (p.raw as { extra?: { expiresAt?: string } }).extra?.expiresAt
    return exp ? new Date(exp).getTime() > now : now - new Date(p.raw.created_at).getTime() < DAY
  })
}

const seenKey = 'brainet-moments-vus'
const readSeen = (): string[] => { try { return JSON.parse(prefStorage.get(seenKey) || '[]') } catch { return [] } }
const markSeen = (id: string) => { prefStorage.set(seenKey, JSON.stringify([...new Set([...readSeen(), id])].slice(-300))) }

const DURATION = 6000

/** Anciens Moments : l’ancien éditeur écrivait ses outils (« ✏️ Dessin », « ☀️ »…) comme texte. On ne les affiche pas. */
const TOOL_WORDS = /^(✏️ ?Dessin|☀️|♪ Son original|Lomé, Togo)$/u
function momentText(t?: string) {
  const parts = (t || '').split(' · ').map((x) => x.trim()).filter(Boolean)
  const kept = parts.filter((x) => !TOOL_WORDS.test(x))
  return kept.join(' · ')
}

function Viewer({ stories, start, onClose, onDelete }: { stories: Story[]; start: number; onClose: () => void; onDelete: (id: string) => Promise<void> }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [s, setS] = useState(start)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [progress, setProgress] = useState(0)
  const video = useRef<HTMLVideoElement>(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [replying, setReplying] = useState(false)
  const story = stories[s]
  const item = story?.items[i]
  const isVideo = item?.mediaKind === 'video'
  const go = (d: number) => {
    if (!story) return onClose()
    setProgress(0)
    const ni = i + d
    if (ni >= 0 && ni < story.items.length) return setI(ni)
    const ns = s + d
    if (ns < 0 || ns >= stories.length) return onClose()
    setS(ns)
    setI(d > 0 ? 0 : stories[ns].items.length - 1)
  }
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => { if (item) markSeen(item.id) }, [item])
  // Pendant la saisie d’une réponse, le Moment reste en pause (comme Instagram).
  useEffect(() => { setPaused(replying) }, [replying])
  const sendReply = async (text: string) => {
    const t = text.trim()
    if (!t || !story || !item || sending) return
    setSending(true)
    try {
      await replyToMoment(story.person.id, item.id, t)
      setReply('')
      setReplying(false)
      toast(`Réponse envoyée à ${story.person.name}`)
    } catch (e) { toast(e instanceof Error ? e.message : 'Réponse non envoyée') } finally { setSending(false) }
  }
  // Page figée derrière la visionneuse.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  // Progression des photos (6 s) ; les vidéos avancent avec leur lecture.
  useEffect(() => {
    if (!item || isVideo || paused) return
    const startAt = performance.now() - progress * DURATION
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - startAt) / DURATION)
      setProgress(p)
      if (p >= 1) goRef.current(1)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, isVideo, paused])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (paused) v.pause()
    else v.play().catch(() => undefined)
  }, [paused, item?.id])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goRef.current(1)
      if (e.key === 'ArrowLeft') goRef.current(-1)
      if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  if (!story || !item) return null
  const hasPrev = s > 0 || i > 0
  const hasNext = s < stories.length - 1 || i < story.items.length - 1
  return (
    <div className="bn-mv" role="dialog" aria-modal="true" aria-label={`Moment de ${story.person.name}`} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <button type="button" className="bn-mv__close" aria-label="Fermer" title="Fermer" onClick={onClose}><X size={26} /></button>
      <button type="button" className="bn-mv__nav is-prev" aria-label="Moment précédent" title="Précédent" disabled={!hasPrev} onClick={() => go(-1)}><ChevronLeft size={34} strokeWidth={1.6} /></button>
      <div className="bn-mv__card" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
        {isVideo ? (
          <video key={item.id} ref={video} src={item.videoSrc || item.media?.src} autoPlay playsInline muted={muted}
            onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setProgress(v.currentTime / v.duration) }}
            onEnded={() => go(1)} />
        ) : item.media ? (
          <img key={item.id} src={item.media.src} alt={item.text || ''} />
        ) : (
          <div className="bn-mv__textonly">{momentText(item.text)}</div>
        )}
        <div className="bn-mv__shade" aria-hidden="true" />
        <div className="bn-mv__bars" aria-hidden="true">
          {story.items.map((it, k) => (
            <span key={it.id}><i style={{ width: `${(k < i ? 1 : k === i ? progress : 0) * 100}%` }} /></span>
          ))}
        </div>
        <header className="bn-mv__head">
          <Avatar person={story.person} size={32} />
          <span className="bn-mv__name">{story.person.name}<VerifiedMark show={story.person.verified} /></span>
          <span className="bn-mv__time">{relativeTime(item.raw.created_at)}</span>
          <span className="bn-mv__ctrls">
            <button type="button" aria-label={paused ? 'Lire' : 'Pause'} title={paused ? 'Lire' : 'Pause'} onPointerDown={(e) => e.stopPropagation()} onClick={() => setPaused((p) => !p)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
            {story.mine ? <button type="button" aria-label="Supprimer ce Moment" title="Supprimer ce Moment" onPointerDown={(e) => e.stopPropagation()} onClick={() => { setPaused(true); setConfirming(true) }}><Trash2 size={18} /></button> : null}
            {isVideo ? <button type="button" aria-label={muted ? 'Activer le son' : 'Couper le son'} title={muted ? 'Activer le son' : 'Couper le son'} onPointerDown={(e) => e.stopPropagation()} onClick={() => setMuted((m) => !m)}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button> : null}
          </span>
        </header>
        {item.media && momentText(item.text) ? <MomentCaption key={item.id} text={momentText(item.text)} onToggle={setPaused} /> : null}
        {confirming ? (
          <div className="bn-mv__confirm" role="alertdialog" aria-label="Supprimer ce Moment ?" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
            <p><strong>Supprimer ce Moment ?</strong><span>Il disparaîtra pour tout le monde. Cette action est définitive.</span></p>
            <div>
              <button type="button" onClick={() => { setConfirming(false); setPaused(false) }}>Annuler</button>
              <button type="button" className="is-danger" disabled={deleting} onClick={() => { setDeleting(true); onDelete(item.id).finally(() => setDeleting(false)) }}>{deleting ? 'Suppression…' : 'Supprimer'}</button>
            </div>
          </div>
        ) : null}
        {!story.mine ? (
          <form className="bn-mv__reply" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); void sendReply(reply) }}>
            {replying && !reply ? (
              <div className="bn-mv__quick" role="group" aria-label="Réactions rapides">
                {['❤️', '😂', '😮', '😢', '👏', '🔥'].map((r) => (
                  <button key={r} type="button" aria-label={`Réagir ${r}`} disabled={sending} onClick={() => void sendReply(r)}>{r}</button>
                ))}
              </div>
            ) : null}
            <div className="bn-mv__replyrow">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onFocus={() => setReplying(true)}
                onBlur={() => { if (!reply) window.setTimeout(() => setReplying(false), 150) }}
                onKeyDown={(e) => { if (e.key === 'Escape') { setReply(''); (e.target as HTMLInputElement).blur() } }}
                placeholder={`Répondre à ${story.person.name}…`}
                aria-label={`Répondre au Moment de ${story.person.name}`}
                maxLength={1000}
              />
              {reply.trim() ? <button type="submit" aria-label="Envoyer la réponse" title="Envoyer" disabled={sending}><Send size={20} /></button> : null}
            </div>
          </form>
        ) : null}
        <button type="button" className="bn-mv__tap is-left" aria-hidden="true" tabIndex={-1} onClick={() => go(-1)} />
        <button type="button" className="bn-mv__tap is-right" aria-hidden="true" tabIndex={-1} onClick={() => go(1)} />
      </div>
      <button type="button" className="bn-mv__nav is-next" aria-label="Moment suivant" title="Suivant" disabled={!hasNext} onClick={() => go(1)}><ChevronRight size={34} strokeWidth={1.6} /></button>
    </div>
  )
}

/** Aperçu du dernier Moment publié (image, miniature de vidéo, ou image de la vidéo elle-même). */
function thumbOf(st: Story) {
  const last = st.items[st.items.length - 1]
  if (!last?.media) return undefined
  if (last.mediaKind === 'video') return last.raw.cover_url ? { src: last.media.src } : { src: last.videoSrc || last.media.src, video: true }
  return { src: last.media.src }
}

export function LiveMoments() {
  const navigate = useNavigate()
  const { person: me } = useMe()
  const q = useApi('moments', fetchMoments, 60_000)
  const [open, setOpen] = useState<number | null>(null)
  const seen = new Set(readSeen())
  const byAuthor = new Map<string, Story>()
  for (const p of [...(q.data || [])].sort((a, b) => a.raw.created_at.localeCompare(b.raw.created_at))) {
    const st = byAuthor.get(p.author.id) || { person: p.author, items: [], mine: p.mine }
    st.items.push(p)
    byAuthor.set(p.author.id, st)
  }
  const stories = [...byAuthor.values()].sort((a, b) => Number(b.mine) - Number(a.mine))
  const mine = stories.find((s) => s.mine)
  const others = stories.filter((s) => !s.mine)
  const viewerList = mine ? [mine, ...others] : others
  const row = [
    { person: me, label: 'Votre Moment', unseen: Boolean(mine && mine.items.some((it) => !seen.has(it.id))), own: !mine, thumb: mine ? thumbOf(mine) : undefined },
    ...others.map((s) => ({ person: s.person, label: s.person.name.split(' ')[0], unseen: s.items.some((it) => !seen.has(it.id)), thumb: thumbOf(s) })),
  ]
  return (
    <>
      <MomentsRow moments={row} onOpen={(m) => {
        if (m.own) return navigate('/creer/moment')
        const idx = viewerList.findIndex((s) => s.person.id === m.person.id || (s.mine && m.person.id === me.id))
        if (idx >= 0) setOpen(idx)
      }} />
      {open !== null ? <Viewer stories={viewerList} start={open} onClose={() => { setOpen(null); q.setData((d) => (d ? [...d] : d)) }}
        onDelete={async (id) => {
          try {
            await deletePost(id)
            setOpen(null)
            q.setData((d) => (d || []).filter((p) => p.id !== id))
            invalidate('profile-posts:')
            toast('Moment supprimé')
          } catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
        }} /> : null}
    </>
  )
}

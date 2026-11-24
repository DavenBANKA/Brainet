/** Moments réels (publications « moment » des dernières 24 h), regroupés par auteur, avec visionneuse. */
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import { fetchFeed, relativeTime, type FeedPost } from '../../lib/brainet'
import { useMe } from '../../lib/session'
import type { Person } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { MomentsRow } from './FeedParts'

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
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(seenKey) || '[]') } catch { return [] } }
const markSeen = (id: string) => { try { localStorage.setItem(seenKey, JSON.stringify([...new Set([...readSeen(), id])].slice(-300))) } catch { /* indisponible */ } }

function Viewer({ stories, start, onClose }: { stories: Story[]; start: number; onClose: () => void }) {
  const [s, setS] = useState(start)
  const [i, setI] = useState(0)
  const story = stories[s]
  const item = story?.items[i]
  const go = (d: number) => {
    if (!story) return onClose()
    const ni = i + d
    if (ni >= 0 && ni < story.items.length) return setI(ni)
    const ns = s + d
    if (ns < 0 || ns >= stories.length) return onClose()
    setS(ns)
    setI(d > 0 ? 0 : stories[ns].items.length - 1)
  }
  useEffect(() => { if (item) markSeen(item.id) }, [item])
  useEffect(() => {
    if (!item || item.mediaKind === 'video') return
    const t = window.setTimeout(() => go(1), 6000)
    return () => window.clearTimeout(t)
  })
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  if (!story || !item) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={`Moment de ${story.person.name}`} style={{ position: 'fixed', inset: 0, zIndex: 80, background: '#000', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: 'min(420px, 100vw)', height: 'min(746px, 100vh)', background: '#111', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 8, left: 8, right: 8, display: 'flex', gap: 4, zIndex: 2 }}>
          {story.items.map((it, k) => <span key={it.id} style={{ flex: 1, height: 3, borderRadius: 2, background: k <= i ? '#fff' : 'rgba(255,255,255,.35)' }} />)}
        </div>
        <div style={{ position: 'absolute', top: 20, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 8, zIndex: 2 }}>
          <Avatar person={story.person} size={32} />
          <span style={{ fontWeight: 600 }}>{story.person.name}</span>
          <span style={{ opacity: 0.7, fontSize: 13 }}>{relativeTime(item.raw.created_at)}</span>
          <button type="button" aria-label="Fermer" onClick={onClose} style={{ marginLeft: 'auto', background: 'none', border: 0, color: '#fff', cursor: 'pointer' }}><X size={24} /></button>
        </div>
        {item.mediaKind === 'video' ? (
          <video key={item.id} src={item.media?.src} autoPlay playsInline onEnded={() => go(1)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : item.media ? (
          <img key={item.id} src={item.media.src} alt={item.text || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ display: 'grid', placeItems: 'center', height: '100%', padding: 32, fontSize: 22, textAlign: 'center' }}>{item.text}</div>
        )}
        {item.media && item.text ? <p style={{ position: 'absolute', bottom: 16, left: 16, right: 16, margin: 0, textShadow: '0 1px 3px #000' }}>{item.text}</p> : null}
        <button type="button" aria-label="Précédent" onClick={() => go(-1)} style={{ position: 'absolute', left: 0, top: 70, bottom: 0, width: '35%', background: 'none', border: 0, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><ChevronLeft size={28} /></button>
        <button type="button" aria-label="Suivant" onClick={() => go(1)} style={{ position: 'absolute', right: 0, top: 70, bottom: 0, width: '35%', background: 'none', border: 0, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}><ChevronRight size={28} /></button>
      </div>
    </div>
  )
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
    { person: me, label: 'Votre Moment', unseen: Boolean(mine && mine.items.some((it) => !seen.has(it.id))), own: !mine },
    ...others.map((s) => ({ person: s.person, label: s.person.name.split(' ')[0], unseen: s.items.some((it) => !seen.has(it.id)) })),
  ]
  return (
    <>
      <MomentsRow moments={row} onOpen={(m) => {
        if (m.own) return navigate('/creer/moment')
        const idx = viewerList.findIndex((s) => s.person.id === m.person.id || (s.mine && m.person.id === me.id))
        if (idx >= 0) setOpen(idx)
      }} />
      {open !== null ? <Viewer stories={viewerList} start={open} onClose={() => { setOpen(null); q.setData((d) => (d ? [...d] : d)) }} /> : null}
    </>
  )
}

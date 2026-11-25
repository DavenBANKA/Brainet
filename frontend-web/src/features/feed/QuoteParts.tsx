/** Citation façon X : carte de la publication citée et fenêtre de rédaction. */
import { Image as ImageIcon, X as Close } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cachedMe, meToPerson, repostPost, type FeedPost } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { invalidate } from '../../lib/useApi'
import { Avatar } from '../../ui/Avatar'
import './quote.css'
import { VerifiedMark } from '../../ui/VerifiedMark'

export function QuotedCard({ post, linked = true }: { post: FeedPost | null | undefined; linked?: boolean }) {
  if (!post) return <div className="bn-quoted is-gone">Cette publication n’est plus disponible.</div>
  const body = (
    <>
      <span className="bn-quoted__head">
        <Avatar person={post.author} size={20} />
        <strong>{post.author.name}<VerifiedMark show={post.author.verified} /></strong>
        <span>{post.meta}</span>
      </span>
      <span className="bn-quoted__body">
        {post.text ? <span className="bn-quoted__text">{post.text}</span> : null}
        {post.media?.src ? (
          post.mediaKind === 'video' ? <video className="bn-quoted__media" src={`${post.videoSrc || post.media.src}#t=0.5`} muted playsInline preload="metadata" />
            : <img className="bn-quoted__media" src={post.media.src} alt="" loading="lazy" />
        ) : null}
      </span>
    </>
  )
  return linked
    ? <Link to={`/publication/${post.id}`} className="bn-quoted" onClick={(e) => e.stopPropagation()}>{body}</Link>
    : <div className="bn-quoted">{body}</div>
}

export function QuoteHost() {
  const [post, setPost] = useState<FeedPost | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const on = (e: Event) => { setText(''); setPost((e as CustomEvent<FeedPost>).detail) }
    window.addEventListener('brainet:quote', on)
    return () => window.removeEventListener('brainet:quote', on)
  }, [])
  useEffect(() => {
    if (!post) return
    ref.current?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setPost(null) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [post])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`
  }, [text])
  if (!post) return null
  const me = meToPerson(cachedMe())
  const publish = async () => {
    const t = text.trim()
    if (!t || busy) return
    setBusy(true)
    try {
      await repostPost(post.id, t)
      invalidate('feed:'); invalidate('profile-posts:')
      toast('Citation publiée')
      setPost(null)
    } catch (e) { toast(e instanceof Error ? e.message : 'Publication impossible') }
    finally { setBusy(false) }
  }
  return (
    <div className="bn-quote" role="dialog" aria-modal="true" aria-label="Citer la publication" onMouseDown={(e) => { if (e.target === e.currentTarget) setPost(null) }}>
      <div className="bn-quote__card">
        <header className="bn-quote__head">
          <button type="button" className="bn-quote__close" aria-label="Fermer" onClick={() => setPost(null)}><Close size={20} /></button>
          <span>Citer</span>
        </header>
        <div className="bn-quote__compose">
          <Avatar person={me} size={40} />
          <div className="bn-quote__main">
            <textarea ref={ref} rows={2} value={text} maxLength={2000} placeholder="Ajoutez un commentaire…" onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void publish() }} />
            <QuotedCard post={post} linked={false} />
          </div>
        </div>
        <footer className="bn-quote__foot">
          <span className="bn-quote__hint"><ImageIcon size={16} /> La publication citée reste intacte et liée.</span>
          <span className="bn-quote__count">{text.length ? `${text.length}/2000` : ''}</span>
          <button type="button" className="bn-quote__publish" disabled={!text.trim() || busy} onClick={() => void publish()}>{busy ? 'Publication…' : 'Publier'}</button>
        </footer>
      </div>
    </div>
  )
}

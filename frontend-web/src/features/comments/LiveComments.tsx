/** Discussion réelle : auteur cliquable, J'aime, Répondre, menu complet (copier, lien, partager, signaler, supprimer). */
import { Copy, Ellipsis, Flag, Heart, Link2, MessageCircle, Reply, SendHorizontal, Share2, Smile, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Comment } from '../../data/feed'
import { cachedMe, isMe, meToPerson, reportContent } from '../../lib/brainet'
import type { useDiscussion } from '../../lib/discussion'
import { copyText, toast } from '../../lib/store'
import { Avatar } from '../../ui/Avatar'
import { Menu } from '../../ui/Menu'
import { absoluteUrl, shareVia } from '../share/share'
import './live-comments.css'
import { VerifiedMark } from '../../ui/VerifiedMark'

type Discussion = ReturnType<typeof useDiscussion>

function LiveComment({ c, postId, canModerate, d }: { c: Comment; postId: string; canModerate: boolean; d: Discussion }) {
  const [menu, setMenu] = useState(false)
  const own = isMe(c.author.id)
  const link = absoluteUrl(`/publication/${postId}#commentaire-${c.id}`)
  const profile = own ? '/profile' : `/u/${encodeURIComponent(c.author.handle)}`
  const entries = [
    { label: 'Répondre', icon: Reply, onSelect: () => d.setReply(`@${c.author.handle} `) },
    { label: 'Copier le texte', icon: Copy, onSelect: () => void copyText(c.text, 'Texte copié') },
    { label: 'Copier le lien', icon: Link2, onSelect: () => void copyText(link, 'Lien copié') },
    { label: 'Partager via…', icon: Share2, onSelect: () => shareVia({ url: link, title: `Commentaire de ${c.author.name}`, text: c.text.slice(0, 120) }) },
    ...(!own ? [{ label: 'Signaler', icon: Flag, danger: true, onSelect: () => void reportContent('comment', c.id, 'Contenu inapproprié').then(() => toast('Commentaire signalé. Merci, nous allons l’examiner.'), (e: unknown) => toast(e instanceof Error ? e.message : 'Signalement impossible')) }] : []),
    ...(own || canModerate ? [{ label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => void d.remove(c) }] : []),
  ]
  return (
    <article className="bn-lc" id={`commentaire-${c.id}`}>
      <Link to={profile} className="bn-lc__avatar" aria-label={`Profil de ${c.author.name}`}><Avatar person={c.author} size={36} /></Link>
      <div className="bn-lc__body">
        <p className="bn-lc__head">
          <Link to={profile} className="bn-lc__name">{c.author.name}<VerifiedMark show={c.author.verified} /></Link>
          <span className="bn-lc__handle">@{c.author.handle}</span>
          <span className="bn-lc__dot" aria-hidden="true">·</span>
          <time className="bn-lc__time" dateTime={c.at}>{c.meta}</time>
        </p>
        <p className="bn-lc__text">{c.text}</p>
        <div className="bn-lc__actions">
          <button type="button" className={'bn-lc__act' + (c.liked ? ' is-on' : '')} aria-pressed={c.liked} aria-label={c.liked ? 'Je n’aime plus' : 'J’aime'} onClick={() => void d.like(c)}>
            <Heart size={15} fill={c.liked ? 'currentColor' : 'none'} />{c.likes ? <span>{c.likes}</span> : null}
          </button>
          <button type="button" className="bn-lc__act" aria-label="Répondre" onClick={() => d.setReply(`@${c.author.handle} `)}><MessageCircle size={15} /><span>Répondre</span></button>
        </div>
      </div>
      <div className="bn-lc__more">
        <button type="button" className="bn-lc__menu-btn" aria-label="Options du commentaire" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Ellipsis size={18} /></button>
        {menu ? <Menu compact label="Options du commentaire" className="bn-lc__menu" onClose={() => setMenu(false)} entries={entries} /> : null}
      </div>
    </article>
  )
}

export function LiveCommentList({ d, postId, canModerate = false }: { d: Discussion; postId: string; canModerate?: boolean }) {
  if (d.loading && !d.data) {
    return (
      <div className="bn-lc-list" aria-busy="true" aria-label="Chargement des commentaires">
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="bn-lc is-skeleton"><span className="bn-skel bn-skel--round" /><span className="bn-lc__body"><span className="bn-skel" style={{ width: '40%' }} /><span className="bn-skel" style={{ width: '85%' }} /><span className="bn-skel" style={{ width: '60%' }} /></span></div>
        ))}
      </div>
    )
  }
  if (d.error && !d.data) {
    return <div className="bn-lc-empty" role="alert"><strong>Les commentaires n’ont pas pu être chargés.</strong><button type="button" className="bn-lc-retry" onClick={d.refresh}>Réessayer</button></div>
  }
  if (!d.list.length) {
    return <div className="bn-lc-empty"><MessageCircle size={28} strokeWidth={1.5} /><strong>Aucun commentaire pour le moment</strong><span>Lancez la conversation.</span></div>
  }
  return <div className="bn-lc-list">{d.list.map((c) => <LiveComment key={c.id} c={c} postId={postId} canModerate={canModerate} d={d} />)}</div>
}

export function LiveComposer({ d }: { d: Discussion }) {
  const [value, setValue] = useState('')
  const [sending, setSending] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const me = meToPerson(cachedMe())
  useEffect(() => {
    if (!d.reply) return
    setValue((v) => (v.startsWith(d.reply) ? v : d.reply + v))
    d.setReply('')
    ref.current?.focus()
  }, [d])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [value])
  const send = async () => {
    const text = value.trim()
    if (!text || sending) return
    setSending(true)
    try { await d.send(text); setValue('') }
    catch (e) { toast(e instanceof Error ? e.message : 'Le commentaire n’a pas été envoyé') }
    finally { setSending(false) }
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() }
  }
  return (
    <div className="bn-lcc">
      <Avatar person={me} size={34} />
      <div className="bn-lcc__field">
        <textarea ref={ref} rows={1} value={value} placeholder="Ajouter un commentaire…" aria-label="Ajouter un commentaire" onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} maxLength={2000} />
        <button type="button" className="bn-lcc__emoji" aria-label="Emoji" onClick={() => { setValue((v) => v + '😊'); ref.current?.focus() }}><Smile size={18} /></button>
      </div>
      <button type="button" className="bn-lcc__send" aria-label="Publier le commentaire" disabled={!value.trim() || sending} onClick={() => void send()}><SendHorizontal size={18} /></button>
    </div>
  )
}

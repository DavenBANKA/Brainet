import { useRef, useState, type KeyboardEvent } from 'react'
import { currentUser } from '../../data/people'
import { reelComments, reelReplies, type ReelComment } from '../../data/reels'
import { Avatar } from '../../ui/Avatar'
import { ReelPanel } from './ReelPanel'
import { Menu } from '../../ui/Menu'
import { copyText, toast } from '../../lib/store'
import { Copy, Flag } from 'lucide-react'

function CommentRow({ c, onReply, reply = false }: { c: ReelComment; onReply: (c: ReelComment) => void; reply?: boolean }) {
  const [liked, setLiked] = useState(false)
  const [menu, setMenu] = useState(false)
  const likes = c.likes + (liked ? 1 : 0)
  return (
    <li className={'bn-reel-comment' + (reply ? ' is-reply' : '')}>
      {c.photo ? (
        <img className="bn-avatar bn-reel-comment__avatar" src={c.photo} width={36} height={36} alt="" />
      ) : (
        <Avatar person={c.author} size={36} className="bn-reel-comment__avatar" />
      )}
      <p className="bn-reel-comment__name">
        {c.author.name}
        {c.verified ? ' ✓' : ''}
      </p>
      <p className="bn-reel-comment__text">{c.text}</p>
      <p className="bn-reel-comment__meta">{c.meta}</p>
      <button type="button" className="bn-reel-text-btn bn-reel-comment__menu" aria-haspopup="menu" aria-expanded={menu} aria-label={`Options du commentaire de ${c.author.name}`} onClick={() => setMenu((m) => !m)}>
        Menu
      </button>
      {menu ? (
        <Menu
          compact
          label="Options du commentaire"
          className="bn-reel-comment__options"
          onClose={() => setMenu(false)}
          entries={[
            { label: 'Copier le texte', icon: Copy, onSelect: () => (setMenu(false), void copyText(c.text, 'Texte copié')) },
            { label: 'Signaler', icon: Flag, danger: true, onSelect: () => (setMenu(false), toast('Commentaire signalé. Merci.')) },
          ]}
        />
      ) : null}
      <button type="button" className="bn-reel-text-btn bn-reel-comment__like" aria-pressed={liked} onClick={() => setLiked((l) => !l)}>
        J’aime · {likes}
      </button>
      <button type="button" className="bn-reel-text-btn bn-reel-comment__reply" onClick={() => onReply(c)}>
        Répondre
      </button>
    </li>
  )
}

/** W-033 — Commentaires du Reel (panneau partiel 840 × 635). */
export function ReelCommentsPanel({ onClose, count = 18, state }: { onClose: () => void; count?: number; state?: 'echec' | 'vide' | 'chargement' }) {
  const [expanded, setExpanded] = useState(false)
  const [repliesOpen, setRepliesOpen] = useState(false)
  const [comments, setComments] = useState(reelComments)
  const [draft, setDraft] = useState(state === 'echec' ? 'Cette lumière est magnifique !' : '')
  const [sending, setSending] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)

  const send = () => {
    const text = draft.trim()
    if (!text || sending) return
    setSending(true)
    setComments((list) => [...list, { id: `n${list.length}`, author: currentUser, text, meta: 'À l’instant', likes: 0 }])
    setDraft('')
    setSending(false)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }
  const reply = (c: ReelComment) => {
    setDraft(`@${c.author.handle} `)
    field.current?.focus()
  }

  return (
    <ReelPanel
      title={state === 'vide' ? 'Commentaires' : `Commentaires · ${count + comments.length - reelComments.length}`}
      height={635}
      expanded={expanded}
      onToggleExpand={() => setExpanded((x) => !x)}
      onClose={onClose}
      footer={
        <div className="bn-reel-composer">
          <Avatar person={currentUser} size={36} className="bn-reel-composer__avatar" />
          <label className="sr-only" htmlFor="reel-comment">
            Commentaire
          </label>
          <textarea
            id="reel-comment"
            ref={field}
            className={'bn-reel-composer__field' + (state === 'echec' ? ' is-error' : '')}
            aria-invalid={state === 'echec' || undefined}
            placeholder="Ajouter un commentaire…"
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="bn-reel-text-btn bn-reel-composer__emoji" aria-label="Insérer un émoji" onClick={() => setDraft((d) => d + '🙂')}>
            Émoji
          </button>
          <button type="button" className="bn-reel-text-btn bn-reel-composer__send" disabled={!draft.trim() || sending} onClick={send}>
            Envoyer
          </button>
          {state === 'echec' ? (
            <p className="bn-reel-composer__hint is-error" role="alert">
              Échec de l’envoi. Votre brouillon est conservé. Réessayer.
            </p>
          ) : (
            <p className="bn-reel-composer__hint">Entrée pour envoyer · Maj + Entrée pour un retour à la ligne</p>
          )}
        </div>
      }
    >
      {state === 'vide' ? (
        <p className="bn-reel-comments__empty">Soyez la première personne à commenter.</p>
      ) : state === 'chargement' ? (
        <div className="bn-reel-comments__loading" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="bn-reel-comments__skel">
              <span />
              <span />
              <span />
            </span>
          ))}
          <p role="status">Chargement des commentaires…</p>
        </div>
      ) : (
        <>
      <ul className="bn-reel-comments">
        {comments.map((c) => (
          <CommentRow key={c.id} c={c} onReply={reply} />
        ))}
      </ul>
      <button type="button" className="bn-reel-text-btn bn-reel-comments__toggle" aria-expanded={repliesOpen} onClick={() => setRepliesOpen((o) => !o)}>
        {repliesOpen ? 'Masquer les réponses' : `Voir les réponses (${reelReplies.length})`}
      </button>
      {repliesOpen ? (
        <ul className="bn-reel-comments bn-reel-comments--replies">
          {reelReplies.map((c) => (
            <CommentRow key={c.id} c={c} onReply={reply} reply />
          ))}
        </ul>
      ) : null}
        </>
      )}
    </ReelPanel>
  )
}

import { Ellipsis, Smile } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import type { Comment } from '../../data/feed'
import { currentUser } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { IconButton } from '../../ui/IconButton'
import './comments.css'

/** « Brainet Social / Commentaire » et « Réponse » (retrait de 40 px). */
export function CommentItem({ comment }: { comment: Comment }) {
  return (
    <div className={'bn-comment' + (comment.reply ? ' is-reply' : '')}>
      <Avatar person={comment.author} size={32} />
      <div className="bn-comment__content">
        <p className="bn-comment__author">{comment.author.name}</p>
        <p className="bn-comment__text">{comment.text}</p>
        <p className="bn-comment__meta">{comment.meta}</p>
      </div>
      <IconButton icon={Ellipsis} label="Menu du commentaire" />
    </div>
  )
}

/**
 * « Brainet Social / Champ de rédaction » : Entrée envoie, Maj+Entrée saute une ligne,
 * un seul envoi tant que la requête est en cours (Fondations › Clavier & lecture).
 */
export function CommentComposer({ onSend }: { onSend?: (text: string) => Promise<void> | void }) {
  const [value, setValue] = useState('')
  const [sending, setSending] = useState(false)

  const send = async () => {
    const text = value.trim()
    if (!text || sending) return
    setSending(true)
    try {
      await onSend?.(text)
      setValue('')
    } finally {
      setSending(false)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void send()
    }
  }

  return (
    <div className="bn-composer">
      <div className="bn-composer__row">
        <Avatar person={currentUser} size={36} />
        <label className="bn-composer__field">
          <span className="bn-composer__label">Commentaire</span>
          <textarea
            className="bn-composer__input"
            rows={1}
            placeholder="Ajouter un commentaire…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </label>
        <IconButton icon={Smile} label="Emoji" />
        <button type="button" className="bn-button-primary bn-composer__send" onClick={() => void send()} disabled={sending}>
          Envoyer
        </button>
      </div>
      <p className="bn-composer__hint">Entrée pour envoyer · Shift+Entrée pour un saut de ligne</p>
    </div>
  )
}

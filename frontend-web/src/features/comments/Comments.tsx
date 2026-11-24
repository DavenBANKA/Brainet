import { myId } from '../../lib/brainet'
import { Copy, Ellipsis, Flag, Smile, Trash2 } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { copyText, toast } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import type { Comment } from '../../data/feed'
import { currentUser } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { IconButton } from '../../ui/IconButton'
import './comments.css'

/** « Brainet Social / Commentaire » et « Réponse » (retrait de 40 px). */
export function CommentItem({ comment, onDelete }: { comment: Comment; onDelete?: () => void }) {
  const [menu, setMenu] = useState(false)
  const own = comment.author.id === myId() || comment.author.id === currentUser.id
  return (
    <div className={'bn-comment' + (comment.reply ? ' is-reply' : '')} style={{ position: 'relative' }}>
      <Avatar person={comment.author} size={32} />
      <div className="bn-comment__content">
        <p className="bn-comment__author">{comment.author.name}</p>
        <p className="bn-comment__text">{comment.text}</p>
        <p className="bn-comment__meta">{comment.meta}</p>
      </div>
      <IconButton icon={Ellipsis} label="Menu du commentaire" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} />
      {menu ? (
        <Menu
          compact
          label="Menu du commentaire"
          className="bn-comment__menu"
          onClose={() => setMenu(false)}
          entries={[
            { label: 'Copier le texte', icon: Copy, onSelect: () => (setMenu(false), void copyText(comment.text, 'Texte copié')) },
            own && onDelete
              ? { label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => (setMenu(false), onDelete(), toast('Commentaire supprimé')) }
              : { label: 'Signaler', icon: Flag, danger: true, onSelect: () => (setMenu(false), toast('Commentaire signalé. Merci, nous allons l’examiner.')) },
          ]}
        />
      ) : null}
    </div>
  )
}

/**
 * « Brainet Social / Champ de rédaction » : Entrée envoie, Maj+Entrée saute une ligne,
 * un seul envoi tant que la requête est en cours (Fondations › Clavier & lecture).
 */
type ComposerProps = {
  onSend?: (text: string) => Promise<void> | void
  /** États : brouillon conservé après échec, chargement de la liste. */
  draft?: string
  error?: boolean
  loading?: boolean
  hint?: string
}

export function CommentComposer({ onSend, draft, error, loading, hint }: ComposerProps) {
  const [value, setValue] = useState(draft ?? '')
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
            className={'bn-composer__input' + (error ? ' is-error' : '')}
            rows={1}
            placeholder={loading ? 'Chargement en cours…' : 'Ajouter un commentaire…'}
            disabled={loading}
            aria-invalid={error || undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </label>
        <IconButton icon={Smile} label="Emoji" onClick={() => setValue((v) => v + '😊')} />
        <button type="button" className="bn-button-primary bn-composer__send" onClick={() => void send()} disabled={sending || loading}>
          {error ? 'Réessayer' : 'Envoyer'}
        </button>
      </div>
      <p className={'bn-composer__hint' + (error ? ' is-error' : '')}>{hint ?? 'Entrée pour envoyer · Shift+Entrée pour un saut de ligne'}</p>
    </div>
  )
}

import { Link as LinkIcon, Repeat2, Share } from 'lucide-react'
import { useState } from 'react'
import { feedPosts, sheetComments, shareRecipients, threadParent, threadReplies } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'
import { BottomSheet } from '../../ui/BottomSheet'
import { Icon } from '../../ui/Icon'
import { CommentComposer, CommentItem } from '../comments/Comments'

/** W-018 Commentaires · W-019 Réponses (thread ouvert). */
export function CommentsSheet({ onClose, thread = false }: { onClose: () => void; thread?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [repliesOpen, setRepliesOpen] = useState(true)
  return (
    <BottomSheet
      title="Commentaires · 18"
      height={635}
      expanded={expanded}
      onToggleExpand={() => setExpanded((e) => !e)}
      onClose={onClose}
      footer={<CommentComposer />}
    >
      {thread ? (
        <>
          <CommentItem comment={threadParent} />
          <button type="button" className="bn-thread-toggle" aria-expanded={repliesOpen} onClick={() => setRepliesOpen((o) => !o)}>
            {repliesOpen ? 'Masquer les réponses' : `Afficher les réponses (${threadReplies.length})`}
          </button>
          {repliesOpen ? (
            <div className="bn-thread">
              {threadReplies.map((c) => (
                <CommentItem key={c.id} comment={c} />
              ))}
            </div>
          ) : null}
        </>
      ) : (
        sheetComments.map((c) => <CommentItem key={c.id} comment={c} />)
      )}
    </BottomSheet>
  )
}

/** W-020 — Partager une publication. */
export function ShareSheet({ onClose }: { onClose: () => void }) {
  const post = feedPosts[0]
  const [selected, setSelected] = useState<string[]>([])
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  return (
    <BottomSheet
      title="Partager"
      height={901}
      expanded={false}
      onClose={onClose}
      footer={
        <div className="bn-share__footer">
          <label className="bn-field">
            <span className="bn-field__label">Message facultatif</span>
            <input className="bn-field__input" placeholder="Ajouter un message…" />
          </label>
          <div className="bn-share__send">
            <p className="bn-share__status">{selected.length ? `${selected.length} conversation(s) sélectionnée(s)` : 'Sélectionnez une conversation'}</p>
            <button type="button" className="bn-button-primary bn-share__button" disabled={!selected.length}>
              Envoyer
            </button>
          </div>
        </div>
      }
    >
      <div className="bn-share__preview">
        <img src="/media/photos/cape-coast-thumb.png" alt="" width={72} height={54} />
        <div className="bn-share__preview-id">
          <p className="bn-share__name">{post.author.name}</p>
          <p className="bn-share__excerpt">Il y a des endroits qui nous apprennent à ralentir.</p>
        </div>
      </div>
      <label className="bn-field">
        <span className="bn-field__label">Rechercher une personne ou un groupe</span>
        <input className="bn-field__input" placeholder="Rechercher un destinataire…" />
      </label>
      <p className="bn-share__section">Conversations récentes</p>
      {shareRecipients.map((r) => (
        <button
          key={r.id}
          type="button"
          role="checkbox"
          aria-checked={selected.includes(r.id)}
          className={'bn-recipient' + (selected.includes(r.id) ? ' is-selected' : '')}
          onClick={() => toggle(r.id)}
        >
          <Avatar person={r.avatar} size={38} />
          <span className="bn-recipient__id">
            <span className="bn-recipient__name">{r.name}</span>
            <span className="bn-recipient__sub">{r.sub}</span>
          </span>
          <span className="bn-recipient__check" aria-hidden="true" />
        </button>
      ))}
      <div className="bn-share__options">
        <button type="button" className="bn-share__option">
          <Icon icon={LinkIcon} />
          Copier le lien
        </button>
        <button type="button" className="bn-share__option">
          <Icon icon={Share} />
          Partager via…
        </button>
        <button type="button" className="bn-share__option">
          <Icon icon={Repeat2} />
          Republier sur Brainet
        </button>
      </div>
    </BottomSheet>
  )
}

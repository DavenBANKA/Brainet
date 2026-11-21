import { Link as LinkIcon, Repeat2, Share } from 'lucide-react'
import { useState } from 'react'
import { feedPosts, sheetComments, shareRecipients, threadParent, threadReplies } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'
import { BottomSheet } from '../../ui/BottomSheet'
import { Icon } from '../../ui/Icon'
import { CommentComposer, CommentItem } from '../comments/Comments'
import { useFeedState } from './feedState'

/** W-018 Commentaires · W-019 Réponses (thread ouvert). */
export function CommentsSheet({ onClose, thread = false }: { onClose: () => void; thread?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [repliesOpen, setRepliesOpen] = useState(true)
  const st = useFeedState()
  const failed = !thread && st === 'echec'
  const loading = !thread && st === 'chargement'
  return (
    <BottomSheet
      title={!thread && st === 'aucun-commentaire' ? 'Commentaires · 0' : 'Commentaires · 18'}
      height={635}
      expanded={expanded}
      onToggleExpand={() => setExpanded((e) => !e)}
      onClose={onClose}
      footer={
        <CommentComposer
          key={st}
          draft={failed ? 'Cette lumière me rappelle mon voyage à Cape Coast.' : undefined}
          error={failed}
          loading={loading}
          hint={failed ? '⚠ Échec de l’envoi. Votre brouillon est conservé.' : loading ? 'L’envoi sera disponible après le chargement.' : undefined}
        />
      }
    >
      {thread && st ? (
        <>
          <CommentItem comment={threadParent} />
          <p className="bn-thread-toggle bn-thread-toggle--state">
            {st === 'chargement' ? 'Réponses' : st === 'aucune-reponse' ? 'Voir les réponses (0)' : 'Réponses indisponibles'}
          </p>
          <div className="bn-sheet-state bn-sheet-state--thread" role={st === 'echec' ? 'alert' : 'status'}>
            {st === 'chargement' ? <p className="bn-sheet-state__line">◌ Chargement des réponses…</p> : null}
            {st === 'aucune-reponse' ? (
              <>
                <p className="bn-sheet-state__lead">Aucune réponse pour le moment.</p>
                <p className="bn-sheet-state__text">Répondez à Malik pour poursuivre la discussion.</p>
              </>
            ) : null}
            {st === 'echec' ? (
              <>
                <p className="bn-sheet-state__lead is-error">⚠ Impossible de charger les réponses.</p>
                <button type="button" className="bn-sheet-state__retry" onClick={() => window.location.reload()}>
                  Réessayer
                </button>
                <p className="bn-sheet-state__text">Le commentaire parent reste disponible.</p>
              </>
            ) : null}
          </div>
        </>
      ) : !thread && (st === 'aucun-commentaire' || loading) ? (
        <div className="bn-sheet-state" role="status">
          <p className="bn-sheet-state__title">{loading ? '◌ Chargement des commentaires' : 'Aucun commentaire pour le moment'}</p>
          <p className="bn-sheet-state__text">{loading ? 'La liste sera disponible dans un instant.' : 'Soyez la première personne à réagir.'}</p>
        </div>
      ) : thread ? (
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
        <>
          {sheetComments.map((c) => (
            <CommentItem key={c.id} comment={c} />
          ))}
          {failed ? (
            <p className="bn-sheet-state__error" role="alert">
              ⚠ Le commentaire n’a pas été envoyé. Réessayez sans ressaisir votre message.
            </p>
          ) : null}
        </>
      )}
    </BottomSheet>
  )
}

/** W-020 — Partager une publication. */
export function ShareSheet({ onClose }: { onClose: () => void }) {
  const post = feedPosts[0]
  const st = useFeedState()
  const none = st === 'aucun-resultat'
  const failed = st === 'echec'
  const [selected, setSelected] = useState<string[]>(failed ? ['lea', 'ghana'] : [])
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  return (
    <BottomSheet
      title="Partager"
      height={901}
      expanded={false}
      onClose={onClose}
      footer={
        <div className={'bn-share__footer' + (failed ? ' is-failed' : '')}>
          <label className="bn-field">
            <span className="bn-field__label">Message facultatif</span>
            <input className="bn-field__input" placeholder="Ajouter un message…" defaultValue={failed ? 'Cette photo me fait penser à notre prochain voyage.' : undefined} />
          </label>
          <div className="bn-share__send">
            <p className={'bn-share__status' + (failed ? ' is-error' : '')}>
              {failed ? '⚠ Envoi échoué · Sélection et message conservés' : selected.length ? `${selected.length} conversation(s) sélectionnée(s)` : 'Sélectionnez une conversation'}
            </p>
            <button type="button" className="bn-button-primary bn-share__button" disabled={!selected.length}>
              {failed ? 'Réessayer' : 'Envoyer'}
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
        <input className="bn-field__input" placeholder="Rechercher un destinataire…" defaultValue={none ? '@inconnu' : undefined} />
      </label>
      <p className="bn-share__section">{none ? 'Résultats' : 'Conversations récentes'}</p>
      {(none ? [] : shareRecipients).map((r) => (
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
          <span className="bn-recipient__check" aria-hidden="true">
            {selected.includes(r.id) ? '✓' : null}
          </span>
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
      {none ? (
        <div className="bn-sheet-state" role="status">
          <p className="bn-sheet-state__title">Aucun résultat pour « @inconnu »</p>
          <p className="bn-sheet-state__text">Vérifiez le pseudo ou recherchez un autre nom.</p>
        </div>
      ) : null}
      {failed ? (
        <>
          <p className="bn-sheet-state__text bn-share__note">Envoyé séparément à chaque conversation.</p>
          <p className="bn-sheet-state__error bn-share__note" role="alert">
            ⚠ Aucun partage confirmé. Réessayez avec les mêmes destinataires.
          </p>
        </>
      ) : null}
    </BottomSheet>
  )
}

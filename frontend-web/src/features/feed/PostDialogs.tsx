import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { currentUser } from '../../data/people'
import { toast } from '../../lib/store'
import { Avatar } from '../../ui/Avatar'
import { Dialog } from '../../ui/Dialog'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import { useFeedState } from './feedState'
import { updatePost, type FeedPost } from '../../lib/brainet'
import './dialogs.css'
import { VerifiedMark } from '../../ui/VerifiedMark'

/** W-022 — Modifier une publication (média conservé, texte, localisation, commentaires). */
export function EditPostDialog({ onClose, post, onSaved }: { onClose: () => void; post?: FeedPost; onSaved?: (text: string) => void }) {
  const st = useFeedState()
  const [saveError, setSaveError] = useState(false)
  const failed = st === 'echec' || saveError
  const noMedia = st === 'media-indisponible' || (post ? !post.media : false)
  const initial = post ? { text: post.raw.content || '', place: post.raw.location || '', comments: true } : { text: 'Un matin calme à Cape Coast.', place: 'Cape Coast, Ghana', comments: true }
  const [text, setText] = useState(post ? initial.text : failed || noMedia ? 'Un matin à Cape Coast avec @lea. #Ghana #Voyage' : initial.text)
  const author = post?.author ?? currentUser
  const save = async () => {
    if (!post) { toast('Publication modifiée'); onClose(); return }
    try { await updatePost(post.id, text); onSaved?.(text); toast('Publication modifiée'); onClose() }
    catch { setSaveError(true) }
  }
  const [place, setPlace] = useState(initial.place)
  const [comments, setComments] = useState(initial.comments)
  const dirty = text !== initial.text || place !== initial.place || comments !== initial.comments
  return (
    <Dialog label="Modifier la publication" width={1080} onClose={onClose} className={'bn-edit' + (failed ? ' is-failed' : noMedia ? ' is-no-media' : '')}>
      <header className="bn-edit__header">
        <button type="button" className="bn-button-secondary bn-edit__cancel" onClick={onClose}>
          Annuler
        </button>
        <h2 className="bn-edit__title">Modifier la publication</h2>
        <button type="button" className="bn-button-primary bn-edit__save" disabled={post ? !dirty && !failed : (noMedia || !dirty) && !failed} onClick={() => void save()}>
          {failed ? 'Réessayer' : 'Enregistrer'}
        </button>
      </header>
      <div className="bn-edit__body">
        <div className="bn-edit__media">
          {noMedia ? (
            <p className="bn-edit__media-missing" role="status">
              Média indisponible
              <br />
              Votre texte et vos options restent modifiables.
            </p>
          ) : (
            <img src={post?.media?.src || '/media/photos/cape-coast-edit.webp'} alt={post?.media?.alt || 'Village côtier au Ghana'} width={462} height={388} style={{ objectFit: 'cover' }} />
          )}
          <p className="bn-edit__media-count">Photo · 1 / 1</p>
          <p className="bn-edit__media-note">Les médias ne peuvent pas être remplacés ou réorganisés.</p>
        </div>
        <div className="bn-edit__form">
          <div className="bn-edit__author">
            <Avatar person={author} size={40} />
            <span>{author.name}<VerifiedMark show={author.verified} /></span>
          </div>
          <label className="bn-field bn-edit__field">
            <span className="bn-field__label">Texte et légende</span>
            <textarea className="bn-field__input bn-edit__textarea" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <p className="bn-edit__hint">Ajoutez des mentions @ et des hashtags # à votre texte.</p>
          <label className="bn-field bn-edit__field">
            <span className="bn-field__label">Localisation</span>
            <input className="bn-field__input" value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <button type="button" role="checkbox" aria-checked={comments} className="bn-edit__check" onClick={() => setComments((c) => !c)}>
            <span className="bn-edit__check-mark">{comments ? <Icon icon={Check} size={20} /> : null}</span>
            Commentaires autorisés
          </button>
        </div>
      </div>
      {failed ? (
        <p className="bn-edit__error" role="alert">
          La publication n’a pas pu être modifiée. Vos changements sont conservés.
        </p>
      ) : null}
    </Dialog>
  )
}

/** W-023 — Confirmation de suppression (focus initial sur Annuler). */
export function DeletePostDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm?: () => void }) {
  const failed = useFeedState() === 'echec'
  return (
    <Dialog label="Supprimer cette publication ?" width={620} onClose={onClose} className="bn-confirm">
      <header className="bn-confirm__header">
        <h2 className="bn-confirm__title">Supprimer cette publication ?</h2>
        <IconButton icon={X} label="Fermer" onClick={onClose} />
      </header>
      <p className={'bn-confirm__text' + (failed ? ' is-error' : '')} role={failed ? 'alert' : undefined}>
        {failed ? 'La publication n’a pas pu être supprimée. Réessayez.' : 'Elle ne sera plus visible sur votre profil ni dans le fil.'}
      </p>
      <div className="bn-confirm__actions">
        <span className="bn-button-focus-ring">
          <button type="button" className="bn-button-secondary bn-confirm__cancel" data-autofocus onClick={onClose}>
            Annuler
          </button>
        </span>
        <button
          type="button"
          className="bn-button-danger bn-confirm__delete"
          onClick={() => {
            onConfirm?.()
            onClose()
          }}
        >
          {failed ? 'Réessayer' : 'Supprimer'}
        </button>
      </div>
    </Dialog>
  )
}

const reasons = [
  'Spam ou arnaque',
  'Harcèlement ou intimidation',
  'Discours haineux',
  'Violence ou contenu dangereux',
  'Nudité ou contenu sexuel',
  'Atteinte à la vie privée',
  'Autre',
]

/** W-024 — Signaler un contenu : choix unique, « Continuer » actif après sélection.
 *  Réutilisé par W-035C (Reels) : titre « ce Reel », bouton « Suivant », contour plein, focus sur la fenêtre. */
export function ReportDialog({
  onClose,
  subject = 'cette publication',
  actionLabel = 'Continuer',
  variant = 'feed',
  onSubmit,
  failed = false,
}: {
  onClose: () => void
  subject?: string
  actionLabel?: string
  variant?: 'feed' | 'reels'
  onSubmit?: (reason: string) => void
  /** W-035C : étape « Précisions » après un échec d’envoi (Reels). */
  failed?: boolean
}) {
  const [reason, setReason] = useState<string | null>(null)
  const st = useFeedState()
  const title = `Pourquoi signalez-vous ${subject} ?`
  const reelsFailed = variant === 'reels' && failed
  if ((variant === 'feed' && st === 'echec') || reelsFailed) {
    return (
      <Dialog label="Précisions du signalement" width={620} onClose={onClose} className={'bn-report bn-report--details' + (reelsFailed ? ' bn-report--reels-failed' : '')}>
        <header className="bn-report__header">
          <h2 className="bn-report__title">Précisions du signalement</h2>
          <IconButton icon={X} label="Fermer" onClick={onClose} />
        </header>
        <div className="bn-report__preview">
          <img src="/media/photos/report-thumb.webp" alt="" width={88} height={66} />
          <div>
            <p className="bn-report__who">Ama Mensah · @amam</p>
            <p className="bn-report__excerpt">Il y a des endroits qui nous apprennent à ralentir.</p>
          </div>
        </div>
        <p className="bn-report__reason">Motif choisi : Spam ou arnaque</p>
        <label className="bn-field bn-report__field">
          <span className="bn-report__label">Précisions (facultatif)</span>
          <textarea className="bn-field__input bn-report__textarea" defaultValue="Ce compte publie des liens trompeurs de façon répétée." />
        </label>
        <p className="bn-report__note">Ne partagez pas d’informations personnelles sensibles.</p>
        {reelsFailed ? null : (
          <p className="bn-report__error" role="alert">
            Le signalement n’a pas pu être envoyé. Vos précisions sont conservées.
          </p>
        )}
        <div className="bn-report__actions">
          <button type="button" className="bn-button-secondary bn-report__back" onClick={onClose}>
            Modifier le motif
          </button>
          <button type="button" className="bn-button-primary bn-report__retry" onClick={() => (toast('Signalement envoyé. Merci, nous allons l’examiner.'), onClose())}>
            Réessayer
          </button>
        </div>
        {reelsFailed ? (
          <p className="bn-report__error bn-report__error--reels" role="alert">
            Échec de l’envoi. Motif et précisions conservés.
          </p>
        ) : null}
      </Dialog>
    )
  }
  return (
    <Dialog label={title} width={620} onClose={onClose} className={'bn-report' + (variant === 'reels' ? ' bn-report--reels' : '')}>
      <header className="bn-report__header">
        <h2 className="bn-confirm__title">{title}</h2>
        <IconButton icon={X} label="Fermer" onClick={onClose} />
      </header>
      <div className="bn-report__reasons" role="radiogroup" aria-label="Motif du signalement">
        {reasons.map((r, i) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={reason === r}
            className="bn-radio"
            data-autofocus={i === 0 && variant === 'feed' ? true : undefined}
            onClick={() => setReason(r)}
          >
            <span className="bn-radio__mark">{reason === r ? <span /> : null}</span>
            {r}
          </button>
        ))}
      </div>
      <button type="button" className="bn-button-primary bn-report__continue" disabled={!reason} onClick={() => {
          if (!reason) return
          if (onSubmit) onSubmit(reason)
          else {
            toast('Signalement envoyé. Merci, nous allons l’examiner.')
            onClose()
          }
        }}>
        {actionLabel}
      </button>
    </Dialog>
  )
}

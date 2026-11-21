import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { currentUser } from '../../data/people'
import { Avatar } from '../../ui/Avatar'
import { Dialog } from '../../ui/Dialog'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import './dialogs.css'

/** W-022 — Modifier une publication (média conservé, texte, localisation, commentaires). */
export function EditPostDialog({ onClose }: { onClose: () => void }) {
  const initial = { text: 'Un matin calme à Cape Coast.', place: 'Cape Coast, Ghana', comments: true }
  const [text, setText] = useState(initial.text)
  const [place, setPlace] = useState(initial.place)
  const [comments, setComments] = useState(initial.comments)
  const dirty = text !== initial.text || place !== initial.place || comments !== initial.comments
  return (
    <Dialog label="Modifier la publication" width={1080} onClose={onClose} className="bn-edit">
      <header className="bn-edit__header">
        <button type="button" className="bn-button-secondary bn-edit__cancel" onClick={onClose}>
          Annuler
        </button>
        <h2 className="bn-edit__title">Modifier la publication</h2>
        <button type="button" className="bn-button-primary bn-edit__save" disabled={!dirty}>
          Enregistrer
        </button>
      </header>
      <div className="bn-edit__body">
        <div className="bn-edit__media">
          <img src="/media/photos/cape-coast-edit.png" alt="Village côtier au Ghana" width={462} height={388} />
          <p className="bn-edit__media-count">Photo · 1 / 1</p>
          <p className="bn-edit__media-note">Les médias ne peuvent pas être remplacés ou réorganisés.</p>
        </div>
        <div className="bn-edit__form">
          <div className="bn-edit__author">
            <Avatar person={currentUser} size={40} />
            <span>{currentUser.name}</span>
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
    </Dialog>
  )
}

/** W-023 — Confirmation de suppression (focus initial sur Annuler). */
export function DeletePostDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm?: () => void }) {
  return (
    <Dialog label="Supprimer cette publication ?" width={620} onClose={onClose} className="bn-confirm">
      <header className="bn-confirm__header">
        <h2 className="bn-confirm__title">Supprimer cette publication ?</h2>
        <IconButton icon={X} label="Fermer" onClick={onClose} />
      </header>
      <p className="bn-confirm__text">Elle ne sera plus visible sur votre profil ni dans le fil.</p>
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
          Supprimer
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
}: {
  onClose: () => void
  subject?: string
  actionLabel?: string
  variant?: 'feed' | 'reels'
  onSubmit?: (reason: string) => void
}) {
  const [reason, setReason] = useState<string | null>(null)
  const title = `Pourquoi signalez-vous ${subject} ?`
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
      <button type="button" className="bn-button-primary bn-report__continue" disabled={!reason} onClick={() => reason && onSubmit?.(reason)}>
        {actionLabel}
      </button>
    </Dialog>
  )
}

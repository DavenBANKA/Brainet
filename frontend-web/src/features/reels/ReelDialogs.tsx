import { useState } from 'react'
import { Dialog } from '../../ui/Dialog'

/** « Brainet Reels / Édition légende » 620 × 454 (W-035B). */
export function ReelEditDialog({ onClose, initial, failed = false, onSave }: { onClose: () => void; initial: string; failed?: boolean; onSave?: (text: string) => void }) {
  const [text, setText] = useState(initial)
  return (
    <Dialog label="Modifier la légende" width={620} onClose={onClose} className="bn-reel-dialog bn-reel-dialog--edit">
      <button type="button" className="bn-reel-text-btn bn-reel-dialog__close" onClick={onClose}>
        Fermer
      </button>
      <h2 className="bn-reel-dialog__title">Modifier la légende</h2>
      <label className="sr-only" htmlFor="reel-caption">
        Légende
      </label>
      <textarea
        id="reel-caption"
        className={'bn-reel-dialog__field' + (failed ? ' is-error' : '')}
        aria-invalid={failed || undefined}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {failed ? (
        <p className="bn-reel-dialog__error bn-reel-dialog__error--edit" role="alert">
          Enregistrement impossible. Vos modifications sont conservées.
        </p>
      ) : null}
      <button type="button" className="bn-reel-dialog__btn bn-reel-dialog__cancel" onClick={onClose}>
        Annuler
      </button>
      <button type="button" className="bn-reel-dialog__btn bn-reel-dialog__primary" onClick={() => (onSave ? onSave(text) : onClose())}>
        Enregistrer
      </button>
    </Dialog>
  )
}

/** « Brainet Reels / Suppression » 620 × 334 (W-035B). */
export function ReelDeleteDialog({ onClose, onDelete, failed = false }: { onClose: () => void; onDelete: () => void; failed?: boolean }) {
  return (
    <Dialog label="Supprimer ce Reel ?" width={620} onClose={onClose} className="bn-reel-dialog bn-reel-dialog--delete">
      <button type="button" className="bn-reel-text-btn bn-reel-dialog__close" onClick={onClose}>
        Fermer
      </button>
      <h2 className="bn-reel-dialog__title bn-reel-dialog__title--delete">Supprimer ce Reel ?</h2>
      <p className="bn-reel-dialog__text">Il ne sera plus visible dans votre profil ni dans le fil Reels.</p>
      {failed ? (
        <p className="bn-reel-dialog__error bn-reel-dialog__error--delete" role="alert">
          Suppression impossible. Votre Reel est conservé.
        </p>
      ) : null}
      <button type="button" className={'bn-reel-dialog__btn bn-reel-dialog__cancel' + (failed ? ' is-focus' : '')} data-autofocus onClick={onClose}>
        Annuler
      </button>
      <button type="button" className="bn-reel-dialog__btn bn-reel-dialog__danger" onClick={onDelete}>
        Supprimer
      </button>
    </Dialog>
  )
}

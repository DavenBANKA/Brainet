import { useEffect, useState } from 'react'
import { Dialog } from './Dialog'
import type { ConfirmOptions } from '../lib/confirm'

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void }

export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      const next = (e as CustomEvent<Pending>).detail
      setPending((prev) => { prev?.resolve(false); return next })
    }
    window.addEventListener('brainet:confirm', on)
    return () => window.removeEventListener('brainet:confirm', on)
  }, [])
  if (!pending) return null
  const close = (ok: boolean) => { pending.resolve(ok); setPending(null) }
  const danger = pending.danger !== false
  return (
    <Dialog label={pending.title} width={460} onClose={() => close(false)} className="bn-confirm">
      <h2 className="bn-confirm__title">{pending.title}</h2>
      {pending.text ? <p className="bn-confirm__text">{pending.text}</p> : null}
      <div className="bn-confirm__actions">
        <button type="button" className="bn-confirm__btn" data-autofocus onClick={() => close(false)}>{pending.cancel || 'Annuler'}</button>
        <button type="button" className={'bn-confirm__btn ' + (danger ? 'is-danger' : 'is-primary')} onClick={() => close(true)}>{pending.confirm || 'Confirmer'}</button>
      </div>
    </Dialog>
  )
}

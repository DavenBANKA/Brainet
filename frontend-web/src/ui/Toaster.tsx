import { useToasts } from '../lib/store'

/** Confirmations éphémères des actions (abonnement, enregistrement, copie…). */
export function Toaster() {
  const toasts = useToasts()
  return (
    <div className="bn-toaster" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="bn-toaster__item">
          {t.text}
        </div>
      ))}
    </div>
  )
}

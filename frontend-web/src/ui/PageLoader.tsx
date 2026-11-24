/** Chargement d'une page, sur le modèle des Reels : titre, trois barres pulsées centrées, « Chargement… ». */
import './page-loader.css'

export function PageLoader({ label = 'Chargement…', compact = false }: { label?: string; compact?: boolean }) {
  return (
    <div className={'bn-page-loader' + (compact ? ' is-compact' : '')} role="status" aria-live="polite" aria-label={label}>
      <p className="bn-page-loader__title">{label}</p>
      <span className="bn-page-loader__bars" aria-hidden="true">
        <span style={{ width: 280 }} />
        <span style={{ width: 230 }} />
        <span style={{ width: 180 }} />
      </span>
      <p className="bn-page-loader__label">Chargement…</p>
    </div>
  )
}

import { useRef, type ReactNode } from 'react'
import { useFocusTrap } from '../../ui/useFocusTrap'

type ReelPanelProps = {
  title: string
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  expanded?: boolean
  /** Absent : pas de bouton « Agrandir » (panneau de partage). */
  onToggleExpand?: () => void
  /** Hauteur partielle (Figma : 635 px commentaires). */
  height: number
  className?: string
  /** Contenu placé directement dans le panneau (coordonnées du Figma), sans zone de défilement. */
  bare?: boolean
}

/** « Brainet Reels / Panneau » : 840 px centré en bas, rayon 16, poignée 44 × 4, titre 22/32, Agrandir · Fermer en texte. */
export function ReelPanel({ title, children, footer, onClose, expanded = false, onToggleExpand, height, className, bare = false }: ReelPanelProps) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div
      ref={ref}
      className={'bn-reel-panel' + (expanded ? ' is-expanded' : '') + (className ? ` ${className}` : '')}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      style={{ ['--panneau-h' as string]: `${height}px` }}
    >
      <span className="bn-reel-panel__handle" aria-hidden="true" />
      <h2 className="bn-reel-panel__title">{title}</h2>
      {onToggleExpand ? (
        <button type="button" className="bn-reel-text-btn bn-reel-panel__expand" aria-expanded={expanded} onClick={onToggleExpand}>
          {expanded ? 'Réduire' : 'Agrandir'}
        </button>
      ) : null}
      <button type="button" className="bn-reel-text-btn bn-reel-panel__close" onClick={onClose}>
        Fermer
      </button>
      {bare ? children : <div className="bn-reel-panel__body">{children}</div>}
      {footer}
    </div>
  )
}

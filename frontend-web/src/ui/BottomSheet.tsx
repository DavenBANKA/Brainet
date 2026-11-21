import { Maximize2, Minimize2, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './IconButton'

type BottomSheetProps = {
  title: string
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  /** Hauteur du panneau (Figma : 635 px partiellement ouvert, 901 px pour le partage). */
  height: number
  expanded?: boolean
  onToggleExpand?: () => void
}

/**
 * « Brainet Social / Panneau inférieur » : 840 px, centré, collé en bas, rayon 20 en haut,
 * poignée 40 × 4, titre 22 px, Agrandir/Réduire + Fermer. Échap ferme, focus piégé dans le panneau.
 */
export function BottomSheet({ title, children, footer, onClose, height, expanded = false, onToggleExpand }: BottomSheetProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && ref.current) {
        const focusables = ref.current.querySelectorAll<HTMLElement>('button, input, textarea, [href], [tabindex]:not([tabindex="-1"])')
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <div className="bn-sheet-layer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        className="bn-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{ height: expanded ? 'calc(100vh - 24px)' : height }}
      >
        <div className="bn-sheet__handle" aria-hidden="true">
          <span />
        </div>
        <header className="bn-sheet__header">
          <h2 className="bn-sheet__title">{title}</h2>
          <div className="bn-sheet__controls">
            {onToggleExpand ? (
              <IconButton icon={expanded ? Minimize2 : Maximize2} label={expanded ? 'Réduire' : 'Agrandir'} onClick={onToggleExpand} />
            ) : null}
            <IconButton icon={X} label="Fermer" onClick={onClose} />
          </div>
        </header>
        <div className="bn-sheet__body">{children}</div>
        {footer}
      </div>
    </div>
  )
}

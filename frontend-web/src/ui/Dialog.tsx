import { useEffect, useRef, type ReactNode } from 'react'

type DialogProps = {
  label: string
  children: ReactNode
  onClose: () => void
  width: number
  className?: string
}

/**
 * « Brainet Social / Dialogue » : centré, fond surface, contour 18 %, rayon 20, marge intérieure 32.
 * Échap ferme, focus piégé, focus restitué à l’élément d’origine.
 */
export function Dialog({ label, children, onClose, width, className }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const initial = ref.current?.querySelector<HTMLElement>('[data-autofocus]')
    ;(initial ?? ref.current)?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea, [href]')
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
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
    <div className="bn-dialog-layer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={['bn-dialog', className].filter(Boolean).join(' ')} style={{ width }}>
        {children}
      </div>
    </div>
  )
}

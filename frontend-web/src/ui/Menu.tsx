import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Icon } from './Icon'

export type MenuEntry = { label: string; icon?: LucideIcon; danger?: boolean; onSelect?: () => void }

type MenuProps = {
  entries: MenuEntry[]
  label: string
  onClose: () => void
  style?: CSSProperties
  className?: string
  /** Hauteur des entrées : 52 px (menu du logo) ou 48 px (menu de publication). */
  compact?: boolean
}

/**
 * « Brainet Social / Menu contextuel » : fond surface, contour 18 %, rayon 14, p 8, entrées 52 px.
 * Clavier : flèches, Entrée ; Échap et clic extérieur ferment (annotation Figma).
 */
export function Menu({ entries, label, onClose, style, className, compact = false }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [onClose])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    const i = items.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[i < 0 ? 0 : (i + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length]?.focus()
    }
  }

  return (
    <div ref={ref} role="menu" tabIndex={-1} aria-label={label} className={['bn-menu', compact ? 'bn-menu--compact' : '', className].filter(Boolean).join(' ')} style={style} onKeyDown={onKeyDown}>
      {entries.map((entry) => (
        <button
          key={entry.label}
          type="button"
          role="menuitem"
          className={'bn-menu__item' + (entry.danger ? ' is-danger' : '')}
          onClick={() => {
            // Fermer d’abord : l’action peut ouvrir un panneau (modifier, supprimer…) que la fermeture
            // du menu ne doit pas écraser.
            onClose()
            entry.onSelect?.()
          }}
        >
          {entry.icon ? <Icon icon={entry.icon} size={22} /> : null}
          <span>{entry.label}</span>
        </button>
      ))}
    </div>
  )
}

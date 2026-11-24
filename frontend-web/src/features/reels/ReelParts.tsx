import { Repeat2, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { MenuGlyph } from './ReelIcons'

/** Compteur tabulaire à cellules fixes de 8 px (le chiffre ne fait pas bouger la barre). */
export function TabularCount({ value }: { value: number }) {
  const digits = String(value).split('')
  return (
    <span className="bn-reel-count" aria-hidden="true">
      {digits.map((d, i) => (
        <span key={i}>{d}</span>
      ))}
    </span>
  )
}

type ActionProps = {
  label: string
  icon: LucideIcon | 'menu'
  count?: number
  pressed?: boolean
  onClick?: () => void
  /** Nom accessible complet (« J’aime, 128 »). */
  ariaLabel?: string
  hasPopup?: boolean
  /** Ouvre un panneau (commentaires, partage). */
  hasDialog?: boolean
  expanded?: boolean
}

/** « Brainet Reels / Action » 104 × 68. */
export function ReelAction({ label, icon, count, pressed, onClick, ariaLabel, hasPopup, hasDialog, expanded }: ActionProps) {
  const Glyph = icon === 'menu' ? null : icon
  return (
    <button
      type="button"
      className={'bn-reel-action' + (count === undefined ? ' bn-reel-action--plain' : '') + (pressed ? ' is-on' : '')}
      aria-pressed={pressed}
      aria-label={ariaLabel ?? label}
      title={label}
      aria-haspopup={hasPopup ? 'menu' : hasDialog ? 'dialog' : undefined}
      aria-expanded={hasPopup || hasDialog ? !!expanded : undefined}
      onClick={onClick}
    >
      <span className="bn-reel-action__icon">
        {Glyph ? <Glyph size={22} viewBox="2 2 20 20" strokeWidth={1.4} fill={pressed && icon !== Repeat2 ? 'currentColor' : 'none'} aria-hidden="true" /> : <MenuGlyph />}
      </span>
      <span className="sr-only">{label}</span>
      {count !== undefined ? <TabularCount value={count} /> : null}
    </button>
  )
}

type ButtonProps = {
  icon?: ReactNode
  children: ReactNode
  className?: string
  onClick?: () => void
  pressed?: boolean
  ariaLabel?: string
}

/** « Brainet Reels / Bouton » 44 px : icône à 12 px, libellé 12/18 moyen à 42 px. */
export function ReelButton({ icon, children, className, onClick, pressed, ariaLabel }: ButtonProps) {
  return (
    // Bouton à icône : l’icône seule est affichée, le libellé reste lu par les lecteurs d’écran et en info-bulle.
    <button type="button" className={'bn-reel-btn' + (icon ? ' bn-reel-btn--icon bn-reel-btn--icon-only' : '') + (className ? ` ${className}` : '')} onClick={onClick} aria-pressed={pressed} aria-label={ariaLabel ?? (icon && typeof children === 'string' ? children : undefined)} title={icon && typeof children === 'string' ? children : undefined}>
      {icon ? <span className="bn-reel-btn__icon">{icon}</span> : null}
      <span className={icon ? 'sr-only' : 'bn-reel-btn__label'}>{children}</span>
    </button>
  )
}

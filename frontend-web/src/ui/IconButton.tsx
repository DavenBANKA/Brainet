import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Icon } from './Icon'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon
  label: string
  iconSize?: number
}

/** Bouton icône 44 × 44, rayon 12 (cible tactile du Figma). */
export function IconButton({ icon, label, iconSize = 22, className, ...rest }: IconButtonProps) {
  return (
    <button type="button" className={['bn-icon-button', className].filter(Boolean).join(' ')} aria-label={label} title={label} {...rest}>
      <Icon icon={icon} size={iconSize} />
    </button>
  )
}

import type { LucideIcon } from 'lucide-react'

type IconProps = {
  icon: LucideIcon
  /** Taille du cadre de l’icône dans le Figma (22 px dans les barres, 20 px en navigation secondaire). */
  size?: number
  className?: string
}

/** Icônes Lucide — même bibliothèque que les calques du Figma (heart, compass, bell…). */
export function Icon({ icon: Glyph, size = 22, className }: IconProps) {
  return <Glyph className={className} size={size} strokeWidth={2} aria-hidden="true" focusable="false" />
}

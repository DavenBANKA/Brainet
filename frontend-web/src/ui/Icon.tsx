import type { LucideIcon } from 'lucide-react'

type IconProps = {
  icon: LucideIcon
  /** Taille du cadre de l’icône dans le Figma (22 px dans les barres, 20 px en navigation secondaire). */
  size?: number
  className?: string
  /** Tracé plein cadre (calques « Icône … » des Reels : le vecteur occupe les 22 px, trait ≈ 1,5 px). */
  tight?: boolean
}

/** Icônes Lucide — même bibliothèque que les calques du Figma (heart, compass, bell…). */
export function Icon({ icon: Glyph, size = 22, className, tight }: IconProps) {
  if (tight) return <Glyph className={className} size={size} viewBox="2 2 20 20" strokeWidth={1.4} aria-hidden="true" focusable="false" />
  return <Glyph className={className} size={size} strokeWidth={2} aria-hidden="true" focusable="false" />
}

/**
 * « Icônes accessibles » du module Explorer (calques « Icône accessible / … » du Figma).
 * Dessinées bord à bord dans leur cadre, contrairement aux glyphes Lucide : on les reproduit
 * en SVG pour garder la même emprise (16 px sur les badges, 22 px dans la recherche).
 */
type GlyphProps = { size?: number; className?: string }

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  className,
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
})

export function SearchGlyph({ size = 22, className }: GlyphProps) {
  return (
    <svg {...base(size, className)} viewBox="0 0 22 22" strokeWidth={1.5}>
      <circle cx="9.75" cy="9.5" r="7.75" />
      <path d="M15.4 15.2 21.1 20.9" />
    </svg>
  )
}

export function CloseGlyph({ size = 22, className }: GlyphProps) {
  return (
    <svg {...base(size, className)} viewBox="0 0 22 22" strokeWidth={1.75}>
      <path d="M1.75 1.75 20.25 20.25M20.25 1.75 1.75 20.25" />
    </svg>
  )
}

export function ClockGlyph({ size = 22, className }: GlyphProps) {
  return (
    <svg {...base(size, className)} viewBox="0 0 22 22" strokeWidth={1.5}>
      <circle cx="11" cy="11.5" r="9.75" />
      <path d="M11 6.5v5.5l3.5 2.5" />
    </svg>
  )
}

export function MemoGlyph({ size = 22, className }: GlyphProps) {
  return (
    <svg {...base(size, className)} viewBox="0 0 22 22" strokeWidth={1.5}>
      <rect x="1.5" y="1.5" width="19" height="19" />
      <path d="M5.5 7h11M5.5 11h11M5.5 15h6" />
    </svg>
  )
}

/* ── Badges de format (16 px) ── */
export function PhotoGlyph({ size = 16 }: GlyphProps) {
  return (
    <svg {...base(size)} viewBox="0 0 16 16" strokeWidth={1.25}>
      <rect x="1" y="1" width="14" height="14" />
      <path d="M1.5 12 5 8.2 7.4 10.4 10.4 7 14.5 11.5" />
    </svg>
  )
}

export function PlayGlyph({ size = 16 }: GlyphProps) {
  return (
    <svg {...base(size)} viewBox="0 0 16 16" strokeWidth={1.25}>
      <path d="M1.6 1.2v13.6L15 8Z" />
    </svg>
  )
}

export function ReelGlyph({ size = 16 }: GlyphProps) {
  return (
    <svg {...base(size)} viewBox="0 0 16 16" strokeWidth={1.25}>
      <rect x="1" y="1" width="14" height="14" />
      <path d="M1 5h14M4 1l1.6 4M8 1l1.6 4M12 1l1.6 4M6.4 7.6v5.2l4.2-2.6Z" />
    </svg>
  )
}

export function CarouselGlyph({ size = 16 }: GlyphProps) {
  return (
    <svg {...base(size)} viewBox="0 0 16 16" strokeWidth={1.25}>
      <rect x="1" y="4" width="11" height="11" />
      <path d="M4 1h11v11" />
    </svg>
  )
}

export function CombineGlyph({ size = 16 }: GlyphProps) {
  return (
    <svg {...base(size)} viewBox="0 0 16 16" strokeWidth={1.25}>
      <rect x="0.8" y="4" width="3.6" height="8" />
      <rect x="5.8" y="1" width="4.4" height="14" rx="0.6" />
      <rect x="11.6" y="4" width="3.6" height="8" />
    </svg>
  )
}

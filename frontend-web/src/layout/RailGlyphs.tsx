/** Glyphes du rail légendé (Figma « Icône settings » hexagonale et « Icône help »), trait 2 px comme Lucide. */
const common = {
  width: 22,
  height: 22,
  viewBox: '2 2 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function HexSettingsGlyph() {
  return (
    <svg {...common}>
      <path d="M12 2.7 20.3 7.4v9.2L12 21.3 3.7 16.6V7.4z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function HelpGlyph() {
  return (
    <svg {...common}>
      <path d="M7 7.5a5 5 0 1 1 7.2 4.5C12.8 12.7 12 13.8 12 15.3v1.2" />
      <path d="M12 21h.01" />
    </svg>
  )
}

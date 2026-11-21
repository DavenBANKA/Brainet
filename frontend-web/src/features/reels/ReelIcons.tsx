import type { ReactNode } from 'react'

/** Glyphes des Reels (« Icône up / down / pause / sound / cc / menu / plus » du Figma) : trait fin, cadre 22 px. */
function Glyph({ children, size = 22 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const UpGlyph = () => <Glyph><path d="M1 21 11 1l10 20" /></Glyph>
export const DownGlyph = () => <Glyph><path d="M1 1l10 20L21 1" /></Glyph>
export const PauseGlyph = () => <Glyph><path d="M3 1v20M15 1v20" /></Glyph>
export const PlayGlyph = () => <Glyph><path d="M3 1.5v19L20 11z" /></Glyph>
export const PlusGlyph = () => <Glyph><path d="M11 0v22M0 11h22" /></Glyph>
export const SoundGlyph = () => (
  <Glyph>
    <path d="M1 7.5h4.5L11 2.5v17l-5.5-5H1z" />
    <path d="M15 6.5a6.4 6.4 0 0 1 0 9" />
  </Glyph>
)
export const MutedGlyph = () => (
  <Glyph>
    <path d="M1 7.5h4.5L11 2.5v17l-5.5-5H1z" />
    <path d="m15 8 6 6m0-6-6 6" />
  </Glyph>
)
export const CaptionsGlyph = () => (
  <Glyph>
    <path d="M9 1.5C4 4 4 18 9 20.5M19 1.5c-5 2.5-5 16.5 0 19" />
  </Glyph>
)
export const MenuGlyph = () => (
  <Glyph>
    <path d="M3 1h1M10.5 1h1M18 1h1" strokeWidth={1.6} strokeLinecap="butt" />
  </Glyph>
)

import { Captions, Ellipsis, Pause, Play, Plus, Volume2, VolumeX } from 'lucide-react'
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
// Icônes Lucide (trait 1,75) : plus lisibles et cohérentes avec le reste de l’app.
const L = { size: 22, strokeWidth: 1.75, 'aria-hidden': true } as const
export const PauseGlyph = () => <Pause {...L} />
export const PlayGlyph = () => <Play {...L} />
export const PlusGlyph = () => <Plus {...L} />
export const SoundGlyph = () => <Volume2 {...L} />
export const MutedGlyph = () => <VolumeX {...L} />
export const CaptionsGlyph = () => <Captions {...L} />
export const MenuGlyph = () => <Ellipsis {...L} />

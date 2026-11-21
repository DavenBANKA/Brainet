import type { ReactNode } from 'react'
import { MobileTabBar, Navigation, type NavTone, type Section } from './Navigation'
import './layout.css'

type AppLayoutProps = {
  section: Section
  children: ReactNode
  /** Colonne de droite « Découvertes et activité » (masquée sous 1148 px, comme la frame 1024). */
  aside?: ReactNode
  /** detail : colonne 680 px à 264 px + panneau de 472 px à droite (W-017).
   *  surface : zone de contenu pleine largeur à droite de la navigation (Explorer, W-026 → W-031). */
  variant?: 'feed' | 'detail' | 'surface' | 'immersive' | 'messages'
  /** Contexte assombri pendant qu’un panneau est ouvert. */
  dimmed?: boolean
  navTone?: NavTone
}

/** Coque des écrans connectés : navigation + fil de 720 px + colonne de 300 px. */
export function AppLayout({ section, children, aside, variant = 'feed', dimmed = false, navTone }: AppLayoutProps) {
  return (
    <div className={'bn-app' + (aside ? ' bn-app--with-aside' : '') + (variant !== 'feed' ? ` bn-app--${variant}` : '') + (dimmed ? ' is-dimmed' : '')} aria-hidden={dimmed || undefined}>
      <Navigation active={section} tone={navTone} />
      <main className="bn-main" id="contenu">
        {children}
      </main>
      {aside ? <aside className="bn-aside">{aside}</aside> : null}
      <MobileTabBar active={section} />
    </div>
  )
}

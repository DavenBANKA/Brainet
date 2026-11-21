import type { ReactNode } from 'react'
import { MobileTabBar, Navigation, type Section } from './Navigation'
import './layout.css'

type AppLayoutProps = {
  section: Section
  children: ReactNode
  /** Colonne de droite « Découvertes et activité » (masquée sous 1148 px, comme la frame 1024). */
  aside?: ReactNode
  /** detail : colonne 680 px à 264 px + panneau de 472 px à droite (W-017). */
  variant?: 'feed' | 'detail'
  /** Contexte assombri pendant qu’un panneau est ouvert. */
  dimmed?: boolean
}

/** Coque des écrans connectés : navigation + fil de 720 px + colonne de 300 px. */
export function AppLayout({ section, children, aside, variant = 'feed', dimmed = false }: AppLayoutProps) {
  return (
    <div className={'bn-app' + (aside ? ' bn-app--with-aside' : '') + (variant === 'detail' ? ' bn-app--detail' : '') + (dimmed ? ' is-dimmed' : '')} aria-hidden={dimmed || undefined}>
      <Navigation active={section} />
      <main className="bn-main" id="contenu">
        {children}
      </main>
      {aside ? <aside className="bn-aside">{aside}</aside> : null}
      <MobileTabBar active={section} />
    </div>
  )
}

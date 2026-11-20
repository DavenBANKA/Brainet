import type { ReactNode } from 'react'
import { MobileTabBar, Navigation, type Section } from './Navigation'
import './layout.css'

type AppLayoutProps = {
  section: Section
  children: ReactNode
  /** Colonne de droite « Découvertes et activité » (masquée sous 1148 px, comme la frame 1024). */
  aside?: ReactNode
}

/** Coque des écrans connectés : navigation + fil de 720 px + colonne de 300 px. */
export function AppLayout({ section, children, aside }: AppLayoutProps) {
  return (
    <div className={'bn-app' + (aside ? ' bn-app--with-aside' : '')}>
      <Navigation active={section} />
      <main className="bn-main" id="contenu">
        {children}
      </main>
      {aside ? <aside className="bn-aside">{aside}</aside> : null}
      <MobileTabBar active={section} />
    </div>
  )
}

import { useEffect, useRef, type ReactNode } from 'react'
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
  const asideRef = useRef<HTMLElement>(null)
  // Colonne de droite : elle défile avec la page puis se bloque quand son bas est atteint (comme sur X).
  useEffect(() => {
    const el = asideRef.current
    if (!el || variant !== 'feed') return
    let raf = 0
    const update = () => {
      raf = 0
      const overflow = Math.max(0, el.scrollHeight - window.innerHeight)
      el.style.transform = `translateY(${-Math.min(window.scrollY, overflow)}px)`
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const ro = new ResizeObserver(onScroll)
    ro.observe(el)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); ro.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [variant])
  return (
    <div className={'bn-app' + (aside ? ' bn-app--with-aside' : '') + (variant !== 'feed' ? ` bn-app--${variant}` : '') + (dimmed ? ' is-dimmed' : '')} aria-hidden={dimmed || undefined}>
      <Navigation active={section} tone={navTone} />
      <main className="bn-main" id="contenu">
        {children}
      </main>
      {aside ? <aside ref={asideRef} className="bn-aside">{aside}</aside> : null}
      <MobileTabBar active={section} />
    </div>
  )
}

import type { ReactNode } from 'react'
import { Bell, Home, Info, MessageCircle, Plus, Search, Settings, UserRound, Video } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

const nav = [
  ['/home','Accueil',Home],['/explore','Explorer',Search],['/reels','Reels',Video],['/messages','Messages',MessageCircle],['/profile','Profil',UserRound],
] as const

export function AppShell({ children, title, aside }: { children: ReactNode; title?: string; aside?: ReactNode }) {
  const navigate = useNavigate()
  return <main className="app-frame">
    <nav className="main-nav" aria-label="Navigation principale">
      <button className="round-action create-action" onClick={() => navigate('/create')} aria-label="Créer"><Plus /></button>
      <div className="nav-links">{nav.map(([to,label,Icon])=><NavLink key={to} to={to} aria-label={label} title={label}><Icon/><span>{label}</span></NavLink>)}</div>
    </nav>
    <section className="app-main">
      <header className="app-header">
        <div className="header-spacer" />
        <button className="header-brand" onClick={()=>navigate('/home')}><img src="/brand/brainet-mark.png" alt=""/><span>brainet</span><small>⌄</small></button>
        <div className="header-actions"><button aria-label="Notifications"><Bell/></button><button onClick={()=>navigate('/settings')} aria-label="Paramètres"><Settings/></button><button aria-label="Informations"><Info/></button></div>
      </header>
      {title && <div className="page-heading"><h1>{title}</h1></div>}
      <div className="app-content">{children}</div>
    </section>
    {aside && <aside className="right-rail">{aside}</aside>}
  </main>
}

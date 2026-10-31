import { useState, type ReactNode } from 'react'
import {
  BadgeCheck,
  Bell,
  Compass,
  Film,
  Home,
  Layers,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Sparkles,
  TrendingUp,
  User,
  UserPlus
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { getSessionUser } from '../lib/api'
import { mockSuggestions, mockTrending } from '../data/mockData'

interface AppShellProps {
  children: ReactNode
  title?: string
  aside?: ReactNode
  hideAside?: boolean
}

export function AppShell({ children, title, aside, hideAside = false }: AppShellProps) {
  const navigate = useNavigate()
  const user = getSessionUser()
  const [followedState, setFollowedState] = useState<Record<string, boolean>>({})

  const toggleFollow = (id: string) => {
    setFollowedState(prev => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className={`prod-app-layout ${hideAside ? 'hide-aside' : ''}`}>
      {/* 1. LEFT SIDEBAR NAVIGATION (Fixed on desktop) */}
      <aside className="prod-sidebar">
        <div className="prod-sidebar-top">
          {/* Logo Brand */}
          <Link to="/home" className="prod-brand-link" aria-label="Brainet Accueil">
            <img src="/brand/brainet-mark.png" alt="Brainet" className="prod-brand-icon" />
            <span className="prod-brand-name">brainet</span>
          </Link>

          {/* Navigation Links */}
          <nav className="prod-nav-menu" aria-label="Navigation principale">
            <NavLink to="/home" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <Home size={22} />
              <span>Accueil</span>
            </NavLink>

            <NavLink to="/explore" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <Compass size={22} />
              <span>Explorer</span>
            </NavLink>

            <NavLink to="/reels" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <Film size={22} />
              <span>Reels</span>
            </NavLink>

            <NavLink to="/messages" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <MessageCircle size={22} />
              <span>Messages</span>
            </NavLink>

            <NavLink to="/combined" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <Layers size={22} />
              <span>Format Combiné</span>
            </NavLink>

            <NavLink to="/profile" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <User size={22} />
              <span>Mon Profil</span>
            </NavLink>

            <NavLink to="/settings" className={({ isActive }) => `prod-nav-item ${isActive ? 'active' : ''}`}>
              <Settings size={22} />
              <span>Paramètres</span>
            </NavLink>
          </nav>

          {/* Primary Create Button */}
          <button className="prod-btn-create" onClick={() => navigate('/create')}>
            <Plus size={20} />
            <span>Créer</span>
          </button>
        </div>

        {/* User Card at bottom of sidebar */}
        <div className="prod-sidebar-user" onClick={() => navigate('/profile')}>
          <img
            src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
            alt={user?.firstName || 'Utilisateur'}
            className="prod-user-avatar"
          />
          <div className="prod-user-info">
            <div className="prod-user-name">
              <strong>{user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Camille Laurent'}</strong>
              <BadgeCheck size={14} className="prod-verified-icon" />
            </div>
            <span className="prod-user-handle">@camille.laurent</span>
          </div>
        </div>
      </aside>

      {/* 2. CENTER CONTENT COLUMN (Feed or Main Feature) */}
      <main className="prod-main-column">
        {title && (
          <header className="prod-page-header">
            <h1>{title}</h1>
          </header>
        )}
        <div className="prod-content-wrap">
          {children}
        </div>
      </main>

      {/* 3. RIGHT ASIDE RAIL (Suggestions & Trends) */}
      {!hideAside && (
        <aside className="prod-right-rail">
          {aside ? (
            aside
          ) : (
            <div className="prod-rail-default">
              {/* Quick Search */}
              <div className="prod-rail-search" onClick={() => navigate('/explore')}>
                <Search size={16} className="prod-search-icon" />
                <input type="text" placeholder="Rechercher sur Brainet..." readOnly />
              </div>

              {/* Suggestions to Follow */}
              <div className="prod-rail-card">
                <div className="prod-rail-card-header">
                  <strong>Suggestions pour vous</strong>
                  <Link to="/explore" className="prod-see-all-link">Voir tout</Link>
                </div>
                <div className="prod-suggestions-list">
                  {mockSuggestions.map((sug) => (
                    <div key={sug.id} className="prod-sug-item">
                      <img src={sug.avatar} alt={sug.name} className="prod-sug-avatar" />
                      <div className="prod-sug-meta" onClick={() => navigate('/profile')}>
                        <div className="prod-sug-name-row">
                          <strong>{sug.name}</strong>
                          {sug.verified && <BadgeCheck size={13} className="prod-verified-icon" />}
                        </div>
                        <span className="prod-sug-handle">{sug.handle}</span>
                        <small className="prod-sug-relation">{sug.relation}</small>
                      </div>
                      <button
                        className={`prod-btn-follow-small ${followedState[sug.id] ? 'following' : ''}`}
                        onClick={() => toggleFollow(sug.id)}
                      >
                        {followedState[sug.id] ? 'Abonné' : <><UserPlus size={12} /> Suivre</>}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trending Topics */}
              <div className="prod-rail-card">
                <div className="prod-rail-card-header">
                  <div className="prod-trend-title">
                    <TrendingUp size={16} />
                    <strong>Tendances actuelles</strong>
                  </div>
                </div>
                <div className="prod-trending-list">
                  {mockTrending.map((trend) => (
                    <div key={trend.tag} className="prod-trend-item" onClick={() => navigate('/explore')}>
                      <span className="prod-trend-tag">{trend.tag}</span>
                      <small className="prod-trend-count">{trend.posts}</small>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Links */}
              <footer className="prod-rail-footer">
                <div className="prod-footer-links">
                  <Link to="/terms">Conditions</Link> · 
                  <Link to="/terms">Confidentialité</Link> · 
                  <Link to="/settings">Badge Brainet</Link> · 
                  <Link to="/settings">Aide</Link>
                </div>
                <p className="prod-footer-copy">© 2024 Brainet, Inc. Tous droits réservés.</p>
              </footer>
            </div>
          )}
        </aside>
      )}
    </div>
  )
}

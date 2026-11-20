import { Bell, Bookmark, CircleHelp, Clapperboard, Compass, House, MessageCircle, Plus, Settings, UserRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { currentUser } from '../data/people'
import { Avatar } from '../ui/Avatar'
import { Icon } from '../ui/Icon'

export type Section =
  | 'home'
  | 'explore'
  | 'reels'
  | 'messages'
  | 'notifications'
  | 'create'
  | 'profile'
  | 'favorites'
  | 'settings'
  | 'help'

type Destination = { id: Section; label: string; to: string; icon: LucideIcon }

const primaryDestinations: Destination[] = [
  { id: 'home', label: 'Accueil', to: '/home', icon: House },
  { id: 'explore', label: 'Explorer', to: '/explore', icon: Compass },
  { id: 'reels', label: 'Reels', to: '/reels', icon: Clapperboard },
  { id: 'messages', label: 'Messages', to: '/messages', icon: MessageCircle },
  { id: 'notifications', label: 'Notifications', to: '/notifications', icon: Bell },
  { id: 'create', label: 'Créer', to: '/create', icon: Plus },
  { id: 'profile', label: 'Profil', to: '/profile', icon: UserRound },
]

const secondaryDestinations: Destination[] = [
  { id: 'favorites', label: 'Favoris', to: '/favorites', icon: Bookmark },
  { id: 'settings', label: 'Paramètres', to: '/settings', icon: Settings },
  { id: 'help', label: 'Aide', to: '/help', icon: CircleHelp },
]

/** Navigation Web : barre de 240 px (≥ 1440) ou rail de 80 px (1024–1439), d’après « Brainet Social / Navigation Web ». */
export function Navigation({ active }: { active: Section }) {
  return (
    <nav className="bn-nav" aria-label="Navigation principale">
      <Link to="/home" className="bn-nav__identity" aria-label="Brainet — Accueil">
        <span className="bn-nav__logo" aria-hidden="true" />
        <span className="bn-nav__wordmark">brainet</span>
      </Link>

      <ul className="bn-nav__primary">
        {primaryDestinations.map((d) => (
          <li key={d.id}>
            <Link
              to={d.to}
              className={'bn-nav__item' + (d.id === active ? ' is-active' : '')}
              aria-current={d.id === active ? 'page' : undefined}
              title={d.label}
            >
              <Icon icon={d.icon} size={22} />
              <span className="bn-nav__label">{d.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="bn-nav__spacer" />

      <ul className="bn-nav__secondary">
        {secondaryDestinations.map((d) => (
          <li key={d.id}>
            <Link
              to={d.to}
              className={'bn-nav__item bn-nav__item--small' + (d.id === active ? ' is-active' : '')}
              aria-current={d.id === active ? 'page' : undefined}
              title={d.label}
            >
              <Icon icon={d.icon} size={20} />
              <span className="bn-nav__label">{d.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link to="/profile" className="bn-nav__account" title={currentUser.name}>
        <Avatar person={currentUser} size={36} />
        <span className="bn-nav__account-id">
          <span className="bn-nav__account-name">{currentUser.name}</span>
          <span className="bn-nav__account-handle">@{currentUser.handle}</span>
        </span>
      </Link>
    </nav>
  )
}

const mobileDestinations = primaryDestinations.filter((d) => ['home', 'explore', 'reels', 'messages', 'profile'].includes(d.id))

/** Barre d’onglets mobile (< 820 px) — adaptation téléphone, sans maquette Figma dédiée. */
export function MobileTabBar({ active }: { active: Section }) {
  return (
    <nav className="bn-tabbar" aria-label="Navigation principale">
      {mobileDestinations.map((d) => (
        <Link
          key={d.id}
          to={d.to}
          className={'bn-tabbar__item' + (d.id === active ? ' is-active' : '')}
          aria-current={d.id === active ? 'page' : undefined}
          aria-label={d.label}
        >
          <Icon icon={d.icon} size={24} />
        </Link>
      ))}
    </nav>
  )
}

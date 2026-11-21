import { Bell, Bookmark, CircleHelp, Clapperboard, Compass, House, MessageCircle, Play, Plus, Search, Settings, User, UserRound, type LucideIcon } from 'lucide-react'
import { HelpGlyph, HexSettingsGlyph } from './RailGlyphs'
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

type Destination = {
  id: Section
  label: string
  to: string
  icon: LucideIcon
  /** Rail légendé des Reels (88 px) : icône et libellé court propres au rail. */
  rail: { label: string; icon: LucideIcon | 'hex' | 'help' }
}

const primaryDestinations: Destination[] = [
  { id: 'home', label: 'Accueil', to: '/home', icon: House, rail: { label: 'Accueil', icon: House } },
  { id: 'explore', label: 'Explorer', to: '/explore', icon: Compass, rail: { label: 'Explorer', icon: Search } },
  { id: 'reels', label: 'Reels', to: '/reels', icon: Clapperboard, rail: { label: 'Reels', icon: Play } },
  { id: 'messages', label: 'Messages', to: '/messages', icon: MessageCircle, rail: { label: 'Messages', icon: MessageCircle } },
  { id: 'notifications', label: 'Notifications', to: '/notifications', icon: Bell, rail: { label: 'Notifs', icon: Bell } },
  { id: 'create', label: 'Créer', to: '/create', icon: Plus, rail: { label: 'Créer', icon: Plus } },
  { id: 'profile', label: 'Profil', to: '/profile', icon: UserRound, rail: { label: 'Profil', icon: User } },
]

const secondaryDestinations: Destination[] = [
  { id: 'favorites', label: 'Favoris', to: '/favorites', icon: Bookmark, rail: { label: 'Favoris', icon: Bookmark } },
  { id: 'settings', label: 'Paramètres', to: '/settings', icon: Settings, rail: { label: 'Paramètres', icon: 'hex' } },
  { id: 'help', label: 'Aide', to: '/help', icon: CircleHelp, rail: { label: 'Aide', icon: 'help' } },
]

/** Navigation Web : barre de 240 px (≥ 1440) ou rail de 80 px (1024–1439), d’après « Brainet Social / Navigation Web ». */
export type NavTone = 'default' | 'explore' | 'public' | 'reels' | 'messages' | 'groups' | 'communities'

/**
 * tone « explore » : variante des frames W-026 → W-028 (libellés en texte principal, poids normal,
 * compte affiché « Camille · @camille »). tone « public » : W-029 → W-031 (destination active en poids normal).
 */
export function Navigation({ active, tone = 'default' }: { active: Section; tone?: NavTone }) {
  const accountName = tone === 'explore' ? currentUser.firstName : currentUser.name
  const accountHandle =
    tone === 'explore' || tone === 'messages' ? currentUser.firstName.toLowerCase() : tone === 'groups' ? 'camille.laurent' : currentUser.handle
  return (
    <nav className={'bn-nav' + (tone !== 'default' ? ` bn-nav--${tone}` : '')} aria-label="Navigation principale">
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
              <Icon icon={d.icon} size={22} className="bn-nav__icon" />
              {tone === 'reels' ? <RailExtra d={d} /> : null}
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
              <Icon icon={d.icon} size={20} className="bn-nav__icon" />
              {tone === 'reels' ? <RailExtra d={d} /> : null}
              <span className="bn-nav__label">{d.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link to="/profile" className="bn-nav__account" title={currentUser.name}>
        <Avatar person={currentUser} size={36} />
        <span className="bn-nav__account-id">
          <span className="bn-nav__account-name">{accountName}</span>
          <span className="bn-nav__account-handle">@{accountHandle}</span>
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

/** Icône + libellé court du rail légendé (Reels, 1024–1439 px) ; masqués au-dessus de 1440 px. */
function RailExtra({ d }: { d: Destination }) {
  const glyph = d.rail.icon === 'hex' ? <HexSettingsGlyph /> : d.rail.icon === 'help' ? <HelpGlyph /> : <Icon icon={d.rail.icon} size={22} tight />
  return (
    <span className="bn-nav__rail" aria-hidden="true">
      {glyph}
      <span className="bn-nav__rail-label">{d.rail.label}</span>
    </span>
  )
}

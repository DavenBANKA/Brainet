import { Bell, Bookmark, CircleHelp, Clapperboard, Compass, House, MessageCircle, Play, Plus, Search, Settings, User, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { currentUser } from '../data/people'
import { useUnread } from '../lib/unread'
import { UnreadBadge } from '../ui/UnreadBadge'
import { Avatar } from '../ui/Avatar'
import { Icon } from '../ui/Icon'
import { useStored } from '../lib/store'

const WIDE = '(min-width: 1440px)'
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(WIDE)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(WIDE).matches,
    () => true,
  )
}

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
  { id: 'create', label: 'Créer', to: '/creer', icon: Plus, rail: { label: 'Créer', icon: Plus } },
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
export function Navigation({ active }: { active: Section; tone?: NavTone }) {
  // Navigation unifiée (demande de Daven, 23/11) : identique à l’accueil sur toutes les pages.
  const accountName = currentUser.name
  const accountHandle = currentUser.handle
  const unread = useUnread()
  // Clic sur le logo : réduit la navigation en rail (≥ 1440, mémorisé) ou l’ouvre par-dessus la page (rail 820–1439).
  const wide = useWide()
  const [reduced, setReduced] = useStored('nav-reduite', false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname, wide])
  const expanded = wide ? !reduced : open
  const toggle = () => (wide ? setReduced((r) => !r) : setOpen((o) => !o))
  const mode = wide ? (reduced ? ' is-collapsed' : '') : open ? ' is-open' : ''
  return (
    <>
    {open && !wide ? <div className="bn-nav-backdrop" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
    <nav className={'bn-nav' + mode} aria-label="Navigation principale">
      <button
        type="button"
        className="bn-nav__identity"
        aria-label={expanded ? 'Réduire la navigation' : 'Ouvrir la navigation'}
        aria-expanded={expanded}
        title={expanded ? 'Réduire la navigation' : 'Ouvrir la navigation'}
        onClick={toggle}
      >
        <span className="bn-nav__logo" aria-hidden="true" />
        <span className="bn-nav__wordmark">brainet</span>
      </button>

      <ul className="bn-nav__primary">
        {primaryDestinations.map((d) => (
          <li key={d.id}>
            <Link
              to={d.to}
              className={'bn-nav__item' + (d.id === active ? ' is-active' : '')}
              aria-current={d.id === active ? 'page' : undefined}
              title={d.label}
            >
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <Icon icon={d.icon} size={22} className="bn-nav__icon" />
                <UnreadBadge count={d.id === 'messages' ? unread.messages : d.id === 'notifications' ? unread.notifications : 0} />
              </span>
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
    </>
  )
}

const mobileDestinations = primaryDestinations.filter((d) => ['home', 'explore', 'reels', 'messages', 'profile'].includes(d.id))

/** Barre d’onglets mobile (< 820 px) — adaptation téléphone, sans maquette Figma dédiée. */
export function MobileTabBar({ active }: { active: Section }) {
  const unread = useUnread()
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
          <span style={{ position: 'relative', display: 'inline-flex' }}>
            <Icon icon={d.icon} size={24} />
            <UnreadBadge count={d.id === 'messages' ? unread.messages : d.id === 'notifications' ? unread.notifications : 0} />
          </span>
        </Link>
      ))}
    </nav>
  )
}

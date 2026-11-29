import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { Lucide } from '../components/ui'
import '../styles/workspaces.css'

export type RailItem = { to: string; label: string; icon: LucideIcon }

/** Rail de boutons à droite, identique aux Analyses et aux espaces de travail. */
export function SideRail({ label, items }: { label: string; items: RailItem[] }) {
  return (
    <nav className="an-rail ws-rail" aria-label={label}>
      {items.map((t) => (
        <NavLink key={t.to} to={t.to} end className={({ isActive }) => `sq an-rail__item${isActive ? ' is-selected' : ''}`} aria-label={t.label} title={t.label}>
          <Lucide icon={t.icon} size={22} />
        </NavLink>
      ))}
    </nav>
  )
}

/** Entrée d’un espace : seulement le titre centré, comme les Analyses. */
export function CenteredTitle({ title, text = 'Sélectionnez un outil' }: { title: string; text?: string }) {
  return <div className="an-empty"><h1>{title}</h1><p>{text}</p></div>
}

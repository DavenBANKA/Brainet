import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import './create.css'

/** Icône Lucide au trait du Figma (1,6 px quelle que soit la taille). */
export function Glyph({ icon: G, size = 20 }: { icon: LucideIcon; size?: number }) {
  return <G size={size} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" focusable="false" />
}

type ShellProps = {
  title: string
  /** « Retour » (flèche) ou « Fermer » (croix). */
  leading?: 'back' | 'close'
  /** Bouton principal de l’en-tête (Suivant, Publier, Terminer…). */
  action?: string
  onAction?: () => void
  actionDisabled?: boolean
  saved?: string
  children: ReactNode
  bodyClassName?: string
}

/**
 * « En-tête de création » (88 px, p 0 48, gap 28) + « Espace de création » (p 32 × 48),
 * commun aux écrans W-060 → W-073. Plein écran, sans la navigation principale.
 */
export function CreateShell({ title, leading = 'back', action, onAction, actionDisabled, saved = 'Brouillon enregistré · 11:42', children, bodyClassName = '' }: ShellProps) {
  const navigate = useNavigate()
  return (
    <div className="bn-create">
      <header className="bn-create__header">
        <button type="button" className="bn-create__leading" onClick={() => (leading === 'close' ? navigate('/home') : navigate(-1))}>
          <Glyph icon={leading === 'close' ? X : ArrowLeft} />
          {leading === 'close' ? 'Fermer' : 'Retour'}
        </button>
        <h1 className="bn-create__title">{title}</h1>
        <p className="bn-create__saved" role="status">{saved}</p>
        {action ? (
          <button type="button" className="bn-create-btn bn-create-btn--primary bn-create__action" onClick={onAction} disabled={actionDisabled}>
            {action}
          </button>
        ) : null}
        <Link to="/home" className="bn-create__logo" aria-label="Brainet — accueil" />
      </header>
      <main className={`bn-create__body ${bodyClassName}`}>{children}</main>
    </div>
  )
}

type OptionProps = {
  icon?: LucideIcon
  /** Avatar 36 px à la place de l’icône (personnes). */
  avatar?: string
  title: string
  detail?: string
  /** Troisième ligne 12 px (« Sera invité »). */
  note?: string
  to?: string
  onClick?: () => void
  selected?: boolean
  trailing?: ReactNode
}

/** « Option » : icône 20, titre 15 medium + détail 13 secondaire, chevron 16 (p 14 × 12, gap 16). */
export function CreateOption({ icon, avatar, title, detail, note, to, onClick, selected, trailing }: OptionProps) {
  const content = (
    <>
      {avatar ? <img className="bn-create-option__avatar" src={avatar} alt="" width={36} height={36} /> : icon ? <Glyph icon={icon} /> : null}
      <span className="bn-create-option__text">
        <span className="bn-create-option__title">{title}</span>
        {detail ? <span className="bn-create-option__detail">{detail}</span> : null}
        {note ? <span className="bn-create-option__note">{note}</span> : null}
      </span>
      {trailing ?? <Glyph icon={selected ? Check : ChevronRight} size={16} />}
    </>
  )
  const cls = 'bn-create-option' + (selected ? ' is-selected' : '')
  return to ? (
    <Link className={cls} to={to}>{content}</Link>
  ) : (
    <button type="button" className={cls} onClick={onClick} aria-pressed={selected}>{content}</button>
  )
}

/** « Barre d’outils » : boutons texte 13 px (p 10 × 12, rayon 4), l’actif sur fond sélection. */
export function CreateToolbar({ items, active, onChange, className = '' }: { items: string[]; active?: string; onChange?: (v: string) => void; className?: string }) {
  return (
    <div className={`bn-create-tools ${className}`} role="toolbar">
      {items.map((item) => (
        <button key={item} type="button" className={'bn-create-tool' + (item === active ? ' is-active' : '')} aria-pressed={item === active} onClick={() => onChange?.(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}

/** « Champ avec label permanent » : label 13 px, contrôle 50 px (contour 18 %, rayon 12, p 0 14). */
export function CreateField({ label, placeholder, value, onChange }: { label: string; placeholder: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <label className="bn-create-field">
      <span className="bn-create-field__label">{label}</span>
      <input className="bn-create-field__control" placeholder={placeholder} value={value} onChange={(e) => onChange?.(e.target.value)} />
    </label>
  )
}

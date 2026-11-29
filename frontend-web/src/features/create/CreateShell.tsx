import { getLiveDraft, getPicked, isLive } from '../../lib/creation'
import { useState, type ReactNode } from 'react'
import { toast } from '../../lib/store'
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
  /** Libellé du bouton de tête (« Retour au Combiné »). */
  leadingLabel?: string
  /** Bouton principal de l’en-tête (Suivant, Publier, Terminer…). */
  action?: string
  onAction?: () => void
  actionDisabled?: boolean
  /** Largeur Figma du bouton d’en-tête (défaut 120). */
  actionWidth?: number
  /** Bouton désactivé en opacité 45 % (composants « Création & Combiné »). */
  fadeDisabled?: boolean
  saved?: string
  children: ReactNode
  bodyClassName?: string
  /** Bandeau d’état sous l’en-tête (chargement, erreur, vide). */
  status?: CreateStatus
}

export type CreateStatus = {
  kind: 'loading' | 'error' | 'info'
  title: string
  text?: string
  /** sm : p 16 × 48, écart 8, barre 240 × 3 · md : p 20 × 48, écart 12, piste 4 px (180 remplis). */
  size?: 'sm' | 'md'
  onRetry?: () => void
  /** Chargement : « bar » = barre 220 × 3 seule (Combiné), sinon défaut de la taille. */
  bar?: 'bar' | 'track'
  /** Erreur : troisième action (« Retour » au lieu de « Enregistrer comme brouillon »). */
  third?: string
}

/** Texte d’état de l’en-tête selon le bandeau. */
function savedLabel(status?: CreateStatus) {
  if (status?.kind === 'loading') return 'Traitement en cours…'
  if (status?.kind === 'error') return 'Création conservée · Action requise'
  return undefined
}

/** « État · … » : bandeau sous l’en-tête de création. */
export function CreateStatusBanner({ status }: { status: CreateStatus }) {
  const size = status.size ?? 'sm'
  return (
    <section className={`bn-create-status-bar bn-create-status-bar--${size} is-${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'} aria-live="polite">
      <p className="bn-create-status-bar__title">{status.title}</p>
      {status.text ? <p className="bn-create-status-bar__text">{status.text}</p> : null}
      {status.kind === 'loading' ? (
        (status.bar ?? (size === 'sm' ? 'bar' : 'track')) === 'bar' ? (
          <span className={'bn-create-status-bar__bar' + (status.bar ? ' bn-create-status-bar__bar--220' : '')} />
        ) : (
          <span className="bn-create-status-bar__track"><span /></span>
        )
      ) : null}
      {status.kind === 'error' ? (
        <p className="bn-create-status-bar__actions">
          <button type="button" onClick={status.onRetry}>Réessayer</button>
          <span aria-hidden="true">{'   ·   '}</span>
          <button type="button" onClick={() => window.history.back()}>Modifier</button>
          <span aria-hidden="true">{'   ·   '}</span>
          <button type="button" onClick={() => (status.third === 'Retour' ? window.history.back() : (toast('Brouillon enregistré'), window.location.assign('/home')))}>{status.third ?? 'Enregistrer comme brouillon'}</button>
        </p>
      ) : null}
    </section>
  )
}

/** Action par défaut des panneaux d’état (Réessayer, brouillon, Modifier, Fermer…). */
function panelDefault(label: string) {
  if (label === 'Réessayer' || label.startsWith('Réessayer')) return window.location.assign(window.location.pathname)
  if (label.includes('brouillon')) return (toast('Brouillon enregistré'), window.location.assign('/home'))
  if (label === 'Fermer' || label.startsWith('Annuler')) return window.location.assign('/home')
  if (label.startsWith('Retirer')) return toast('Média retiré · les autres médias sont conservés')
  window.history.back()
}

type PanelAction = { label: string; primary?: boolean; danger?: boolean; onClick?: () => void }

/** Panneau d’état centré 720 px (W-072, W-073) : titre 28, texte 15, miniature, progression, actions 44 px. */
export function CreateStatePanel({ kind, title, text, thumb, progress, bar, fill, bordered, largeThumb, actions }: { kind: 'loading' | 'error' | 'info'; title: string; text?: string; thumb?: string; progress?: boolean; bar?: boolean; fill?: number; bordered?: boolean; largeThumb?: boolean; actions: PanelAction[] }) {
  return (
    <section className={`bn-create-panel is-${kind}` + (bordered ? ' is-bordered' : '')} role={kind === 'error' ? 'alert' : 'status'} aria-live="polite">
      <h2 className="bn-create-panel__title">{title}</h2>
      {thumb ? <img className={'bn-create-panel__thumb' + (largeThumb ? ' is-large' : '')} src={thumb} alt="" width={largeThumb ? 180 : 160} height={largeThumb ? 112 : 100} /> : null}
      {text ? <p className="bn-create-panel__text">{text}</p> : null}
      {bar ? <span className="bn-create-status-bar__bar bn-create-status-bar__bar--220" /> : null}
      {progress ? <span className="bn-create-status-bar__track"><span style={fill ? { width: fill } : undefined} /></span> : null}
      {actions.map((a) => (
        <button key={a.label} type="button" className={'bn-create-panel__action' + (a.primary ? ' is-primary' : '') + (a.danger ? ' is-danger' : '')} onClick={a.onClick ?? (() => panelDefault(a.label))}>{a.label}</button>
      ))}
    </section>
  )
}

/**
 * « En-tête de création » (88 px, p 0 48, gap 28) + « Espace de création » (p 32 × 48),
 * commun aux écrans W-060 → W-073. Plein écran, sans la navigation principale.
 */
export function CreateShell({ title, leading = 'back', leadingLabel, action, onAction, actionDisabled, actionWidth, fadeDisabled, saved, children, bodyClassName = '', status }: ShellProps) {
  const savedText = saved ?? savedLabel(status) ?? (isLive() ? '' : 'Brouillon enregistré · 11:42')
  const navigate = useNavigate()
  return (
    <div className={'bn-create' + (fadeDisabled ? ' bn-create--combine' : '')}>
      <header className="bn-create__header">
        <button type="button" className="bn-create__leading" onClick={() => (leading === 'close' ? navigate(isLive() && window.location.pathname !== '/creer/abandon' && (getLiveDraft()?.text?.trim() || getPicked().length) ? '/creer/abandon' : '/home') : navigate(-1))}>
          <Glyph icon={leading === 'close' ? X : ArrowLeft} />
          {leadingLabel ?? (leading === 'close' ? 'Fermer' : 'Retour')}
        </button>
        <h1 className="bn-create__title">{title}</h1>
        <p className="bn-create__saved" role="status">{savedText}</p>
        {action ? (
          <button
            type="button"
            className={'bn-create-btn bn-create-btn--primary bn-create__action' + (fadeDisabled ? ' is-fade' : '')}
            style={actionWidth ? { width: actionWidth } : undefined}
            onClick={onAction}
            disabled={actionDisabled}
          >
            {action}
          </button>
        ) : null}
        <Link to="/home" className="bn-create__logo" aria-label="Brainet — accueil" />
      </header>
      {status ? <CreateStatusBanner status={status} /> : null}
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
const flips: Record<string, string> = { Autorisé: 'Désactivé', Autorisés: 'Désactivés', Autorisées: 'Désactivées', Activé: 'Désactivé', Activée: 'Désactivée' }

export function CreateOption({ icon, avatar, title, detail: detailProp, note, to, onClick: onClickProp, selected: selectedProp, trailing }: OptionProps) {
  /** Sans action fournie : l’option bascule (Autorisé ↔ Désactivé) ou se coche. */
  const [on, setOn] = useState(false)
  const flip = detailProp ? Object.keys(flips).find((k) => detailProp.endsWith(k)) : undefined
  const detail = flip && on ? detailProp!.replace(new RegExp(flip + '$'), flips[flip]) : detailProp
  const selected = selectedProp ?? (!flip && on ? true : undefined)
  const onClick =
    onClickProp ??
    (() => {
      setOn((v) => !v)
      toast(flip ? `${title} : ${on ? flip : flips[flip]}` : `${title} : ${on ? 'désactivé' : 'activé'}`)
    })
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
export function CreateToolbar({ items, active: activeProp, onChange, className = '' }: { items: string[]; active?: string; onChange?: (v: string) => void; className?: string }) {
  const [own, setOwn] = useState<string | undefined>(undefined)
  const active = activeProp ?? own
  return (
    <div className={`bn-create-tools ${className}`} role="toolbar">
      {items.map((item) => (
        <button key={item} type="button" className={'bn-create-tool' + (item === active ? ' is-active' : '')} aria-pressed={item === active} onClick={() => (onChange ? onChange(item) : setOwn((o) => (o === item ? undefined : item)))}>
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

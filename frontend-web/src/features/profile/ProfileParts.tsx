import { UnreadBadge } from '../../ui/UnreadBadge'
import type { VBlock } from '../../data/variants'
import type { LucideIcon } from 'lucide-react'
import { ArrowLeft as ArrowLeftIcon, ChevronRight, CircleHelp, Ellipsis as EllipsisIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ban, Flag, Link as LinkIcon, UserRound } from 'lucide-react'
import { appUrl, copyText, toast, useFlag, useFollow } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { profileStates, rowAvatar, tileImage, type Tile } from '../../data/profile'
import { Icon } from '../../ui/Icon'
import { CombineSymbol } from '../combine/CombineSymbol'

/** « Espace de travail — grille 12 colonnes » : contenu principal + colonne « Contexte et aide » (220 px). */
export function Workspace({ header, aside, children, section }: { header: ReactNode; aside: { title?: string; text: string }; children: ReactNode; section?: ReactNode }) {
  return (
    <div className="bn-pro">
      {section}
      <div className="bn-pro__main">
        <header className="bn-pro__header">{header}</header>
        <div className="bn-pro__body">{children}</div>
      </div>
      <aside className="bn-pro__aside">
        <p className="bn-pro__aside-title">{aside.title ?? 'Votre espace'}</p>
        <p className="bn-pro__aside-text">{aside.text}</p>
        <SettingRow icon={CircleHelp} label="Centre d’aide" small to="/help" />
        <p className="bn-pro__aside-foot">Brainet · Web</p>
      </aside>
    </div>
  )
}

export function HeaderButton({ icon, label, onClick, className, badge = 0 }: { icon: LucideIcon; label: string; onClick?: () => void; className?: string; badge?: number }) {
  return (
    <button type="button" className={'bn-pro-hbtn' + (className ? ' ' + className : '')} aria-label={label} onClick={onClick} style={badge ? { position: 'relative' } : undefined}>
      <Icon icon={icon} size={22} />
      <UnreadBadge count={badge} />
    </button>
  )
}

export function BackButton() {
  const navigate = useNavigate()
  return <HeaderButton icon={ArrowLeftIcon} label="Retour" onClick={() => navigate(-1)} />
}
export function Title({ children }: { children: ReactNode }) {
  return <h1 className="bn-pro__title">{children}</h1>
}

export function Tabs({ items, active = 0, onChange }: { items: string[]; active?: number; onChange?: (i: number) => void }) {
  const [current, setCurrent] = useState(active)
  const sel = onChange ? active : current
  return (
    <div className="bn-pro-tabs" role="tablist">
      {items.map((t, i) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={i === sel}
          className={'bn-pro-tab' + (i === sel ? ' is-active' : '')}
          onClick={() => (onChange ? onChange(i) : setCurrent(i))}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

const PhotoGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M1.77778 13.25L6.44444 8L9.55556 11.5L11.8889 8.875L15 13.25M1 1H15V15H1V1Z" stroke="currentColor" strokeWidth="1.6" /></svg>
)
const CarouselGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.29412 1H15V11.7059M1 4.29412H11.7059V15H1V4.29412Z" stroke="currentColor" strokeWidth="1.6" /></svg>
)
const PlayGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" overflow="visible" aria-hidden="true"><path d="M1 1L15 8L1 15V1Z" stroke="currentColor" strokeWidth="1.6" /></svg>
)
const MemoGlyph = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true"><path d="M5.28571 6.55556H16.7143M5.28571 11H16.7143M5.28571 15.4444H12.4286M1 1H21V21H1V1Z" stroke="currentColor" strokeWidth="1.6" /></svg>
)

export function ContentTile({ tile, label, footer, onOpen }: { tile: Tile; label?: string; footer?: ReactNode; onOpen?: () => void }) {
  const body = (
    <>
      {tile.kind === 'memo' ? (
        <div className="bn-pro-tile__memo">
          <span className="bn-pro-tile__type">{label ?? 'MÉMO'}</span>
          <MemoGlyph />
          {tile.excerpt ? <p className="bn-pro-tile__excerpt">{tile.excerpt}</p> : <p className="bn-pro-tile__excerpt">Ce que l’océan<br />nous apprend.</p>}
          <span className="bn-pro-tile__read">{tile.reading ?? '3 min de lecture'}</span>
        </div>
      ) : (
        <div className="bn-pro-tile__media">
          {tile.src && /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(tile.src) ? <video src={`${tile.src}#t=0.5`} muted playsInline preload="metadata" aria-hidden="true" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <img src={tile.src ?? tileImage} alt="" />}
          <span className="bn-pro-tile__badge">
            {tile.kind === 'photo' ? <PhotoGlyph /> : tile.kind === 'video' ? <PlayGlyph /> : <CarouselGlyph />}
            {label ?? (tile.kind === 'photo' ? 'PHOTO' : tile.kind === 'video' ? 'VIDEO' : 'CARROUSEL')}
          </span>
          {tile.duration ? <span className="bn-pro-tile__duration">{tile.duration}</span> : null}
        </div>
      )}
      <h3 className="bn-pro-tile__title">{tile.title}</h3>
      <p className="bn-pro-tile__detail">{tile.detail}</p>
    </>
  )
  if (footer)
    return (
      <article className="bn-pro-tile is-saved">
        <div className="bn-pro-tile__card" role={onOpen ? 'link' : undefined} tabIndex={onOpen ? 0 : undefined} style={onOpen ? { cursor: 'pointer' } : undefined} onClick={onOpen}>{body}</div>
        {footer}
      </article>
    )
  return (
    <article className="bn-pro-tile" role={onOpen ? 'link' : undefined} tabIndex={onOpen ? 0 : undefined} style={onOpen ? { cursor: 'pointer' } : undefined} onClick={onOpen}>
      {body}
    </article>
  )
}

function TileLink({ tile, label }: { tile: Tile; label?: string }) {
  const navigate = useNavigate()
  const to = tile.kind === 'memo' ? '/favorites/detail' : tile.kind === 'video' || label === 'REEL' ? '/reels' : '/publication/post-cape-coast'
  return <ContentTile tile={tile} label={label} onOpen={() => navigate(to)} />
}

export function ContentGrid({ rows, label }: { rows: Tile[][]; label?: string }) {
  return (
    <div className="bn-pro-grid">
      {rows.map((r, i) => (
        <div key={i} className="bn-pro-grid__row">
          {r.map((t) => <TileLink key={t.title} tile={t} label={label} />)}
        </div>
      ))}
    </div>
  )
}

export function SettingRow({
  icon,
  label,
  small,
  danger,
  value,
  sub,
  to,
  onClick,
}: {
  icon?: LucideIcon
  label: string
  small?: boolean
  danger?: boolean
  value?: string
  sub?: string
  /** Destination de la ligne (sinon onClick). */
  to?: string
  onClick?: () => void
}) {
  const navigate = useNavigate()
  return (
    <button type="button" className={'bn-pro-row' + (danger ? ' is-danger' : '')} onClick={() => (onClick ? onClick() : to ? navigate(to) : undefined)}>
      {icon ? <Icon icon={icon} size={20} /> : null}
      {sub ? (
        <span className="bn-pro-row__labels">
          <span className="bn-pro-row__label">{label}</span>
          <span className="bn-pro-row__sub">{sub}</span>
        </span>
      ) : (
        <span className="bn-pro-row__label">{label}</span>
      )}
      {value ? <span className="bn-pro-row__value">{value}</span> : null}
      <Icon icon={ChevronRight} size={16} className={small ? undefined : 'bn-pro-row__chev'} />
    </button>
  )
}

export function Field({ label, value, help, tall, placeholder, onChange }: { label: string; value: string; help?: string; tall?: boolean; placeholder?: boolean; onChange?: (v: string) => void }) {
  const change = onChange ? (e: { target: { value: string } }) => onChange(e.target.value) : undefined
  return (
    <label className="bn-pro-field">
      <span className="bn-pro-field__label">{label}</span>
      {tall ? <textarea className="bn-pro-field__input is-tall" defaultValue={placeholder ? undefined : value} placeholder={placeholder ? value : undefined} onChange={change} /> : placeholder ? <input className="bn-pro-field__input" placeholder={value} onChange={change} /> : <input className="bn-pro-field__input" defaultValue={value} onChange={change} />}
      {help ? <span className="bn-pro-field__help">{help}</span> : null}
    </label>
  )
}

export function MemberRow({
  name,
  handle,
  sub,
  relation,
  relationSecondary,
  onRelation,
}: {
  name: string
  handle: string
  sub: string
  relation: string
  relationSecondary?: boolean
  /** Action du 2e bouton ; par défaut il bascule entre son libellé et l’action inverse. */
  onRelation?: () => void
}) {
  const id = handle.replace(/^@/, '')
  const navigate = useNavigate()
  const [following, toggleFollow] = useFollow(id)
  const inverse: Record<string, string> = { Suivre: 'Retirer', Abonné: 'Suivre', Débloquer: 'Bloquer', Retirer: 'Retiré', Accepter: 'Accepté' }
  const [flipped, toggleFlip] = useFlag(`relation:${relation}:${id}`)
  const [menu, setMenu] = useState(false)
  const relationLabel = flipped ? inverse[relation] ?? relation : relation
  return (
    <div className="bn-pro-member">
      <img className="bn-pro-member__avatar" src={rowAvatar} alt="" width={48} height={48} />
      <div className="bn-pro-member__id">
        <span className="bn-pro-member__name">{name}</span>
        <span className="bn-pro-member__handle">{handle}</span>
        <span className="bn-pro-member__sub">{sub}</span>
        <span className="bn-pro-member__void">{'​'}</span>
      </div>
      <button
        type="button"
        className={'bn-pro-pill' + (following ? ' is-secondary' : '')}
        aria-pressed={following}
        onClick={() => {
          toggleFollow()
          toast(following ? `Vous ne suivez plus ${name}` : `Vous suivez ${name}`)
        }}
      >
        {following ? 'Suivi' : 'Suivre'}
      </button>
      <button
        type="button"
        className={'bn-pro-pill' + (relationSecondary ? ' is-secondary' : '')}
        onClick={() => {
          if (onRelation) return onRelation()
          toggleFlip()
          const msgs: Record<string, [string, string]> = {
            Abonné: [`Vous ne suivez plus ${name}`, `Vous suivez de nouveau ${name}`],
            Débloquer: [`${name} est débloqué`, `${name} est de nouveau bloqué`],
            Retirer: [`${name} a été retiré de vos abonnés`, `${name} est de nouveau abonné`],
            Suivre: [`Vous suivez ${name} en retour`, `${name} n’est plus suivi`],
          }
          const m = msgs[relation]
          toast(m ? m[flipped ? 1 : 0] : relation)
        }}
      >
        {relationLabel}
      </button>
      <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
        <HeaderButton icon={EllipsisIcon} label={`Options pour ${name}`} onClick={() => setMenu((o) => !o)} />
        {menu ? (
          <Menu
            compact
            label={`Options pour ${name}`}
            className="bn-pro-member__menu"
            onClose={() => setMenu(false)}
            entries={[
              { label: 'Voir le profil', icon: UserRound, onSelect: () => navigate(`/u/${id}`) },
              { label: 'Copier le lien du profil', icon: LinkIcon, onSelect: () => (setMenu(false), void copyText(appUrl(`/u/${id}`))) },
              { label: 'Bloquer', icon: Ban, onSelect: () => (setMenu(false), toast(`${name} est bloqué`)) },
              { label: 'Signaler', icon: Flag, danger: true, onSelect: () => (setMenu(false), toast('Profil signalé. Merci.')) },
            ]}
          />
        ) : null}
      </span>
    </div>
  )
}
export function Btn({
  children,
  primary,
  danger,
  width,
  onClick,
  to,
  disabled,
}: {
  children: ReactNode
  primary?: boolean
  danger?: boolean
  width: number
  onClick?: () => void
  to?: string
  disabled?: boolean
}) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      className={'bn-pro-btn' + (primary ? ' is-primary' : '') + (danger ? ' is-danger' : '')}
      style={{ width }}
      disabled={disabled}
      onClick={() => (onClick ? onClick() : to ? navigate(to) : undefined)}
    >
      {children}
    </button>
  )
}

export type ProfileState = (typeof profileStates)[number]

/** « État · Chargement / Vide / Erreur » (py 16, gap 12) en tête du « Corps défilant ». */
export function StateBlock({ kind, title, text, action, plain, large }: { kind: ProfileState; title: string; text: string; action?: string; plain?: boolean; large?: boolean }) {
  return (
    <section className={'bn-pro-state is-' + kind + (large ? ' is-large' : '')} role={kind === 'erreur' ? 'alert' : 'status'} aria-live="polite">
      <p className="bn-pro-state__title">{title}</p>
      <p className="bn-pro-state__text">{text}</p>
      {kind === 'chargement' ? <span className="bn-pro-state__bar" /> : null}
      {action ? <button type="button" className={'bn-pro-state__action' + (plain ? ' is-plain' : '')} onClick={() => window.location.assign(window.location.pathname)}>{action}</button> : null}
    </section>
  )
}

/** Grille de Combinés (W-090 G03) : couverture 150, symbole 20 + titre 14, détails 12. */
export function CombineGrid({ rows }: { rows: string[][] }) {
  return (
    <div className="bn-pro-grid">
      {rows.map((r, i) => (
        <div key={i} className="bn-pro-grid__row">
          {r.map((t) => (
            <article key={t} className="bn-pro-combine">
              <img src={tileImage} alt="" />
              <h3 className="bn-pro-combine__title"><CombineSymbol size={20} />{t}</h3>
              <p className="bn-pro-tile__detail">5 parties · Posts et Mémos</p>
              <p className="bn-pro-tile__detail">Camille Laurent</p>
            </article>
          ))}
        </div>
      ))}
    </div>
  )
}

/** « État de parcours » (W-089 étapes) : icône 40, titre 28, texte 15, action 120. */
export function PathState({ icon: Glyph, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: string }) {
  return (
    <section className="bn-pro-path" role="status">
      <Glyph size={40} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <p className="bn-pro-path__title">{title}</p>
      <p className="bn-pro-path__text">{text}</p>
      {action ? <Btn primary width={120} onClick={() => toast(`${action} : c’est fait`)}>{action}</Btn> : null}
    </section>
  )
}

/** Bloc de variante (G / étapes) : info, action, confirmation encadrée, choix, formulaire, notification. */
export function VariantBlock({ b }: { b: VBlock }) {
  const [choice, setChoice] = useState('Abonnés')
  const leave = () => window.location.assign(window.location.pathname)
  const cls = 'bn-vb is-' + b.k + (b.size ? ' is-' + b.size : '') + (b.tone ? ' is-' + b.tone : '')
  if (b.k === 'notif')
    return (
      <section className={cls}>
        <span className="bn-vb__glyph" aria-hidden="true">{b.g}</span>
        <div className="bn-vb__body">
          <p className="bn-vb__title">{b.t}</p>
          <p className="bn-vb__text">{b.d}</p>
          <button type="button" className="bn-vb__quick" onClick={() => toast(`${b.a} : c’est fait`)}>{b.a}</button>
          <p className="bn-vb__time">[HEURE_DE_NOTIFICATION]</p>
        </div>
      </section>
    )
  return (
    <section className={cls} role={b.tone === 'error' ? 'alert' : 'status'}>
      <p className="bn-vb__title">{b.t}</p>
      <p className="bn-vb__text">{b.d}</p>
      {b.k === 'form' ? (
        <label className="bn-vb__field">
          <span>{b.label}</span>
          <input className="bn-vb__input" defaultValue={b.value} type={b.value?.startsWith('•') ? 'password' : 'text'} />
        </label>
      ) : null}
      {b.k === 'choice' ? b.opts?.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === choice} className={'bn-vb__opt' + (o === choice ? ' is-selected' : '')} onClick={() => (setChoice(o), toast(`Réglage enregistré : ${o}`))}>{o}</button>
      )) : null}
      {b.k === 'confirm' ? <button type="button" className="bn-vb__opt" onClick={leave}>Annuler</button> : null}
      {b.a && b.k !== 'choice' ? <button type="button" className="bn-vb__action" onClick={() => (toast(`${b.a} : c’est fait`), b.k === 'confirm' ? leave() : undefined)}>{b.a}</button> : null}
    </section>
  )
}

/** Badge vérifié (« badge-check » 17 px, trait 1,6). */
export const VerifiedBadge = () => (
  <svg className="bn-pro-badge" width="17" height="17" viewBox="0 0 17 17" fill="none" aria-label="Badge vérifié" role="img">
    <path
      d="M6.37524 8.49937L7.79191 9.91604L10.6252 7.08271M2.72746 6.10528C2.62407 5.63957 2.63995 5.15529 2.77362 4.69735C2.90728 4.23941 3.15441 3.82263 3.49209 3.48566C3.82976 3.14869 4.24706 2.90244 4.70528 2.76973C5.16349 2.63703 5.6478 2.62216 6.1133 2.72653C6.36951 2.32582 6.72246 1.99606 7.13964 1.76765C7.55681 1.53923 8.02477 1.4195 8.50038 1.4195C8.97599 1.4195 9.44395 1.53923 9.86112 1.76765C10.2783 1.99606 10.6313 2.32582 10.8875 2.72653C11.3537 2.62171 11.8388 2.6365 12.2978 2.76953C12.7567 2.90256 13.1746 3.1495 13.5124 3.48739C13.8503 3.82527 14.0973 4.24312 14.2303 4.70207C14.3633 5.16102 14.3781 5.64616 14.2733 6.11236C14.674 6.36857 15.0038 6.72153 15.2322 7.1387C15.4606 7.55587 15.5803 8.02383 15.5803 8.49944C15.5803 8.97506 15.4606 9.44302 15.2322 9.86019C15.0038 10.2774 14.674 10.6303 14.2733 10.8865C14.3777 11.352 14.3628 11.8363 14.2301 12.2945C14.0974 12.7528 13.8511 13.1701 13.5142 13.5077C13.1772 13.8454 12.7604 14.0925 12.3025 14.2262C11.8445 14.3599 11.3603 14.3757 10.8945 14.2724C10.6387 14.6746 10.2854 15.0058 9.86755 15.2352C9.44967 15.4647 8.98065 15.5849 8.50392 15.5849C8.02719 15.5849 7.55817 15.4647 7.14029 15.2352C6.72241 15.0058 6.36917 14.6746 6.1133 14.2724C5.6478 14.3767 5.16349 14.3619 4.70528 14.2292C4.24706 14.0965 3.82976 13.8502 3.49209 13.5132C3.15441 13.1763 2.90728 12.7595 2.77362 12.3015C2.63995 11.8436 2.62407 11.3593 2.72746 10.8936C2.32368 10.6381 1.99109 10.2846 1.76062 9.86597C1.53015 9.44737 1.4093 8.97729 1.4093 8.49944C1.4093 8.0216 1.53015 7.55151 1.76062 7.13292C1.99109 6.71432 2.32368 6.36081 2.72746 6.10528Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
)

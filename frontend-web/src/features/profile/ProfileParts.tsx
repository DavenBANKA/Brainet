import type { LucideIcon } from 'lucide-react'
import { ArrowLeft as ArrowLeftIcon, ChevronRight, CircleHelp, Ellipsis as EllipsisIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { profileStates, rowAvatar, tileImage, type Tile } from '../../data/profile'
import { Icon } from '../../ui/Icon'

/** « Espace de travail — grille 12 colonnes » : contenu principal + colonne « Contexte et aide » (220 px). */
export function Workspace({ header, aside, children }: { header: ReactNode; aside: { title?: string; text: string }; children: ReactNode }) {
  return (
    <div className="bn-pro">
      <div className="bn-pro__main">
        <header className="bn-pro__header">{header}</header>
        <div className="bn-pro__body">{children}</div>
      </div>
      <aside className="bn-pro__aside">
        <p className="bn-pro__aside-title">{aside.title ?? 'Votre espace'}</p>
        <p className="bn-pro__aside-text">{aside.text}</p>
        <SettingRow icon={CircleHelp} label="Centre d’aide" small />
        <p className="bn-pro__aside-foot">Brainet · Web</p>
      </aside>
    </div>
  )
}

export function HeaderButton({ icon, label, onClick, className }: { icon: LucideIcon; label: string; onClick?: () => void; className?: string }) {
  return (
    <button type="button" className={'bn-pro-hbtn' + (className ? ' ' + className : '')} aria-label={label} onClick={onClick}>
      <Icon icon={icon} size={22} />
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

export function Tabs({ items, active = 0 }: { items: string[]; active?: number }) {
  return (
    <div className="bn-pro-tabs" role="tablist">
      {items.map((t, i) => (
        <button key={t} type="button" role="tab" aria-selected={i === active} className={'bn-pro-tab' + (i === active ? ' is-active' : '')}>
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
const MemoGlyph = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true"><path d="M5.28571 6.55556H16.7143M5.28571 11H16.7143M5.28571 15.4444H12.4286M1 1H21V21H1V1Z" stroke="currentColor" strokeWidth="1.6" /></svg>
)

export function ContentTile({ tile }: { tile: Tile }) {
  return (
    <article className="bn-pro-tile">
      {tile.kind === 'memo' ? (
        <div className="bn-pro-tile__memo">
          <span className="bn-pro-tile__type">MÉMO</span>
          <MemoGlyph />
          <p className="bn-pro-tile__excerpt">Ce que l’océan<br />nous apprend.</p>
          <span className="bn-pro-tile__read">3 min de lecture</span>
        </div>
      ) : (
        <div className="bn-pro-tile__media">
          <img src={tileImage} alt="" />
          <span className="bn-pro-tile__badge">
            {tile.kind === 'photo' ? <PhotoGlyph /> : <CarouselGlyph />}
            {tile.kind === 'photo' ? 'PHOTO' : 'CARROUSEL'}
          </span>
        </div>
      )}
      <h3 className="bn-pro-tile__title">{tile.title}</h3>
      <p className="bn-pro-tile__detail">{tile.detail}</p>
    </article>
  )
}

export function ContentGrid({ rows }: { rows: Tile[][] }) {
  return (
    <div className="bn-pro-grid">
      {rows.map((r, i) => (
        <div key={i} className="bn-pro-grid__row">
          {r.map((t) => <ContentTile key={t.title} tile={t} />)}
        </div>
      ))}
    </div>
  )
}

export function SettingRow({ icon, label, small, danger }: { icon?: LucideIcon; label: string; small?: boolean; danger?: boolean }) {
  return (
    <button type="button" className={'bn-pro-row' + (danger ? ' is-danger' : '')}>
      {icon ? <Icon icon={icon} size={20} /> : null}
      <span className="bn-pro-row__label">{label}</span>
      <Icon icon={ChevronRight} size={16} className={small ? undefined : 'bn-pro-row__chev'} />
    </button>
  )
}

export function Field({ label, value, help, tall }: { label: string; value: string; help?: string; tall?: boolean }) {
  return (
    <label className="bn-pro-field">
      <span className="bn-pro-field__label">{label}</span>
      {tall ? <textarea className="bn-pro-field__input is-tall" defaultValue={value} /> : <input className="bn-pro-field__input" defaultValue={value} />}
      {help ? <span className="bn-pro-field__help">{help}</span> : null}
    </label>
  )
}

export function MemberRow({ name, handle, sub, relation }: { name: string; handle: string; sub: string; relation: string }) {
  return (
    <div className="bn-pro-member">
      <img className="bn-pro-member__avatar" src={rowAvatar} alt="" width={48} height={48} />
      <div className="bn-pro-member__id">
        <span className="bn-pro-member__name">{name}</span>
        <span className="bn-pro-member__handle">{handle}</span>
        <span className="bn-pro-member__sub">{sub}</span>
        <span className="bn-pro-member__void">{'​'}</span>
      </div>
      <button type="button" className="bn-pro-pill">Suivre</button>
      <button type="button" className="bn-pro-pill">{relation}</button>
      <HeaderButton icon={EllipsisIcon} label={`Options pour ${name}`} />
    </div>
  )
}
export function Btn({ children, primary, width }: { children: ReactNode; primary?: boolean; width: number }) {
  return (
    <button type="button" className={'bn-pro-btn' + (primary ? ' is-primary' : '')} style={{ width }}>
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
      {action ? <button type="button" className={'bn-pro-state__action' + (plain ? ' is-plain' : '')}>{action}</button> : null}
    </section>
  )
}

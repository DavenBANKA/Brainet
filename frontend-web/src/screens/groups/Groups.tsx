import { ArrowRight, Bell, BellOff, Check, Ellipsis, Info, Lock, LogOut, MessageCircle, Mic, Paperclip, Plus, Search, Settings as SettingsIcon, Shield, Smile, UserMinus, X } from 'lucide-react'
import { toast, useFlag, useList } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AppLayout } from '../../layout/AppLayout'
import { Icon } from '../../ui/Icon'
import { useFocusTrap } from '../../ui/useFocusTrap'
import { eligiblePeople, groupMembers, groups, permissionChoices, permissionQuestions } from '../../data/groups'
import { grpStates, type GrpBlock, type GrpIcon, type GrpState } from '../../features/groups/groupStates'
import '../../features/groups/groups.css'
import { askConfirm } from '../../lib/confirm'

export type GroupsView = 'empty' | 'create' | 'chat' | 'info' | 'add' | 'invite' | 'settings' | 'leave'

function Spaces() {
  const items = [
    { to: '/messages/conversations', label: 'Conversations' },
    { to: '/messages/groupes', label: 'Groupes privés' },
    { to: '/messages/communautes', label: 'Communautés' },
  ]
  return (
    <nav className="bn-grp-spaces" aria-label="Destinations Messages">
      <h1 className="bn-grp-spaces__title">Messages</h1>
      <ul>
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} className={'bn-grp-spaces__item' + (i.label === 'Groupes privés' ? ' is-active' : '')} aria-current={i.label === 'Groupes privés' ? 'page' : undefined}>
              {i.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="bn-grp-spaces__foot">Échanges privés</p>
    </nav>
  )
}

function GroupList({ query, hideRows }: { query?: string; hideRows?: boolean }) {
  const [q, setQ] = useState(query ?? '')
  const list = groups.filter((g) => g.name.toLocaleLowerCase('fr').includes(q.trim().toLocaleLowerCase('fr')))
  return (
    <section className="bn-grp-list" aria-label="Groupes privés">
      <h2 className="bn-grp-list__title">Groupes privés</h2>
      <Link to="/messages/groupes/nouveau" className="bn-grp-action bn-grp-action--primary bn-grp-list__create">
        Créer un groupe
      </Link>
      <label className="bn-grp-search bn-grp-list__search">
        <Icon icon={Search} size={20} />
        <input type="search" placeholder="Rechercher un groupe" aria-label="Rechercher un groupe" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="bn-grp-list__rows" hidden={hideRows}>
        {(hideRows ? [] : list).map((g, i) => (
          <li key={g.id}>
            <Link to={`/messages/groupes/${g.id}`} className={'bn-grp-row' + (i === 0 ? ' is-selected' : '')} aria-current={i === 0 ? 'page' : undefined}>
              <span className="bn-grp-avatar" aria-hidden="true">
                {g.initials}
              </span>
              <span className="bn-grp-row__name">{g.name}</span>
              <span className="bn-grp-row__last">{g.last}</span>
              <span className="bn-grp-row__meta">{g.meta}</span>
              {g.unread ? (
                <span className="bn-grp-row__unread" aria-label={`${g.unread} messages non lus`}>
                  {g.unread}
                </span>
              ) : null}
              {g.muted ? (
                <span className="bn-grp-row__muted" aria-label="Notifications désactivées">
                  <Icon icon={Bell} size={14} />
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Field({ label, value, tall = false }: { label: string; value: string; tall?: boolean }) {
  const [v, setV] = useState(value)
  return (
    <label className={'bn-grp-field' + (tall ? ' bn-grp-field--tall' : '')}>
      <span className="bn-grp-field__label">{label}</span>
      {tall ? (
        <textarea value={v} onChange={(e) => setV(e.target.value)} rows={2} />
      ) : (
        <input value={v} onChange={(e) => setV(e.target.value)} />
      )}
    </label>
  )
}

function Modal({ title, height, onClose, children }: { title: string; height: number; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div className="bn-grp-modal-layer">
      <div ref={ref} className="bn-grp-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} style={{ height }}>
        <h2 className="bn-grp-modal__title">{title}</h2>
        <button type="button" className="bn-grp-modal__close" aria-label="Fermer" onClick={onClose}>
          <Icon icon={X} size={20} tight />
        </button>
        {children}
      </div>
    </div>
  )
}

const GLYPHS: Record<GrpIcon, string> = {
  lock: 'M5.55 10.8145V4.62097C10.35 -0.540323 15.15 -0.540323 19.95 4.62097V10.8145M0.75 10.8145H24.75V24.75H0.75V10.8145Z',
  info: 'M12.75 11.25V18.75M12.75 5.25V6.75M12.75 0.75a12 12 0 1 1 0 24a12 12 0 1 1 0 -24Z',
  error: 'M12.75 8.25V14.25M12.75 18.75V20.25M12.75 0.75L24.75 24.75H0.750001L12.75 0.75Z',
}

/** Icônes « Icône / lock · info · error » du Figma (24 px, trait 1,5). */
function Glyph24({ icon, size = 24 }: { icon: GrpIcon; size?: number }) {
  return (
    <svg className={'bn-grp-glyph bn-grp-glyph--' + icon} width={size} height={size} viewBox="0.75 0.75 24 24" fill="none" overflow="visible" aria-hidden="true">
      <path d={GLYPHS[icon]} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Composants « État vide / Chargement / Erreur — Default » (420 × 160, contenu centré sur 210). */
function StateBlock({ b, className }: { b: GrpBlock; className: string }) {
  return (
    <div className={'bn-grp-state ' + className} role={b.icon === 'error' ? 'alert' : 'status'}>
      <Glyph24 icon={b.icon} />
      <p className="bn-grp-state__title">{b.title}</p>
      <p className="bn-grp-state__text">{b.text}</p>
    </div>
  )
}

function Chips({ names, className, onRemove }: { names: string[]; className: string; onRemove?: (n: string) => void }) {
  return (
    <p className={'bn-grp-chips ' + className}>
      {names.map((n) => (
        <button key={n} type="button" aria-label={`Retirer ${n}`} onClick={() => onRemove?.(n)}>
          {n}
          {'  ×'}
        </button>
      ))}
    </p>
  )
}

function PickRow({ initials, name, handle, on, role, className, onToggle }: { initials: string; name: string; handle: string; on: boolean; role?: string; className?: string; onToggle?: () => void }) {
  return (
    <li
      className={'bn-grp-member bn-grp-pick' + (on ? ' is-on' : '') + (className ? ' ' + className : '')}
      role={onToggle ? 'checkbox' : undefined}
      aria-checked={onToggle ? on : undefined}
      tabIndex={onToggle ? 0 : undefined}
      style={onToggle ? { cursor: 'pointer' } : undefined}
      onClick={onToggle}
      onKeyDown={onToggle ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle()) : undefined}
    >
      <span className="bn-grp-avatar" aria-hidden="true">
        {initials}
      </span>
      <span className="bn-grp-member__name">{name}</span>
      <span className="bn-grp-member__handle">@{handle}</span>
      <span className="bn-grp-pick__mark" aria-hidden="true">
        <Icon icon={on ? Check : Plus} size={20} tight />
      </span>
      {role ? <span className="bn-grp-member__role">{role}</span> : null}
    </li>
  )
}

/** W-046 — étape 2 · Membres (états). */
function CreateMembers({ mode, onBack, onCreate }: { mode: 'none' | 'loading' | 'error'; onBack: () => void; onCreate?: () => void }) {
  const [sel, setSel] = useState<string[]>(mode !== 'none' ? ['Ama', 'Koffi'] : [])
  const [q, setQ] = useState('')
  const picked = sel.length > 0
  const toggle = (n: string) => setSel((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]))
  const rows = [
    { initials: 'A', name: 'Ama', handle: 'amam' },
    { initials: 'K', name: 'Koffi', handle: 'koffi' },
    { initials: 'S', name: 'Sena', handle: 'sena' },
  ]
    .filter((r) => !q.trim() || `${r.name} ${r.handle}`.toLowerCase().includes(q.trim().toLowerCase()))
    .map((r) => ({ ...r, on: sel.includes(r.name) }))
  return (
    <div className={'bn-grp-form bn-grp-step2 is-' + mode}>
      <h2 id="grp-title" className="bn-grp-h1">
        Créer un groupe
      </h2>
      <p className="bn-grp-create__step">2 · Membres</p>
      <p className="bn-grp-create__owner">Camille Laurent · @camille.laurent · Responsable</p>
      {mode === 'error' ? (
        <>
          <div className="bn-grp-kept bn-grp-step2__name">
            <span>Nom du groupe</span>
            <strong>Atelier créatif</strong>
          </div>
          <div className="bn-grp-kept bn-grp-step2__desc">
            <span>Description (facultative)</span>
            <strong>Un espace privé pour partager nos idées et références.</strong>
          </div>
        </>
      ) : null}
      <label className="bn-grp-search bn-grp-step2__search">
        <Icon icon={Search} size={20} />
        <input type="search" placeholder="Rechercher une personne" aria-label="Rechercher une personne" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {picked ? <Chips names={sel} className="bn-grp-step2__chips" onRemove={toggle} /> : null}
      <p className="bn-grp-step2__count" aria-live="polite">
        {picked ? `${sel.length} membre${sel.length > 1 ? 's' : ''} sélectionné${sel.length > 1 ? 's' : ''}` : 'Aucun membre sélectionné'}
      </p>
      <ul className="bn-grp-step2__list">
        {rows.map((r) => (
          <PickRow key={r.name} {...r} role="Membre" onToggle={() => toggle(r.name)} />
        ))}
      </ul>
      {mode === 'error' ? (
        <p className="bn-grp-step2__error" role="alert">
          Création impossible. Atelier créatif, description et 2 sélections conservés.
        </p>
      ) : null}
      <button type="button" className="bn-grp-action bn-grp-action--focus bn-grp-step2__back" onClick={onBack}>
        Retour
      </button>
      <button
        type="button"
        className={'bn-grp-action bn-grp-step2__submit' + (mode === 'error' || (mode === 'none' && picked) ? ' bn-grp-action--primary' : '')}
        disabled={mode === 'loading' || (mode === 'none' && !picked)}
        onClick={onCreate}
      >
        {mode === 'error' ? 'Réessayer' : mode === 'loading' ? 'Création en cours…' : 'Créer le groupe'}
      </button>
    </div>
  )
}

/** Groupes privés (W-045 → W-052). */
export function Groups({ view = 'empty', state }: { view?: GroupsView; state?: string }) {
  const st: GrpState = (state && grpStates[view]?.[state]) || {}
  const navigate = useNavigate()
  const back = useCallback(() => navigate('/messages/groupes/atelier-creatif/infos'), [navigate])
  const [added, setAdded] = useState<string[]>([])
  const [email, setEmail] = useState('contact@example.com')
  const [perms, setPerms] = useState<Record<string, string>>(Object.fromEntries(permissionQuestions.map((p) => [p.id, st.pending && view === 'settings' && p.id === 'send' ? 'admins' : p.value])))
  const [dirty, setDirty] = useState(false)
  const toGroups = useCallback(() => navigate('/messages/groupes'), [navigate])
  const [status, setStatus] = useState('')
  const [step2, setStep2] = useState(false)
  const msgs = useList<{ id: number; text: string; time: string }>('groupe-msgs:atelier-creatif')
  const [draft, setDraft] = useState('')
  const [recording, setRecording] = useState(false)
  const [reacted, toggleReacted] = useFlag('groupe-reaction:atelier-creatif')
  const [menu, setMenu] = useState(false)
  const [muted, toggleMuted] = useFlag('groupe-sourdine:atelier-creatif')
  const [memberMenu, setMemberMenu] = useState<string | null>(null)
  const [groupQuery, setGroupQuery] = useState('')
  const [memberQuery, setMemberQuery] = useState(st.query ?? '')
  const now = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const sendText = (text: string) => {
    if (!text.trim()) return
    msgs.add({ id: Date.now(), text: text.trim(), time: now() })
    setDraft('')
  }
  const attach = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.onchange = () => input.files?.[0] && sendText(`📎 ${input.files[0].name}`)
    input.click()
  }
  const createGroup = () => {
    toast('Groupe « Atelier créatif » créé')
    navigate('/messages/groupes/atelier-creatif')
  }

  const wideList = view === 'empty'
  return (
    <AppLayout section="messages" variant="messages" navTone="groups">
      <div className={'bn-grp' + (wideList ? ' bn-grp--wide' : '')}>
        <Spaces />
        {view !== 'leave' && !st.denied ? <GroupList query={view === 'empty' ? st.query : undefined} hideRows={view === 'empty' && !!state} /> : null}

        {st.denied && st.block ? (
          <section className="bn-grp-denied" aria-label="Accès refusé">
            <StateBlock b={st.block} className="bn-grp-denied__state" />
            <button type="button" className="bn-grp-action bn-grp-action--primary bn-grp-denied__back" onClick={toGroups}>
              {st.action}
            </button>
          </section>
        ) : null}

        {view === 'empty' && st.block ? (
          <>
            <StateBlock b={st.block} className="bn-grp-list-state" />
            {st.action ? (
              <button type="button" className="bn-grp-action bn-grp-action--primary bn-grp-list-retry" onClick={() => window.location.reload()}>
                {st.action}
              </button>
            ) : null}
          </>
        ) : null}

        {view === 'empty' ? (
          <div className="bn-grp-empty">
            <Icon icon={Lock} size={24} />
            <p className="bn-grp-empty__title">Vos échanges de groupe</p>
            <p className="bn-grp-empty__text">Sélectionnez un groupe pour ouvrir la discussion.</p>
          </div>
        ) : null}

        {view === 'create' && st.members ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <CreateMembers mode={st.members} onBack={() => navigate('/messages/groupes/nouveau')} onCreate={createGroup} />
          </section>
        ) : null}

        {view === 'create' && !st.members && step2 ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <CreateMembers mode="none" onBack={() => setStep2(false)} onCreate={createGroup} />
          </section>
        ) : null}

        {view === 'create' && !st.members && !step2 ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <div className="bn-grp-form">
              <h2 id="grp-title" className="bn-grp-h1">
                Créer un groupe
              </h2>
              <p className="bn-grp-create__step">1 · Informations</p>
              <p className="bn-grp-create__owner">Camille Laurent · @camille.laurent · Responsable</p>
              <span className="bn-grp-avatar bn-grp-avatar--64 bn-grp-create__avatar" aria-hidden="true">
                A
              </span>
              <label className="bn-grp-action bn-grp-create__image">
                Ajouter une image
                <input type="file" accept="image/*" className="sr-only" />
              </label>
              <div className="bn-grp-create__name">
                <Field label="Nom du groupe" value="Atelier créatif" />
              </div>
              <div className="bn-grp-create__desc">
                <Field label="Description (facultative)" value="Un espace privé pour partager nos idées et références." tall />
              </div>
              <p className="bn-grp-create__hint">Image facultative · Choisir un fichier</p>
              <button type="button" className="bn-grp-action bn-grp-action--primary bn-grp-create__next" onClick={() => setStep2(true)}>
                Suivant
              </button>
            </div>
          </section>
        ) : null}

        {(view === 'chat' || view === 'add' || view === 'invite') && !st.denied ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <div className="bn-grp-chat">
              <span className="bn-grp-avatar" aria-hidden="true">
                A
              </span>
              <h2 id="grp-title" className="bn-grp-chat__title">
                Atelier créatif
              </h2>
              <p className="bn-grp-chat__count">4 membres</p>
              <Link to="/messages/groupes/atelier-creatif/infos" className="bn-grp-icon bn-grp-chat__info" aria-label="Informations du groupe">
                <Icon icon={Info} size={20} />
              </Link>
              <button type="button" className="bn-grp-icon bn-grp-chat__menu" aria-label="Options du groupe" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                <Icon icon={Ellipsis} size={20} />
              </button>
              {menu ? (
                <Menu
                  compact
                  label="Options du groupe"
                  className="bn-grp-chat__options"
                  onClose={() => setMenu(false)}
                  entries={[
                    { label: 'Informations du groupe', icon: Info, onSelect: () => navigate('/messages/groupes/atelier-creatif/infos') },
                    { label: muted ? 'Réactiver les notifications' : 'Couper les notifications', icon: BellOff, onSelect: () => (setMenu(false), toggleMuted(), toast(muted ? 'Notifications réactivées' : 'Notifications du groupe coupées')) },
                    { label: 'Paramètres du groupe', icon: SettingsIcon, onSelect: () => navigate('/messages/groupes/atelier-creatif/parametres') },
                    { label: 'Quitter le groupe', icon: LogOut, danger: true, onSelect: () => navigate('/messages/groupes/atelier-creatif/quitter') },
                  ]}
                />
              ) : null}
              {view === 'chat' && st.block ? <StateBlock b={st.block} className="bn-grp-chat__state" /> : null}
              {view === 'chat' ? (
                <>
                  <div className="bn-grp-history" role="log" aria-label="Historique du groupe" hidden={!!st.block}>
                    <div className="bn-grp-msg">
                      <span className="bn-grp-avatar bn-grp-avatar--32" aria-hidden="true">
                        A
                      </span>
                      <p className="bn-grp-msg__who">Ama · Membre</p>
                      <p className="bn-grp-msg__text">On partage nos références pour le projet ici ?</p>
                      <p className="bn-grp-msg__time">14:32</p>
                    </div>
                    <p className="bn-grp-event" style={{ top: 118 }}>
                      Ama a rejoint le groupe.
                    </p>
                    <div className="bn-grp-msg is-mine">
                      <span className="bn-grp-avatar bn-grp-avatar--32" aria-hidden="true">
                        CL
                      </span>
                      <p className="bn-grp-msg__who">Camille Laurent · Responsable</p>
                      <p className="bn-grp-msg__text">Oui, je prépare une sélection pour demain.</p>
                      <p className="bn-grp-msg__time">14:34</p>
                    </div>
                    <button type="button" className={'bn-grp-reaction' + (reacted ? ' is-on' : '')} aria-label={`Réactions : ${reacted ? 3 : 2}`} aria-pressed={reacted} onClick={toggleReacted}>
                      <Icon icon={Smile} size={16} />
                      <span>{reacted ? 3 : 2}</span>
                    </button>
                    <p className="bn-grp-event" style={{ top: 316 }}>
                      Koffi a modifié le nom.
                    </p>
                    <div className="bn-grp-msg bn-grp-msg--third">
                      <span className="bn-grp-avatar bn-grp-avatar--32" aria-hidden="true">
                        K
                      </span>
                      <p className="bn-grp-msg__who">Koffi · Administrateur</p>
                      <p className="bn-grp-msg__text">J’ai mis à jour le nom du groupe.</p>
                      <p className="bn-grp-msg__time">14:38</p>
                    </div>
                    <p className="bn-grp-event" style={{ top: 478 }}>
                      Sena a quitté le groupe.
                    </p>
                    <img className="bn-grp-media" src="/media/groupes/references.webp" width={180} height={72} alt="Références partagées par Ama" />
                    <p className="bn-grp-media__caption">Références.jpg · partagé par Ama</p>
                    {msgs.items.length ? (
                      <div className="bn-grp-sent">
                        {msgs.items.map((m) => (
                          <div key={m.id} className="bn-grp-sent__msg">
                            <p className="bn-grp-msg__text">{m.text}</p>
                            <p className="bn-grp-msg__time">{m.time} · Envoyé</p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  {st.readOnly ? (
                    <p className="bn-grp-chat__readonly" role="status">
                      Votre rôle Membre ne permet pas d’envoyer des messages.
                    </p>
                  ) : null}
                  <fieldset className={'bn-grp-composer' + (st.readOnly ? ' is-disabled' : '')} disabled={st.readOnly}>
                    <button type="button" className="bn-grp-icon bn-grp-composer__attach" aria-label="Joindre un fichier" onClick={attach}>
                      <Icon icon={Paperclip} size={20} />
                    </button>
                    <input
                      placeholder={st.readOnly ? 'Envoi désactivé pour votre rôle' : recording ? 'Enregistrement en cours… cliquez sur le micro pour envoyer' : 'Écrivez un message…'}
                      aria-label="Écrivez un message"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendText(draft)}
                    />
                    <button type="button" className="bn-grp-icon bn-grp-composer__emoji" aria-label="Émoji" onClick={() => setDraft((d) => d + '😊')}>
                      <Icon icon={Smile} size={20} />
                    </button>
                    <button
                      type="button"
                      className={'bn-grp-icon bn-grp-composer__mic' + (recording ? ' is-recording' : '')}
                      aria-label={recording ? 'Envoyer le message vocal' : 'Message vocal'}
                      aria-pressed={recording}
                      onClick={() => {
                        if (recording) sendText('🎤 Message vocal · 0:05')
                        setRecording((r) => !r)
                      }}
                    >
                      <Icon icon={Mic} size={20} />
                    </button>
                    <button type="button" className="bn-grp-icon bn-grp-composer__send" aria-label="Envoyer" onClick={() => sendText(draft)}>
                      <Icon icon={ArrowRight} size={20} />
                    </button>
                  </fieldset>
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        {view === 'info' && !st.denied ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <div className="bn-grp-form">
              <h2 id="grp-title" className="bn-grp-h1">
                Informations du groupe
              </h2>
              <div className="bn-grp-info">
                <span className="bn-grp-avatar bn-grp-avatar--64 bn-grp-info__avatar" aria-hidden="true">
                  A
                </span>
                <p className="bn-grp-info__name">Atelier créatif</p>
                <p className="bn-grp-info__count">4 membres</p>
                <p className="bn-grp-info__desc">Un espace privé pour partager nos idées et références.</p>
                <p className="bn-grp-info__owner">Camille Laurent · Responsable</p>
                <p className="bn-grp-info__roles">Ama · Membre{'     '}Koffi · Administrateur</p>
                <p className="bn-grp-info__mine">Votre rôle : Responsable</p>
                <Link to="/messages/groupes/atelier-creatif/membres" className="bn-grp-action bn-grp-info__add">
                  Ajouter des membres
                </Link>
                <Link to="/messages/groupes/atelier-creatif/inviter" className="bn-grp-action bn-grp-info__invite">
                  Inviter par e-mail
                </Link>
                <p className="bn-grp-info__tabs">Médias{'   '}Liens{'   '}Documents</p>
                <p className="bn-grp-info__files">Références.jpg · brainet.app · Brief.pdf</p>
                <p className="bn-grp-info__notif">Notifications{'   '}Activées</p>
                <label className="bn-grp-search bn-grp-info__search1">
                  <Icon icon={Search} size={20} />
                  <input type="search" placeholder="Rechercher dans le groupe" aria-label="Rechercher dans le groupe" value={groupQuery} onChange={(e) => setGroupQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && groupQuery.trim() && toast(`Recherche de « ${groupQuery.trim()} » : 1 résultat (Références.jpg)`)} />
                </label>
                <label className="bn-grp-search bn-grp-info__search2">
                  <Icon icon={Search} size={20} />
                  <input type="search" placeholder="Rechercher un membre" aria-label="Rechercher un membre" value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} />
                </label>
                {st.block ? <StateBlock b={st.block} className="bn-grp-info__state" /> : null}
                <ul className="bn-grp-members" hidden={!!st.block}>
                  {groupMembers.filter((m) => !memberQuery.trim() || `${m.name} ${m.handle}`.toLowerCase().includes(memberQuery.trim().toLowerCase())).map((m) => (
                    <li key={m.id} className="bn-grp-member">
                      <span className="bn-grp-avatar" aria-hidden="true">
                        {m.initials}
                      </span>
                      <span className="bn-grp-member__name">{m.name}</span>
                      <span className="bn-grp-member__handle">@{m.handle}</span>
                      <span className="bn-grp-member__role">{m.role}</span>
                      {m.role !== 'Responsable' ? (
                        <button type="button" className="bn-grp-icon bn-grp-member__menu" aria-label={`Gérer ${m.name}`} aria-haspopup="menu" aria-expanded={memberMenu === m.id} onClick={() => setMemberMenu((x) => (x === m.id ? null : m.id))}>
                          <Icon icon={Ellipsis} size={20} />
                        </button>
                      ) : null}
                      {memberMenu === m.id ? (
                        <Menu
                          compact
                          label={`Gérer ${m.name}`}
                          className="bn-grp-member__options"
                          onClose={() => setMemberMenu(null)}
                          entries={[
                            { label: 'Envoyer un message', icon: MessageCircle, onSelect: () => navigate(`/messages/conversations/${m.handle}`) },
                            { label: m.role === 'Administrateur' ? 'Retirer le rôle d’administrateur' : 'Nommer administrateur', icon: Shield, onSelect: () => (setMemberMenu(null), toast(m.role === 'Administrateur' ? `${m.name} est maintenant Membre` : `${m.name} est maintenant Administrateur`)) },
                            { label: 'Retirer du groupe', icon: UserMinus, danger: true, onSelect: () => (setMemberMenu(null), toast(`${m.name} a été retiré du groupe`)) },
                          ]}
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
              <Link to="/messages/groupes/atelier-creatif/parametres" className="bn-grp-action bn-grp-info__settings">
                Paramètres du groupe
              </Link>
            </div>
          </section>
        ) : null}

        {view === 'settings' && !st.denied ? (
          <section className="bn-grp-main" aria-labelledby="grp-title">
            <div className="bn-grp-form">
              <h2 id="grp-title" className="bn-grp-h1">
                Paramètres du groupe
              </h2>
              <p className="bn-grp-settings__owner">Camille Laurent · Responsable</p>
              <div className="bn-grp-settings" onChange={() => setDirty(true)}>
                <span className="bn-grp-avatar bn-grp-avatar--56" aria-hidden="true">
                  A
                </span>
                <label className="bn-grp-action bn-grp-settings__image">
                  Modifier l’image
                  <input type="file" accept="image/*" className="sr-only" />
                </label>
                <div className="bn-grp-settings__name">
                  <Field label="Nom du groupe" value={st.pending ? 'Atelier créatif — Références' : 'Atelier créatif'} />
                </div>
                <div className="bn-grp-settings__desc">
                  <Field label="Description (facultative)" value="Un espace privé pour partager nos idées et références." tall />
                </div>
                {permissionQuestions.map((q, qi) => (
                  <fieldset key={q.id} className="bn-grp-perm" style={{ top: 282 + qi * 114 }}>
                    <legend>{q.label}</legend>
                    {permissionChoices.map((c) => (
                      <label key={c.id} className={'bn-grp-radio' + (perms[q.id] === c.id ? ' is-on' : '')}>
                        <input
                          type="radio"
                          name={q.id}
                          checked={perms[q.id] === c.id}
                          onChange={() => setPerms((p) => ({ ...p, [q.id]: c.id }))}
                        />
                        <span className="bn-grp-radio__mark" aria-hidden="true" />
                        {c.label}
                      </label>
                    ))}
                  </fieldset>
                ))}
                <p className="bn-grp-settings__pending-title">Invitations en attente</p>
                <p className="bn-grp-settings__pending">Invitation en attente · Annuler l’invitation</p>
                <button type="button" className="bn-grp-action bn-grp-settings__transfer" onClick={() => void askConfirm({ title: 'Transférer la responsabilité du groupe à Koffi ?', confirm: 'Transférer', danger: false }).then((ok) => ok && toast('Koffi est maintenant Responsable du groupe'))}>
                  Transférer la responsabilité
                </button>
                <button
                  type="button"
                  className="bn-grp-action bn-grp-action--danger bn-grp-settings__delete"
                  onClick={async () => {
                    if (!(await askConfirm({ title: 'Supprimer définitivement le groupe « Atelier créatif » ?', confirm: 'Supprimer' }))) return
                    toast('Groupe supprimé')
                    navigate('/messages/groupes')
                  }}
                >
                  Supprimer le groupe
                </button>
                <p className="bn-grp-settings__note">Actions réservées au Responsable.</p>
              </div>
              {st.pending === 'error' ? (
                <p className="bn-grp-settings__error" role="alert">
                  Enregistrement impossible. Vos modifications sont conservées.
                </p>
              ) : null}
              <button type="button" className="bn-grp-action bn-grp-settings__cancel" onClick={back}>
                Annuler
              </button>
              <button
                type="button"
                className={'bn-grp-action bn-grp-settings__save' + (st.pending === 'error' ? ' bn-grp-action--primary' : '')}
                disabled={st.pending === 'loading' || (!st.pending && !dirty)}
                onClick={() => setStatus('Paramètres enregistrés.')}
              >
                {st.pending === 'loading' ? 'Enregistrement…' : st.pending === 'error' ? 'Réessayer' : 'Enregistrer'}
              </button>
            </div>
          </section>
        ) : null}

        {view === 'add' ? (
          <Modal title="Ajouter des membres" height={690} onClose={back}>
            <label className="bn-grp-search bn-grp-add__search">
              <Icon icon={Search} size={20} />
              <input type="search" placeholder="Rechercher une personne" aria-label="Rechercher une personne" defaultValue={st.query} />
            </label>
            <p className="bn-grp-add__count" aria-live="polite">
              {st.adding === 'loading'
                ? '2 personnes sélectionnées'
                : st.adding === 'partial'
                  ? '1 personne sélectionnée · Malik ajouté'
                  : added.length
                    ? `${added.length} personne${added.length > 1 ? 's' : ''} sélectionnée${added.length > 1 ? 's' : ''}`
                    : 'Aucune personne sélectionnée'}
            </p>
            {st.block ? <StateBlock b={st.block} className="bn-grp-add__state" /> : null}
            {st.adding ? (
              <>
                <Chips names={st.adding === 'loading' ? ['Malik', 'Inès'] : ['Inès']} className="bn-grp-add__chips" />
                <ul className="bn-grp-add__list bn-grp-add__list--picked">
                  {eligiblePeople
                    .filter((p) => st.adding === 'loading' || p.id === 'ines')
                    .map((p) => (
                      <PickRow key={p.id} initials={p.initials} name={p.name} handle={p.handle} on />
                    ))}
                </ul>
                <p className="bn-grp-add__note">Personnes connues ne faisant pas partie de ce groupe.</p>
              </>
            ) : null}
            {!state ? (
              <>
                <ul className="bn-grp-add__list">
                  {eligiblePeople.map((p) => {
                    const on = added.includes(p.id)
                    return (
                      <li key={p.id} className="bn-grp-member">
                        <span className="bn-grp-avatar" aria-hidden="true">
                          {p.initials}
                        </span>
                        <span className="bn-grp-member__name">{p.name}</span>
                        <span className="bn-grp-member__handle">@{p.handle}</span>
                        <button
                          type="button"
                          className="bn-grp-icon bn-grp-add__toggle"
                          aria-pressed={on}
                          aria-label={on ? `Retirer ${p.name}` : `Ajouter ${p.name}`}
                          onClick={() => setAdded((a) => (on ? a.filter((x) => x !== p.id) : [...a, p.id]))}
                        >
                          <Icon icon={on ? X : Plus} size={20} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <p className="bn-grp-add__note">Personnes connues ne faisant pas partie de ce groupe.</p>
              </>
            ) : null}
            {st.adding === 'partial' ? (
              <>
                <p className="bn-grp-feedback" role="alert">
                  <Glyph24 icon="error" size={20} />
                  Inès n’a pas été ajoutée. Réessayez plus tard.
                </p>
                <p className="bn-grp-add__done">Malik ajouté. Inès reste sélectionnée pour réessayer.</p>
              </>
            ) : null}
            <button type="button" className="bn-grp-action bn-grp-action--focus bn-grp-modal__cancel" data-autofocus onClick={back}>
              Annuler
            </button>
            <button
              type="button"
              className={'bn-grp-action bn-grp-add__submit' + (st.adding === 'partial' ? ' bn-grp-action--primary' : '')}
              disabled={st.adding !== 'partial' && (!!state || !added.length)}
              onClick={back}
            >
              {st.adding === 'loading' ? 'Ajout en cours…' : st.adding === 'partial' ? 'Réessayer pour Inès' : 'Ajouter'}
            </button>
          </Modal>
        ) : null}

        {view === 'invite' ? (
          <Modal title="Inviter par e-mail" height={480} onClose={back}>
            <p className="bn-grp-invite__text">Envoyez une invitation à rejoindre ce groupe privé.</p>
            <label className="bn-grp-invite__field">
              <span>Adresse e-mail</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="button" className="bn-grp-action bn-grp-action--focus bn-grp-invite__cancel" data-autofocus onClick={back}>
              Annuler
            </button>
            {st.pending === 'error' ? (
              <p className="bn-grp-invite__error" role="alert">
                L’invitation n’a pas été envoyée. L’adresse est conservée.
              </p>
            ) : null}
            <button
              type="button"
              className="bn-grp-action bn-grp-action--primary bn-grp-invite__send"
              disabled={st.pending === 'loading' || !/^\S+@\S+\.\S+$/.test(email)}
              onClick={back}
            >
              {st.pending === 'loading' ? 'Envoi en cours…' : st.pending === 'error' ? 'Réessayer' : 'Envoyer l’invitation'}
            </button>
          </Modal>
        ) : null}

        {view === 'leave' ? (
          <Modal title={st.remove ? 'Retirer @koffi du groupe ?' : 'Quitter ce groupe ?'} height={420} onClose={() => navigate('/messages/groupes/atelier-creatif')}>
            <p className="bn-grp-leave__text">
              {st.remove
                ? 'Cette personne perdra l’accès aux nouveaux messages du groupe.'
                : 'Vous ne pourrez plus consulter ni envoyer de nouveaux messages, sauf si vous êtes invité de nouveau.'}
            </p>
            {st.pending ? (
              <p className={'bn-grp-leave__status' + (st.pending === 'error' ? ' is-error' : '')} role={st.pending === 'error' ? 'alert' : 'status'}>
                {st.pending === 'loading' ? 'Action en cours…' : st.remove ? 'Le retrait n’a pas abouti. Réessayez.' : 'Vous n’avez pas quitté le groupe. Réessayez.'}
              </p>
            ) : null}
            <button
              type="button"
              className="bn-grp-action bn-grp-action--focus bn-grp-modal__cancel bn-grp-leave__cancel"
              data-autofocus
              disabled={st.pending === 'loading'}
              onClick={() => navigate('/messages/groupes/atelier-creatif')}
            >
              Annuler
            </button>
            <button type="button" className="bn-grp-action bn-grp-action--danger bn-grp-leave__confirm" disabled={st.pending === 'loading'} onClick={() => navigate('/messages/groupes')}>
              {st.pending === 'loading' ? 'En cours…' : st.remove ? 'Retirer' : 'Quitter'}
            </button>
          </Modal>
        ) : null}

        <p className="sr-only" role="status">
          {status}
        </p>
      </div>
    </AppLayout>
  )
}

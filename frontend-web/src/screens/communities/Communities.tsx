import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AppLayout } from '../../layout/AppLayout'
import { useFocusTrap } from '../../ui/useFocusTrap'
import { comStates, type ComMessage, type ComState } from '../../features/communities/communityStates'
import '../../features/communities/communities.css'
import { appUrl, copyText, toast, useFlag, useStored } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { Flag, Link as LinkIcon } from 'lucide-react'

export type CommunitiesView = 'mine' | 'create' | 'discover' | 'feed' | 'info' | 'settings' | 'leave'

const thumb = '/media/communautes/vignette.webp'
const thumbAlt = 'Village côtier, pirogues et plage de Cape Coast, Ghana.'

const myCommunities = [
  { id: 'regards-du-monde', name: 'Regards du monde', handle: '@regards-du-monde', text: 'Photographier les rivages et raconter le monde.' },
  { id: 'atelier-ocean', name: 'Artdev — Atelier océan', handle: '@atelier-ocean', text: 'Créations et regards partagés autour de l’océan.' },
  { id: 'ocean-horizons', name: 'Océan & horizons', handle: '@ocean-horizons', text: 'Photographier les rivages et raconter le monde.' },
]

const members = [
  { name: 'Camille Laurent', handle: '@camille.l', role: 'Responsable', photo: '/media/communautes/camille-40.webp' },
  { name: 'Malik Diallo', handle: '@malik.d', role: 'Modérateur', photo: '/media/communautes/malik-40.webp' },
  { name: 'Léa Martin', handle: '@lea.m', role: 'Membre', photo: '/media/communautes/lea-40.webp' },
]

const rules = [
  { title: '1. Respecter chaque regard', text: 'Échanger avec bienveillance, sans attaques personnelles.' },
  { title: '2. Partager avec soin', text: 'Publier vos propres images et citer les sources.' },
  { title: '3. Rester dans le sujet', text: 'Photographie, rivages et récits du monde.' },
]

function Spaces() {
  const items = [
    { to: '/messages/conversations', label: 'Conversations' },
    { to: '/messages/groupes', label: 'Groupes privés' },
    { to: '/messages/communautes', label: 'Communautés' },
  ]
  return (
    <nav className="bn-com-spaces" aria-label="Espaces Messages">
      <h1 className="bn-com-spaces__title">Messages</h1>
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} className={'bn-com-menu' + (i.label === 'Communautés' ? ' is-selected' : '')} aria-current={i.label === 'Communautés' ? 'page' : undefined}>
          {i.label}
        </NavLink>
      ))}
      <p className="bn-com-small">Vos échanges, vos espaces.</p>
    </nav>
  )
}

/** « Brainet Communautés / Entrée Communauté » : 44 px, contour 18 %, rayon 6, texte 14 à gauche. */
function Btn({ children, w, danger, focus, disabled, onClick, to }: { children: ReactNode; w?: number | string; danger?: boolean; focus?: boolean; disabled?: boolean; onClick?: () => void; to?: string }) {
  const cls = 'bn-com-btn' + (danger ? ' is-danger' : '') + (focus ? ' is-focus' : '')
  const style = { width: w }
  return to ? (
    <Link to={to} className={cls} style={style}>
      {children}
    </Link>
  ) : (
    <button type="button" className={cls} style={style} onClick={onClick} disabled={disabled} data-autofocus={focus || undefined}>
      {children}
    </button>
  )
}

function Field({ label, value, tall, select, focus }: { label: string; value: string; tall?: boolean; select?: boolean; focus?: boolean }) {
  const [v, setV] = useState(value)
  return (
    <label className="bn-com-field">
      <span className="bn-com-label">{label}</span>
      {tall ? (
        <textarea className="bn-com-input bn-com-input--tall" value={v} onChange={(e) => setV(e.target.value)} />
      ) : select ? (
        <select className="bn-com-input" value={v} onChange={(e) => setV(e.target.value)}>
          <option>{value}</option>
        </select>
      ) : (
        <input className={'bn-com-input' + (focus ? ' is-focus' : '')} value={v} onChange={(e) => setV(e.target.value)} aria-invalid={focus || undefined} />
      )}
    </label>
  )
}

function Identity({ size, title }: { size: 56 | 80; title: number }) {
  return (
    <div className="bn-com-identity">
      <img className="bn-com-thumb" src={thumb} width={size} height={size} alt={thumbAlt} />
      <div className="bn-com-identity__text">
        <p className="bn-com-identity__name" style={{ fontSize: title, lineHeight: `${Math.round(title * 1.4)}px` }}>
          Regards du monde
        </p>
        <p className="bn-com-meta">@regards-du-monde</p>
        <p className="bn-com-meta">Photographie · 2,4 k membres · Publique</p>
      </div>
    </div>
  )
}

function MemberRow({ m, role }: { m: (typeof members)[number]; role?: string }) {
  return (
    <div className="bn-com-member">
      <img className="bn-com-avatar" src={m.photo} width={40} height={40} alt="" />
      <div className="bn-com-member__id">
        <p className="bn-com-member__name">{m.name}</p>
        <p className="bn-com-meta">{m.handle}</p>
      </div>
      <p className="bn-com-member__role">{role ?? m.role}</p>
    </div>
  )
}

function Rules() {
  return (
    <>
      <p className="bn-com-h" style={{ fontSize: 21, lineHeight: '29px' }}>
        Règles de la communauté
      </p>
      {rules.map((r) => (
        <div key={r.title} className="bn-com-rule">
          <p className="bn-com-rule__title">{r.title}</p>
          <p className="bn-com-meta">{r.text}</p>
        </div>
      ))}
    </>
  )
}

function Post({ kind, author, handle, photo, text }: { kind: 'photo' | 'memo' | 'video'; author: string; handle: string; photo: string; text: string }) {
  const id = `com-${kind}-${handle.split(' ')[0]}`
  const [liked, toggleLike] = useFlag(`aime:${id}`)
  const setLiked = (f: (l: boolean) => boolean) => (void f, toggleLike())
  const [reposted, toggleRepost] = useFlag(`republie:${id}`)
  const [saved, toggleSaved] = useFlag(`favori:${id}`)
  const [menu, setMenu] = useState(false)
  const [playing, setPlaying] = useState(false)
  const navigate = useNavigate()
  const link = appUrl(`/messages/communautes/regards-du-monde?publication=${id}`)
  return (
    <article className="bn-com-post">
      <header className="bn-com-post__head">
        <img className="bn-com-avatar" src={photo} width={36} height={36} alt="" />
        <div className="bn-com-member__id">
          <p className="bn-com-member__name">{author}</p>
          <p className="bn-com-post__handle">{handle}</p>
        </div>
        <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
          <button type="button" className="bn-com-post__more" aria-label="Options de la publication" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            ···
          </button>
          {menu ? (
            <Menu
              compact
              label="Options de la publication"
              className="bn-com-post__menu"
              onClose={() => setMenu(false)}
              entries={[
                { label: 'Copier le lien', icon: LinkIcon, onSelect: () => (setMenu(false), void copyText(link)) },
                { label: 'Signaler aux modérateurs', icon: Flag, danger: true, onSelect: () => (setMenu(false), toast('Publication signalée aux modérateurs')) },
              ]}
            />
          ) : null}
        </span>
      </header>
      {kind === 'memo' ? (
        <p className="bn-com-post__memo">{text}</p>
      ) : (
        <>
          <p className="bn-com-post__text">{text}</p>
          <img className={'bn-com-post__media' + (kind === 'video' ? ' is-video' : '')} src="/media/communautes/village.webp" alt="Village côtier au Ghana, photographie." />
          {kind === 'video' ? (
            <button type="button" className="bn-com-post__play" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
              {playing ? 'Ⅱ  Pause · 00:32' : '▷  Lire la vidéo · 00:32'}
            </button>
          ) : (
            <p className="bn-com-post__caption">Cape Coast, Ghana · Les couleurs d’un matin calme.</p>
          )}
        </>
      )}
      <div className="bn-com-post__actions">
        <button type="button" aria-pressed={liked} onClick={() => setLiked((l) => !l)} style={{ width: 49 }}>
          {liked ? '♥' : '♡'} {128 + (liked ? 1 : 0)}
        </button>
        <button type="button" style={{ width: 119 }} onClick={() => navigate('/publication/post-cape-coast')}>
          Commentaires 18
        </button>
        <button type="button" style={{ width: 77 }} aria-pressed={reposted} className={reposted ? 'is-on' : undefined} onClick={() => (toggleRepost(), toast(reposted ? 'Republication annulée' : 'Publication republiée'))}>
          Republier
        </button>
        <button type="button" style={{ width: 70 }} onClick={() => (navigator.share ? void navigator.share({ url: link }).catch(() => undefined) : void copyText(link))}>
          Partager
        </button>
        <button type="button" style={{ width: 56 }} aria-pressed={saved} className={saved ? 'is-on' : undefined} onClick={() => (toggleSaved(), toast(saved ? 'Retiré des favoris' : 'Ajouté aux favoris'))}>
          Favori
        </button>
      </div>
    </article>
  )
}

/** « Brainet Communautés / Chargement » : trois barres 280 / 235 / 190. */
function Bars() {
  return (
    <div className="bn-com-skel" role="status" aria-label="Chargement">
      <span style={{ width: 280 }} />
      <span style={{ width: 235 }} />
      <span style={{ width: 190 }} />
    </div>
  )
}

function SkelRows({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="bn-com-row bn-com-row--16" aria-hidden={i > 0 || undefined}>
          <span className="bn-com-skel__thumb" />
          <Bars />
        </div>
      ))}
    </>
  )
}

/** « État vide » / « Erreur » : ligne 14 px + action. */
function Line({ m, onAction }: { m: ComMessage; onAction?: () => void }) {
  return (
    <>
      <p className="bn-com-state" role="status">
        {m.text}
      </p>
      {m.action ? (
        <Btn w={m.w} onClick={onAction}>
          {m.action}
        </Btn>
      ) : null}
    </>
  )
}

const dangerTexts = {
  transfer: { title: 'Transférer la responsabilité ?', text: 'Vous allez confier la responsabilité de Regards du monde à Léa Martin (@lea.m).', note: 'Membre autorisé sélectionné : Léa Martin · @lea.m', confirm: 'Transférer' },
  archive: { title: 'Archiver cette communauté ?', text: 'Confirmez cette action sur Regards du monde.', note: 'Cette action requiert une confirmation.', confirm: 'Archiver' },
  delete: { title: 'Supprimer cette communauté ?', text: 'Confirmez cette action sur Regards du monde.', note: 'Cette action requiert une confirmation.', confirm: 'Supprimer' },
}

function ComDialog({ title, text, note, confirm, busy, pending, error, extra, onClose, onConfirm }: { title: string; text: string; note: string; confirm: string; busy: string; pending?: boolean; error?: ReactNode; extra?: ReactNode; onClose: () => void; onConfirm?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div ref={ref} className="bn-com-dialog" role="dialog" aria-modal="true" aria-labelledby="com-dialog-title" aria-busy={pending || undefined} tabIndex={-1}>
      <p id="com-dialog-title" className="bn-com-dialog__title">
        {title}
      </p>
      <p className="bn-com-dialog__text">{text}</p>
      <p className="bn-com-dialog__note">{note}</p>
      <div className="bn-com-row">
        <Btn w={180} focus={!pending} disabled={pending} onClick={onClose}>
          Annuler
        </Btn>
        <Btn w={240} danger onClick={pending ? undefined : onConfirm ?? onClose}>
          {pending ? busy : confirm}
        </Btn>
      </div>
      {extra}
      {error}
    </div>
  )
}

function LeaveDialog({ st, onClose }: { st: ComState; onClose: () => void }) {
  const navigate = useNavigate()
  const [, , setMember] = useFlag('membre:regards-du-monde', true)
  return (
    <ComDialog
      title="Quitter cette communauté ?"
      text="Vous ne verrez plus les contenus réservés aux membres et vous ne pourrez plus y publier."
      note={st.onRequest ? 'Une nouvelle demande d’adhésion pourra être nécessaire.' : 'Vous pourrez la rejoindre de nouveau.'}
      confirm="Quitter"
      busy="Départ en cours…"
      pending={st.leave === 'loading'}
      extra={st.leave === 'loading' ? <Bars /> : null}
      error={st.leave === 'error' ? <p className="bn-com-state" role="alert">Impossible de quitter. Vous êtes toujours membre. Réessayez.</p> : null}
      onClose={onClose}
      onConfirm={() => {
        setMember(false)
        toast('Vous avez quitté Regards du monde')
        navigate('/messages/communautes')
      }}
    />
  )
}

/** Communautés (W-053 → W-059). */
export function Communities({ view = 'mine', state }: { view?: CommunitiesView; state?: string }) {
  const st: ComState = (state && comStates[view]?.[state]) || {}
  const navigate = useNavigate()
  const [tab, setTab] = useState<'Mes communautés' | 'Découvrir' | 'Invitations'>(st.tab ?? 'Mes communautés')
  const [order, setOrder] = useState<'Épinglées' | 'Récentes' | 'Populaires'>('Récentes')
  const [joined, setJoined] = useStored('membre:regards-du-monde-decouverte', false)
  const [query, setQuery] = useState(st.query ?? '')
  const [memberQuery, setMemberQuery] = useState(st.query ?? '')
  const [postQuery, setPostQuery] = useState('')
  const [step, setStep] = useState(0)
  const [visibility, setVisibility] = useState('Publique · Adhésion ouverte')
  const [requests, setRequests] = useState(!!st.request)
  const [notify, toggleNotify] = useFlag('com-notifs:regards-du-monde', true)
  const [ruleList, setRuleList] = useStored('com-regles', ['1 · Respecter chaque regard'])
  const [dirty, setDirty] = useState(false)
  const [danger, setDanger] = useState<'transfer' | 'archive' | 'delete' | null>(null)
  const [isMember] = useFlag('membre:regards-du-monde', true)
  const needle = query.trim().toLocaleLowerCase('fr')
  const shownCommunities = myCommunities.filter((c) => !needle || `${c.name} ${c.handle} ${c.text}`.toLocaleLowerCase('fr').includes(needle)).filter((c) => isMember || c.id !== 'regards-du-monde')
  const memberNeedle = memberQuery.trim().toLocaleLowerCase('fr')
  const shownMembers = members.filter((m) => !memberNeedle || `${m.name} ${m.handle}`.toLocaleLowerCase('fr').includes(memberNeedle))
  const moveRule = (i: number, d: number) =>
    setRuleList((l) => {
      const n = [...l]
      const j = i + d
      if (j < 0 || j >= n.length) return l
      ;[n[i], n[j]] = [n[j], n[i]]
      setDirty(true)
      return n.map((r, k) => `${k + 1} · ${r.replace(/^\d+ · /, '')}`)
    })
  const closeLeave = useCallback(() => navigate('/messages/communautes/regards-du-monde/infos'), [navigate])

  const titles: Record<CommunitiesView, string> = {
    mine: 'Communautés',
    create: 'Créer une communauté',
    discover: 'Découvrir la communauté',
    feed: 'Fil de communauté',
    info: 'Informations et membres',
    settings: 'Paramètres de communauté',
    leave: 'Quitter la communauté',
  }

  return (
    <AppLayout section="messages" variant="messages" navTone="communities">
      <div className="bn-com">
        <Spaces />
        <section className="bn-com-content" aria-labelledby="com-title">
          <header className="bn-com-header">
            <h2 id="com-title" className="bn-com-title">
              {titles[view]}
            </h2>
            {view === 'mine' ? (
              <Btn w={230} to="/messages/communautes/nouvelle">
                Créer une communauté
              </Btn>
            ) : null}
          </header>

          {st.only ? (
            <div className="bn-com-body">
              {st.only === 'loading' ? <SkelRows n={4} /> : <Line m={st.only} onAction={() => navigate('/messages/communautes')} />}
            </div>
          ) : null}

          {view === 'mine' ? (
            <div className="bn-com-body">
              <label className="bn-com-field">
                <span className="bn-com-label">Rechercher une communauté</span>
                <input className="bn-com-input" type="search" placeholder="Nom, sujet ou catégorie" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
              <div className="bn-com-row" role="tablist" aria-label="Communautés">
                {(['Mes communautés', 'Découvrir', 'Invitations'] as const).map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tab === t} className={'bn-com-menu' + (tab === t ? ' is-selected' : '')} style={{ width: 180 }} onClick={() => setTab(t)}>
                    {t}
                  </button>
                ))}
              </div>
              {st.message ? <Line m={st.message} /> : null}
              {st.skeleton ? <SkelRows n={st.skeleton} /> : null}
              {!state && tab === 'Invitations' ? <p className="bn-com-state" role="status">Aucune invitation en attente.</p> : null}
              {!state && needle && !shownCommunities.length ? <p className="bn-com-state" role="status">Aucune communauté ne correspond à « {query.trim()} ».</p> : null}
              {state || tab === 'Invitations' ? null : (
                <>
              <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                {tab === 'Découvrir' ? 'Communautés à découvrir' : 'Vos communautés'}
              </p>
              {(tab === 'Découvrir' ? myCommunities.slice(1) : shownCommunities).map((c) => (
                <div key={c.id} className="bn-com-entry">
                  <img className="bn-com-thumb" src={thumb} width={72} height={72} alt={thumbAlt} />
                  <div className="bn-com-entry__text">
                    <p className="bn-com-entry__name">{c.name}</p>
                    <p className="bn-com-meta">{c.handle}</p>
                    <p className="bn-com-entry__desc">{c.text}</p>
                    <p className="bn-com-meta">Photographie · 2,4 k membres · Publique</p>
                  </div>
                  <div className="bn-com-entry__side">
                    {tab === 'Découvrir' ? (
                      <Link to={`/messages/communautes/${c.id}/decouvrir`} className="bn-com-btn bn-com-btn--center" style={{ width: 208 }}>
                        Découvrir
                      </Link>
                    ) : (
                      <span className="bn-com-btn bn-com-btn--center" style={{ width: 208 }}>
                        Membre
                      </span>
                    )}
                    <Link to={`/messages/communautes/${c.id}`} className="bn-com-entry__link">
                      Voir la communauté
                    </Link>
                  </div>
                </div>
              ))}
              <p className="bn-com-small">Seules les communautés publiques sont proposées à la découverte.</p>
                </>
              )}
            </div>
          ) : null}

          {view === 'create' && !st.preview && (step === 1 || step === 2) ? (
            <div className="bn-com-body">
              <p className="bn-com-meta">Étape {step + 1} sur 4</p>
              <ol className="bn-com-steps">
                {['1 · Identité', '2 · Visibilité', '3 · Règles', '4 · Aperçu'].map((s, i) => (
                  <li key={s} aria-current={i === step ? 'step' : undefined} className={i === step ? 'is-current' : undefined}>
                    {s}
                  </li>
                ))}
              </ol>
              {step === 1 ? (
                <div className="bn-com-col" role="radiogroup" aria-label="Visibilité">
                  {['Publique · Adhésion ouverte', 'Publique · Sur demande', 'Privée · Sur invitation'].map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={visibility === v} className={'bn-com-menu' + (visibility === v ? ' is-selected' : '')} onClick={() => setVisibility(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              ) : (
                <Rules />
              )}
              <div className="bn-com-row">
                <Btn w={140} onClick={() => setStep(step - 1)}>
                  Précédent
                </Btn>
                <Btn w={240} onClick={() => setStep(step + 1)}>
                  Suivant
                </Btn>
              </div>
            </div>
          ) : null}

          {view === 'create' && !st.preview && step === 0 ? (
            <div className="bn-com-body">
              <p className="bn-com-meta">Étape 1 sur 4</p>
              <ol className="bn-com-steps">
                {['1 · Identité', '2 · Visibilité', '3 · Règles', '4 · Aperçu'].map((s, i) => (
                  <li key={s} aria-current={i === 0 ? 'step' : undefined} className={i === 0 ? 'is-current' : undefined}>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="bn-com-row bn-com-row--16">
                <img className="bn-com-thumb" src={thumb} width={64} height={64} alt={thumbAlt} />
                <p className="bn-com-meta bn-com-grow">
                  Image de communauté · Facultative
                  <br />
                  Couverture · Facultative
                </p>
              </div>
              <Field label="Nom" value="Regards du monde" />
              <Field label="Identifiant unique" value="regards-du-monde" focus={st.idTaken} />
              {st.idTaken ? (
                <p className="bn-com-error" role="alert">
                  ! Cet identifiant n’est pas disponible. Choisissez-en un autre.
                </p>
              ) : null}
              <Field label="Description" value="Photographier les rivages et raconter le monde." tall />
              <Field label="Catégorie" value="Photographie" select />
              <MemberRow m={members[0]} />
              <div className="bn-com-row">
                <Btn w={140} to="/messages/communautes">
                  Annuler
                </Btn>
                <Btn w={240} disabled={st.idTaken} onClick={() => setStep(1)}>
                  Suivant
                </Btn>
              </div>
            </div>
          ) : null}

          {view === 'create' && (st.preview || step === 3) ? (
            <div className="bn-com-body">
              <p className="bn-com-meta">Étape 4 sur 4</p>
              <ol className="bn-com-steps">
                {['1 · Identité', '2 · Visibilité', '3 · Règles', '4 · Aperçu'].map((s, i) => (
                  <li key={s} aria-current={i === 3 ? 'step' : undefined} className={i === 3 ? 'is-current' : undefined}>
                    {s}
                  </li>
                ))}
              </ol>
              <Identity size={56} title={23} />
              <p className="bn-com-meta">{st.preview ? 'Communauté publique · Adhésion ouverte' : visibility}</p>
              <p className="bn-com-preview__desc">Photographier les rivages et raconter le monde.</p>
              <MemberRow m={members[0]} />
              <Rules />
              {st.preview === 'loading' ? <Bars /> : st.preview ? <p className="bn-com-state" role="alert">La création a échoué. Vos informations et règles sont conservées.</p> : null}
              <div className="bn-com-row">
                <Btn w={140} onClick={() => (st.preview ? navigate('/messages/communautes/nouvelle') : setStep(2))}>Précédent</Btn>
                <Btn w={240} onClick={() => (toast('Communauté créée'), navigate('/messages/communautes/regards-du-monde'))}>Créer la communauté</Btn>
              </div>
            </div>
          ) : null}

          {view === 'discover' && !st.only ? (
            <div className="bn-com-body">
              <img className="bn-com-cover" src={thumb} alt={thumbAlt} />
              <div className="bn-com-identity" style={{ gap: 20 }}>
                <img className="bn-com-thumb" src={thumb} width={80} height={80} alt={thumbAlt} />
                <div className="bn-com-identity__text">
                  <p className="bn-com-identity__name" style={{ fontSize: 28, lineHeight: '39px' }}>
                    Regards du monde
                  </p>
                  <p className="bn-com-meta">@regards-du-monde</p>
                  <p className="bn-com-meta">Photographie · 2,4 k membres · Publique</p>
                </div>
              </div>
              <p className="bn-com-lead">Photographier les rivages et raconter le monde.</p>
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <div className="bn-com-row">
                <Btn w={220} onClick={() => (setJoined(!joined), toast(joined ? 'Vous avez quitté la communauté' : 'Bienvenue dans Regards du monde'))}>
                  {joined ? 'Membre' : 'Rejoindre'}
                </Btn>
              </div>
              <p className="bn-com-h" style={{ fontSize: 19, lineHeight: '27px' }}>
                Présentation publique
              </p>
              <p className="bn-com-desc">Un espace pour partager des regards, découvrir les rivages et raconter ce qui nous inspire.</p>
              <p className="bn-com-h" style={{ fontSize: 18, lineHeight: '25px' }}>
                Membres visibles
              </p>
              <div className="bn-com-row bn-com-row--24">
                <div className="bn-com-grow">
                  <MemberRow m={members[0]} />
                </div>
                <div className="bn-com-grow">
                  <MemberRow m={members[2]} />
                </div>
              </div>
              <Rules />
              <p className="bn-com-meta">Les publications réservées aux membres ne sont pas affichées avant l’adhésion.</p>
            </div>
          ) : null}

          {view === 'feed' && !st.only ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <div className="bn-com-row">
                <Btn w={150} to="/messages/communautes/regards-du-monde/infos">
                  Informations
                </Btn>
                {st.noPublish ? null : <Btn w={140} to="/creer/redaction">Publier</Btn>}
              </div>
              <label className="bn-com-field">
                <span className="bn-com-label">Rechercher dans la communauté</span>
                <input className="bn-com-input" type="search" placeholder="Rechercher" value={postQuery} onChange={(e) => setPostQuery(e.target.value)} />
              </label>
              <div className="bn-com-row bn-com-row--16" role="tablist" aria-label="Ordre du fil">
                {(['Épinglées', 'Récentes', 'Populaires'] as const).map((o) => (
                  <button key={o} type="button" role="tab" aria-selected={order === o} className={'bn-com-menu' + (order === o ? ' is-selected' : '')} style={{ width: 130 }} onClick={() => setOrder(o)}>
                    {o}
                  </button>
                ))}
              </div>
              {st.noPublish ? <p className="bn-com-meta">La publication est réservée aux membres autorisés.</p> : null}
              {st.message ? <Line m={st.message} /> : null}
              {st.skeleton ? <SkelRows n={st.skeleton} /> : null}
              <div className="bn-com-feed" hidden={!!st.message || !!st.skeleton}>
                {postQuery.trim() && !'Il y a des endroits qui nous apprennent à ralentir regarder autrement littoral ama léa'.includes(postQuery.trim().toLocaleLowerCase('fr')) ? (
                  <p className="bn-com-state" role="status">Aucune publication ne correspond à « {postQuery.trim()} ».</p>
                ) : null}
                <Post kind="photo" author="Ama Mensah" handle="@amam · il y a 24 min" photo="/media/communautes/ama-36.webp" text="Il y a des endroits qui nous apprennent à ralentir. Ce matin, j’ai laissé la ville derrière moi pour écouter la côte." />
                <Post kind="memo" author="Léa Martin" handle="@lea.m · il y a 1 h" photo="/media/communautes/ama-36.webp" text="« Regarder autrement, c’est parfois simplement prendre le temps de rester. »" />
                <Post kind="video" author="Ama Mensah" handle="@amam · il y a 2 h" photo="/media/communautes/ama-36.webp" text="Un autre regard sur le littoral." />
              </div>
            </div>
          ) : null}

          {view === 'info' && !st.only ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <div className="bn-com-row">
                <Btn w={120} onClick={() => void copyText(appUrl('/messages/communautes/regards-du-monde/decouvrir'), 'Lien d’invitation copié')}>Inviter</Btn>
                <Btn w={150} onClick={() => (toggleNotify(), toast(notify ? 'Notifications de la communauté désactivées' : 'Notifications de la communauté activées'))}>Notifications</Btn>
                <Btn w={140} to="/messages/communautes/regards-du-monde/parametres">
                  Paramètres
                </Btn>
                <Btn w={110} danger to="/messages/communautes/regards-du-monde/quitter">
                  Quitter
                </Btn>
              </div>
              <p className="bn-com-meta">Votre rôle : Responsable</p>
              <div className="bn-com-row">
                <Btn w={230} onClick={() => setRequests((r) => !r)}>Demandes d’adhésion</Btn>
                <Btn w={180} onClick={() => toast('Aucun signalement en attente')}>Signalements</Btn>
              </div>
              {requests ? (
                <>
                  <p className="bn-com-h" style={{ fontSize: 23, lineHeight: '32px' }}>
                    Demandes d’adhésion
                  </p>
                  <MemberRow m={members[2]} role="Demande en attente" />
                  <p className="bn-com-desc">Souhaite rejoindre Regards du monde.</p>
                  <div className="bn-com-row">
                    <Btn w={160} onClick={() => (toast('Léa Martin a rejoint la communauté'), setRequests(false))}>{st.request === 'loading' ? 'Traitement…' : 'Accepter'}</Btn>
                    <Btn w={160} danger disabled={st.request === 'loading'} onClick={() => (toast('Demande refusée'), setRequests(false))}>
                      Refuser
                    </Btn>
                  </div>
                  {st.request === 'loading' ? <Bars /> : st.request ? <p className="bn-com-state" role="alert">La réponse n’a pas été enregistrée. La demande reste en attente.</p> : null}
                </>
              ) : (
                <>
                  <label className="bn-com-field">
                    <span className="bn-com-label">Rechercher un membre</span>
                    <input className="bn-com-input" type="search" placeholder="Nom ou pseudo" value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} />
                  </label>
                  {st.message ? (
                    <Line m={st.message} />
                  ) : (
                    <>
                      <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                        Membres visibles · 2,4 k
                      </p>
                      {shownMembers.map((m) => (
                        <MemberRow key={m.handle} m={m} />
                      ))}
                      {memberNeedle && !shownMembers.length ? <p className="bn-com-state" role="status">Aucun membre ne correspond.</p> : null}
                      <Rules />
                    </>
                  )}
                </>
              )}
            </div>
          ) : null}

          {view === 'settings' && !st.only ? (
            <div className="bn-com-body">
              <div className="bn-com-row bn-com-row--28 bn-com-row--top">
                <div className="bn-com-col">
                  <div className="bn-com-row">
                    <img className="bn-com-thumb" src={thumb} width={52} height={52} alt={thumbAlt} />
                    <p className="bn-com-small bn-com-grow">Image · Couverture facultative</p>
                  </div>
                  <Field label="Nom" value="Regards du monde" />
                  <Field label="Identifiant" value="regards-du-monde" />
                  <Field label="Description" value="Photographier les rivages et raconter le monde." tall />
                  <Field label="Catégorie" value="Photographie" select />
                  <Field label="Accès" value="Publique · Adhésion ouverte" select />
                  <span className="bn-com-btn">Publique · Sur demande</span>
                </div>
                <div className="bn-com-col">
                  <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                    Publication
                  </p>
                  <Field label="Qui peut publier ?" value="Tous les membres" select />
                  <p className="bn-com-small">Membres approuvés · Modérateurs</p>
                  <Field label="Approbation des publications" value="Désactivée" select />
                  <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                    Modération
                  </p>
                  <button type="button" className="bn-com-menu" onClick={() => toast('Aucun signalement en attente')}>
                    Signalements
                  </button>
                  <button type="button" className="bn-com-menu" onClick={() => toast('Aucun membre exclu')}>
                    Membres exclus
                  </button>
                  <button type="button" className="bn-com-menu" onClick={() => toast('1 demande en attente · Léa Martin')}>
                    Demandes d’adhésion
                  </button>
                  <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                    Rôles
                  </p>
                  <p className="bn-com-meta">
                    Responsable · Camille Laurent
                    <br />
                    Modérateurs · Malik Diallo
                    <br />
                    Membres · Léa Martin
                  </p>
                  <button type="button" className="bn-com-menu" onClick={() => toast('Les rôles se modifient depuis la liste des membres')}>
                    Gérer les rôles
                  </button>
                </div>
              </div>
              <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                Règles
              </p>
              {ruleList.map((r, i) => (
                <div key={r + i} className="bn-com-row">
                  <p className="bn-com-grow bn-com-rule__line">{r}</p>
                  <button type="button" className="bn-com-btn bn-com-btn--square" disabled={i === 0} aria-label="Monter la règle" onClick={() => moveRule(i, -1)}>
                    ↑
                  </button>
                  <button type="button" className="bn-com-btn bn-com-btn--square" aria-label="Descendre la règle" onClick={() => (i === ruleList.length - 1 ? toast('C’est déjà la dernière règle') : moveRule(i, 1))}>
                    ↓
                  </button>
                  <Btn
                    w={90}
                    onClick={() => {
                      const t = window.prompt('Modifier la règle', r.replace(/^\d+ · /, ''))
                      if (t?.trim()) {
                        setRuleList((l) => l.map((x, k) => (k === i ? `${i + 1} · ${t.trim()}` : x)))
                        setDirty(true)
                      }
                    }}
                  >
                    Modifier
                  </Btn>
                  <Btn w={110} danger onClick={() => (setRuleList((l) => l.filter((_, k) => k !== i).map((x, k) => `${k + 1} · ${x.replace(/^\d+ · /, '')}`)), setDirty(true), toast('Règle supprimée'))}>
                    Supprimer
                  </Btn>
                </div>
              ))}
              <Btn
                w={180}
                onClick={() => {
                  const t = window.prompt('Nouvelle règle')
                  if (t?.trim()) {
                    setRuleList((l) => [...l, `${l.length + 1} · ${t.trim()}`])
                    setDirty(true)
                  }
                }}
              >
                Ajouter une règle
              </Btn>
              <div className="bn-com-row">
                <Btn w={140} to="/messages/communautes/regards-du-monde/infos">
                  Annuler
                </Btn>
                <Btn w={180} disabled={st.save === 'idle' || st.save === 'loading'} onClick={() => (setDirty(false), toast(dirty ? 'Paramètres enregistrés' : 'Aucune modification à enregistrer'))}>
                  {st.save === 'loading' ? 'Enregistrement…' : 'Enregistrer'}
                </Btn>
              </div>
              {st.save === 'loading' ? <Bars /> : null}
              {st.save === 'error' ? (
                <p className="bn-com-state" role="alert">
                  Enregistrement impossible. Vos modifications restent visibles.
                </p>
              ) : null}
              <div className="bn-com-row">
                <Btn w={280} danger onClick={() => setDanger('transfer')}>
                  Transférer la responsabilité
                </Btn>
                <Btn w={130} danger onClick={() => setDanger('archive')}>
                  Archiver
                </Btn>
                <Btn w={140} danger onClick={() => setDanger('delete')}>
                  Supprimer
                </Btn>
              </div>
            </div>
          ) : null}

          {view === 'leave' ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">{st.onRequest ? 'Adhésion sur demande · Validation requise' : 'Communauté publique · Adhésion ouverte'}</p>
              <p className="bn-com-desc">Camille Laurent · Membre</p>
              <p className="bn-com-desc">Votre adhésion est active.</p>
            </div>
          ) : null}
        </section>
        {view === 'leave' ? <LeaveDialog st={st} onClose={closeLeave} /> : null}
        {danger ? (
          <ComDialog
            {...dangerTexts[danger]}
            busy="Traitement…"
            extra={danger === 'transfer' ? <MemberRow m={members[2]} /> : null}
            onClose={() => setDanger(null)}
            onConfirm={() => {
              setDanger(null)
              toast(danger === 'transfer' ? 'Responsabilité transférée à Léa Martin' : danger === 'archive' ? 'Communauté archivée' : 'Communauté supprimée')
              if (danger !== 'transfer') navigate('/messages/communautes')
            }}
          />
        ) : null}
        {st.danger ? (
          <ComDialog
            {...dangerTexts[st.danger.kind]}
            note={st.danger.status === 'error' ? 'Action impossible. Aucun changement confirmé. Réessayez.' : dangerTexts[st.danger.kind].note}
            busy="Traitement…"
            pending={st.danger.status === 'loading'}
            extra={st.danger.kind === 'transfer' ? <MemberRow m={members[2]} /> : null}
            onClose={() => navigate('/messages/communautes/regards-du-monde/parametres')}
          />
        ) : null}
      </div>
    </AppLayout>
  )
}

import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AppLayout } from '../../layout/AppLayout'
import { useFocusTrap } from '../../ui/useFocusTrap'
import '../../features/communities/communities.css'

export type CommunitiesView = 'mine' | 'create' | 'discover' | 'feed' | 'info' | 'settings' | 'leave'

const thumb = '/media/communautes/vignette.jpg'
const thumbAlt = 'Village côtier, pirogues et plage de Cape Coast, Ghana.'

const myCommunities = [
  { id: 'regards-du-monde', name: 'Regards du monde', handle: '@regards-du-monde', text: 'Photographier les rivages et raconter le monde.' },
  { id: 'atelier-ocean', name: 'Artdev — Atelier océan', handle: '@atelier-ocean', text: 'Créations et regards partagés autour de l’océan.' },
  { id: 'ocean-horizons', name: 'Océan & horizons', handle: '@ocean-horizons', text: 'Photographier les rivages et raconter le monde.' },
]

const members = [
  { name: 'Camille Laurent', handle: '@camille.l', role: 'Responsable', photo: '/media/communautes/camille-40.png' },
  { name: 'Malik Diallo', handle: '@malik.d', role: 'Modérateur', photo: '/media/communautes/malik-40.png' },
  { name: 'Léa Martin', handle: '@lea.m', role: 'Membre', photo: '/media/communautes/lea-40.png' },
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
function Btn({ children, w, danger, focus, onClick, to }: { children: ReactNode; w?: number | string; danger?: boolean; focus?: boolean; onClick?: () => void; to?: string }) {
  const cls = 'bn-com-btn' + (danger ? ' is-danger' : '') + (focus ? ' is-focus' : '')
  const style = { width: w }
  return to ? (
    <Link to={to} className={cls} style={style}>
      {children}
    </Link>
  ) : (
    <button type="button" className={cls} style={style} onClick={onClick} data-autofocus={focus || undefined}>
      {children}
    </button>
  )
}

function Field({ label, value, tall, select }: { label: string; value: string; tall?: boolean; select?: boolean }) {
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
        <input className="bn-com-input" value={v} onChange={(e) => setV(e.target.value)} />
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

function MemberRow({ m }: { m: (typeof members)[number] }) {
  return (
    <div className="bn-com-member">
      <img className="bn-com-avatar" src={m.photo} width={40} height={40} alt="" />
      <div className="bn-com-member__id">
        <p className="bn-com-member__name">{m.name}</p>
        <p className="bn-com-meta">{m.handle}</p>
      </div>
      <p className="bn-com-member__role">{m.role}</p>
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
  const [liked, setLiked] = useState(false)
  return (
    <article className="bn-com-post">
      <header className="bn-com-post__head">
        <img className="bn-com-avatar" src={photo} width={36} height={36} alt="" />
        <div className="bn-com-member__id">
          <p className="bn-com-member__name">{author}</p>
          <p className="bn-com-post__handle">{handle}</p>
        </div>
        <button type="button" className="bn-com-post__more" aria-label="Options de la publication">
          ···
        </button>
      </header>
      {kind === 'memo' ? (
        <p className="bn-com-post__memo">{text}</p>
      ) : (
        <>
          <p className="bn-com-post__text">{text}</p>
          <img className={'bn-com-post__media' + (kind === 'video' ? ' is-video' : '')} src="/media/communautes/village.png" alt="Village côtier au Ghana, photographie." />
          <p className={kind === 'video' ? 'bn-com-post__play' : 'bn-com-post__caption'}>
            {kind === 'video' ? '▷  Lire la vidéo · 00:32' : 'Cape Coast, Ghana · Les couleurs d’un matin calme.'}
          </p>
        </>
      )}
      <div className="bn-com-post__actions">
        <button type="button" aria-pressed={liked} onClick={() => setLiked((l) => !l)} style={{ width: 49 }}>
          {liked ? '♥' : '♡'} {128 + (liked ? 1 : 0)}
        </button>
        <button type="button" style={{ width: 119 }}>
          Commentaires 18
        </button>
        <button type="button" style={{ width: 77 }}>
          Republier
        </button>
        <button type="button" style={{ width: 70 }}>
          Partager
        </button>
        <button type="button" style={{ width: 56 }}>
          Favori
        </button>
      </div>
    </article>
  )
}

function LeaveDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div ref={ref} className="bn-com-dialog" role="dialog" aria-modal="true" aria-labelledby="com-leave-title" tabIndex={-1}>
      <p id="com-leave-title" className="bn-com-dialog__title">
        Quitter cette communauté ?
      </p>
      <p className="bn-com-dialog__text">Vous ne verrez plus les contenus réservés aux membres et vous ne pourrez plus y publier.</p>
      <p className="bn-com-dialog__note">Vous pourrez la rejoindre de nouveau.</p>
      <div className="bn-com-row">
        <Btn w={180} focus onClick={onClose}>
          Annuler
        </Btn>
        <Btn w={240} danger onClick={onClose}>
          Quitter
        </Btn>
      </div>
    </div>
  )
}

/** Communautés (W-053 → W-059). */
export function Communities({ view = 'mine' }: { view?: CommunitiesView }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<'Mes communautés' | 'Découvrir' | 'Invitations'>('Mes communautés')
  const [order, setOrder] = useState<'Épinglées' | 'Récentes' | 'Populaires'>('Récentes')
  const [joined, setJoined] = useState(false)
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

          {view === 'mine' ? (
            <div className="bn-com-body">
              <label className="bn-com-field">
                <span className="bn-com-label">Rechercher une communauté</span>
                <input className="bn-com-input" type="search" placeholder="Nom, sujet ou catégorie" />
              </label>
              <div className="bn-com-row" role="tablist" aria-label="Communautés">
                {(['Mes communautés', 'Découvrir', 'Invitations'] as const).map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tab === t} className={'bn-com-menu' + (tab === t ? ' is-selected' : '')} style={{ width: 180 }} onClick={() => setTab(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                Vos communautés
              </p>
              {myCommunities.map((c) => (
                <div key={c.id} className="bn-com-entry">
                  <img className="bn-com-thumb" src={thumb} width={72} height={72} alt={thumbAlt} />
                  <div className="bn-com-entry__text">
                    <p className="bn-com-entry__name">{c.name}</p>
                    <p className="bn-com-meta">{c.handle}</p>
                    <p className="bn-com-entry__desc">{c.text}</p>
                    <p className="bn-com-meta">Photographie · 2,4 k membres · Publique</p>
                  </div>
                  <div className="bn-com-entry__side">
                    <span className="bn-com-btn bn-com-btn--center" style={{ width: 208 }}>
                      Membre
                    </span>
                    <Link to={`/messages/communautes/${c.id}`} className="bn-com-entry__link">
                      Voir la communauté
                    </Link>
                  </div>
                </div>
              ))}
              <p className="bn-com-small">Seules les communautés publiques sont proposées à la découverte.</p>
            </div>
          ) : null}

          {view === 'create' ? (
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
              <Field label="Identifiant unique" value="regards-du-monde" />
              <Field label="Description" value="Photographier les rivages et raconter le monde." tall />
              <Field label="Catégorie" value="Photographie" select />
              <MemberRow m={members[0]} />
              <div className="bn-com-row">
                <Btn w={140} to="/messages/communautes">
                  Annuler
                </Btn>
                <Btn w={240}>Suivant</Btn>
              </div>
            </div>
          ) : null}

          {view === 'discover' ? (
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
                <Btn w={220} onClick={() => setJoined((j) => !j)}>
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

          {view === 'feed' ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <div className="bn-com-row">
                <Btn w={150} to="/messages/communautes/regards-du-monde/infos">
                  Informations
                </Btn>
                <Btn w={140}>Publier</Btn>
              </div>
              <label className="bn-com-field">
                <span className="bn-com-label">Rechercher dans la communauté</span>
                <input className="bn-com-input" type="search" placeholder="Rechercher" />
              </label>
              <div className="bn-com-row bn-com-row--16" role="tablist" aria-label="Ordre du fil">
                {(['Épinglées', 'Récentes', 'Populaires'] as const).map((o) => (
                  <button key={o} type="button" role="tab" aria-selected={order === o} className={'bn-com-menu' + (order === o ? ' is-selected' : '')} style={{ width: 130 }} onClick={() => setOrder(o)}>
                    {o}
                  </button>
                ))}
              </div>
              <div className="bn-com-feed">
                <Post kind="photo" author="Ama Mensah" handle="@amam · il y a 24 min" photo="/media/communautes/ama-36.png" text="Il y a des endroits qui nous apprennent à ralentir. Ce matin, j’ai laissé la ville derrière moi pour écouter la côte." />
                <Post kind="memo" author="Léa Martin" handle="@lea.m · il y a 1 h" photo="/media/communautes/ama-36.png" text="« Regarder autrement, c’est parfois simplement prendre le temps de rester. »" />
                <Post kind="video" author="Ama Mensah" handle="@amam · il y a 2 h" photo="/media/communautes/ama-36.png" text="Un autre regard sur le littoral." />
              </div>
            </div>
          ) : null}

          {view === 'info' ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <div className="bn-com-row">
                <Btn w={120}>Inviter</Btn>
                <Btn w={150}>Notifications</Btn>
                <Btn w={140} to="/messages/communautes/regards-du-monde/parametres">
                  Paramètres
                </Btn>
                <Btn w={110} danger to="/messages/communautes/regards-du-monde/quitter">
                  Quitter
                </Btn>
              </div>
              <p className="bn-com-meta">Votre rôle : Responsable</p>
              <div className="bn-com-row">
                <Btn w={230}>Demandes d’adhésion</Btn>
                <Btn w={180}>Signalements</Btn>
              </div>
              <label className="bn-com-field">
                <span className="bn-com-label">Rechercher un membre</span>
                <input className="bn-com-input" type="search" placeholder="Nom ou pseudo" />
              </label>
              <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                Membres visibles · 2,4 k
              </p>
              {members.map((m) => (
                <MemberRow key={m.handle} m={m} />
              ))}
              <Rules />
            </div>
          ) : null}

          {view === 'settings' ? (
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
                  <button type="button" className="bn-com-menu">
                    Signalements
                  </button>
                  <button type="button" className="bn-com-menu">
                    Membres exclus
                  </button>
                  <button type="button" className="bn-com-menu">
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
                  <button type="button" className="bn-com-menu">
                    Gérer les rôles
                  </button>
                </div>
              </div>
              <p className="bn-com-h" style={{ fontSize: 20, lineHeight: '28px' }}>
                Règles
              </p>
              <div className="bn-com-row">
                <p className="bn-com-grow bn-com-rule__line">1 · Respecter chaque regard</p>
                <button type="button" className="bn-com-btn bn-com-btn--square" disabled aria-label="Monter la règle">
                  ↑
                </button>
                <button type="button" className="bn-com-btn bn-com-btn--square" aria-label="Descendre la règle">
                  ↓
                </button>
                <Btn w={90}>Modifier</Btn>
                <Btn w={110} danger>
                  Supprimer
                </Btn>
              </div>
              <Btn w={180}>Ajouter une règle</Btn>
              <div className="bn-com-row">
                <Btn w={140} to="/messages/communautes/regards-du-monde/infos">
                  Annuler
                </Btn>
                <Btn w={180}>Enregistrer</Btn>
              </div>
              <div className="bn-com-row">
                <Btn w={280} danger>
                  Transférer la responsabilité
                </Btn>
                <Btn w={130} danger>
                  Archiver
                </Btn>
                <Btn w={140} danger>
                  Supprimer
                </Btn>
              </div>
            </div>
          ) : null}

          {view === 'leave' ? (
            <div className="bn-com-body">
              <Identity size={56} title={23} />
              <p className="bn-com-meta">Communauté publique · Adhésion ouverte</p>
              <p className="bn-com-desc">Camille Laurent · Membre</p>
              <p className="bn-com-desc">Votre adhésion est active.</p>
            </div>
          ) : null}
        </section>
        {view === 'leave' ? <LeaveDialog onClose={closeLeave} /> : null}
      </div>
    </AppLayout>
  )
}

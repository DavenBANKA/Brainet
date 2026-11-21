import { ArrowRight, Bell, Ellipsis, Info, Lock, Mic, Paperclip, Plus, Search, Smile, X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AppLayout } from '../../layout/AppLayout'
import { Icon } from '../../ui/Icon'
import { useFocusTrap } from '../../ui/useFocusTrap'
import { eligiblePeople, groupMembers, groups, permissionChoices, permissionQuestions } from '../../data/groups'
import '../../features/groups/groups.css'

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

function GroupList() {
  const [q, setQ] = useState('')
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
      <ul className="bn-grp-list__rows">
        {list.map((g, i) => (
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

/** Groupes privés (W-045 → W-052). */
export function Groups({ view = 'empty' }: { view?: GroupsView }) {
  const navigate = useNavigate()
  const back = useCallback(() => navigate('/messages/groupes/atelier-creatif/infos'), [navigate])
  const [added, setAdded] = useState<string[]>([])
  const [email, setEmail] = useState('contact@example.com')
  const [perms, setPerms] = useState<Record<string, string>>(Object.fromEntries(permissionQuestions.map((p) => [p.id, p.value])))
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('')

  const wideList = view === 'empty'
  return (
    <AppLayout section="messages" variant="messages" navTone="groups">
      <div className={'bn-grp' + (wideList ? ' bn-grp--wide' : '')}>
        <Spaces />
        {view !== 'leave' ? <GroupList /> : null}

        {view === 'empty' ? (
          <div className="bn-grp-empty">
            <Icon icon={Lock} size={24} />
            <p className="bn-grp-empty__title">Vos échanges de groupe</p>
            <p className="bn-grp-empty__text">Sélectionnez un groupe pour ouvrir la discussion.</p>
          </div>
        ) : null}

        {view === 'create' ? (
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
              <button type="button" className="bn-grp-action bn-grp-action--primary bn-grp-create__next" onClick={() => navigate('/messages/groupes/atelier-creatif/membres')}>
                Suivant
              </button>
            </div>
          </section>
        ) : null}

        {view === 'chat' || view === 'add' || view === 'invite' ? (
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
              <button type="button" className="bn-grp-icon bn-grp-chat__menu" aria-label="Options du groupe">
                <Icon icon={Ellipsis} size={20} />
              </button>
              {view === 'chat' ? (
                <>
                  <div className="bn-grp-history" role="log" aria-label="Historique du groupe">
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
                    <button type="button" className="bn-grp-reaction" aria-label="Réactions : 2">
                      <Icon icon={Smile} size={16} />
                      <span>2</span>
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
                    <img className="bn-grp-media" src="/media/groupes/references.jpg" width={180} height={72} alt="Références partagées par Ama" />
                    <p className="bn-grp-media__caption">Références.jpg · partagé par Ama</p>
                  </div>
                  <div className="bn-grp-composer">
                    <button type="button" className="bn-grp-icon bn-grp-composer__attach" aria-label="Joindre un fichier">
                      <Icon icon={Paperclip} size={20} />
                    </button>
                    <input placeholder="Écrivez un message…" aria-label="Écrivez un message" />
                    <button type="button" className="bn-grp-icon bn-grp-composer__emoji" aria-label="Émoji">
                      <Icon icon={Smile} size={20} />
                    </button>
                    <button type="button" className="bn-grp-icon bn-grp-composer__mic" aria-label="Message vocal">
                      <Icon icon={Mic} size={20} />
                    </button>
                    <button type="button" className="bn-grp-icon bn-grp-composer__send" aria-label="Envoyer">
                      <Icon icon={ArrowRight} size={20} />
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        {view === 'info' ? (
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
                  <input type="search" placeholder="Rechercher dans le groupe" aria-label="Rechercher dans le groupe" />
                </label>
                <label className="bn-grp-search bn-grp-info__search2">
                  <Icon icon={Search} size={20} />
                  <input type="search" placeholder="Rechercher un membre" aria-label="Rechercher un membre" />
                </label>
                <ul className="bn-grp-members">
                  {groupMembers.map((m) => (
                    <li key={m.id} className="bn-grp-member">
                      <span className="bn-grp-avatar" aria-hidden="true">
                        {m.initials}
                      </span>
                      <span className="bn-grp-member__name">{m.name}</span>
                      <span className="bn-grp-member__handle">@{m.handle}</span>
                      <span className="bn-grp-member__role">{m.role}</span>
                      {m.role !== 'Responsable' ? (
                        <button type="button" className="bn-grp-icon bn-grp-member__menu" aria-label={`Gérer ${m.name}`}>
                          <Icon icon={Ellipsis} size={20} />
                        </button>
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

        {view === 'settings' ? (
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
                  <Field label="Nom du groupe" value="Atelier créatif" />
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
                <button type="button" className="bn-grp-action bn-grp-settings__transfer">
                  Transférer la responsabilité
                </button>
                <button type="button" className="bn-grp-action bn-grp-action--danger bn-grp-settings__delete">
                  Supprimer le groupe
                </button>
                <p className="bn-grp-settings__note">Actions réservées au Responsable.</p>
              </div>
              <button type="button" className="bn-grp-action bn-grp-settings__cancel" onClick={back}>
                Annuler
              </button>
              <button type="button" className="bn-grp-action bn-grp-settings__save" disabled={!dirty} onClick={() => setStatus('Paramètres enregistrés.')}>
                Enregistrer
              </button>
            </div>
          </section>
        ) : null}

        {view === 'add' ? (
          <Modal title="Ajouter des membres" height={690} onClose={back}>
            <label className="bn-grp-search bn-grp-add__search">
              <Icon icon={Search} size={20} />
              <input type="search" placeholder="Rechercher une personne" aria-label="Rechercher une personne" />
            </label>
            <p className="bn-grp-add__count" aria-live="polite">
              {added.length ? `${added.length} personne${added.length > 1 ? 's' : ''} sélectionnée${added.length > 1 ? 's' : ''}` : 'Aucune personne sélectionnée'}
            </p>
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
            <button type="button" className="bn-grp-action bn-grp-action--focus bn-grp-modal__cancel" data-autofocus onClick={back}>
              Annuler
            </button>
            <button type="button" className="bn-grp-action bn-grp-add__submit" disabled={!added.length} onClick={back}>
              Ajouter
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
            <button type="button" className="bn-grp-action bn-grp-action--primary bn-grp-invite__send" disabled={!/^\S+@\S+\.\S+$/.test(email)} onClick={back}>
              Envoyer l’invitation
            </button>
          </Modal>
        ) : null}

        {view === 'leave' ? (
          <Modal title="Quitter ce groupe ?" height={420} onClose={() => navigate('/messages/groupes/atelier-creatif')}>
            <p className="bn-grp-leave__text">Vous ne pourrez plus consulter ni envoyer de nouveaux messages, sauf si vous êtes invité de nouveau.</p>
            <button type="button" className="bn-grp-action bn-grp-action--focus bn-grp-modal__cancel bn-grp-leave__cancel" data-autofocus onClick={() => navigate('/messages/groupes/atelier-creatif')}>
              Annuler
            </button>
            <button type="button" className="bn-grp-action bn-grp-action--danger bn-grp-leave__confirm" onClick={() => navigate('/messages/groupes')}>
              Quitter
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

import { Compass, Ellipsis, MessageCircle, Plus, UserRound } from 'lucide-react'
import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { AppLayout } from '../../layout/AppLayout'
import { Icon } from '../../ui/Icon'
import { Menu, type MenuEntry } from '../../ui/Menu'
import {
  amaThread,
  conversations,
  hubEntries,
  newMessageRecipients,
  recentActivity,
  unavailableRecipients,
  type ChatMessage,
  type Conversation,
} from '../../data/messages'
import '../../features/messages/messages.css'

export type MessagesView = 'hub' | 'list' | 'new' | 'chat' | 'attachment' | 'voice' | 'menu'

/** Colonne « Espaces Messages » (228 px). */
function Spaces() {
  const spaces = [
    { to: '/messages/conversations', label: 'Conversations', icon: MessageCircle },
    { to: '/messages/groupes', label: 'Groupes privés', icon: UserRound },
    { to: '/messages/communautes', label: 'Communautés', icon: Compass },
  ]
  return (
    <nav className="bn-msg-spaces" aria-label="Espaces Messages">
      <h1 className="bn-msg-spaces__title">Messages</h1>
      <ul>
        {spaces.map((s, i) => (
          <li key={s.to}>
            <NavLink to={s.to} className={({ isActive }) => 'bn-msg-spaces__item' + (isActive || i === 0 ? ' is-active' : '')}>
              <Icon icon={s.icon} size={22} />
              {s.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="bn-msg-spaces__foot">Vos espaces de discussion</p>
    </nav>
  )
}

function ConvAvatar({ c, size }: { c: Conversation; size: number }) {
  return c.photo ? (
    <img className="bn-msg-avatar" src={c.photo} width={size} height={size} alt="" />
  ) : (
    <span className="bn-msg-avatar bn-msg-avatar--initials" style={{ width: size, height: size }} aria-hidden="true">
      {c.initials}
    </span>
  )
}

function ConversationRow({ c, selected, wide = false }: { c: Conversation; selected?: boolean; wide?: boolean }) {
  return (
    <li>
      <Link
        to={`/messages/conversations/${c.id}`}
        className={'bn-msg-row' + (wide ? ' bn-msg-row--wide' : '') + (selected ? ' is-selected' : '')}
        aria-current={selected ? 'page' : undefined}
      >
        <ConvAvatar c={c} size={38} />
        <span className="bn-msg-row__name">{c.name}</span>
        <span className="bn-msg-row__preview">{c.preview}</span>
        <span className="bn-msg-row__time">{c.time}</span>
        {c.unread ? <span className="bn-msg-row__badge">{c.unread} non lus</span> : null}
        {c.muted ? <span className="bn-msg-row__muted">Notifications désactivées</span> : null}
      </Link>
    </li>
  )
}

/** Colonne « Liste des conversations » (312 px), recherche filtrante. */
function ConversationList({ selectedId }: { selectedId?: string }) {
  const [q, setQ] = useState('')
  const list = conversations.filter((c) => c.name.toLocaleLowerCase('fr').includes(q.trim().toLocaleLowerCase('fr')))
  return (
    <section className="bn-msg-list" aria-label="Liste des conversations">
      <h2 className="bn-msg-list__title">Conversations</h2>
      <Link to="/messages/nouveau" className="bn-msg-btn bn-msg-list__new" aria-label="Nouvelle conversation" title="Nouvelle conversation">
        +
      </Link>
      <input className="bn-msg-search bn-msg-list__search" type="search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="bn-msg-list__rows">
        {list.map((c) => (
          <ConversationRow key={c.id} c={c} selected={c.id === selectedId} />
        ))}
        {!list.length ? <li className="bn-msg-empty">Aucune conversation trouvée.</li> : null}
      </ul>
    </section>
  )
}

function Bubble({ m }: { m: ChatMessage }) {
  if (m.kind === 'photo') {
    return (
      <>
        <figure className="bn-msg-photo">
          <img src={m.src} alt={m.alt} width={250} height={100} />
        </figure>
        <p className="bn-msg-photo__meta">{m.meta}</p>
        <p className="bn-msg-photo__actions">Répondre · ♡</p>
      </>
    )
  }
  return (
    <div className={'bn-msg-bubble' + (m.from === 'me' ? ' is-mine' : '')}>
      <p className="bn-msg-bubble__text">{m.text}</p>
      <p className="bn-msg-bubble__meta">{m.meta}</p>
    </div>
  )
}

function Composer({ onVoice, onAttach }: { onVoice: () => void; onAttach: () => void }) {
  const [draft, setDraft] = useState('')
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      setDraft('')
    }
  }
  return (
    <div className="bn-msg-composer">
      <button type="button" className="bn-msg-composer__attach" aria-label="Joindre" title="Joindre" onClick={onAttach}>
        <Icon icon={Plus} size={22} />
      </button>
      <textarea className="bn-msg-composer__field" rows={1} placeholder="Écrire un message…" aria-label="Écrire un message" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} />
      <button type="button" className="bn-msg-composer__emoji" aria-label="Émoji" title="Émoji" onClick={() => setDraft((d) => d + '🙂')}>
        ☺
      </button>
      <button type="button" className="bn-msg-btn bn-msg-composer__voice" onClick={onVoice} title="Vocal">
        Vocal
      </button>
    </div>
  )
}

/** Écrans de Messages (W-037 → W-042, W-044). W-043 = visionneuse plein écran. */
export function Messages({ view = 'hub' }: { view?: MessagesView }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useState(view === 'menu')
  const closeMenu = useCallback(() => setMenu(false), [])
  const [picked, setPicked] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const caption = useRef<HTMLInputElement>(null)

  const chatMenu: MenuEntry[] = [
    { label: 'Voir le profil', onSelect: () => navigate('/u/amam') },
    { label: 'Rechercher dans la conversation', onSelect: () => setStatus('Recherche dans la conversation.') },
    { label: 'Couper les notifications', onSelect: () => setStatus('Notifications coupées.') },
    { label: 'Médias, liens et documents', onSelect: () => setStatus('Médias, liens et documents.') },
    { label: 'Bloquer @amam', onSelect: () => setStatus('@amam est bloqué.') },
    { label: 'Supprimer la conversation', danger: true, onSelect: () => setStatus('Conversation supprimée.') },
  ]

  const withList = view !== 'hub'
  const chat = view === 'chat' || view === 'menu'

  return (
    <AppLayout section="messages" variant="messages" navTone="messages">
      <div className="bn-msg">
        <Spaces />

        {view === 'hub' ? (
          <section className="bn-msg-hub" aria-labelledby="msg-hub-title">
            <h2 id="msg-hub-title" className="bn-msg-main__title">
              Messages
            </h2>
            <p className="bn-msg-main__subtitle">Vos échanges, vos groupes, vos communautés · 5 activités non lues</p>
            <button type="button" className="bn-msg-main__more" aria-label="Options">
              <Icon icon={Ellipsis} size={22} />
            </button>
            <Link to="/messages/nouveau" className="bn-msg-btn bn-msg-btn--primary bn-msg-hub__new">
              Nouvelle conversation
            </Link>
            <input className="bn-msg-search bn-msg-hub__search" type="search" placeholder="Rechercher dans Messages" aria-label="Rechercher dans Messages" />
            <ul className="bn-msg-hub__entries">
              {hubEntries.map((e, i) => (
                <li key={e.id}>
                  <Link to={e.to} className="bn-msg-entry">
                    <Icon icon={[MessageCircle, UserRound, Compass][i]} size={22} />
                    <span className="bn-msg-entry__title">{e.title}</span>
                    <span className="bn-msg-entry__text">{e.text}</span>
                    <span className="bn-msg-entry__arrow" aria-hidden="true">
                      ↗
                    </span>
                    <span className="bn-msg-entry__meta">{e.meta}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="bn-msg-hub__recent-title">Activité récente</h3>
            <ul className="bn-msg-hub__recent">
              {recentActivity.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {withList ? <ConversationList selectedId="amam" /> : null}

        {view === 'list' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Conversations
            </h2>
            <button type="button" className="bn-msg-main__more" aria-label="Options">
              <Icon icon={Ellipsis} size={22} />
            </button>
            <Link to="/messages/nouveau" className="bn-msg-btn bn-msg-btn--primary bn-msg-main__new">
              Nouvelle conversation
            </Link>
            <input className="bn-msg-search bn-msg-main__search" type="search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" />
            <ul className="bn-msg-main__rows">
              {conversations.map((c) => (
                <ConversationRow key={c.id} c={c} wide />
              ))}
            </ul>
          </section>
        ) : null}

        {view === 'new' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Nouveau message
            </h2>
            <button type="button" className="bn-msg-main__more" aria-label="Options">
              <Icon icon={Ellipsis} size={22} />
            </button>
            <Link to="/messages/conversations" className="bn-msg-main__close">
              Fermer ×
            </Link>
            <div className="bn-msg-card bn-msg-card--new" role="group" aria-label="Choisir un destinataire">
              <input className="bn-msg-search bn-msg-new__search" type="search" placeholder="Rechercher une personne" aria-label="Rechercher une personne" />
              <p className="bn-msg-new__label">Récents et abonnements</p>
              <ul className="bn-msg-new__list" role="radiogroup" aria-label="Destinataire">
                {newMessageRecipients.map((r) => (
                  <li key={r.id}>
                    <button type="button" role="radio" aria-checked={picked === r.id} className={'bn-msg-recipient' + (picked === r.id ? ' is-on' : '')} onClick={() => setPicked(r.id)}>
                      <img className="bn-msg-avatar" src={r.photo} width={40} height={40} alt="" />
                      <span className="bn-msg-recipient__name">{r.name}</span>
                      <span className="bn-msg-recipient__meta">{r.meta}</span>
                      <span className="bn-msg-recipient__mark" aria-hidden="true">
                        {picked === r.id ? '●' : '○'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="bn-msg-new__unavailable">
                {unavailableRecipients.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              <button type="button" className="bn-msg-btn bn-msg-new__start" disabled={!picked} onClick={() => picked && navigate(`/messages/conversations/${picked}`)}>
                Commencer la conversation
              </button>
            </div>
          </section>
        ) : null}

        {chat ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Ama Mensah
            </h2>
            <p className="bn-msg-main__subtitle">@amam</p>
            <img className="bn-msg-main__avatar" src="/media/messages/ama-32.png" width={32} height={32} alt="" />
            <button type="button" className="bn-msg-main__more" aria-label="Options de la conversation" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <Icon icon={Ellipsis} size={22} />
            </button>
            <p className="bn-msg-thread__day">Aujourd’hui</p>
            <div className="bn-msg-thread" role="log" aria-label="Messages avec Ama Mensah">
              {amaThread.map((m) => (
                <Bubble key={m.id} m={m} />
              ))}
            </div>
            <Composer onVoice={() => navigate('/messages/conversations/amam/vocal')} onAttach={() => navigate('/messages/conversations/amam/piece-jointe')} />
            {menu ? (
              <div className="bn-msg-menu">
                <p className="bn-msg-menu__title">Ama Mensah · @amam</p>
                <Menu entries={chatMenu} label="Options de la conversation" onClose={closeMenu} className="bn-msg-menu__list" />
              </div>
            ) : null}
          </section>
        ) : null}

        {view === 'attachment' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Pièce jointe
            </h2>
            <p className="bn-msg-main__subtitle">Conversation avec Ama Mensah</p>
            <button type="button" className="bn-msg-main__more" aria-label="Options">
              <Icon icon={Ellipsis} size={22} />
            </button>
            <div className="bn-msg-card bn-msg-card--attach">
              <p className="bn-msg-attach__nav">
                <Link to="/messages/conversations/amam">← Retour</Link>
                {'     '}Photo · Vidéo · Document · Vocal · Localisation
              </p>
              <h3 className="bn-msg-attach__title">Photos</h3>
              <img className="bn-msg-attach__photo" src="/media/messages/chemin-cotier.jpg" width={191} height={340} alt="Une personne sur un chemin côtier bordé de palmiers." />
              <p className="bn-msg-attach__file">accra-photo.jpg · Retirer ×</p>
              <input ref={caption} className="bn-msg-search bn-msg-attach__caption" placeholder="Ajouter un message (facultatif)" aria-label="Ajouter un message (facultatif)" />
              <button type="button" className="bn-msg-btn bn-msg-btn--primary bn-msg-attach__send" onClick={() => navigate('/messages/conversations/amam')}>
                Envoyer
              </button>
            </div>
          </section>
        ) : null}

        {view === 'voice' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Message vocal
            </h2>
            <p className="bn-msg-main__subtitle">Conversation avec Ama Mensah</p>
            <button type="button" className="bn-msg-main__more" aria-label="Options">
              <Icon icon={Ellipsis} size={22} />
            </button>
            <div className="bn-msg-card bn-msg-card--voice" role="dialog" aria-labelledby="mic-title">
              <h3 id="mic-title" className="bn-msg-voice__title">
                Autoriser l’accès au microphone
              </h3>
              <p className="bn-msg-voice__text">Le microphone est utilisé uniquement pour enregistrer votre message vocal.</p>
              <span className="bn-msg-voice__icon" aria-hidden="true">
                <Icon icon={MessageCircle} size={22} />
              </span>
              <p className="bn-msg-voice__status" role="status">
                {status}
              </p>
              <button
                type="button"
                className="bn-msg-btn bn-msg-btn--primary bn-msg-voice__allow"
                onClick={async () => {
                  try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
                    stream.getTracks().forEach((t) => t.stop())
                    setStatus('Microphone autorisé. Appuyez pour enregistrer.')
                  } catch {
                    setStatus('Accès au microphone refusé. Modifiez l’autorisation dans votre navigateur.')
                  }
                }}
              >
                Autoriser
              </button>
              <button type="button" className="bn-msg-btn bn-msg-voice__cancel" onClick={() => navigate('/messages/conversations/amam')}>
                Annuler
              </button>
            </div>
          </section>
        ) : null}

        {view !== 'voice' && status ? (
          <p className="sr-only" role="status">
            {status}
          </p>
        ) : null}
      </div>
    </AppLayout>
  )
}

import { Bell, Bookmark, CheckCheck, CircleHelp, Compass, Ellipsis, MessageCircle, PenSquare, Plus, UserRound, Users } from 'lucide-react'
import { toast, useFlag, useList } from '../../lib/store'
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
import { msgStates, type MsgBlock, type MsgState } from '../../features/messages/messageStates'
import '../../features/messages/messages.css'
import { askConfirm } from '../../lib/confirm'

export type MessagesView = 'hub' | 'list' | 'new' | 'chat' | 'attachment' | 'voice' | 'menu' | 'received'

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
function ConversationList({ selectedId, note }: { selectedId?: string; note?: string }) {
  const [q, setQ] = useState('')
  const list = conversations.filter((c) => c.name.toLocaleLowerCase('fr').includes(q.trim().toLocaleLowerCase('fr')))
  return (
    <section className="bn-msg-list" aria-label="Liste des conversations">
      <h2 className="bn-msg-list__title">Conversations</h2>
      <Link to="/messages/nouveau" className="bn-msg-btn bn-msg-list__new" aria-label="Nouvelle conversation" title="Nouvelle conversation">
        +
      </Link>
      <input className="bn-msg-search bn-msg-list__search" type="search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" value={q} onChange={(e) => setQ(e.target.value)} />
      {note ? <p className="bn-msg-list__note">{note}</p> : null}
      {note ? null : (
        <ul className="bn-msg-list__rows">
          {list.map((c) => (
            <ConversationRow key={c.id} c={c} selected={c.id === selectedId} />
          ))}
          {!list.length ? <li className="bn-msg-empty">Aucune conversation trouvée.</li> : null}
        </ul>
      )}
    </section>
  )
}

function Bubble({ m, actions = true }: { m: ChatMessage; actions?: boolean }) {
  if (m.kind === 'photo') {
    return (
      <>
        <figure className="bn-msg-photo">
          <img src={m.src} alt={m.alt} width={250} height={100} />
        </figure>
        <p className="bn-msg-photo__meta">{m.meta}</p>
        {actions ? <p className="bn-msg-photo__actions">Répondre · ♡</p> : null}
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

function Composer({ onVoice, onAttach, kept, onSend }: { onVoice: () => void; onAttach: () => void; kept?: boolean; onSend?: (text: string) => void }) {
  const [draft, setDraft] = useState(kept ? 'À tout à l’heure, je garde la photo.' : '')
  const [photo, setPhoto] = useState(!!kept)
  const send = () => {
    const text = [photo ? '📷 accra-photo.jpg' : '', draft.trim()].filter(Boolean).join(' · ')
    if (text) onSend?.(text)
    setDraft('')
    setPhoto(false)
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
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
      {photo ? (
        <>
          <img className="bn-msg-composer__thumb" src="/media/messages/brouillon-photo.webp" width={25} height={44} alt="" />
          <button type="button" className="bn-msg-composer__file" onClick={() => setPhoto(false)}>
            accra-photo.jpg · Retirer ×
          </button>
        </>
      ) : null}
      {draft || photo ? (
        <button type="button" className="bn-msg-btn bn-msg-composer__send" onClick={send}>
          Envoyer
        </button>
      ) : (
        <button type="button" className="bn-msg-btn bn-msg-composer__voice" onClick={onVoice} title="Vocal">
          Vocal
        </button>
      )}
    </div>
  )
}

/** Blocs « BrainetMessages / État vide · Chargement · Erreur / UI ». */
function StateBlock({ b, className }: { b: MsgBlock; className: string }) {
  const alert = b.kind === 'alert'
  return (
    <div className={'bn-msg-state ' + className + (alert ? ' bn-msg-state--alert' : '')} role={alert ? 'alert' : 'status'}>
      <Icon icon={alert ? CircleHelp : MessageCircle} size={alert ? 20 : 22} className="bn-msg-state__icon" />
      <p className="bn-msg-state__title">{b.title}</p>
      <p className="bn-msg-state__text">{b.text}</p>
    </div>
  )
}

function RetryButton({ className }: { className: string }) {
  return (
    <button type="button" className={'bn-msg-btn ' + className} onClick={() => window.location.reload()}>
      Réessayer
    </button>
  )
}

function Progress({ className, fill }: { className: string; fill: number }) {
  return (
    <span className={'bn-msg-progress ' + className} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={42}>
      <span style={{ width: fill }} />
    </span>
  )
}

/** Forme d’onde « Lecteur vocal / UI » (48 barres de 3 px, 21 lues). */
const WAVE = [8, 26, 46, 68, 92, 20, 48, 78, 12, 46, 82, 22, 62, 104, 50, 96, 46, 96, 50, 104, 62, 22, 82, 46, 12, 78, 48, 20, 92, 68, 46, 26, 8, 90, 76, 64, 54, 46, 40, 36, 34, 34, 36, 40, 46, 54, 64, 76]
const WAVE_X = [0, 12, 23, 35, 46, 58, 70, 81, 93, 104, 116, 127, 139, 151, 162, 174, 185, 197, 208, 220, 232, 243, 255, 266, 278, 290, 301, 313, 324, 336, 348, 359, 371, 382, 394, 405, 417, 429, 440, 452, 463, 475, 486, 498, 510, 521, 533, 544]

function Waveform() {
  return (
    <svg className="bn-msg-wave" width={556} height={110} viewBox="0 0 556 110" aria-hidden="true">
      {WAVE.map((h, i) => (
        <rect key={i} x={WAVE_X[i]} y={55 - h / 2} width={3} height={h} className={i < 21 ? 'is-played' : undefined} />
      ))}
    </svg>
  )
}

/** Menu « ··· » des vues Messages : raccourcis vers les espaces et réglages. */
function MoreMenu() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  return (
    <>
      <button type="button" className="bn-msg-main__more" aria-label="Options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon icon={Ellipsis} size={22} />
      </button>
      {open ? (
        <Menu
          compact
          label="Options des messages"
          className="bn-msg-more"
          onClose={() => setOpen(false)}
          entries={[
            { label: 'Nouveau message', icon: PenSquare, onSelect: () => navigate('/messages/nouveau') },
            { label: 'Créer un groupe', icon: Users, onSelect: () => navigate('/messages/groupes/nouveau') },
            { label: 'Tout marquer comme lu', icon: CheckCheck, onSelect: () => (setOpen(false), toast('Toutes les conversations sont lues')) },
            { label: 'Réglages des notifications', icon: Bell, onSelect: () => navigate('/settings/notifications') },
          ]}
        />
      ) : null}
    </>
  )
}

/** « BrainetMessages / Dialogue dangereux / UI » (W-044) : action en cours ou échouée. */
function DangerDialog({ d }: { d: NonNullable<MsgState['dialog']> }) {
  return (
    <div className="bn-msg-danger" role="alertdialog" aria-labelledby="danger-title" aria-describedby="danger-text">
      <h3 id="danger-title" className="bn-msg-danger__title">
        {d.title}
      </h3>
      <p id="danger-text" className="bn-msg-danger__text">
        {d.text}
      </p>
      <p className={'bn-msg-danger__status' + (d.error ? ' is-error' : '')} role="status">
        {d.error ? '! L’action a échoué. Aucune modification appliquée.' : '◷ Action en cours…'}
      </p>
      <button type="button" className={'bn-msg-btn bn-msg-danger__cancel' + (d.error ? ' is-outlined' : '')} disabled={!d.error} autoFocus>
        Annuler
      </button>
      <button
        type="button"
        className={'bn-msg-btn bn-msg-danger__confirm' + (d.error && !d.danger ? ' bn-msg-btn--primary' : '') + (d.error && d.danger ? ' is-danger' : '')}
        aria-label={d.error ? 'Réessayer' : d.confirm}
        disabled={!d.error}
      >
        {d.error ? 'Réessayer' : 'Action en cours…'}
      </button>
    </div>
  )
}

function Skeleton() {
  const photos = ['ama-40', 'koffi-40', 'sena-40']
  return (
    <ul className="bn-msg-skeleton" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <li key={i}>
          <img src={`/media/messages/${photos[i % 3]}.webp`} width={40} height={40} alt="" />
          <span />
          <span />
        </li>
      ))}
    </ul>
  )
}

/** Écrans de Messages (W-037 → W-042, W-044). W-043 = visionneuse plein écran. */
export function Messages({ view = 'hub', state }: { view?: MessagesView; state?: string }) {
  const st: MsgState = (state && msgStates[view]?.[state]) || {}
  const navigate = useNavigate()
  const [menu, setMenu] = useState(view === 'menu')
  const closeMenu = useCallback(() => setMenu(false), [])
  const [picked, setPicked] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const sent = useList<{ id: number; text: string; meta: string }>('conversation:amam')
  const [chatMuted, toggleChatMuted] = useFlag('sourdine:conversation-amam')
  const sendMessage = (text: string) => {
    sent.add({ id: Date.now(), text, meta: `${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · Envoyé` })
    window.setTimeout(() => document.querySelector('.bn-msg-thread')?.scrollTo({ top: 1e6, behavior: 'smooth' }), 50)
  }
  const caption = useRef<HTMLInputElement>(null)

  const chatMenu: MenuEntry[] = [
    { label: 'Voir le profil', onSelect: () => navigate('/u/amam') },
    {
      label: 'Rechercher dans la conversation',
      onSelect: () => {
        closeMenu()
        const q = window.prompt('Rechercher dans la conversation')
        if (!q?.trim()) return
        const all = [...amaThread.map((m) => (m.kind === 'text' ? m.text : m.alt)), ...sent.items.map((m) => m.text)]
        const n = all.filter((t) => t.toLowerCase().includes(q.trim().toLowerCase())).length
        toast(n ? `${n} message${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''} pour « ${q.trim()} »` : `Aucun message pour « ${q.trim()} »`)
      },
    },
    { label: chatMuted ? 'Réactiver les notifications' : 'Couper les notifications', onSelect: () => (closeMenu(), toggleChatMuted(), toast(chatMuted ? 'Notifications réactivées' : 'Notifications coupées pour cette conversation')) },
    { label: 'Médias, liens et documents', onSelect: () => navigate('/messages/conversations/amam/media') },
    { label: 'Bloquer @amam', onSelect: () => { closeMenu(); void askConfirm({ title: 'Bloquer @amam ?', text: 'Cette personne ne pourra plus vous écrire.', confirm: 'Bloquer' }).then((ok) => ok && toast('@amam est bloqué')) } },
    {
      label: 'Supprimer la conversation',
      danger: true,
      onSelect: async () => {
        closeMenu()
        if (!(await askConfirm({ title: 'Supprimer cette conversation ?', text: 'Les messages seront effacés de votre côté.', confirm: 'Supprimer' }))) return
        sent.set([])
        toast('Conversation supprimée')
        navigate('/messages/conversations')
      },
    },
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
            <p className="bn-msg-main__subtitle">Vos échanges, vos groupes, vos communautés{state ? '' : ' · 5 activités non lues'}</p>
            <MoreMenu />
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
            {st.block ? (
              <StateBlock b={st.block} className="bn-msg-hub__state" />
            ) : (
              <>
                <h3 className="bn-msg-hub__recent-title">Activité récente</h3>
                <ul className="bn-msg-hub__recent">
                  {recentActivity.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </>
            )}
            {st.retry ? <RetryButton className="bn-msg-hub__retry" /> : null}
          </section>
        ) : null}

        {withList ? <ConversationList selectedId="amam" note={st.listNote} /> : null}

        {view === 'list' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Conversations
            </h2>
            <MoreMenu />
            <Link to="/messages/nouveau" className="bn-msg-btn bn-msg-btn--primary bn-msg-main__new">
              Nouvelle conversation
            </Link>
            <input className="bn-msg-search bn-msg-main__search" type="search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" defaultValue={st.query} />
            {state ? null : (
              <ul className="bn-msg-main__rows">
                {conversations.map((c) => (
                  <ConversationRow key={c.id} c={c} wide />
                ))}
              </ul>
            )}
            {st.skeleton ? <Skeleton /> : null}
            {st.block ? <StateBlock b={st.block} className="bn-msg-main__state" /> : null}
            {st.retry ? <RetryButton className="bn-msg-main__retry" /> : null}
          </section>
        ) : null}

        {view === 'new' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Nouveau message
            </h2>
            <MoreMenu />
            <Link to="/messages/conversations" className="bn-msg-main__close">
              Fermer ×
            </Link>
            <div className="bn-msg-card bn-msg-card--new" role="group" aria-label="Choisir un destinataire">
              <input className="bn-msg-search bn-msg-new__search" type="search" placeholder="Rechercher une personne" aria-label="Rechercher une personne" defaultValue={st.query} />
              {st.block ? <StateBlock b={st.block} className="bn-msg-new__state" /> : null}
              {st.retry ? <RetryButton className="bn-msg-new__retry" /> : null}
              {state ? null : (
                <>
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
                </>
              )}
            </div>
          </section>
        ) : null}

        {chat ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              {st.dialog ? 'Conversation avec Ama Mensah' : st.listNote ? 'Conversation inaccessible' : 'Ama Mensah'}
            </h2>
            {st.listNote || st.dialog ? null : (
              <>
                <p className="bn-msg-main__subtitle">@amam</p>
                <img className="bn-msg-main__avatar" src="/media/messages/ama-32.webp" width={32} height={32} alt="" />
              </>
            )}
            <button type="button" className="bn-msg-main__more" aria-label="Options de la conversation" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <Icon icon={Ellipsis} size={22} />
            </button>
            {st.dialog ? (
              <DangerDialog d={st.dialog} />
            ) : st.block ? (
              <StateBlock b={st.block} className={st.listNote ? 'bn-msg-chat__denied' : 'bn-msg-chat__state'} />
            ) : (
              <>
                <p className="bn-msg-thread__day">Aujourd’hui</p>
                <div className="bn-msg-thread" role="log" aria-label="Messages avec Ama Mensah">
                  {amaThread.map((m) => (
                    <Bubble key={m.id} m={m} actions={!state} />
                  ))}
                  {!state && sent.items.length ? (
                    <div className="bn-msg-sent">
                      {sent.items.map((m) => (
                        <div key={m.id} className="bn-msg-sent__bubble">
                          <p className="bn-msg-bubble__text">{m.text}</p>
                          <p className="bn-msg-bubble__meta">{m.meta}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            )}
            {st.retry ? <RetryButton className="bn-msg-chat__retry" /> : null}
            {st.notice ? <p className={'bn-msg-chat__notice' + (st.notice.error ? ' is-error' : '')} role="status">{st.notice.text}</p> : null}
            {st.listNote || st.dialog ? null : (
              <Composer key={state} kept={st.draft} onSend={sendMessage} onVoice={() => navigate('/messages/conversations/amam/vocal')} onAttach={() => navigate('/messages/conversations/amam/piece-jointe')} />
            )}
            {menu && !st.dialog ? (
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
            <MoreMenu />
            {st.attach?.video ? (
              <div className="bn-msg-card bn-msg-card--video" role="status">
                <h3 className="bn-msg-video__title">Préparation de votre vidéo</h3>
                <img className="bn-msg-video__media" src="/media/messages/video-apercu.webp" width={524} height={222} alt="Aperçu de la vidéo : une plage avec des pirogues." />
                <p className="bn-msg-video__file">accra-video.mp4 · 0:18</p>
                <Progress className="bn-msg-video__progress" fill={200} />
                <p className="bn-msg-video__status">Préparation en cours…</p>
                <button type="button" className="bn-msg-btn bn-msg-video__cancel" onClick={() => navigate('/messages/conversations/amam')}>
                  Annuler
                </button>
              </div>
            ) : (
              <div className="bn-msg-card bn-msg-card--attach">
                <p className="bn-msg-attach__nav">
                  <Link to="/messages/conversations/amam">← Retour</Link>
                  {'     '}Photo · Vidéo · Document · Vocal · Localisation
                </p>
                {st.attach?.location ? (
                  <>
                    <h3 className="bn-msg-attach__title">Localisation</h3>
                    {st.block ? <StateBlock b={st.block} className="bn-msg-attach__state" /> : null}
                    <button
                      type="button"
                      className="bn-msg-btn bn-msg-btn--primary bn-msg-attach__place"
                      onClick={() => {
                        if (!navigator.geolocation) return toast('La localisation n’est pas disponible sur cet appareil')
                        navigator.geolocation.getCurrentPosition(
                          () => (toast('Position partagée'), navigate('/messages/conversations/amam')),
                          () => toast('Autorisation de localisation refusée'),
                        )
                      }}
                    >
                      Rechercher un lieu
                    </button>
                    <button type="button" className="bn-msg-btn bn-msg-attach__cancel" onClick={() => navigate('/messages/conversations/amam')}>
                      Annuler
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="bn-msg-attach__title">Photos</h3>
                    {st.attach?.note ? (
                      <p className={'bn-msg-attach__note' + (st.attach.error ? ' is-error' : '')} role="status">
                        {st.attach.note}
                      </p>
                    ) : null}
                    <img className="bn-msg-attach__photo" src="/media/messages/chemin-cotier.webp" width={191} height={340} alt="Une personne sur un chemin côtier bordé de palmiers." />
                    <p className="bn-msg-attach__file">accra-photo.jpg · Retirer ×</p>
                    {st.attach?.progress ? <Progress className="bn-msg-attach__progress" fill={st.attach.progress} /> : null}
                    <input ref={caption} className="bn-msg-search bn-msg-attach__caption" placeholder="Ajouter un message (facultatif)" aria-label="Ajouter un message (facultatif)" />
                    {!st.attach || st.attach.send !== undefined ? (
                      <button type="button" className="bn-msg-btn bn-msg-btn--primary bn-msg-attach__send" disabled={st.attach?.send === false} onClick={() => navigate('/messages/conversations/amam')}>
                        Envoyer
                      </button>
                    ) : null}
                    {st.attach?.side ? (
                      <button type="button" className="bn-msg-btn bn-msg-attach__side" onClick={() => navigate('/messages/conversations/amam')}>
                        {st.attach.side}
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            )}
          </section>
        ) : null}

        {st.received ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              {st.received.title}
            </h2>
            <p className="bn-msg-main__subtitle">{st.received.subtitle}</p>
            <MoreMenu />
            {st.block ? <StateBlock b={st.block} className="bn-msg-received__state" /> : null}
            {st.received.progress ? <Progress className="bn-msg-received__progress" fill={226} /> : null}
            {st.received.back ? (
              <Link to="/messages/conversations/amam" className="bn-msg-btn bn-msg-received__back">
                Retour à la conversation
              </Link>
            ) : null}
            {st.received.unsupported ? (
              <div className="bn-msg-card bn-msg-card--file">
                <Icon icon={Bookmark} size={20} className="bn-msg-file__icon" />
                <h3 className="bn-msg-file__name">Carnet-Accra.pdf</h3>
                <p className="bn-msg-file__meta">PDF · 2,4 Mo</p>
                <p className="bn-msg-file__note" role="status">
                  ! Aperçu non pris en charge · ouvrez le fichier dans une application compatible.
                </p>
                <a className="bn-msg-btn bn-msg-btn--primary bn-msg-file__open" href="/media/messages/accra-photo.webp" target="_blank" rel="noreferrer">
                  Ouvrir
                </a>
                <a className="bn-msg-btn bn-msg-file__download" href="/media/messages/accra-photo.webp" download="Carnet-Accra.pdf">
                  Télécharger
                </a>
              </div>
            ) : null}
          </section>
        ) : null}

        {view === 'voice' ? (
          <section className="bn-msg-main" aria-labelledby="msg-main-title">
            <h2 id="msg-main-title" className="bn-msg-main__title">
              Message vocal
            </h2>
            <p className="bn-msg-main__subtitle">Conversation avec Ama Mensah</p>
            <MoreMenu />
            {st.sending ? (
              <div className="bn-msg-card bn-msg-card--voice" role="dialog" aria-labelledby="mic-title">
                <h3 id="mic-title" className="bn-msg-send__title">
                  Envoi du message vocal
                </h3>
                <p className="bn-msg-send__time">0:24 / 0:24</p>
                <Waveform />
                <Progress className="bn-msg-send__progress" fill={234} />
                <p className={'bn-msg-send__status' + (st.sending.error ? ' is-error' : '')} role="status">
                  {st.sending.error ? '! Envoi impossible · vocal conservé' : 'Envoi en cours · 42 %'}
                </p>
                <button type="button" className={'bn-msg-btn bn-msg-voice__allow' + (st.sending.error ? ' bn-msg-btn--primary' : '')} onClick={() => navigate('/messages/conversations/amam')}>
                  {st.sending.error ? 'Réessayer' : 'Annuler'}
                </button>
              </div>
            ) : (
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
                {st.block ? 'Réessayer' : 'Autoriser'}
              </button>
              <button type="button" className="bn-msg-btn bn-msg-voice__cancel" onClick={() => navigate('/messages/conversations/amam')}>
                Annuler
              </button>
              {st.block ? <StateBlock b={st.block} className="bn-msg-voice__state" /> : null}
            </div>
            )}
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

/**
 * Messagerie façon WhatsApp (pages réelles) : la page ne défile jamais.
 * Colonne de gauche = discussions (Messages · Groupes · Communautés) ; à droite = discussion ouverte
 * (seule la liste des messages défile, barre de saisie fixée en bas) ou autre panneau.
 * Téléphone : une colonne à la fois.
 */
import { locale } from '../../lib/i18n'
import { PageLoader } from '../../ui/PageLoader'
import { ArrowLeft, Check, CheckCheck, Clock3, Compass, Copy, EllipsisVertical, MessageSquarePlus, Paperclip, Plus, Search, SendHorizontal, Share2, Smile, Trash2, Users, X } from 'lucide-react'
import { AttachMenu, EmojiPanel, Linkified, MediaViewer, MicButton, VoiceBar, VoiceNote, useVoiceRecorder } from './chatExtras'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchMyGroups } from '../../lib/groups'
import { fetchConversations, isMe, myId, toPerson, type ApiAuthor } from '../../lib/yann'
import { api } from '../../lib/api'
import { askConfirm } from '../../lib/confirm'
import { useApi } from '../../lib/useApi'
import { toast } from '../../lib/store'
import type { Person } from '../../data/people'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import './messenger.css'
import { VerifiedMark } from '../../ui/VerifiedMark'

export type MessengerTab = 'messages' | 'groups' | 'communities'


const tabs: { id: MessengerTab; label: string; to: string }[] = [
  { id: 'messages', label: 'Messages', to: '/messages' },
  { id: 'groups', label: 'Groupes', to: '/messages/groupes' },
  { id: 'communities', label: 'Communautés', to: '/messages/communautes' },
]

const shortTime = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
  const y = new Date(now); y.setDate(now.getDate() - 1)
  if (d.toDateString() === y.toDateString()) return 'Hier'
  return d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' })
}

function Row({ to, active, person, title, preview, time, unread, onMenu }: { to: string; active: boolean; person: Person; title: string; preview: string; time?: string; unread?: number; onMenu?: (x: number, y: number) => void }) {
  const appui = useRef<number | undefined>(undefined)
  return (
    <Link to={to} className={'bn-wa-row' + (active ? ' is-active' : '')} aria-current={active ? 'page' : undefined}
      onContextMenu={onMenu ? (e) => { e.preventDefault(); onMenu(e.clientX, e.clientY) } : undefined}
      onTouchStart={onMenu ? (e) => { const t = e.touches[0]; window.clearTimeout(appui.current); appui.current = window.setTimeout(() => onMenu(t.clientX, t.clientY), 480) } : undefined}
      onTouchEnd={() => window.clearTimeout(appui.current)} onTouchMove={() => window.clearTimeout(appui.current)}>
      <Avatar person={person} size={48} />
      <span className="bn-wa-row__body">
        <span className="bn-wa-row__top">
          <span className="bn-wa-row__title">{title}</span>
          <span className={'bn-wa-row__time' + (unread ? ' is-unread' : '')}>{time}</span>
        </span>
        <span className="bn-wa-row__bottom">
          <span className="bn-wa-row__preview">{preview}</span>
          {unread ? <span className="bn-wa-row__badge">{unread > 99 ? '99+' : unread}</span> : null}
        </span>
      </span>
    </Link>
  )
}

function ListPane({ tab, activeId }: { tab: MessengerTab; activeId?: string }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const convs = useApi(tab === 'messages' ? 'conversations' : null, fetchConversations, 10_000)
  const groups = useApi(tab !== 'messages' ? 'groups:mine' : null, fetchMyGroups, 15_000)
  const refreshConvs = convs.refresh
  useEffect(() => {
    if (tab !== 'messages') return
    const t = window.setInterval(refreshConvs, 60_000) // secours du temps réel
    return () => window.clearInterval(t)
  }, [tab, refreshConvs])
  // Appui long / clic droit sur une discussion : la supprimer (comme l'app).
  const [menuConv, setMenuConv] = useState<{ id: string; x: number; y: number } | null>(null)
  const supprimerConv = async (cid: string) => {
    setMenuConv(null)
    if (!(await askConfirm({ title: 'Supprimer cette conversation ?', text: 'Les messages disparaîtront de votre côté. Vous pourrez toujours réécrire à cette personne.', confirm: 'Supprimer', danger: true }))) return
    try {
      await api(`/messages/conversations/${encodeURIComponent(cid)}?userId=${encodeURIComponent(myId())}&userType=student`, { method: 'DELETE' })
      toast('Conversation supprimée')
      convs.refresh()
      if (cid === activeId) navigate('/messages', { replace: true })
    } catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
  }
  const needle = q.trim().toLocaleLowerCase('fr')
  const base = tabs.find((t) => t.id === tab)!.to
  const newTo = tab === 'messages' ? '/messages/nouveau' : `${base}/nouveau`
  const loading = tab === 'messages' ? convs.loading : groups.loading
  const error = tab === 'messages' ? convs.error : groups.error
  let rows: ReactNode[] = []
  if (tab === 'messages') {
    rows = (convs.data || [])
      .filter((c) => !needle || toPerson(c.otherParticipant, c.otherParticipant?.id).name.toLocaleLowerCase('fr').includes(needle))
      .map((c) => {
        const p = toPerson(c.otherParticipant, c.otherParticipant?.id)
        const last = c.lastMessage
        const media = last?.media_type && last.media_type !== 'text'
        const preview = last ? `${isMe(last.sender_id) ? 'Vous : ' : ''}${media ? '📎 ' : ''}${last.content || (media ? 'Pièce jointe' : '')}` : 'Nouvelle discussion'
        return <Row key={c.id} to={`/messages/conversations/${c.id}`} active={c.id === activeId} person={p} title={p.name} preview={preview} time={shortTime(last?.created_at || c.last_message_at)} unread={Number(c.unread_count ?? c.unreadCount ?? 0)} onMenu={(x, y) => setMenuConv({ id: c.id, x, y })} />
      })
  } else {
    rows = (groups.data || [])
      .filter((g) => (tab === 'groups' ? g.type === 'closed' : g.type !== 'closed') && !g.archived_at)
      .filter((g) => !needle || g.name.toLocaleLowerCase('fr').includes(needle))
      .map((g) => (
        <Row key={g.id} to={`${base}/${g.id}`} active={g.id === activeId} person={toPerson({ name: g.name, avatar_url: g.avatar_url || undefined } as ApiAuthor, g.id)} title={g.name} preview={`${g.member_count ?? 0} membre${(g.member_count ?? 0) > 1 ? 's' : ''}${g.description ? ` · ${g.description}` : ''}`} />
      ))
  }
  return (
    <section className="bn-wa-list" aria-label="Discussions">
      {menuConv ? (
        <div className="bn-wa-menu-voile" onClick={() => setMenuConv(null)} onContextMenu={(e) => { e.preventDefault(); setMenuConv(null) }}>
          <div role="menu" className="bn-wa-menu" style={{ left: Math.min(menuConv.x, window.innerWidth - 240), top: Math.min(menuConv.y, window.innerHeight - 80) }} onClick={(e) => e.stopPropagation()}>
            <button type="button" role="menuitem" className="is-danger" onClick={() => void supprimerConv(menuConv.id)}><Trash2 size={17} /> Supprimer la conversation</button>
          </div>
        </div>
      ) : null}
      <header className="bn-wa-list__head">
        <h1>Discussions</h1>
        <div className="bn-wa-list__actions">
          {tab === 'communities' ? <Link to="/messages/communautes/decouvrir" className="bn-wa-icon" aria-label="Découvrir des communautés" title="Découvrir des communautés"><Search size={20} /></Link> : null}
          <button type="button" className="bn-wa-icon" aria-label={tab === 'messages' ? 'Nouvelle discussion' : tab === 'groups' ? 'Nouveau groupe' : 'Créer une communauté'} title={tab === 'messages' ? 'Nouvelle discussion' : tab === 'groups' ? 'Nouveau groupe' : 'Créer une communauté'} onClick={() => navigate(newTo)}>
            <MessageSquarePlus size={20} />
          </button>
        </div>
      </header>
      <label className="bn-wa-search">
        <Search size={16} aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une discussion" />
        {q ? <button type="button" aria-label="Effacer la recherche" onClick={() => setQ('')}><X size={14} /></button> : null}
      </label>
      <nav className="bn-wa-tabs" aria-label="Type de discussion">
        {tabs.map((t) => <Link key={t.id} to={t.to} className={'bn-wa-tab' + (t.id === tab ? ' is-active' : '')} aria-current={t.id === tab ? 'page' : undefined}>{t.label}</Link>)}
      </nav>
      <div className="bn-wa-list__scroll">
        {tab !== 'messages' && !needle ? (
          <div className="bn-wa-actions">
            <Link to={newTo} className="bn-wa-action">
              <span className="bn-wa-action__icon is-primary" aria-hidden="true">{tab === 'groups' ? <Users size={20} /> : <Plus size={22} />}</span>
              <span className="bn-wa-action__text"><strong>{tab === 'groups' ? 'Nouveau groupe privé' : 'Créer une communauté'}</strong><small>{tab === 'groups' ? 'Visible uniquement par ses membres' : 'Rassemblez des membres autour d’un sujet'}</small></span>
            </Link>
            {tab === 'communities' ? (
              <Link to="/messages/communautes/decouvrir" className="bn-wa-action">
                <span className="bn-wa-action__icon" aria-hidden="true"><Compass size={20} /></span>
                <span className="bn-wa-action__text"><strong>Découvrir des communautés</strong><small>Rejoignez les communautés publiques</small></span>
              </Link>
            ) : null}
          </div>
        ) : null}
        {loading ? <PageLoader compact label="Chargement des discussions…" /> : error ? <p className="bn-wa-empty">La liste n’a pas pu être chargée.</p> : rows.length ? rows : (
          <div className="bn-wa-empty">
            <p>{needle ? 'Aucun résultat.' : tab === 'messages' ? 'Aucune discussion pour le moment.' : tab === 'groups' ? 'Aucun groupe privé.' : 'Aucune communauté rejointe.'}</p>
            {!needle && tab === 'messages' ? <Link to={newTo} className="bn-wa-pill">Écrire à quelqu’un</Link> : null}
          </div>
        )}
      </div>
    </section>
  )
}

/** Coque : liste à gauche, panneau à droite (vide = invitation à choisir une discussion). */
export function Messenger({ tab, activeId, children, showList }: { tab: MessengerTab; activeId?: string; children?: ReactNode; showList?: boolean }) {
  const hasPane = Boolean(children)
  return (
    <AppLayout section="messages" variant="messages">
      <div className={'bn-wa' + (hasPane && !showList ? ' has-pane' : '')}>
        <ListPane tab={tab} activeId={activeId} />
        <section className="bn-wa-pane">
          {children ?? (
            <div className="bn-wa-placeholder">
              <MessageSquarePlus size={44} strokeWidth={1.2} aria-hidden="true" />
              <h2>Vos discussions</h2>
              <p>Choisissez une discussion à gauche ou commencez-en une nouvelle.</p>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}

/** Panneau à défilement interne (création, informations…) avec en-tête et retour. */
export function PaneScroll({ title, back, children, actions }: { title: string; back: string; children: ReactNode; actions?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <div className="bn-wa-panel">
      <header className="bn-wa-chat__head">
        <button type="button" className="bn-wa-icon" aria-label="Retour" title="Retour" onClick={() => navigate(back)}><ArrowLeft size={20} /></button>
        <h2 className="bn-wa-panel__title">{title}</h2>
        <div className="bn-wa-chat__actions">{actions}</div>
      </header>
      <div className="bn-wa-panel__scroll">{children}</div>
    </div>
  )
}

export type ChatMessage = { id: string; mine: boolean; text?: string | null; time: string; author?: Person; mediaUrl?: string | null; mediaType?: string | null; read?: boolean; delivered?: boolean; pending?: boolean; failed?: boolean; progress?: number; moment?: { thumb?: string | null; text?: string } | null }

/** Rappel du Moment auquel le message répond (miniature + libellé), comme Instagram. */
function MomentRef({ mine, moment }: { mine: boolean; moment: { thumb?: string | null; text?: string } }) {
  return (
    <div className="bn-wa-moment">
      {moment.thumb ? <img src={moment.thumb} alt="" loading="lazy" /> : <span className="bn-wa-moment__ph" aria-hidden="true" />}
      <span>{mine ? 'Vous avez répondu à son Moment' : 'A répondu à votre Moment'}{moment.text ? <em>{moment.text}</em> : null}</span>
    </div>
  )
}

function Media({ url, type, mine, progress, onOpen }: { url: string; type: string; mine: boolean; progress?: number; onOpen: (t: 'image' | 'video') => void }) {
  const avance = progress != null && progress < 1 ? <span className="bn-wa-progress" aria-label={`Envoi ${Math.round(progress * 100)} %`}>{Math.round(progress * 100)} %</span> : null
  if (type.includes('image')) return <button type="button" className="bn-wa-mediabtn" onClick={() => onOpen('image')} aria-label="Agrandir la photo"><img src={url} alt="" className="bn-wa-media" />{avance}</button>
  if (type.includes('video')) return <button type="button" className="bn-wa-mediabtn" onClick={() => onOpen('video')} aria-label="Lire la vidéo"><video src={url} muted playsInline preload="metadata" className="bn-wa-media" /><span className="bn-wa-mediabtn__play" aria-hidden="true">▶</span>{avance}</button>
  if (type.includes('audio')) return <>{avance}<VoiceNote url={url} mine={mine} /></>
  return <a href={url} target="_blank" rel="noopener noreferrer" className="bn-wa-file"><Paperclip size={16} aria-hidden="true" /> {decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'Pièce jointe').replace(/^\d{10,}[-_]/, '')}{avance}</a>
}

const dayLabel = (iso: string) => {
  const d = new Date(iso)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return 'Aujourd’hui'
  const y = new Date(now); y.setDate(now.getDate() - 1)
  if (d.toDateString() === y.toDateString()) return 'Hier'
  return d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Discussion : en-tête, messages (seule zone qui défile), barre de saisie. */
export function ChatPane({
  back, person, title, subtitle, onTitle, actions, messages, loading, error, onRetry, onSend, onAttach, footer, group, onDeleteMessage, onTyping, typing, onVoice, menuItems, typingLabel,
}: {
  /** Texte affiché pendant la saisie (groupes : « Awa est en train d’écrire… »). */
  typingLabel?: string
  /** Message vocal enregistré (micro). */
  onVoice?: (audio: Blob) => Promise<void>
  /** Menu ⋯ de l'en-tête (bloquer, supprimer la conversation…). */
  menuItems?: { label: string; danger?: boolean; onClick: () => void }[]
  back: string
  person: Person
  title: string
  subtitle?: string
  /** Saisie en cours (signal « est en train d’écrire… » envoyé à l’autre). */
  onTyping?: () => void
  /** L’interlocuteur est en train d’écrire. */
  typing?: boolean
  onTitle?: () => void
  actions?: ReactNode
  messages: ChatMessage[]
  loading?: boolean
  error?: boolean
  onRetry?: () => void
  onSend?: (text: string) => Promise<void>
  onAttach?: (file: File) => Promise<void>
  /** Remplace la barre de saisie (rejoindre, bloqué, archivé…). */
  footer?: ReactNode
  /** Discussion de groupe : nom de l’auteur au-dessus des bulles reçues. */
  group?: boolean
  /** Suppression d'un de ses messages (menu de l'appui long / clic droit). */
  onDeleteMessage?: (id: string) => Promise<void>
}) {
  const [menu, setMenu] = useState<{ m: ChatMessage; x: number; y: number } | null>(null)
  const appui = useRef<number | undefined>(undefined)
  // Messages déjà affichés : seuls les nouveaux apparaissent avec une animation.
  const connus = useRef<Set<string> | null>(null)
  const nouveaux = useMemo(() => {
    if (loading) return new Set<string>()
    if (!connus.current) { connus.current = new Set(messages.map((m) => m.id)); return new Set<string>() }
    const n = new Set(messages.filter((m) => !connus.current!.has(m.id)).map((m) => m.id))
    n.forEach((id) => connus.current!.add(id))
    return n
  }, [messages, loading])
  const ouvrirMenu = (m: ChatMessage, x: number, y: number) => { if (!m.pending) setMenu({ m, x, y }) }
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const stick = useRef(true)
  const [emojis, setEmojis] = useState(false)
  const [pieces, setPieces] = useState(false)
  const [viewer, setViewer] = useState<{ url: string; type: 'image' | 'video' } | null>(null)
  const [menuTete, setMenuTete] = useState(false)
  const voix = useVoiceRecorder()
  const insererEmoji = (e: string) => {
    const el = area.current
    const debut = el?.selectionStart ?? text.length
    const fin = el?.selectionEnd ?? text.length
    setText((t) => t.slice(0, debut) + e + t.slice(fin))
    onTyping?.()
    window.requestAnimationFrame(() => { el?.focus(); const p = debut + e.length; el?.setSelectionRange(p, p) })
  }
  const choisirFichier = (accept: string, capture?: boolean) => {
    setPieces(false)
    const el = file.current
    if (!el) return
    el.accept = accept
    if (capture) el.setAttribute('capture', 'environment'); else el.removeAttribute('capture')
    el.click()
  }
  const enregistrer = async () => {
    try { await voix.start() } catch (e) { toast(e instanceof Error ? e.message : 'Micro indisponible') }
  }
  const envoyerVoix = async () => {
    const b = await voix.send()
    if (b && onVoice) { stick.current = true; await onVoice(b) }
  }
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages.length])
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = Math.min(el.scrollHeight, 140) + 'px'
  }, [text])
  const send = async () => {
    const v = text.trim()
    if (!v || !onSend) return
    setSending(true)
    stick.current = true
    try { await onSend(v); setText('') } finally { setSending(false); area.current?.focus() }
  }
  const items = useMemo(() => {
    const out: ReactNode[] = []
    let lastDay = ''
    messages.forEach((m, i) => {
      const day = new Date(m.time).toDateString()
      if (day !== lastDay) {
        lastDay = day
        out.push(<div key={`d-${m.id}`} className="bn-wa-day"><span>{dayLabel(m.time)}</span></div>)
      }
      const prev = messages[i - 1]
      const first = !prev || prev.mine !== m.mine || prev.author?.id !== m.author?.id || new Date(prev.time).toDateString() !== day
      out.push(
        <div key={m.id} className={'bn-wa-msg' + (m.mine ? ' is-mine' : '') + (first ? ' is-first' : '') + (nouveaux.has(m.id) ? ' is-new' : '')}
          onContextMenu={(e) => { e.preventDefault(); ouvrirMenu(m, e.clientX, e.clientY) }}
          onTouchStart={(e) => { const t = e.touches[0]; window.clearTimeout(appui.current); appui.current = window.setTimeout(() => ouvrirMenu(m, t.clientX, t.clientY), 480) }}
          onTouchEnd={() => window.clearTimeout(appui.current)}
          onTouchMove={() => window.clearTimeout(appui.current)}>
          {group && !m.mine && first && m.author ? <Avatar person={m.author} size={28} className="bn-wa-msg__avatar" /> : group && !m.mine ? <span className="bn-wa-msg__spacer" /> : null}
          <div className={'bn-wa-bubble' + (m.pending ? ' is-pending' : '')}>
            {group && !m.mine && first && m.author ? <p className="bn-wa-bubble__author">{m.author.name}<VerifiedMark show={m.author.verified} /></p> : null}
            {m.moment ? <MomentRef mine={m.mine} moment={m.moment} /> : m.mediaUrl ? <Media url={m.mediaUrl} type={(m.mediaType || '').toLowerCase()} mine={m.mine} progress={m.pending ? m.progress : undefined} onOpen={(t) => setViewer({ url: m.mediaUrl!, type: t })} /> : null}
            {m.text ? <p className="bn-wa-bubble__text"><Linkified text={m.text} /></p> : null}
            <span className="bn-wa-bubble__meta">
              {new Date(m.time).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
              {m.mine ? (m.failed ? <X size={14} className="is-failed" aria-label="Échec de l’envoi" />
                : m.pending ? <Clock3 size={12} aria-label="Envoi en cours" />
                : m.read ? <CheckCheck size={15} className="is-read" aria-label="Vu" />
                : m.delivered ? <CheckCheck size={15} aria-label="Distribué" />
                : <Check size={15} aria-label="Envoyé" />) : null}
            </span>
          </div>
        </div>,
      )
    })
    return out
  }, [messages, group, nouveaux])
  const texteMenu = (m: ChatMessage) => m.text || m.mediaUrl || ''
  return (
    <div className="bn-wa-chat">
      {menu ? (
        <div className="bn-wa-menu-voile" onClick={() => setMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMenu(null) }}>
          <div role="menu" className="bn-wa-menu" style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 170) }} onClick={(e) => e.stopPropagation()}>
            {menu.m.text ? <button type="button" role="menuitem" onClick={async () => { await navigator.clipboard?.writeText(menu.m.text || ''); setMenu(null) }}><Copy size={17} /> Copier</button> : null}
            <button type="button" role="menuitem" onClick={async () => {
              const t = texteMenu(menu.m)
              setMenu(null)
              try { if (navigator.share) await navigator.share({ text: t }); else await navigator.clipboard?.writeText(t) } catch { /* partage annulé */ }
            }}><Share2 size={17} /> Partager</button>
            {menu.m.mine && onDeleteMessage ? <button type="button" role="menuitem" className="is-danger" onClick={async () => { const id = menu.m.id; setMenu(null); await onDeleteMessage(id) }}><Trash2 size={17} /> Supprimer</button> : null}
          </div>
        </div>
      ) : null}
      <header className="bn-wa-chat__head">
        <button type="button" className="bn-wa-icon bn-wa-back" aria-label="Retour aux discussions" title="Retour" onClick={() => navigate(back)}><ArrowLeft size={20} /></button>
        <button type="button" className="bn-wa-chat__who" onClick={onTitle} disabled={!onTitle}>
          <Avatar person={person} size={40} />
          <span>
            <span className="bn-wa-chat__name">{title}</span>
            {typing ? <span className="bn-wa-chat__sub is-typing">{typingLabel || 'est en train d’écrire…'}</span> : subtitle ? <span className="bn-wa-chat__sub">{subtitle}</span> : null}
          </span>
        </button>
        <div className="bn-wa-chat__actions">
          {actions}
          {menuItems?.length ? (
            <span className="bn-wa-headmenu">
              <button type="button" className="bn-wa-icon" aria-label="Plus d’options" title="Plus d’options" aria-expanded={menuTete} onClick={() => setMenuTete((v) => !v)}><EllipsisVertical size={20} /></button>
              {menuTete ? <>
                <div className="bn-wa-menu-voile is-clear" onClick={() => setMenuTete(false)} />
                <div role="menu" className="bn-wa-menu bn-wa-menu--head">
                  {menuItems.map((it) => <button key={it.label} type="button" role="menuitem" className={it.danger ? 'is-danger' : undefined} onClick={() => { setMenuTete(false); it.onClick() }}>{it.label}</button>)}
                </div>
              </> : null}
            </span>
          ) : null}
        </div>
      </header>
      <div ref={scroller} className="bn-wa-chat__scroll" aria-live="polite" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}>
        {loading ? <PageLoader compact label="Chargement des messages…" /> : error ? (
          <p className="bn-wa-note">Les messages n’ont pas pu être chargés. {onRetry ? <button type="button" className="bn-wa-link" onClick={onRetry}>Réessayer</button> : null}</p>
        ) : !messages.length ? <p className="bn-wa-note">Aucun message pour l’instant. Dites bonjour 👋</p> : <Fragment>{items}</Fragment>}
      </div>
      {viewer ? <MediaViewer url={viewer.url} type={viewer.type} onClose={() => setViewer(null)} /> : null}
      {footer ?? (onSend ? (voix.state === 'recording' ? (
        <div className="bn-wa-compose"><VoiceBar seconds={voix.seconds} onCancel={() => void voix.cancel()} onSend={() => void envoyerVoix()} /></div>
      ) : (
        <div className="bn-wa-composewrap">
          {emojis ? <EmojiPanel onPick={insererEmoji} /> : null}
          <form className="bn-wa-compose" onSubmit={(e) => { e.preventDefault(); void send() }}>
            <div className="bn-wa-compose__field">
              <button type="button" className={'bn-wa-icon' + (emojis ? ' is-active' : '')} aria-label="Émojis" aria-expanded={emojis} title="Émojis" onClick={() => setEmojis((v) => !v)}><Smile size={22} /></button>
              <textarea ref={area} rows={1} value={text} placeholder="Écrire un message" aria-label="Écrire un message"
                onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) onTyping?.() }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} />
              {onAttach ? (
                <span className="bn-wa-attachwrap">
                  <button type="button" className="bn-wa-icon" aria-label="Joindre un fichier" title="Joindre un fichier" aria-expanded={pieces} onClick={() => setPieces((v) => !v)}><Paperclip size={20} /></button>
                  {pieces ? <AttachMenu onPick={choisirFichier} onClose={() => setPieces(false)} /> : null}
                  <input ref={file} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { stick.current = true; void onAttach(f) } }} />
                </span>
              ) : null}
            </div>
            {onVoice && !text.trim() ? <MicButton onClick={() => void enregistrer()} disabled={sending} />
              : <button type="submit" className="bn-wa-send" aria-label="Envoyer" title="Envoyer" disabled={sending || !text.trim()}><SendHorizontal size={20} /></button>}
          </form>
        </div>
      )) : null)}
    </div>
  )
}


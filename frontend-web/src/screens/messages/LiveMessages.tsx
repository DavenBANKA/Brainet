/** Messages réels : conversations, discussion, nouveau message, pièces jointes (API /api/messages). */
import { ArrowLeft, Paperclip, Plus, Send, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import {
  fetchConversations, fetchMessages, mediaUrl, myId, openConversation, relativeTime, searchUsers, sendMessage, toPerson,
  uploadFile, type ApiConversation, type ApiMessage,
} from '../../lib/brainet'
import { toast } from '../../lib/store'
import { Btn, HeaderButton, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { IconButton } from '../../ui/IconButton'

type View = 'list' | 'new' | 'chat'

const rowStyle: React.CSSProperties = { display: 'flex', gap: 12, alignItems: 'center', width: '100%', padding: '12px 8px', background: 'none', border: 0, borderRadius: 8, color: 'inherit', textAlign: 'left', cursor: 'pointer', font: 'inherit' }

function State({ title, text, retry }: { title: string; text?: string; retry?: () => void }) {
  return (
    <section className={'bn-pro-state ' + (retry ? 'is-erreur' : 'is-vide')} role={retry ? 'alert' : 'status'}>
      <p className="bn-pro-state__title">{title}</p>
      {text ? <p className="bn-pro-state__text">{text}</p> : null}
      {retry ? <Btn width={132} onClick={retry}>Réessayer</Btn> : null}
    </section>
  )
}

function ConversationList() {
  const navigate = useNavigate()
  const list = useApi('conversations', fetchConversations, 10_000)
  useEffect(() => {
    const t = window.setInterval(list.refresh, 15_000)
    return () => window.clearInterval(t)
  }, [list.refresh])
  if (list.loading) return <State title="Chargement des conversations…" />
  if (list.error) return <State title="Les conversations n’ont pas pu être chargées" text="Vérifiez votre connexion." retry={list.refresh} />
  const items = list.data || []
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <Btn primary width={180} to="/messages/nouveau">Nouveau message</Btn>
        <Btn width={170} to="/messages/groupes">Groupes privés</Btn>
        <Btn width={160} to="/messages/communautes">Communautés</Btn>
      </div>
      {!items.length ? <State title="Aucune conversation" text="Écrivez à un membre depuis son profil ou avec « Nouveau message »." /> : (
        <div role="list">
          {items.map((c) => <ConversationRow key={c.id} c={c} onOpen={() => navigate(`/messages/conversations/${c.id}`)} />)}
        </div>
      )}
    </>
  )
}

function ConversationRow({ c, onOpen }: { c: ApiConversation; onOpen: () => void }) {
  const person = toPerson(c.otherParticipant, c.otherParticipant?.id)
  const last = c.lastMessage
  const preview = last ? (last.media_type && last.media_type !== 'text' ? (last.content || 'Pièce jointe') : last.content || '') : 'Nouvelle conversation'
  const unread = Number(c.unread_count ?? c.unreadCount ?? 0)
  return (
    <button type="button" role="listitem" style={rowStyle} onClick={onOpen} className="bn-msg-row">
      <Avatar person={person} size={48} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: unread ? 700 : 600 }}>{person.name}</span>
        <span style={{ display: 'block', color: 'var(--texte-secondaire)', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {last?.sender_id === myId() ? 'Vous : ' : ''}{preview}
        </span>
      </span>
      <span style={{ color: 'var(--texte-discret)', fontSize: 12 }}>{last?.created_at || c.last_message_at ? relativeTime((last?.created_at || c.last_message_at)!) : ''}</span>
      {unread ? <span className="bn-pro-notif__dot" aria-label={`${unread} non lu(s)`} /> : null}
    </button>
  )
}

function NewMessage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => {
    const t = window.setTimeout(() => setTerm(q.trim()), 300)
    return () => window.clearTimeout(t)
  }, [q])
  const people = useApi(term.length >= 2 ? `msg-search:${term}` : null, () => searchUsers(term))
  const start = async (id: string) => {
    try { const { conversationId } = await openConversation(id); navigate(`/messages/conversations/${conversationId}`, { replace: true }) }
    catch (e) { toast(e instanceof Error ? e.message : 'Conversation impossible') }
  }
  return (
    <>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">À :</span>
        <input className="bn-pro-field__input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom d’un membre" />
      </label>
      {term.length < 2 ? <p className="bn-pro-note">Saisissez au moins 2 lettres.</p> : people.loading ? <p className="bn-pro-note">Recherche…</p> : !people.data?.length ? <p className="bn-pro-note">Aucun membre trouvé.</p> : (
        people.data.filter((p) => p.id !== myId()).map((p) => (
          <button key={p.id} type="button" style={rowStyle} onClick={() => void start(p.id)}>
            <Avatar person={p} size={40} />
            <span><span style={{ display: 'block', fontWeight: 600 }}>{p.name}</span><span style={{ color: 'var(--texte-secondaire)', fontSize: 13 }}>@{p.handle}</span></span>
          </button>
        ))
      )}
    </>
  )
}

function Bubble({ m, mine }: { m: ApiMessage; mine: boolean }) {
  const url = mediaUrl(m.media_url)
  const kind = (m.media_type || 'text').toLowerCase()
  return (
    <div style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', margin: '6px 0' }}>
      <div style={{ maxWidth: '72%', padding: '8px 12px', borderRadius: 16, background: mine ? 'var(--action-fond)' : 'var(--etat-selection)', color: mine ? 'var(--action-texte)' : 'var(--texte-principal)' }}>
        {url && kind.includes('image') ? <img src={url} alt="" style={{ maxWidth: '100%', borderRadius: 10, display: 'block', marginBottom: m.content ? 6 : 0 }} /> : null}
        {url && kind.includes('video') ? <video src={url} controls style={{ maxWidth: '100%', borderRadius: 10, display: 'block' }} /> : null}
        {url && kind.includes('audio') ? <audio src={url} controls style={{ maxWidth: 240 }} /> : null}
        {url && !/(image|video|audio)/.test(kind) ? <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>📎 Pièce jointe</a> : null}
        {m.content ? <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.content}</p> : null}
        <p style={{ margin: '2px 0 0', fontSize: 11, opacity: 0.7, textAlign: 'right' }}>{relativeTime(m.created_at)}</p>
      </div>
    </div>
  )
}

function Chat({ id }: { id: string }) {
  const navigate = useNavigate()
  const convs = useApi('conversations', fetchConversations, 30_000)
  const msgs = useApi(`messages:${id}`, () => fetchMessages(id), 3_000)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const conv = convs.data?.find((c) => c.id === id)
  const person = conv ? toPerson(conv.otherParticipant, conv.otherParticipant?.id) : null
  useEffect(() => {
    const t = window.setInterval(msgs.refresh, 5_000)
    return () => window.clearInterval(t)
  }, [msgs.refresh])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs.data?.length])
  const send = async (media?: { url: string; type: string }) => {
    const content = text.trim()
    if (!content && !media) return
    setSending(true)
    try {
      const m = await sendMessage(id, content, media)
      setText('')
      msgs.setData((l) => [...(l || []), m])
    } catch (e) { toast(e instanceof Error ? e.message : 'Message non envoyé') }
    finally { setSending(false) }
  }
  const attach = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*,video/*,audio/*,.pdf,.doc,.docx'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      try {
        toast('Envoi de la pièce jointe…')
        const r = await uploadFile(f, f.type.startsWith('audio') ? 'audio' : 'media')
        await send({ url: r.url, type: f.type.startsWith('image') ? 'image' : f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'file' })
      } catch (e) { toast(e instanceof Error ? e.message : 'Envoi impossible') }
    }
    input.click()
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 220px)' }}>
      {person ? (
        <button type="button" style={{ ...rowStyle, borderBottom: '1px solid var(--etat-selection)', borderRadius: 0 }} onClick={() => navigate(`/u/${person.handle}`)}>
          <Avatar person={person} size={40} /><span style={{ fontWeight: 600 }}>{person.name}</span>
        </button>
      ) : null}
      <div style={{ flex: 1, padding: '12px 0' }} aria-live="polite">
        {msgs.loading ? <State title="Chargement des messages…" /> : msgs.error ? <State title="Les messages n’ont pas pu être chargés" retry={msgs.refresh} /> : !msgs.data?.length ? (
          <p className="bn-pro-note">Aucun message pour l’instant. Dites bonjour 👋</p>
        ) : msgs.data.map((m) => <Bubble key={m.id} m={m} mine={m.sender_id === myId()} />)}
        <div ref={end} />
      </div>
      {conv?.blockedByMe ? <p className="bn-pro-note">Vous avez bloqué cette conversation.</p> : (
        <form onSubmit={(e) => { e.preventDefault(); void send() }} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', position: 'sticky', bottom: 0, padding: '8px 0', background: 'var(--surface-fond)' }}>
          <IconButton icon={Paperclip} label="Joindre un fichier" onClick={attach} />
          <textarea className="bn-pro-field__input" rows={1} value={text} placeholder="Votre message…" style={{ flex: 1, resize: 'none', minHeight: 44 }}
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} />
          <IconButton icon={Send} label="Envoyer" disabled={sending || !text.trim()} onClick={() => void send()} />
        </form>
      )}
    </div>
  )
}

export function LiveMessages({ view }: { view: View }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const header =
    view === 'chat' ? (<><IconButton icon={ArrowLeft} label="Retour aux conversations" onClick={() => navigate('/messages')} /><Title>Discussion</Title></>)
      : view === 'new' ? (<><IconButton icon={ArrowLeft} label="Retour" onClick={() => navigate('/messages')} /><Title>Nouveau message</Title></>)
        : (<><Title>Messages</Title><HeaderButton icon={Users} label="Groupes privés" onClick={() => navigate('/messages/groupes')} /><HeaderButton icon={Plus} label="Nouveau message" onClick={() => navigate('/messages/nouveau')} /></>)
  return (
    <AppLayout section="messages" variant="surface">
      <Workspace header={header} aside={{ title: 'Messages', text: 'Vos conversations privées. Les comptes bloqués ne peuvent plus vous écrire.' }}>
        {view === 'chat' && id ? <Chat key={id} id={id} /> : view === 'new' ? <NewMessage /> : <ConversationList />}
        {view === 'list' ? <p className="bn-pro-note"><Link to="/settings/bloques">Comptes bloqués</Link></p> : null}
      </Workspace>
    </AppLayout>
  )
}

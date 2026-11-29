import { useCalls } from '../../features/calls/CallProvider'
/** Messages réels façon WhatsApp : liste + discussion (API /api/messages), nouveau message, pièces jointes. */
import { Ban, Phone, UserRound, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import {
  fetchConversations, fetchMessages, isMe, mediaUrl, openConversation, searchUsers, sendMessage, toPerson, unblockUser, uploadFile,
} from '../../lib/yann'
import { toast } from '../../lib/store'
import { ChatPane, Messenger, PaneScroll, type ChatMessage } from '../../features/messages/Messenger'
import { Avatar } from '../../ui/Avatar'
import { VerifiedMark } from '../../ui/VerifiedMark'

type View = 'list' | 'new' | 'chat'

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
    <PaneScroll title="Nouvelle discussion" back="/messages">
      <label className="bn-wa-search" style={{ margin: 0 }}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un membre par nom ou @pseudo" aria-label="Rechercher un membre" />
      </label>
      {term.length < 2 ? <p className="bn-wa-note" style={{ margin: 0 }}>Saisissez au moins 2 lettres.</p> : people.loading ? <p className="bn-wa-note" style={{ margin: 0 }}>Recherche…</p> : !people.data?.length ? <p className="bn-wa-note" style={{ margin: 0 }}>Aucun membre trouvé.</p> : (
        people.data.filter((p) => !isMe(p.id)).map((p) => (
          <button key={p.id} type="button" className="bn-wa-row" style={{ border: 0, background: 'none', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer', borderRadius: 10 }} onClick={() => void start(p.id)}>
            <Avatar person={p} size={44} />
            <span className="bn-wa-row__body" style={{ borderBottom: 0 }}>
              <span className="bn-wa-row__title">{p.name}<VerifiedMark show={p.verified} /></span>
              <span className="bn-wa-row__preview">@{p.handle}</span>
            </span>
          </button>
        ))
      )}
    </PaneScroll>
  )
}

function Chat({ id }: { id: string }) {
  const navigate = useNavigate()
  const convs = useApi('conversations', fetchConversations, 30_000)
  const msgs = useApi(`messages:${id}`, () => fetchMessages(id), 3_000)
  const refresh = msgs.refresh
  useEffect(() => {
    // Temps réel par le flux SSE ; relecture lente de secours si le flux est coupé.
    const t = window.setInterval(refresh, 30_000)
    return () => window.clearInterval(t)
  }, [refresh])
  const conv = convs.data?.find((c) => c.id === id)
  const person = conv ? toPerson(conv.otherParticipant, conv.otherParticipant?.id) : toPerson({ name: '…' }, id)
  // Lien du profil : pseudo réel, sinon identifiant (le profil sait le résoudre) — jamais un pseudo deviné du nom.
  const other = conv?.otherParticipant as { username?: string | null; settings?: { username?: string } ; id?: string } | undefined
  const calls = useCalls()
  const profileHref = other ? `/u/${encodeURIComponent(other.username || other.settings?.username || String(other.id || ''))}` : ''
  const list: ChatMessage[] = (msgs.data || []).map((m) => ({
    id: m.id, mine: isMe(m.sender_id), text: m.content, time: m.created_at, read: Boolean(m.is_read),
    mediaUrl: m.media_url && m.media_type !== 'moment_reply' ? mediaUrl(m.media_url) : null, mediaType: m.media_url ? m.media_type : null,
    moment: m.media_type === 'moment_reply' ? momentRef(m.media_url) : null,
  }))
  const send = async (text: string, media?: { url: string; type: string }) => {
    try {
      const m = await sendMessage(id, text, media)
      msgs.setData((l) => [...(l || []), m])
      convs.refresh()
    } catch (e) { toast(e instanceof Error ? e.message : 'Message non envoyé'); throw e }
  }
  const attach = async (f: File) => {
    try {
      toast('Envoi de la pièce jointe…')
      const r = await uploadFile(f, f.type.startsWith('audio') ? 'audio' : 'media')
      await send('', { url: r.url, type: f.type.startsWith('image') ? 'image' : f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'file' })
    } catch (e) { toast(e instanceof Error ? e.message : 'Envoi impossible') }
  }
  return (
    <ChatPane
      back="/messages"
      person={person}
      title={person.name}
      subtitle={person.handle ? `@${person.handle}` : undefined}
      onTitle={profileHref ? () => navigate(profileHref) : undefined}
      actions={<>
        <button type="button" className="bn-wa-icon" aria-label="Appel audio" title="Appel audio" disabled={calls.busy} onClick={() => calls.start({ conversationId: id, kind: 'audio', title: person.name, avatar: (conv?.otherParticipant as { avatar_url?: string | null } | undefined)?.avatar_url })}><Phone size={20} /></button>
        <button type="button" className="bn-wa-icon" aria-label="Appel vidéo" title="Appel vidéo" disabled={calls.busy} onClick={() => calls.start({ conversationId: id, kind: 'video', title: person.name, avatar: (conv?.otherParticipant as { avatar_url?: string | null } | undefined)?.avatar_url })}><Video size={20} /></button>
        {profileHref ? <button type="button" className="bn-wa-icon" aria-label="Voir le profil" title="Voir le profil" onClick={() => navigate(profileHref)}><UserRound size={20} /></button> : null}
      </>}
      messages={list}
      loading={msgs.loading}
      error={Boolean(msgs.error)}
      onRetry={msgs.refresh}
      onSend={(t) => send(t)}
      onAttach={attach}
      footer={conv?.blockedByMe ? (
        <div className="bn-wa-footer">
          <Ban size={18} aria-hidden="true" /> Vous avez bloqué ce compte.
          <button type="button" className="bn-wa-link" onClick={async () => { try { await unblockUser(person.id); toast('Compte débloqué'); convs.refresh() } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') } }}>Débloquer</button>
        </div>
      ) : undefined}
    />
  )
}


function momentRef(raw?: string | null) {
  try {
    const r = JSON.parse(raw || '{}') as { thumb?: string | null; text?: string }
    return { thumb: r.thumb ? mediaUrl(r.thumb) : null, text: r.text }
  } catch { return { thumb: null } }
}

export function LiveMessages({ view }: { view: View }) {
  const { id } = useParams()
  return (
    <Messenger tab="messages" activeId={view === 'chat' ? id : undefined}>
      {view === 'chat' && id ? <Chat key={id} id={id} /> : view === 'new' ? <NewMessage /> : undefined}
    </Messenger>
  )
}

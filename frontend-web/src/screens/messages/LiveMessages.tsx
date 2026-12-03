import { useCalls } from '../../features/calls/CallProvider'
/** Messages réels façon WhatsApp : liste + discussion (API /api/messages), nouveau message, pièces jointes. */
import { Ban, Phone, Video } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import {
  fetchConversations, fetchMessages, isMe, mediaUrl, myId, openConversation, searchUsers, sendMessage, toPerson, unblockUser, uploadFileProgress,
} from '../../lib/yann'
import { api } from '../../lib/api'
import { askConfirm } from '../../lib/confirm'
import { onRealtime } from '../../lib/realtime'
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
  // Présence de l'interlocuteur : ✓✓ gris dès qu'il a été en ligne depuis l'envoi.
  const otherId = String(conv?.otherParticipant?.id || '')
  const [vu, setVu] = useState<{ online: boolean; lastSeen: number | null }>({ online: false, lastSeen: null })
  useEffect(() => {
    if (!otherId) return
    let actif = true
    const lire = () => api<Record<string, { online: boolean; lastSeen: number | null }>>(`/realtime/presence?ids=${encodeURIComponent(otherId)}`).then((r) => { if (actif && r[otherId]) setVu(r[otherId]) }).catch(() => undefined)
    lire()
    const t = window.setInterval(lire, 20_000)
    return () => { actif = false; window.clearInterval(t) }
  }, [otherId])
  // Accusés « vu » et suppressions en direct.
  // « Est en train d’écrire… » (comme WhatsApp) : reçu en direct, effacé après 6 s.
  const [ecrit, setEcrit] = useState(false)
  const finEcrit = useRef<number | undefined>(undefined)
  const dernierSignal = useRef(0)
  const signalerSaisie = () => {
    const t = Date.now()
    if (t - dernierSignal.current < 3000) return
    dernierSignal.current = t
    void api(`/messages/conversations/${encodeURIComponent(id)}/typing`, { method: 'POST', body: JSON.stringify({ active: true }) }).catch(() => undefined)
  }
  useEffect(() => onRealtime((e) => {
    const d = e.data as { conversationId?: string; active?: boolean }
    if (d.conversationId !== id) return
    if (e.type === 'message:typing') {
      window.clearTimeout(finEcrit.current)
      setEcrit(d.active !== false)
      if (d.active !== false) finEcrit.current = window.setTimeout(() => setEcrit(false), 6000)
      return
    }
    if (e.type === 'message:new') setEcrit(false)
    if (e.type === 'message:read' || e.type === 'message:deleted') refresh()
  }), [id, refresh])
  const [attente, setAttente] = useState<ChatMessage[]>([])
  const list: ChatMessage[] = [...(msgs.data || []).map((m) => ({
    id: m.id, mine: isMe(m.sender_id), text: m.content, time: m.created_at, read: Boolean(m.is_read ?? (m as { read?: boolean }).read),
    delivered: vu.online || (vu.lastSeen != null && vu.lastSeen >= Date.parse(m.created_at)),
    mediaUrl: m.media_url && m.media_type !== 'moment_reply' ? mediaUrl(m.media_url) : null, mediaType: m.media_url ? m.media_type : null,
    moment: m.media_type === 'moment_reply' ? momentRef(m.media_url) : null,
  })), ...attente]
  // Envoi visible tout de suite (horloge), remplacé par le vrai message à la réponse.
  const send = async (text: string, media?: { url: string; type: string }, local?: ChatMessage) => {
    const provisoire: ChatMessage = local ?? { id: `local-${Date.now()}`, mine: true, text, time: new Date().toISOString(), pending: true }
    if (!local) setAttente((l) => [...l, provisoire])
    try {
      const m = await sendMessage(id, text, media)
      msgs.setData((l) => [...(l || []), m])
      setAttente((l) => l.filter((x) => x.id !== provisoire.id))
      convs.refresh()
    } catch (e) {
      setAttente((l) => l.map((x) => (x.id === provisoire.id ? { ...x, pending: false, failed: true } : x)))
      toast(e instanceof Error ? e.message : 'Message non envoyé')
      throw e
    }
  }
  const attach = async (f: File) => {
    const type = f.type.startsWith('image') ? 'image' : f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'file'
    // Aperçu local dans la discussion pendant le transfert, avec le pourcentage envoyé.
    const local: ChatMessage = { id: `local-${Date.now()}`, mine: true, text: '', time: new Date().toISOString(), pending: true, progress: 0, mediaUrl: URL.createObjectURL(f), mediaType: type }
    setAttente((l) => [...l, local])
    try {
      const r = await uploadFileProgress(f, type === 'audio' ? 'audio' : 'media', (p) => setAttente((l) => l.map((x) => (x.id === local.id ? { ...x, progress: p } : x))))
      await send('', { url: r.url, type }, local)
    } catch (e) {
      setAttente((l) => l.map((x) => (x.id === local.id ? { ...x, pending: false, failed: true } : x)))
      toast(e instanceof Error ? e.message : 'Envoi impossible')
    }
  }
  // Message vocal : envoyé comme un fichier audio.
  const voix = async (b: Blob) => {
    const ext = b.type.includes('mp4') ? 'm4a' : b.type.includes('ogg') ? 'ogg' : 'webm'
    await attach(new File([b], `vocal-${Date.now()}.${ext}`, { type: b.type || 'audio/webm' }))
  }
  const bloquee = Boolean(conv?.blockedByMe)
  const basculerBlocage = async () => {
    try {
      await api(`/messages/conversations/${encodeURIComponent(id)}/${bloquee ? 'unblock' : 'block'}`, { method: 'POST', body: JSON.stringify({ userId: myId(), userType: 'student' }) })
      toast(bloquee ? 'Contact débloqué' : 'Contact bloqué')
      convs.refresh()
    } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') }
  }
  const supprimerConversation = async () => {
    if (!(await askConfirm({ title: 'Supprimer cette conversation ?', text: 'Les messages disparaîtront de votre côté. Vous pourrez toujours réécrire à cette personne.', confirm: 'Supprimer', danger: true }))) return
    try {
      await api(`/messages/conversations/${encodeURIComponent(id)}?userId=${encodeURIComponent(myId())}&userType=student`, { method: 'DELETE' })
      toast('Conversation supprimée')
      convs.refresh()
      navigate('/messages', { replace: true })
    } catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
  }
  const supprimer = async (mid: string) => {
    try {
      await api(`/messages/message/${encodeURIComponent(mid)}?userId=${encodeURIComponent(myId())}`, { method: 'DELETE' })
      msgs.setData((l) => (l || []).filter((m) => m.id !== mid))
    } catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
  }
  return (
    <ChatPane
      back="/messages"
      person={person}
      title={person.name}
      subtitle={vu.online ? 'En ligne' : person.handle ? `@${person.handle}` : undefined}
      typing={ecrit}
      onTyping={signalerSaisie}
      onTitle={profileHref ? () => navigate(profileHref) : undefined}
      actions={<>
        <button type="button" className="bn-wa-icon" aria-label="Appel audio" title="Appel audio" disabled={calls.busy} onClick={() => calls.start({ conversationId: id, kind: 'audio', title: person.name, avatar: (conv?.otherParticipant as { avatar_url?: string | null } | undefined)?.avatar_url })}><Phone size={20} /></button>
        <button type="button" className="bn-wa-icon" aria-label="Appel vidéo" title="Appel vidéo" disabled={calls.busy} onClick={() => calls.start({ conversationId: id, kind: 'video', title: person.name, avatar: (conv?.otherParticipant as { avatar_url?: string | null } | undefined)?.avatar_url })}><Video size={20} /></button>
      </>}
      messages={list}
      loading={msgs.loading}
      error={Boolean(msgs.error)}
      onRetry={msgs.refresh}
      onSend={(t) => send(t)}
      onAttach={attach}
      onVoice={voix}
      onDeleteMessage={supprimer}
      menuItems={[
        ...(profileHref ? [{ label: 'Voir le profil', onClick: () => navigate(profileHref) }] : []),
        { label: bloquee ? 'Débloquer ce contact' : 'Bloquer ce contact', onClick: () => void basculerBlocage() },
        { label: 'Supprimer la conversation', danger: true, onClick: () => void supprimerConversation() },
      ]}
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

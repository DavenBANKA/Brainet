import { appUrl, copyText, toast, useFlag, useList } from '../../lib/store'
import { currentUser } from '../../data/people'
import type { Comment } from '../../data/feed'
import { Link as LinkIcon, Repeat2, Share } from 'lucide-react'
import { useState } from 'react'
import { feedPosts, sheetComments, shareRecipients, threadParent, threadReplies } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'
import { BottomSheet } from '../../ui/BottomSheet'
import { Icon } from '../../ui/Icon'
import { CommentComposer, CommentItem } from '../comments/Comments'
import { useFeedState } from './feedState'
import { useApi } from '../../lib/useApi'
import { isMe, addComment, deleteComment, fetchComments, fetchConversations, openConversation, repostPost, searchUsers, sendMessage, toPerson, type FeedPost } from '../../lib/brainet'
import type { Person } from '../../data/people'
import { useEffect } from 'react'

/** W-018 Commentaires · W-019 Réponses (thread ouvert). */
/** Commentaires réels d'une publication (API). */
function LiveCommentsSheet({ postId, onClose, onCount }: { postId: string; onClose: () => void; onCount?: (n: number) => void }) {
  const [expanded, setExpanded] = useState(false)
  const { data, error, loading, refresh, setData } = useApi(`comments:${postId}`, () => fetchComments(postId), 10_000)
  const [sendError, setSendError] = useState('')
  const list = data || []
  const send = async (text: string) => {
    setSendError('')
    try {
      const c = await addComment(postId, text)
      setData((prev) => [...(prev || []), c])
      onCount?.(list.length + 1)
      toast('Commentaire publié')
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'Le commentaire n’a pas été envoyé.')
      throw e
    }
  }
  const remove = async (id: string) => {
    try { await deleteComment(postId, id); setData((prev) => (prev || []).filter((c) => c.id !== id)); onCount?.(list.length - 1) }
    catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
  }
  return (
    <BottomSheet title={`Commentaires · ${list.length}`} height={635} expanded={expanded} onToggleExpand={() => setExpanded((e) => !e)} onClose={onClose}
      footer={<CommentComposer onSend={send} error={Boolean(sendError)} hint={sendError ? `⚠ ${sendError}` : undefined} />}>
      {loading ? (
        <div className="bn-sheet-state" role="status"><p className="bn-sheet-state__title">◌ Chargement des commentaires</p><p className="bn-sheet-state__text">La liste sera disponible dans un instant.</p></div>
      ) : error ? (
        <div className="bn-sheet-state" role="alert"><p className="bn-sheet-state__lead is-error">⚠ Impossible de charger les commentaires.</p><button type="button" className="bn-sheet-state__retry" onClick={refresh}>Réessayer</button></div>
      ) : !list.length ? (
        <div className="bn-sheet-state" role="status"><p className="bn-sheet-state__title">Aucun commentaire pour le moment</p><p className="bn-sheet-state__text">Soyez la première personne à réagir.</p></div>
      ) : (
        list.map((c) => <CommentItem key={c.id} comment={c} onDelete={isMe(c.author.id) ? () => void remove(c.id) : undefined} />)
      )}
    </BottomSheet>
  )
}

export function CommentsSheet({ onClose, thread = false, postId, onCount }: { onClose: () => void; thread?: boolean; postId?: string; onCount?: (n: number) => void }) {
  if (postId) return <LiveCommentsSheet postId={postId} onClose={onClose} onCount={onCount} />
  return <DemoCommentsSheet onClose={onClose} thread={thread} />
}

function DemoCommentsSheet({ onClose, thread = false }: { onClose: () => void; thread?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [repliesOpen, setRepliesOpen] = useState(true)
  const st = useFeedState()
  const failed = !thread && st === 'echec'
  const loading = !thread && st === 'chargement'
  const mine = useList<Comment>(thread ? 'reponses:c2' : `commentaires:${feedPosts[0].id}`)
  const send = (text: string) => {
    mine.add({ id: `moi-${Date.now()}`, author: currentUser, text, meta: 'À l’instant    J’aime 0    Répondre', reply: thread || undefined })
    toast(thread ? 'Réponse publiée' : 'Commentaire publié')
  }
  const own = mine.items.map((c) => <CommentItem key={c.id} comment={c} onDelete={() => mine.remove((x) => x.id === c.id)} />)
  return (
    <BottomSheet
      title={!thread && st === 'aucun-commentaire' ? 'Commentaires · 0' : `Commentaires · ${18 + (thread ? 0 : mine.items.length)}`}
      height={635}
      expanded={expanded}
      onToggleExpand={() => setExpanded((e) => !e)}
      onClose={onClose}
      footer={
        <CommentComposer
          key={st}
          onSend={send}
          draft={failed ? 'Cette lumière me rappelle mon voyage à Cape Coast.' : undefined}
          error={failed}
          loading={loading}
          hint={failed ? '⚠ Échec de l’envoi. Votre brouillon est conservé.' : loading ? 'L’envoi sera disponible après le chargement.' : undefined}
        />
      }
    >
      {thread && st ? (
        <>
          <CommentItem comment={threadParent} />
          <p className="bn-thread-toggle bn-thread-toggle--state">
            {st === 'chargement' ? 'Réponses' : st === 'aucune-reponse' ? 'Voir les réponses (0)' : 'Réponses indisponibles'}
          </p>
          <div className="bn-sheet-state bn-sheet-state--thread" role={st === 'echec' ? 'alert' : 'status'}>
            {st === 'chargement' ? <p className="bn-sheet-state__line">◌ Chargement des réponses…</p> : null}
            {st === 'aucune-reponse' ? (
              <>
                <p className="bn-sheet-state__lead">Aucune réponse pour le moment.</p>
                <p className="bn-sheet-state__text">Répondez à Malik pour poursuivre la discussion.</p>
              </>
            ) : null}
            {st === 'echec' ? (
              <>
                <p className="bn-sheet-state__lead is-error">⚠ Impossible de charger les réponses.</p>
                <button type="button" className="bn-sheet-state__retry" onClick={() => window.location.reload()}>
                  Réessayer
                </button>
                <p className="bn-sheet-state__text">Le commentaire parent reste disponible.</p>
              </>
            ) : null}
          </div>
        </>
      ) : !thread && (st === 'aucun-commentaire' || loading) ? (
        <div className="bn-sheet-state" role="status">
          <p className="bn-sheet-state__title">{loading ? '◌ Chargement des commentaires' : 'Aucun commentaire pour le moment'}</p>
          <p className="bn-sheet-state__text">{loading ? 'La liste sera disponible dans un instant.' : 'Soyez la première personne à réagir.'}</p>
        </div>
      ) : thread ? (
        <>
          <CommentItem comment={threadParent} />
          <button type="button" className="bn-thread-toggle" aria-expanded={repliesOpen} onClick={() => setRepliesOpen((o) => !o)}>
            {repliesOpen ? 'Masquer les réponses' : `Afficher les réponses (${threadReplies.length})`}
          </button>
          {repliesOpen ? (
            <div className="bn-thread">
              {threadReplies.map((c) => (
                <CommentItem key={c.id} comment={c} />
              ))}
              {own}
            </div>
          ) : null}
        </>
      ) : (
        <>
          {sheetComments.map((c) => (
            <CommentItem key={c.id} comment={c} />
          ))}
          {own}
          {failed ? (
            <p className="bn-sheet-state__error" role="alert">
              ⚠ Le commentaire n’a pas été envoyé. Réessayez sans ressaisir votre message.
            </p>
          ) : null}
        </>
      )}
    </BottomSheet>
  )
}

/** W-020 — Partager une publication. */
/** Partage réel : envoi en message privé (un ou plusieurs membres), lien, partage système, republication. */
function LiveShareSheet({ post, onClose }: { post: FeedPost; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [note, setNote] = useState('')
  const [picked, setPicked] = useState<Person[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setTerm(query.trim()), 300); return () => window.clearTimeout(t) }, [query])
  const recent = useApi('conversations', fetchConversations, 30_000)
  const found = useApi(term.length >= 2 ? `share-people:${term}` : null, () => searchUsers(term))
  const candidates: Person[] = term.length >= 2
    ? (found.data || []).filter((p) => !isMe(p.id))
    : (recent.data || []).map((c) => toPerson(c.otherParticipant, c.otherParticipant?.id)).filter((p) => p.id && !isMe(p.id)).slice(0, 8)
  const link = appUrl(`/publication/${post.id}`)
  const toggle = (p: Person) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p]))
  const send = async () => {
    setBusy(true)
    let ok = 0
    for (const p of picked) {
      try {
        const { conversationId } = await openConversation(p.id)
        await sendMessage(conversationId, `${note.trim() ? note.trim() + '\n' : ''}${link}`)
        ok++
      } catch { /* on continue avec les autres */ }
    }
    setBusy(false)
    if (ok === picked.length) { toast(ok > 1 ? `Envoyé à ${ok} personnes` : `Envoyé à ${picked[0].name}`); onClose() }
    else toast(`Envoyé à ${ok} sur ${picked.length}. Réessayez pour les autres.`)
  }
  return (
    <BottomSheet title="Partager" height={760} expanded={false} onClose={onClose}
      footer={
        <div className="bn-share__footer">
          <label className="bn-field">
            <span className="bn-field__label">Message facultatif</span>
            <input className="bn-field__input" placeholder="Ajouter un message…" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="bn-share__send">
            <p className="bn-share__status">{picked.length ? `${picked.length} destinataire(s)` : 'Sélectionnez une ou plusieurs personnes'}</p>
            <button type="button" className="bn-button-primary bn-share__button" disabled={!picked.length || busy} onClick={() => void send()}>{busy ? 'Envoi…' : 'Envoyer'}</button>
          </div>
        </div>
      }>
      <div className="bn-share__preview">
        {post.media && post.mediaKind !== 'video' ? <img src={post.media.src} alt="" width={72} height={54} style={{ objectFit: 'cover', borderRadius: 8 }} /> : null}
        <div className="bn-share__preview-id">
          <p className="bn-share__name">{post.author.name}</p>
          <p className="bn-share__excerpt">{(post.text || '').slice(0, 90) || 'Publication'}</p>
        </div>
      </div>
      <label className="bn-field">
        <span className="bn-field__label">Rechercher une personne</span>
        <input className="bn-field__input" placeholder="Nom ou @pseudo" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p className="bn-share__section">{term.length >= 2 ? 'Résultats' : 'Conversations récentes'}</p>
      {term.length >= 2 && found.loading ? <p className="bn-sheet-state__text">Recherche…</p> : null}
      {candidates.map((r) => {
        const on = picked.some((x) => x.id === r.id)
        return (
          <button key={r.id} type="button" role="checkbox" aria-checked={on} className={'bn-recipient' + (on ? ' is-selected' : '')} onClick={() => toggle(r)}>
            <Avatar person={r} size={38} />
            <span className="bn-recipient__id"><span className="bn-recipient__name">{r.name}</span><span className="bn-recipient__sub">@{r.handle}</span></span>
            <span className="bn-recipient__check" aria-hidden="true">{on ? '✓' : null}</span>
          </button>
        )
      })}
      {term.length >= 2 && !found.loading && !candidates.length ? <p className="bn-sheet-state__text">Aucun résultat pour « {term} ».</p> : null}
      <div className="bn-share__options">
        <button type="button" className="bn-share__option" onClick={() => void copyText(link)}><Icon icon={LinkIcon} />Copier le lien</button>
        <button type="button" className="bn-share__option" onClick={() => { if (navigator.share) void navigator.share({ title: 'Brainet', url: link }).catch(() => undefined); else void copyText(link) }}><Icon icon={Share} />Partager via…</button>
        {post.mine ? null : <button type="button" className="bn-share__option" onClick={() => { repostPost(post.id).then(() => { toast('Publication republiée'); onClose() }, (e) => toast(e?.message || 'Republication impossible')) }}><Icon icon={Repeat2} />Republier sur Brainet</button>}
      </div>
    </BottomSheet>
  )
}

export function ShareSheet({ onClose, post: livePost }: { onClose: () => void; post?: FeedPost }) {
  if (livePost) return <LiveShareSheet post={livePost} onClose={onClose} />
  return <DemoShareSheet onClose={onClose} />
}

function DemoShareSheet({ onClose }: { onClose: () => void }) {
  const post = feedPosts[0]
  const st = useFeedState()
  const none = st === 'aucun-resultat'
  const failed = st === 'echec'
  const [selected, setSelected] = useState<string[]>(failed ? ['lea', 'ghana'] : [])
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const [query, setQuery] = useState(none ? '@inconnu' : '')
  const [, , setReposted] = useFlag(`republie:${post.id}`)
  const link = appUrl(`/publication/${post.id}`)
  const q = query.trim().toLocaleLowerCase('fr')
  const matches = shareRecipients.filter((r) => !q || r.name.toLocaleLowerCase('fr').includes(q) || r.sub.toLocaleLowerCase('fr').includes(q))
  const noMatch = none || (q !== '' && matches.length === 0)
  const send = () => {
    toast(selected.length > 1 ? `Envoyé à ${selected.length} conversations` : 'Publication envoyée')
    onClose()
  }
  return (
    <BottomSheet
      title="Partager"
      height={901}
      expanded={false}
      onClose={onClose}
      footer={
        <div className={'bn-share__footer' + (failed ? ' is-failed' : '')}>
          <label className="bn-field">
            <span className="bn-field__label">Message facultatif</span>
            <input className="bn-field__input" placeholder="Ajouter un message…" defaultValue={failed ? 'Cette photo me fait penser à notre prochain voyage.' : undefined} />
          </label>
          <div className="bn-share__send">
            <p className={'bn-share__status' + (failed ? ' is-error' : '')}>
              {failed ? '⚠ Envoi échoué · Sélection et message conservés' : selected.length ? `${selected.length} conversation(s) sélectionnée(s)` : 'Sélectionnez une conversation'}
            </p>
            <button type="button" className="bn-button-primary bn-share__button" disabled={!selected.length} onClick={send}>
              {failed ? 'Réessayer' : 'Envoyer'}
            </button>
          </div>
        </div>
      }
    >
      <div className="bn-share__preview">
        <img src="/media/photos/cape-coast-thumb.webp" alt="" width={72} height={54} />
        <div className="bn-share__preview-id">
          <p className="bn-share__name">{post.author.name}</p>
          <p className="bn-share__excerpt">Il y a des endroits qui nous apprennent à ralentir.</p>
        </div>
      </div>
      <label className="bn-field">
        <span className="bn-field__label">Rechercher une personne ou un groupe</span>
        <input className="bn-field__input" placeholder="Rechercher un destinataire…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p className="bn-share__section">{noMatch || q ? 'Résultats' : 'Conversations récentes'}</p>
      {(noMatch ? [] : matches).map((r) => (
        <button
          key={r.id}
          type="button"
          role="checkbox"
          aria-checked={selected.includes(r.id)}
          className={'bn-recipient' + (selected.includes(r.id) ? ' is-selected' : '')}
          onClick={() => toggle(r.id)}
        >
          <Avatar person={r.avatar} size={38} />
          <span className="bn-recipient__id">
            <span className="bn-recipient__name">{r.name}</span>
            <span className="bn-recipient__sub">{r.sub}</span>
          </span>
          <span className="bn-recipient__check" aria-hidden="true">
            {selected.includes(r.id) ? '✓' : null}
          </span>
        </button>
      ))}
      <div className="bn-share__options">
        <button type="button" className="bn-share__option" onClick={() => void copyText(link)}>
          <Icon icon={LinkIcon} />
          Copier le lien
        </button>
        <button
          type="button"
          className="bn-share__option"
          onClick={() => {
            if (navigator.share) void navigator.share({ title: 'Brainet', url: link }).catch(() => undefined)
            else void copyText(link)
          }}
        >
          <Icon icon={Share} />
          Partager via…
        </button>
        <button
          type="button"
          className="bn-share__option"
          onClick={() => {
            setReposted(true)
            toast('Publication republiée')
            onClose()
          }}
        >
          <Icon icon={Repeat2} />
          Republier sur Brainet
        </button>
      </div>
      {noMatch ? (
        <div className="bn-sheet-state" role="status">
          <p className="bn-sheet-state__title">Aucun résultat pour « {query.trim()} »</p>
          <p className="bn-sheet-state__text">Vérifiez le pseudo ou recherchez un autre nom.</p>
        </div>
      ) : null}
      {failed ? (
        <>
          <p className="bn-sheet-state__text bn-share__note">Envoyé séparément à chaque conversation.</p>
          <p className="bn-sheet-state__error bn-share__note" role="alert">
            ⚠ Aucun partage confirmé. Réessayez avec les mêmes destinataires.
          </p>
        </>
      ) : null}
    </BottomSheet>
  )
}

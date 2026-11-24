/**
 * Groupes privés et communautés réels (API) : liste, découverte, création, fil de discussion,
 * informations, membres, ajout, lien d’invitation, départ, invitation par lien.
 */
import { ArrowLeft, Info, Link2, Plus, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useApi, invalidate } from '../../lib/useApi'
import { myId, relativeTime, searchUsers, toPerson, type ApiAuthor } from '../../lib/brainet'
import { copyText, toast } from '../../lib/store'
import { Btn, HeaderButton, SettingRow, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { IconButton } from '../../ui/IconButton'

export type GroupKind = 'groups' | 'communities'
export type GroupView = 'list' | 'discover' | 'create' | 'chat' | 'info' | 'leave' | 'invitation'

type ApiGroup = { id: string; name: string; description?: string | null; type?: string; member_count?: number; avatar_url?: string | null; join_policy?: string; archived_at?: string | null }
type Group = { id: string; name: string; description?: string | null; type: string; joinPolicy?: string; archived?: boolean; myRole?: string | null; myStatus?: string | null; membersCount?: number; pendingRequests?: number }
type GroupPost = { id: string; content: string; created_at: string; author_id: string; student_author?: ApiAuthor | null; org_author?: { name: string; logo_url?: string } | null }
type Member = { member: ApiAuthor & { firstName?: string; lastName?: string }; role: string; joinedAt?: string }

const base = (k: GroupKind) => (k === 'groups' ? '/messages/groupes' : '/messages/communautes')
const err = (e: unknown, f: string) => (e instanceof Error && e.message ? e.message : f)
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

function GroupRow({ g, onOpen, action }: { g: ApiGroup; onOpen: () => void; action?: React.ReactNode }) {
  const person = toPerson({ name: g.name, avatar_url: g.avatar_url || undefined } as ApiAuthor, g.id)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button type="button" style={rowStyle} onClick={onOpen}>
        <Avatar person={person} size={48} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 600 }}>{g.name}</span>
          <span style={{ display: 'block', color: 'var(--texte-secondaire)', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {g.member_count ?? 0} membre{(g.member_count ?? 0) > 1 ? 's' : ''}{g.description ? ` · ${g.description}` : ''}
          </span>
        </span>
      </button>
      {action}
    </div>
  )
}

const fetchMine = async () => {
  const rows = await api<{ status?: string; group?: ApiGroup }[]>(`/students/${encodeURIComponent(myId())}/groups`)
  return (rows || []).filter((r) => r.group?.id && (r.status || 'active') === 'active').map((r) => r.group as ApiGroup)
}

function List({ kind }: { kind: GroupKind }) {
  const navigate = useNavigate()
  const mine = useApi('groups:mine', fetchMine, 15_000)
  if (mine.loading) return <State title="Chargement…" />
  if (mine.error) return <State title="La liste n’a pas pu être chargée" text={err(mine.error, 'Vérifiez votre connexion.')} retry={mine.refresh} />
  const list = (mine.data || []).filter((g) => (kind === 'groups' ? g.type === 'closed' : g.type !== 'closed') && !g.archived_at)
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <Btn primary width={kind === 'groups' ? 200 : 230} to={`${base(kind)}/nouveau`}>{kind === 'groups' ? 'Nouveau groupe' : 'Créer une communauté'}</Btn>
        {kind === 'communities' ? <Btn width={200} to="/messages/communautes/decouvrir">Découvrir</Btn> : null}
      </div>
      {!list.length ? (
        <State title={kind === 'groups' ? 'Aucun groupe privé' : 'Vous n’avez rejoint aucune communauté'} text={kind === 'groups' ? 'Créez un groupe et ajoutez-y des membres.' : 'Découvrez les communautés publiques de Brainet.'} />
      ) : list.map((g) => <GroupRow key={g.id} g={g} onOpen={() => navigate(`${base(kind)}/${g.id}`)} />)}
    </>
  )
}

function Discover() {
  const navigate = useNavigate()
  const pub = useApi('groups:public', () => api<ApiGroup[]>('/students/groups/public'), 30_000)
  const mine = useApi('groups:mine', fetchMine, 15_000)
  const [busy, setBusy] = useState('')
  const [q, setQ] = useState('')
  const joined = new Set((mine.data || []).map((g) => g.id))
  const join = async (g: ApiGroup) => {
    setBusy(g.id)
    try {
      const r = await api<{ status: string }>(`/groups/${g.id}/join`, { method: 'POST', body: '{}' })
      invalidate('groups:')
      if (r.status === 'pending') toast('Demande envoyée aux responsables')
      else { toast(`Vous avez rejoint ${g.name}`); navigate(`/messages/communautes/${g.id}`) }
    } catch (e) { toast(err(e, 'Impossible de rejoindre')) } finally { setBusy('') }
  }
  if (pub.loading) return <State title="Chargement des communautés…" />
  if (pub.error) return <State title="Les communautés n’ont pas pu être chargées" retry={pub.refresh} />
  const needle = q.trim().toLowerCase()
  const list = (pub.data || []).filter((g) => !needle || g.name.toLowerCase().includes(needle) || (g.description || '').toLowerCase().includes(needle))
  return (
    <>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Rechercher une communauté</span>
        <input className="bn-pro-field__input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou sujet" />
      </label>
      {!list.length ? <State title="Aucune communauté publique" text={needle ? `Rien ne correspond à « ${q.trim()} ».` : 'Créez la première !'} /> : list.map((g) => (
        <GroupRow key={g.id} g={g} onOpen={() => navigate(`/messages/communautes/${g.id}`)} action={
          joined.has(g.id) ? <span className="bn-pro-note" style={{ whiteSpace: 'nowrap' }}>Membre</span> : <Btn primary width={110} disabled={busy === g.id} onClick={() => void join(g)}>Rejoindre</Btn>
        } />
      ))}
    </>
  )
}

function Create({ kind }: { kind: GroupKind }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (name.trim().length < 2) return toast('Le nom doit contenir au moins 2 caractères')
    setBusy(true)
    try {
      const g = await api<{ id: string }>(`/students/${encodeURIComponent(myId())}/${kind === 'groups' ? 'private-groups' : 'communities'}`, { method: 'POST', body: JSON.stringify({ name: name.trim(), description: description.trim() }) })
      invalidate('groups:')
      toast(kind === 'groups' ? 'Groupe créé' : 'Communauté créée')
      navigate(`${base(kind)}/${g.id}${kind === 'groups' ? '/infos' : ''}`, { replace: true })
    } catch (e) { toast(err(e, 'Création impossible')) } finally { setBusy(false) }
  }
  return (
    <>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Nom {kind === 'groups' ? 'du groupe' : 'de la communauté'}</span>
        <input className="bn-pro-field__input" value={name} maxLength={80} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Description (facultatif)</span>
        <textarea className="bn-pro-field__input is-tall" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <p className="bn-pro-note">{kind === 'groups' ? 'Un groupe privé n’est visible que par ses membres. Vous pourrez ajouter des membres juste après.' : 'Une communauté publique est visible par tous et peut être rejointe librement.'}</p>
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate(base(kind))}>Annuler</Btn>
        <Btn primary width={120} disabled={busy || name.trim().length < 2} onClick={() => void submit()}>Créer</Btn>
      </div>
    </>
  )
}

function useGroup(id: string) {
  return useApi(`groups:one:${id}`, () => api<Group>(`/groups/${encodeURIComponent(id)}`), 15_000)
}

function Chat({ id, kind }: { id: string; kind: GroupKind }) {
  const navigate = useNavigate()
  const g = useGroup(id)
  const isMember = Boolean(g.data?.myRole)
  const canRead = isMember || g.data?.type === 'public'
  const feed = useApi(canRead ? `groups:feed:${id}` : null, () => api<GroupPost[]>(`/students/${encodeURIComponent(myId())}/groups/${encodeURIComponent(id)}/feed`), 3_000)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!canRead) return
    const t = window.setInterval(feed.refresh, 6_000)
    return () => window.clearInterval(t)
  }, [canRead, feed.refresh])
  const posts = [...(feed.data || [])].reverse()
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [posts.length])
  const send = async () => {
    const content = text.trim()
    if (!content) return
    setSending(true)
    try {
      const p = await api<GroupPost>(`/students/${encodeURIComponent(myId())}/groups/${encodeURIComponent(id)}/feed`, { method: 'POST', body: JSON.stringify({ content }) })
      setText('')
      feed.setData((l) => [p, ...(l || [])])
    } catch (e) { toast(err(e, 'Message non envoyé')) } finally { setSending(false) }
  }
  const join = async () => {
    try {
      const r = await api<{ status: string }>(`/groups/${id}/join`, { method: 'POST', body: '{}' })
      invalidate('groups:')
      toast(r.status === 'pending' ? 'Demande envoyée aux responsables' : 'Bienvenue !')
      g.refresh()
    } catch (e) { toast(err(e, 'Impossible de rejoindre')) }
  }
  if (g.loading) return <State title="Chargement…" />
  if (g.error || !g.data) return <State title="Ce groupe est introuvable ou privé" text={err(g.error, '')} retry={g.refresh} />
  const me = myId()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 220px)' }}>
      <button type="button" style={{ ...rowStyle, borderBottom: '1px solid var(--etat-selection)', borderRadius: 0 }} onClick={() => navigate(`${base(kind)}/${id}/infos`)}>
        <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>{g.data.name}</span><span style={{ color: 'var(--texte-secondaire)', fontSize: 13 }}>{g.data.membersCount ?? 0} membre(s) · Informations</span></span>
      </button>
      <div style={{ flex: 1, padding: '12px 0' }} aria-live="polite">
        {!canRead ? <State title="Groupe privé" text="Seuls les membres peuvent voir les messages." />
          : feed.loading ? <State title="Chargement des messages…" />
            : feed.error ? <State title="Les messages n’ont pas pu être chargés" retry={feed.refresh} />
              : !posts.length ? <p className="bn-pro-note">Aucun message pour l’instant. Lancez la discussion.</p>
                : posts.map((p) => {
                  const mine = String(p.author_id) === me || String(p.student_author?.id) === me
                  const author = p.student_author ? toPerson(p.student_author, p.author_id) : toPerson({ name: p.org_author?.name || 'Organisation', avatar_url: p.org_author?.logo_url } as ApiAuthor, p.author_id)
                  return (
                    <div key={p.id} style={{ display: 'flex', gap: 8, justifyContent: mine ? 'flex-end' : 'flex-start', margin: '6px 0' }}>
                      {mine ? null : <Avatar person={author} size={32} />}
                      <div style={{ maxWidth: '72%', padding: '8px 12px', borderRadius: 16, background: mine ? 'var(--action-fond)' : 'var(--etat-selection)', color: mine ? 'var(--action-texte)' : 'var(--texte-principal)' }}>
                        {mine ? null : <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600 }}>{author.name}</p>}
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.content}</p>
                        <p style={{ margin: '2px 0 0', fontSize: 11, opacity: 0.7, textAlign: 'right' }}>{relativeTime(p.created_at)}</p>
                      </div>
                    </div>
                  )
                })}
        <div ref={end} />
      </div>
      {g.data.archived ? <p className="bn-pro-note">Ce groupe est archivé : lecture seule.</p> : !isMember ? (
        <div className="bn-set-actions"><Btn primary width={200} onClick={() => void join()}>{g.data.myStatus === 'pending' ? 'Demande envoyée' : 'Rejoindre'}</Btn></div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void send() }} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', position: 'sticky', bottom: 0, padding: '8px 0', background: 'var(--surface-fond)' }}>
          <textarea className="bn-pro-field__input" rows={1} value={text} placeholder="Votre message…" style={{ flex: 1, resize: 'none', minHeight: 44 }}
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} />
          <IconButton icon={Send} label="Envoyer" disabled={sending || !text.trim()} onClick={() => void send()} />
        </form>
      )}
    </div>
  )
}

function AddMember({ id, onAdded }: { id: string; onAdded: () => void }) {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const t = window.setTimeout(() => setTerm(q.trim()), 300); return () => window.clearTimeout(t) }, [q])
  const people = useApi(term.length >= 2 ? `grp-add:${term}` : null, () => searchUsers(term))
  return (
    <>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Ajouter un membre</span>
        <input className="bn-pro-field__input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom d’un membre" />
      </label>
      {term.length >= 2 && people.data ? people.data.filter((p) => p.id !== myId()).slice(0, 6).map((p) => (
        <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
          <Avatar person={p} size={36} />
          <span style={{ flex: 1 }}>{p.name} <span style={{ color: 'var(--texte-secondaire)', fontSize: 13 }}>@{p.handle}</span></span>
          <Btn width={100} onClick={async () => {
            try { await api(`/groups/${id}/members`, { method: 'POST', body: JSON.stringify({ memberId: p.id }) }); toast(`${p.name} a été ajouté`); onAdded() }
            catch (e) { toast(err(e, 'Ajout impossible')) }
          }}>Ajouter</Btn>
        </div>
      )) : null}
    </>
  )
}

function InfoView({ id, kind }: { id: string; kind: GroupKind }) {
  const navigate = useNavigate()
  const g = useGroup(id)
  const members = useApi(g.data && (g.data.myRole || g.data.type === 'public') ? `groups:members:${id}` : null, () => api<Member[]>(`/groups/${id}/members`))
  const [tab, setTab] = useState(0)
  if (g.loading) return <State title="Chargement…" />
  if (g.error || !g.data) return <State title="Ce groupe est introuvable ou privé" retry={g.refresh} />
  const role = g.data.myRole
  const manager = role === 'owner' || role === 'moderator'
  const invite = async () => {
    try {
      const r = await api<{ link: { token: string } }>(`/groups/${id}/invite-link`, { method: 'POST', body: JSON.stringify({ expiresInDays: 7 }) })
      const url = `${window.location.origin}/invitation/${r.link.token}`
      await copyText(url)
      toast('Lien d’invitation copié (valable 7 jours)')
    } catch (e) { toast(err(e, 'Lien indisponible')) }
  }
  const roleLabel: Record<string, string> = { owner: 'Responsable', moderator: 'Modérateur', member: 'Membre' }
  return (
    <>
      <h2 className="bn-set-group__title">{g.data.name}</h2>
      {g.data.description ? <p className="bn-set-lead">{g.data.description}</p> : null}
      <p className="bn-pro-note">{g.data.type === 'closed' ? 'Groupe privé' : 'Communauté publique'} · {g.data.membersCount ?? 0} membre(s){role ? ` · Vous : ${roleLabel[role] || role}` : ''}</p>
      <Tabs items={manager ? ['Membres', 'Ajouter'] : ['Membres']} active={tab} onChange={setTab} />
      {tab === 1 && manager ? (
        <>
          <AddMember id={id} onAdded={() => { members.refresh(); g.refresh() }} />
          <SettingRow icon={Link2} label="Copier un lien d’invitation" sub="Toute personne ayant le lien peut rejoindre pendant 7 jours." onClick={() => void invite()} />
        </>
      ) : members.loading ? <p className="bn-pro-note">Chargement des membres…</p> : (
        <div className="bn-pro-members">
          {(members.data || []).map((m) => {
            const p = toPerson(m.member, m.member.id)
            const canRemove = manager && m.role !== 'owner' && p.id !== myId()
            return (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
                <button type="button" style={{ ...rowStyle, padding: 0 }} onClick={() => navigate(`/u/${p.handle}`)}>
                  <Avatar person={p} size={40} />
                  <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>{p.name}</span><span style={{ color: 'var(--texte-secondaire)', fontSize: 13 }}>{roleLabel[m.role] || m.role}</span></span>
                </button>
                {canRemove ? <Btn width={100} onClick={async () => {
                  try { await api(`/groups/${id}/members/${p.id}`, { method: 'DELETE' }); toast(`${p.name} a été retiré`); members.refresh() }
                  catch (e) { toast(err(e, 'Retrait impossible')) }
                }}>Retirer</Btn> : null}
              </div>
            )
          })}
        </div>
      )}
      <div style={{ marginTop: 24 }}>
        {role && role !== 'owner' ? <SettingRow label={kind === 'groups' ? 'Quitter le groupe' : 'Quitter la communauté'} danger to={`${base(kind)}/${id}/quitter`} /> : null}
        {role === 'owner' ? <SettingRow label="Supprimer définitivement" danger onClick={async () => {
          if (!window.confirm(`Supprimer « ${g.data!.name} » ? Cette action est irréversible.`)) return
          try { await api(`/groups/${id}`, { method: 'DELETE' }); invalidate('groups:'); toast('Supprimé'); navigate(base(kind), { replace: true }) }
          catch (e) { toast(err(e, 'Suppression impossible')) }
        }} /> : null}
      </div>
    </>
  )
}

function Leave({ id, kind }: { id: string; kind: GroupKind }) {
  const navigate = useNavigate()
  const g = useGroup(id)
  return (
    <section className="bn-vb is-confirm" role="alertdialog" aria-label="Quitter ?">
      <p className="bn-vb__title">Quitter {g.data?.name ? `« ${g.data.name} »` : kind === 'groups' ? 'ce groupe' : 'cette communauté'} ?</p>
      <p className="bn-vb__text">{kind === 'groups' ? 'Vous ne verrez plus les messages. Un responsable devra vous ajouter à nouveau.' : 'Vous pourrez rejoindre la communauté à nouveau plus tard.'}</p>
      <button type="button" className="bn-vb__opt" onClick={() => navigate(-1)}>Annuler</button>
      <button type="button" className="bn-vb__action" onClick={async () => {
        try { await api(`/groups/${id}/membership`, { method: 'DELETE' }); invalidate('groups:'); toast('Vous avez quitté'); navigate(base(kind), { replace: true }) }
        catch (e) { toast(err(e, 'Départ impossible')) }
      }}>Quitter</button>
    </section>
  )
}

function Invitation({ token }: { token: string }) {
  const navigate = useNavigate()
  const inv = useApi(`invite:${token}`, () => api<{ group: Group; membersCount: number }>(`/groups/invite/${encodeURIComponent(token)}`))
  if (inv.loading) return <State title="Chargement de l’invitation…" />
  if (inv.error || !inv.data) return <State title="Invitation indisponible" text={err(inv.error, 'Ce lien a expiré.')} />
  const g = inv.data.group
  return (
    <>
      <h2 className="bn-set-group__title">{g.name}</h2>
      {g.description ? <p className="bn-set-lead">{g.description}</p> : null}
      <p className="bn-pro-note">{inv.data.membersCount} membre(s)</p>
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate('/home')}>Plus tard</Btn>
        <Btn primary width={160} onClick={async () => {
          try { await api(`/groups/invite/${encodeURIComponent(token)}/join`, { method: 'POST', body: '{}' }); invalidate('groups:'); navigate(`${g.type === 'closed' ? '/messages/groupes' : '/messages/communautes'}/${g.id}`, { replace: true }) }
          catch (e) { toast(err(e, 'Impossible de rejoindre')) }
        }}>Rejoindre</Btn>
      </div>
    </>
  )
}

export function LiveGroups({ kind, view }: { kind: GroupKind; view: GroupView }) {
  const navigate = useNavigate()
  const { id = '', token = '' } = useParams()
  const label = kind === 'groups' ? 'Groupes privés' : 'Communautés'
  const back = (to: string) => <IconButton icon={ArrowLeft} label="Retour" onClick={() => navigate(to)} />
  const header =
    view === 'list' ? (<><Title>{label}</Title><HeaderButton icon={Plus} label={kind === 'groups' ? 'Nouveau groupe' : 'Créer une communauté'} onClick={() => navigate(`${base(kind)}/nouveau`)} /></>)
      : view === 'chat' ? (<>{back(base(kind))}<Title>{label}</Title><HeaderButton icon={Info} label="Informations" onClick={() => navigate(`${base(kind)}/${id}/infos`)} /></>)
        : view === 'info' ? (<>{back(`${base(kind)}/${id}`)}<Title>Informations</Title></>)
          : (<>{back(base(kind))}<Title>{view === 'create' ? (kind === 'groups' ? 'Nouveau groupe' : 'Nouvelle communauté') : view === 'discover' ? 'Découvrir' : view === 'invitation' ? 'Invitation' : 'Quitter'}</Title></>)
  const body =
    view === 'list' ? <List kind={kind} /> : view === 'discover' ? <Discover /> : view === 'create' ? <Create kind={kind} />
      : view === 'chat' ? <Chat key={id} id={id} kind={kind} /> : view === 'info' ? <InfoView key={id} id={id} kind={kind} />
        : view === 'invitation' ? <Invitation token={token} /> : <Leave id={id} kind={kind} />
  return (
    <AppLayout section="messages" variant="surface">
      <Workspace header={header} aside={{ title: label, text: kind === 'groups' ? 'Les groupes privés ne sont visibles que par leurs membres.' : 'Les communautés publiques sont ouvertes à tous les membres de Brainet.' }}>
        {body}
      </Workspace>
    </AppLayout>
  )
}

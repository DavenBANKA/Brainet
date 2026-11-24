/**
 * Groupes privés et communautés réels (API) : liste, découverte, création, fil de discussion,
 * informations, membres, ajout, lien d’invitation, départ, invitation par lien.
 */
import { Info, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useApi, invalidate } from '../../lib/useApi'
import { isMe, myId, searchUsers, toPerson, type ApiAuthor } from '../../lib/brainet'
import { copyText, toast } from '../../lib/store'
import { Btn, SettingRow, Tabs } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { ChatPane, Messenger, PaneScroll, type ChatMessage } from '../../features/messages/Messenger'
import { Avatar } from '../../ui/Avatar'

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
  const refresh = feed.refresh
  useEffect(() => {
    if (!canRead) return
    const t = window.setInterval(refresh, 5_000)
    return () => window.clearInterval(t)
  }, [canRead, refresh])
  const join = async () => {
    try {
      const r = await api<{ status: string }>(`/groups/${id}/join`, { method: 'POST', body: '{}' })
      invalidate('groups:')
      toast(r.status === 'pending' ? 'Demande envoyée aux responsables' : 'Bienvenue !')
      g.refresh()
    } catch (e) { toast(err(e, 'Impossible de rejoindre')) }
  }
  const info = () => navigate(`${base(kind)}/${id}/infos`)
  const groupPerson = toPerson({ name: g.data?.name || '…' } as ApiAuthor, id)
  if (g.error) return <PaneScroll title="Groupe" back={base(kind)}><State title="Ce groupe est introuvable ou privé" text={err(g.error, '')} retry={g.refresh} /></PaneScroll>
  const messages: ChatMessage[] = [...(feed.data || [])].reverse().map((p) => ({
    id: p.id,
    mine: isMe(p.author_id) || isMe(p.student_author?.id),
    text: p.content,
    time: p.created_at,
    author: p.student_author ? toPerson(p.student_author, p.author_id) : toPerson({ name: p.org_author?.name || 'Organisation', avatar_url: p.org_author?.logo_url } as ApiAuthor, p.author_id),
  }))
  return (
    <ChatPane
      back={base(kind)}
      person={groupPerson}
      title={g.data?.name || 'Chargement…'}
      subtitle={g.data ? `${g.data.membersCount ?? 0} membre(s) · ${g.data.type === 'closed' ? 'Groupe privé' : 'Communauté'}` : undefined}
      onTitle={info}
      actions={<button type="button" className="bn-wa-icon" aria-label="Informations" title="Informations" onClick={info}><Info size={20} /></button>}
      group
      messages={messages}
      loading={g.loading || (canRead && feed.loading)}
      error={Boolean(feed.error)}
      onRetry={feed.refresh}
      onSend={async (content) => {
        try {
          const p = await api<GroupPost>(`/students/${encodeURIComponent(myId())}/groups/${encodeURIComponent(id)}/feed`, { method: 'POST', body: JSON.stringify({ content }) })
          feed.setData((l) => [p, ...(l || [])])
        } catch (e) { toast(err(e, 'Message non envoyé')); throw e }
      }}
      footer={!g.data ? <div className="bn-wa-footer" /> : g.data.archived ? <div className="bn-wa-footer">Ce groupe est archivé : lecture seule.</div> : !isMember ? (
        <div className="bn-wa-footer">
          {canRead ? null : 'Seuls les membres peuvent voir les messages.'}
          <button type="button" className="bn-wa-pill" style={{ border: 0, cursor: 'pointer' }} disabled={g.data.myStatus === 'pending'} onClick={() => void join()}>{g.data.myStatus === 'pending' ? 'Demande envoyée' : 'Rejoindre'}</button>
        </div>
      ) : undefined}
    />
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
      {term.length >= 2 && people.data ? people.data.filter((p) => !isMe(p.id)).slice(0, 6).map((p) => (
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
            const canRemove = manager && m.role !== 'owner' && !isMe(p.id)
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
  const { id = '', token = '' } = useParams()
  const label = kind === 'groups' ? 'Groupes privés' : 'Communautés'
  const pane =
    view === 'list' ? undefined
      : view === 'chat' ? <Chat key={id} id={id} kind={kind} />
        : view === 'discover' ? <PaneScroll title="Découvrir des communautés" back={base(kind)}><Discover /></PaneScroll>
          : view === 'create' ? <PaneScroll title={kind === 'groups' ? 'Nouveau groupe' : 'Nouvelle communauté'} back={base(kind)}><Create kind={kind} /></PaneScroll>
            : view === 'info' ? <PaneScroll title="Informations" back={`${base(kind)}/${id}`}><InfoView key={id} id={id} kind={kind} /></PaneScroll>
              : view === 'invitation' ? <PaneScroll title="Invitation" back="/messages"><Invitation token={token} /></PaneScroll>
                : <PaneScroll title={`Quitter · ${label}`} back={`${base(kind)}/${id}`}><Leave id={id} kind={kind} /></PaneScroll>
  return (
    <Messenger tab={kind === 'groups' ? 'groups' : 'communities'} activeId={id || undefined}>
      {pane}
    </Messenger>
  )
}

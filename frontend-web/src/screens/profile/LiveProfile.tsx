/**
 * Profils réels (API) : mon profil, profil d'un membre (/u/:pseudo), abonnés,
 * abonnements, modification du profil, options d'un profil, activité.
 * Réutilise les composants du module Profils (mise en page Figma W-088 → W-096).
 */
import { Ban, Bell, Ellipsis, Flag, Link2, Lock, Plus, Settings, Share2, TriangleAlert, UserRoundMinus, UserRoundX, VolumeX } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { appUrl, copyText, toast } from '../../lib/store'
import { postTile } from '../../lib/tiles'
import { useApi, invalidate } from '../../lib/useApi'
import { useMe, refreshMe } from '../../lib/session'
import { api } from '../../lib/api'
import { isMe,
  blockUser, fetchFeed, fetchFollowers, fetchFollowing, fetchNotifications, fetchProfile, fetchRelationship, markAllNotificationsRead,
  openConversation, relativeTime, reportContent, toPerson, toggleFollow, unblockUser, updateProfile, uploadFile, type FeedPost, type Relationship,
} from '../../lib/brainet'
import { BackButton, Btn, ContentTile, Field, HeaderButton, PathState, SettingRow, Tabs, Title, VerifiedBadge, Workspace } from '../../features/profile/ProfileParts'
import type { Tile } from '../../data/profile'
import type { Person } from '../../data/people'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'

type View = 'me' | 'other' | 'followers' | 'following' | 'edit' | 'options' | 'activity'

const fmt = (n?: number) => (n === undefined ? '–' : n >= 10_000 ? `${(n / 1000).toFixed(0)} k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} k` : String(n))

function Retry({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <section className="bn-pro-state is-erreur" role="alert">
      <p className="bn-pro-state__title">{text}</p>
      <p className="bn-pro-state__text">Vérifiez votre connexion puis réessayez.</p>
      <Btn width={132} onClick={onRetry}>Réessayer</Btn>
    </section>
  )
}

function Loading({ text = 'Chargement…' }: { text?: string }) {
  return (
    <section className="bn-pro-state is-chargement" role="status" aria-live="polite">
      <p className="bn-pro-state__title">{text}</p>
      <span className="bn-spinner" aria-hidden="true" />
    </section>
  )
}

function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <section className="bn-pro-state is-vide" role="status">
      <p className="bn-pro-state__title">{title}</p>
      <p className="bn-pro-state__text">{text}</p>
      {action}
    </section>
  )
}

function shareProfile(handle: string) {
  const url = appUrl(`/u/${handle}`)
  if (navigator.share) void navigator.share({ title: `@${handle} sur Brainet`, url }).catch(() => undefined)
  else void copyText(url, 'Lien du profil copié')
}

function postToTile(p: FeedPost): Tile & { id: string } {
  return { ...postTile(p), detail: p.date }
}

/** Grille de publications d'un membre. */
function PostsGrid({ userId, reels }: { userId: string; reels?: boolean }) {
  const navigate = useNavigate()
  const { data, error, loading, refresh } = useApi(`profile-posts:${userId}:${reels ? 'reel' : 'all'}`, () => fetchFeed({ profileUserId: userId, mediaType: reels ? 'reel' : undefined, limit: 60 }))
  if (loading) return <Loading text="Chargement des publications…" />
  if (error) return <Retry text="Les publications n’ont pas pu être chargées" onRetry={refresh} />
  if (!data?.length) return <Empty title={reels ? 'Aucun Reel pour le moment' : 'Aucune publication pour le moment'} text="Les nouveaux contenus apparaîtront ici." />
  const tiles = data.map(postToTile)
  const rows: (typeof tiles)[] = []
  for (let i = 0; i < tiles.length; i += 3) rows.push(tiles.slice(i, i + 3))
  return (
    <div className="bn-pro-grid">
      {rows.map((r, i) => (
        <div key={i} className="bn-pro-grid__row">
          {r.map((t) => <ContentTile key={t.id} tile={t} label={reels ? 'REEL' : undefined} onOpen={() => navigate(reels ? `/reels?id=${t.id}` : `/publication/${t.id}`)} />)}
        </div>
      ))}
    </div>
  )
}

function useSubject(view: View) {
  const { me } = useMe()
  const { handle } = useParams()
  const lookup = useApi<{ id: string }>(view === 'me' || !handle ? null : `user-by-handle:${handle}`, () => api(`/students/by-username/${encodeURIComponent(handle!)}`))
  const id = view === 'me' || !handle ? me?.id : lookup.data?.id
  return { id, me, handle, lookupError: lookup.error, lookupLoading: lookup.loading }
}

function Identity({ userId, own }: { userId: string; own: boolean }) {
  const navigate = useNavigate()
  const profile = useApi(`profile:${userId}`, () => fetchProfile(userId))
  const rel = useApi<Relationship>(own ? null : `relationship:${userId}`, () => fetchRelationship(userId))
  const [busy, setBusy] = useState(false)
  if (profile.loading) return <Loading text="Chargement du profil…" />
  if (profile.error || !profile.data) return <Retry text="Ce profil n’a pas pu être chargé" onRetry={profile.refresh} />
  const p = profile.data
  const person = toPerson(p, userId)
  const st = p.stats || {}
  const priv = !own && Boolean(rel.data?.isPrivate) && !rel.data?.following
  const blocked = rel.data?.blockedByMe
  const label = own ? 'Modifier le profil' : blocked ? 'Débloquer' : rel.data?.following ? 'Abonné' : rel.data?.requested ? 'Demandé' : rel.data?.isPrivate ? 'Demander' : 'Suivre'
  const main = async () => {
    if (own) return navigate('/profile/modifier')
    setBusy(true)
    try {
      if (blocked) { await unblockUser(userId); toast(`${person.name} est débloqué`) }
      else { const r = await toggleFollow(userId); toast(r.requested ? 'Demande de suivi envoyée' : r.followed ? `Vous suivez ${person.name}` : `Vous ne suivez plus ${person.name}`) }
      rel.refresh(); profile.refresh()
    } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') }
    finally { setBusy(false) }
  }
  const message = async () => {
    try { const { conversationId } = await openConversation(userId); navigate(`/messages/conversations/${conversationId}`) }
    catch (e) { toast(e instanceof Error ? e.message : 'Conversation impossible') }
  }
  const website = p.website_url
  return (
    <>
      <section className="bn-ig">
        <div className="bn-ig__top">
          <div className="bn-ig__avatar">
            <Avatar person={person} size={112} />
            {own ? <button type="button" className="bn-ig__moment" aria-label="Ajouter un Moment" title="Ajouter un Moment" onClick={() => navigate('/creer/moment')}><Plus size={16} strokeWidth={2.5} aria-hidden="true" /></button> : null}
          </div>
          <div className="bn-ig__main">
            <div className="bn-ig__head">
              <h1 className="bn-ig__handle">{person.handle}{person.verified ? <span className="bn-pro-id__badge"><VerifiedBadge /></span> : null}</h1>
              <div className="bn-ig__buttons">
                <button type="button" className={'bn-ig__btn' + (!own && !rel.data?.following && !rel.data?.requested && !blocked ? ' is-primary' : '')} disabled={busy} onClick={() => void main()}>{label}</button>
                <button type="button" className="bn-ig__btn" onClick={() => (own ? shareProfile(person.handle) : void message())}>{own ? 'Partager le profil' : 'Message'}</button>
                {own ? <button type="button" className="bn-ig__icon" aria-label="Paramètres" title="Paramètres" onClick={() => navigate('/settings')}><Settings size={20} aria-hidden="true" /></button> : null}
              </div>
            </div>
            {priv ? null : (
              <ul className="bn-ig__stats">
                <li><strong>{fmt(st.posts ?? st.postsCount)}</strong> publications</li>
                <li><Link to={own ? '/profile/abonnes' : `/u/${person.handle}/abonnes`}><strong>{fmt(st.followers ?? st.followersCount)}</strong> abonnés</Link></li>
                <li><Link to={own ? '/profile/abonnements' : `/u/${person.handle}/abonnements`}><strong>{fmt(st.following ?? st.followingCount)}</strong> abonnements</Link></li>
              </ul>
            )}
            <div className="bn-ig__bio">
              <p className="bn-ig__name">{person.name}</p>
              {[p.pronouns, p.location].filter(Boolean).length ? <p className="bn-ig__meta">{[p.pronouns, p.location].filter(Boolean).join(' · ')}</p> : null}
              {p.bio ? <p className="bn-ig__text">{p.bio}</p> : own ? <button type="button" className="bn-ig__add" onClick={() => navigate('/profile/modifier')}>Ajouter une biographie</button> : null}
              {!priv && website ? <a className="bn-ig__link" href={website} target="_blank" rel="noopener noreferrer nofollow">{p.website_label || website.replace(/^https?:\/\//, '')}</a> : null}
            </div>
          </div>
        </div>
      </section>
      {blocked ? <PathState icon={UserRoundX} title="Vous avez bloqué ce compte." text="Son contenu et les interactions directes ne sont pas accessibles." /> : priv ? (
        rel.data?.requested ? <PathState icon={Lock} title="Demandé" text="Votre demande de suivi est en attente d’approbation." /> : <PathState icon={Lock} title="Ce compte est privé" text="Demandez à suivre ce compte pour accéder à ses contenus." />
      ) : <ProfileTabs userId={userId} />}
    </>
  )
}

function ProfileTabs({ userId }: { userId: string }) {
  const [tab, setTab] = useState(0)
  return (
    <>
      <Tabs items={['Publications', 'Reels']} active={tab} onChange={setTab} />
      <PostsGrid userId={userId} reels={tab === 1} />
    </>
  )
}

function Relations({ userId, following, own }: { userId: string; following?: boolean; own: boolean }) {
  const navigate = useNavigate()
  const list = useApi(`${following ? 'following' : 'followers'}:${userId}`, () => (following ? fetchFollowing(userId) : fetchFollowers(userId)))
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase().replace(/^@/, '')
  const rows = (list.data || []).filter(({ person }) => !needle || person.name.toLowerCase().includes(needle) || person.handle.toLowerCase().includes(needle))
  if (list.loading) return <Loading />
  if (list.error) return <Retry text={list.error.message || 'Cette liste n’a pas pu être chargée'} onRetry={list.refresh} />
  return (
    <>
      <p className="bn-pro-note">{following ? `${list.data?.length || 0} comptes suivis` : `${list.data?.length || 0} abonnés`}</p>
      <Field label={following ? 'Rechercher un compte suivi' : 'Rechercher un abonné'} value="Nom ou @pseudo" placeholder onChange={setQ} />
      <div className="bn-pro-members">
        {rows.map(({ person, isFollowing }) => (
          <PersonRow key={person.id} person={person} initiallyFollowing={isFollowing || (own && following)} onOpen={() => navigate(`/u/${person.handle}`)}
            extra={own && !following ? { label: 'Retirer', run: async () => { await api(`/me/followers/${encodeURIComponent(person.id)}`, { method: 'DELETE' }); list.refresh(); toast(`${person.name} a été retiré de vos abonnés`) } } : undefined} />
        ))}
        {!rows.length ? <p className="bn-pro-note">{needle ? `Aucun compte ne correspond à « ${q.trim()} ».` : 'Aucun compte pour le moment.'}</p> : null}
      </div>
    </>
  )
}

export function PersonRow({ person, initiallyFollowing, onOpen, extra, sub }: { person: Person; initiallyFollowing?: boolean; onOpen?: () => void; extra?: { label: string; run: () => Promise<void> }; sub?: string }) {
  const { me } = useMe()
  const [following, setFollowing] = useState(Boolean(initiallyFollowing))
  const self = isMe(person.id) || (Boolean(me?.id) && me?.id === person.id)
  return (
    <div className="bn-pro-member">
      <button type="button" onClick={onOpen} style={{ all: 'unset', cursor: 'pointer', display: 'contents' }} aria-label={`Voir le profil de ${person.name}`}>
        <Avatar person={person} size={48} className="bn-pro-member__avatar" />
        <div className="bn-pro-member__id">
          <span className="bn-pro-member__name">{person.name}</span>
          <span className="bn-pro-member__handle">@{person.handle}</span>
          <span className="bn-pro-member__sub">{sub || '​'}</span>
          <span className="bn-pro-member__void">{'​'}</span>
        </div>
      </button>
      {self ? null : (
        <button type="button" className={'bn-pro-pill' + (following ? ' is-secondary' : '')} aria-pressed={following}
          onClick={() => {
            setFollowing(!following)
            toggleFollow(person.id).then((r) => { setFollowing(Boolean(r.followed)); if (r.requested) toast('Demande de suivi envoyée') }).catch((e) => { setFollowing(following); toast(e?.message || 'Action impossible') })
          }}>
          {following ? 'Suivi' : 'Suivre'}
        </button>
      )}
      {extra ? <button type="button" className="bn-pro-pill is-secondary" onClick={() => void extra.run().catch((e) => toast(e?.message || 'Action impossible'))}>{extra.label}</button> : null}
    </div>
  )
}

function EditBody() {
  const navigate = useNavigate()
  const { me } = useMe()
  const [form, setForm] = useState(() => ({ name: me?.name || '', username: me?.username || '', bio: me?.bio || '', pronouns: me?.pronouns || '', location: me?.location || '', websiteLabel: me?.website?.label || '', websiteUrl: me?.website?.url || '' }))
  const [avatar, setAvatar] = useState<string | null>(me?.avatarUrl || null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (me && !form.name) setForm({ name: me.name, username: me.username || '', bio: me.bio || '', pronouns: me.pronouns || '', location: me.location || '', websiteLabel: me.website?.label || '', websiteUrl: me.website?.url || '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id])
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const person: Person = { ...toPerson({ id: me?.id, name: form.name || me?.name, username: form.username, avatar_url: avatar }), verified: false }
  const pickPhoto = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try { toast('Envoi de la photo…'); const r = await uploadFile(file, 'avatar'); setAvatar(r.url); await updateProfile({ avatarUrl: r.url }); refreshMe(); toast('Photo de profil mise à jour') }
      catch (e) { toast(e instanceof Error ? e.message : 'Envoi impossible') }
    }
    input.click()
  }
  const save = async () => {
    setSaving(true); setError('')
    const [firstName, ...rest] = form.name.trim().split(/\s+/)
    try {
      await updateProfile({ firstName, lastName: rest.join(' '), username: form.username || undefined, bio: form.bio, pronouns: form.pronouns, location: form.location, website: form.websiteUrl ? { label: form.websiteLabel, url: form.websiteUrl } : null })
      refreshMe(); invalidate('profile:')
      toast('Profil enregistré'); navigate('/profile')
    } catch (e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible') }
    finally { setSaving(false) }
  }
  if (!me) return <Loading />
  return (
    <>
      <div className="bn-pro-account">
        <Avatar person={person} size={48} />
        <div>
          <p className="bn-pro-account__name">{form.name}</p>
          <p className="bn-pro-account__handle">@{form.username}</p>
        </div>
      </div>
      <Btn width={164} onClick={pickPhoto}>Modifier la photo</Btn>
      <div className="bn-pro-form">
        <div className="bn-pro-preview">
          <p className="bn-pro-preview__name">{form.name}</p>
          <p className="bn-pro-preview__handle">@{form.username}</p>
          <p className="bn-pro-preview__bio">{form.bio}</p>
          <p className="bn-pro-preview__note">Aperçu du profil public</p>
        </div>
        <div className="bn-pro-fields">
          <Field label="Nom" value={form.name} onChange={set('name')} />
          <Field label="Pseudo" value={form.username} onChange={(v) => set('username')(v.toLowerCase().replace(/\s/g, ''))} help="3 à 30 caractères : lettres, chiffres, point ou tiret bas." />
          <Field label="Bio" value={form.bio} onChange={set('bio')} help={`${form.bio.length} / 300 caractères`} tall />
          <Field label="Pronoms · facultatif" value={form.pronouns} onChange={set('pronouns')} />
          <Field label="Localisation · facultatif" value={form.location} onChange={set('location')} />
          <Field label="Lien · nom" value={form.websiteLabel} onChange={set('websiteLabel')} />
          <Field label="Lien · URL (https://…)" value={form.websiteUrl} onChange={set('websiteUrl')} />
          {error ? <p className="bn-pro-note" role="alert" style={{ color: 'var(--etat-erreur)' }}>{error}</p> : null}
          <div className="bn-pro-form__actions">
            <Btn width={120} onClick={() => navigate('/profile')}>Annuler</Btn>
            <Btn primary width={120} disabled={saving} onClick={() => void save()}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Btn>
          </div>
        </div>
      </div>
    </>
  )
}

const reportReasons = ['Faux compte', 'Usurpation', 'Spam ou arnaque', 'Harcèlement', 'Contenu inapproprié', 'Autre']

function OptionsBody({ userId }: { userId: string }) {
  const navigate = useNavigate()
  const profile = useApi(`profile:${userId}`, () => fetchProfile(userId))
  const rel = useApi<Relationship>(`relationship:${userId}`, () => fetchRelationship(userId))
  const [mode, setMode] = useState<'list' | 'block' | 'report'>('list')
  const [reason, setReason] = useState('')
  const person = toPerson(profile.data, userId)
  const prefs = rel.data?.prefs
  const setPref = async (patch: Partial<NonNullable<typeof prefs>>, msg: string) => {
    try { await api(`/me/accounts/${encodeURIComponent(userId)}/prefs`, { method: 'PUT', body: JSON.stringify({ ...prefs, ...patch }) }); rel.refresh(); toast(msg) }
    catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') }
  }
  if (mode === 'block')
    return (
      <section className="bn-pro-dialog" role="alertdialog" aria-label={`Bloquer @${person.handle} ?`}>
        <TriangleAlert size={28} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
        <p className="bn-pro-dialog__title">Bloquer @{person.handle} ?</p>
        <p className="bn-pro-path__text">Cette personne ne pourra plus vous contacter directement ni interagir normalement avec votre profil.</p>
        <div className="bn-pro-dialog__actions">
          <Btn width={120} onClick={() => setMode('list')}>Annuler</Btn>
          <Btn danger width={120} onClick={() => void blockUser(userId).then(() => { toast(`@${person.handle} est bloqué`); invalidate(`relationship:${userId}`); navigate(-1) }).catch((e) => toast(e?.message || 'Blocage impossible'))}>Bloquer</Btn>
        </div>
      </section>
    )
  if (mode === 'report')
    return (
      <section className="bn-pro-section">
        <h2 className="bn-pro-section__title">Pourquoi signalez-vous ce compte ?</h2>
        <p className="bn-pro-section__lead">{reason ? `Motif choisi : ${reason}` : 'Choisissez le motif qui décrit votre situation.'}</p>
        {reportReasons.map((r) => <SettingRow key={r} label={r} value={r === reason ? '✓' : undefined} onClick={() => setReason(r)} />)}
        <div className="bn-pro-dialog__actions">
          <Btn width={120} onClick={() => setMode('list')}>Annuler</Btn>
          <Btn primary width={120} disabled={!reason} onClick={() => void reportContent('profile', userId, reason).then(() => { toast('Signalement envoyé. Merci, nous allons l’examiner.'); setMode('list') }).catch((e) => toast(e?.message || 'Signalement impossible'))}>Envoyer</Btn>
        </div>
      </section>
    )
  return (
    <section className="bn-pro-section">
      <h2 className="bn-pro-section__title">Profil de {person.firstName}</h2>
      <SettingRow icon={Share2} label="Partager le profil" onClick={() => shareProfile(person.handle)} />
      <SettingRow icon={Link2} label="Copier le lien" onClick={() => void copyText(appUrl(`/u/${person.handle}`), 'Lien du profil copié')} />
      <SettingRow icon={VolumeX} label="Sourdine des publications" value={prefs?.mutePosts ? 'Activée' : undefined} onClick={() => void setPref({ mutePosts: !prefs?.mutePosts }, prefs?.mutePosts ? 'Publications réactivées' : 'Publications en sourdine')} />
      <SettingRow label="Sourdine des Moments" value={prefs?.muteMoments ? 'Activée' : undefined} onClick={() => void setPref({ muteMoments: !prefs?.muteMoments }, prefs?.muteMoments ? 'Moments réactivés' : 'Moments en sourdine')} />
      <SettingRow icon={Bell} label="Notifications des publications" value={prefs?.notifyPosts ? 'Activées' : undefined} onClick={() => void setPref({ notifyPosts: !prefs?.notifyPosts }, prefs?.notifyPosts ? 'Notifications désactivées' : 'Vous serez averti de ses publications')} />
      {rel.data?.following ? <SettingRow icon={UserRoundMinus} label="Ne plus suivre" onClick={() => void toggleFollow(userId).then(() => { rel.refresh(); toast(`Vous ne suivez plus ${person.name}`) })} /> : null}
      {rel.data?.blockedByMe ? <SettingRow icon={Ban} label="Débloquer" onClick={() => void unblockUser(userId).then(() => { rel.refresh(); toast(`${person.name} est débloqué`) })} /> : <SettingRow icon={Ban} label="Bloquer" onClick={() => setMode('block')} />}
      <SettingRow icon={Flag} label="Signaler" danger onClick={() => setMode('report')} />
    </section>
  )
}

function ActivityBody() {
  const navigate = useNavigate()
  const list = useApi('notifications', fetchNotifications, 15_000)
  const [allRead, setAllRead] = useState(false)
  if (list.loading) return <Loading text="Chargement de l’activité…" />
  if (list.error) return <Retry text="L’activité n’a pas pu être chargée" onRetry={list.refresh} />
  const items = list.data || []
  return (
    <>
      <Btn width={149} onClick={() => void markAllNotificationsRead().then(() => { setAllRead(true); toast('Toutes les notifications sont lues') }).catch(() => toast('Action impossible'))}>Tout marquer lu</Btn>
      {!items.length ? <Empty title="Aucune nouvelle activité" text="Les nouvelles interactions apparaîtront ici." /> : (
        <div className="bn-pro-notifs">
          {items.map((n) => {
            const data = (n.data || {}) as Record<string, string>
            const to = data.postId ? `/publication/${data.postId}` : data.conversationId ? `/messages/conversations/${data.conversationId}` : n.link || undefined
            const actor = toPerson(n.actor || (data.actorName ? { name: data.actorName, avatar_url: data.actorAvatar } : null))
            return (
              <div key={n.id} className="bn-pro-notif">
                <Avatar person={actor} size={48} />
                <div className="bn-pro-notif__text">
                  <p>{n.message || n.body || n.title}</p>
                  <p className="bn-pro-notif__time">{relativeTime(n.created_at)}</p>
                </div>
                {!(n.is_read ?? n.read) && !allRead ? <span className="bn-pro-notif__dot" aria-label="Non lu" /> : null}
                {to ? <Btn width={120} onClick={() => navigate(to)}>Voir</Btn> : null}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

const asideText: Record<View, string> = {
  me: 'Votre profil public : vos publications, vos Reels, vos abonnés.',
  other: 'Les contenus privés restent réservés aux abonnés approuvés.',
  followers: 'Vous pouvez retirer une personne de vos abonnés. Elle ne sera pas avertie de ce retrait.',
  following: 'Pour un compte privé, une nouvelle demande peut être nécessaire si vous le suivez de nouveau.',
  edit: 'Seules les informations publiques sont modifiées ici. Vos données privées se trouvent dans les paramètres du compte.',
  options: 'Les actions sensibles sont toujours confirmées.',
  activity: 'Les interactions similaires peuvent être regroupées. Les décisions de sécurité et de modération restent individuelles.',
}

export function LiveProfile({ view }: { view: View }) {
  const navigate = useNavigate()
  const { id, me, handle, lookupError, lookupLoading } = useSubject(view)
  const own = view === 'me' || isMe(id) || (Boolean(me?.username) && handle === me?.username)
  const shownHandle = own ? me?.username || '' : handle || ''
  const header = useMemo(() => {
    switch (view) {
      case 'me':
        return (<><Title>Profil</Title><HeaderButton icon={Plus} label="Créer" onClick={() => navigate('/creer')} /><HeaderButton icon={Bell} label="Notifications" onClick={() => navigate('/notifications')} /><HeaderButton icon={Settings} label="Paramètres" onClick={() => navigate('/settings')} /></>)
      case 'other':
        return (<><BackButton /><Title>@{shownHandle}</Title>{own ? null : <HeaderButton icon={Ellipsis} label="Options du profil" onClick={() => navigate(`/u/${shownHandle}/options`)} />}</>)
      case 'followers':
        return (<><BackButton /><Title>Abonnés</Title></>)
      case 'following':
        return (<><BackButton /><Title>Abonnements</Title></>)
      case 'edit':
        return <Title>Modifier le profil</Title>
      case 'options':
        return (<><BackButton /><Title>Options · @{shownHandle}</Title></>)
      case 'activity':
        return (<><Title>Activité</Title><HeaderButton icon={Settings} label="Réglages des notifications" onClick={() => navigate('/settings/notifications')} /></>)
    }
  }, [view, shownHandle, own, navigate])

  let body: ReactNode
  if (view === 'edit') body = <EditBody />
  else if (view === 'activity') body = <ActivityBody />
  else if (lookupLoading || (!id && !lookupError)) body = <Loading />
  else if (lookupError || !id) body = <Empty title="Profil introuvable" text="Ce compte n’existe pas ou n’est plus disponible." action={<Btn width={160} to="/explore">Explorer</Btn>} />
  else if (view === 'followers' || view === 'following') body = <Relations userId={id} following={view === 'following'} own={own} />
  else if (view === 'options') body = <OptionsBody userId={id} />
  else body = <Identity key={id} userId={id} own={own} />

  return (
    <AppLayout section={view === 'activity' ? 'notifications' : 'profile'} variant="surface">
      <Workspace header={header} aside={{ title: view === 'activity' ? 'À savoir' : undefined, text: asideText[view] }}>
        {body}
      </Workspace>
    </AppLayout>
  )
}

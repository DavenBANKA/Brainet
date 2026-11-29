/** Notifications réelles : regroupées par période, filtres, lecture au clic, suppression, « suivre en retour ». */
import { AtSign, Bell, CheckCheck, Heart, MessageCircle, Repeat2, Trash2, UserPlus, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { logoOfficiel } from '../../lib/brandAssets'
import { fetchNotifications, markAllNotificationsRead, mediaUrl, myId, relativeTime, toggleFollow, toPerson, type ApiNotification } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { useApi } from '../../lib/useApi'
import { Avatar } from '../../ui/Avatar'
import { PageLoader } from '../../ui/PageLoader'
import './notifications.css'
import { askConfirm } from '../../lib/confirm'
import { VerifiedMark } from '../../ui/VerifiedMark'

type Filter = 'all' | 'social' | 'comments' | 'follows' | 'groups'
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tout' },
  { key: 'social', label: 'J’aime et partages' },
  { key: 'comments', label: 'Commentaires et mentions' },
  { key: 'follows', label: 'Abonnements' },
  { key: 'groups', label: 'Groupes' },
]
const kindOf = (t = ''): Filter => /like|repost|share/.test(t) ? 'social' : /comment|mention|reply/.test(t) ? 'comments' : /follow/.test(t) ? 'follows' : /group|community|invite|join/.test(t) ? 'groups' : 'all'
const ICON = { social: Heart, comments: MessageCircle, follows: UserPlus, groups: Users, all: Bell }
const iconFor = (t = '') => /repost/.test(t) ? Repeat2 : /mention/.test(t) ? AtSign : ICON[kindOf(t)]

function period(iso: string) {
  const d = new Date(iso); const now = new Date()
  const days = Math.floor((new Date(now.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5)
  return days <= 0 ? 'Aujourd’hui' : days === 1 ? 'Hier' : days < 7 ? 'Cette semaine' : days < 31 ? 'Ce mois-ci' : 'Plus ancien'
}

export function LiveNotifications() {
  const navigate = useNavigate()
  const q = useApi('aside:notifs', fetchNotifications, 15_000)
  const [filter, setFilter] = useState<Filter>('all')
  const [followed, setFollowed] = useState<Set<string>>(new Set())
  // À l'ouverture, tout est marqué lu (la pastille rouge disparaît), mais les nouveautés restent surlignées.
  const [fresh, setFresh] = useState<Set<string> | null>(null)
  useEffect(() => {
    if (fresh || !q.data) return
    const ids = new Set(q.data.filter((n) => !(n.is_read ?? n.read)).map((n) => n.id))
    setFresh(ids)
    if (ids.size) {
      markAllNotificationsRead().then(() => q.setData((l) => (l || []).map((n) => ({ ...n, is_read: true, read: true }))), () => undefined)
    }
  }, [q, fresh])
  const items = useMemo(() => (q.data || []).filter((n) => filter === 'all' || kindOf(n.type) === filter), [q.data, filter])
  const unread = (q.data || []).filter((n) => !(n.is_read ?? n.read)).length
  const groups = useMemo(() => {
    const m = new Map<string, ApiNotification[]>()
    for (const n of items) { const k = period(n.created_at); m.set(k, [...(m.get(k) || []), n]) }
    return [...m.entries()]
  }, [items])
  const base = `/students/${encodeURIComponent(myId())}/notifications`
  const setRead = (id: string) => q.setData((l) => (l || []).map((n) => n.id === id ? { ...n, is_read: true, read: true } : n))
  const open = (n: ApiNotification) => {
    if (!(n.is_read ?? n.read)) { setRead(n.id); void api(`${base}/${n.id}/read`, { method: 'PUT', body: '{}' }).catch(() => undefined) }
    if (n.link) navigate(n.link)
  }
  const remove = (n: ApiNotification) => {
    q.setData((l) => (l || []).filter((x) => x.id !== n.id))
    api(`${base}/${n.id}`, { method: 'DELETE' }).catch(() => { toast('Suppression impossible'); q.refresh() })
  }
  const readAll = () => {
    q.setData((l) => (l || []).map((n) => ({ ...n, is_read: true, read: true })))
    markAllNotificationsRead().then(() => toast('Toutes les notifications sont lues'), () => toast('Action impossible'))
  }
  const clearAll = async () => {
    if (!(await askConfirm({ title: 'Effacer toutes les notifications ?', text: 'Cette action est définitive.', confirm: 'Effacer' }))) return
    q.setData(() => [])
    api(`${base}/all`, { method: 'DELETE' }).then(() => toast('Notifications effacées'), () => { toast('Action impossible'); q.refresh() })
  }
  const followBack = async (id: string, name: string) => {
    setFollowed((s) => new Set(s).add(id))
    try { await toggleFollow(id); toast(`Vous suivez ${name}`) } catch (e) { setFollowed((s) => { const c = new Set(s); c.delete(id); return c }); toast(e instanceof Error ? e.message : 'Action impossible') }
  }

  return (
    <div className="bn-notifs">
      <div className="bn-notifs__bar">
        <div className="bn-notifs__filters" role="tablist" aria-label="Filtrer">
          {FILTERS.map((f) => <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} className={'bn-notifs__filter' + (filter === f.key ? ' is-on' : '')} onClick={() => setFilter(f.key)}>{f.label}</button>)}
        </div>
        <div className="bn-notifs__tools">
          <button type="button" className="bn-notifs__tool" disabled={!unread} onClick={readAll}><CheckCheck size={16} />Tout marquer lu{unread ? ` (${unread})` : ''}</button>
          <button type="button" className="bn-notifs__tool" disabled={!(q.data || []).length} onClick={clearAll} aria-label="Tout effacer" title="Tout effacer"><Trash2 size={16} /></button>
        </div>
      </div>
      {q.loading && !q.data ? <PageLoader label="Chargement des notifications…" /> : q.error && !q.data ? (
        <div className="bn-notifs__empty" role="alert"><strong>Les notifications n’ont pas pu être chargées</strong><button type="button" className="bn-notifs__tool" onClick={q.refresh}>Réessayer</button></div>
      ) : !items.length ? (
        <div className="bn-notifs__empty"><Bell size={30} strokeWidth={1.4} /><strong>{filter === 'all' ? 'Aucune notification' : 'Rien dans cette catégorie'}</strong><span>Les j’aime, commentaires, abonnements et invitations apparaîtront ici.</span></div>
      ) : groups.map(([label, list]) => (
        <section key={label} className="bn-notifs__group" aria-label={label}>
          <h3>{label}</h3>
          {list.map((n) => {
            const actor = n.actor ? toPerson(n.actor, n.actor.id) : null
            const Icon = iconFor(n.type)
            const isRead = Boolean(n.is_read ?? n.read) && !fresh?.has(n.id)
            const isFollow = /follow/.test(n.type || '') && actor
            return (
              <article key={n.id} className={'bn-notif' + (isRead ? '' : ' is-unread')}>
                <button type="button" className="bn-notif__main" onClick={() => open(n)}>
                  <span className="bn-notif__avatar">
                    {actor ? <Avatar person={actor} size={44} /> : (n.data as { official?: boolean } | null)?.official ? <span className="bn-notif__glyph bn-notif__glyph--brand"><img src={logoOfficiel} alt="Brainet" /></span> : <span className="bn-notif__glyph"><Bell size={20} /></span>}
                    <span className="bn-notif__type" aria-hidden="true"><Icon size={11} strokeWidth={2.4} /></span>
                  </span>
                  <span className="bn-notif__text">
                    <span className="bn-notif__msg">{actor ? <strong>{actor.name}<VerifiedMark show={actor.verified} /> </strong> : null}{(n.message || n.body || n.title || '').replace(actor ? new RegExp(`^${actor.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`) : /$^/, '')}</span>
                    {typeof (n.data as { media?: string } | null)?.media === 'string' ? (/\.(mp4|mov|webm|m4v)(\?|$)/i.test(String((n.data as { media?: string }).media)) ? <video className="bn-notif__media" src={mediaUrl(String((n.data as { media?: string }).media))} controls muted playsInline /> : <img className="bn-notif__media" src={mediaUrl(String((n.data as { media?: string }).media))} alt="" loading="lazy" />) : null}
                    <span className="bn-notif__time">{n.title && n.message ? `${n.title} · ` : ''}{relativeTime(n.created_at)}</span>
                  </span>
                </button>
                {isFollow && actor && !followed.has(actor.id) ? <button type="button" className="bn-notif__follow" onClick={() => void followBack(actor.id, actor.name)}>Suivre en retour</button> : null}
                {!isRead ? <span className="bn-notif__dot" aria-label="Non lue" /> : null}
                <button type="button" className="bn-notif__del" aria-label="Supprimer la notification" title="Supprimer" onClick={() => remove(n)}><Trash2 size={15} /></button>
              </article>
            )
          })}
        </section>
      ))}
    </div>
  )
}

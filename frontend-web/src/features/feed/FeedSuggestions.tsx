import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Users, X } from 'lucide-react'
import { api } from '../../lib/api'
import { useApi } from '../../lib/useApi'
import { setAuthorFollowing, toggleFollow, toPerson, type ApiAuthor } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { Avatar } from '../../ui/Avatar'
import './suggestions.css'

/** Compte proposé par le moteur de recommandation (GET /social/search/suggestions). */
export type SuggestedAccount = ApiAuthor & { id: string; reason?: string; mutuals?: number; followers?: number }
/** Communauté proposée (GET /social/search/suggestions/communities). */
export type SuggestedCommunity = {
  id: string; name: string; description?: string | null; category?: string | null; avatar_url?: string | null; cover_url?: string | null
  member_count?: number; join_policy?: string; reason?: string
}

export function useSuggestions() {
  const accounts = useApi('reco:accounts', () => api<SuggestedAccount[]>('/social/search/suggestions?limit=15'), 300_000)
  const communities = useApi('reco:communities', () => api<SuggestedCommunity[]>('/social/search/suggestions/communities?limit=8'), 300_000)
  return { accounts: accounts.data || [], communities: communities.data || [] }
}

const members = (n = 0) => (n >= 1000 ? `${(n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: n >= 10000 ? 0 : 1 })} k membres` : `${n} membre${n > 1 ? 's' : ''}`)

function AccountCard({ a, onHide }: { a: SuggestedAccount; onHide: () => void }) {
  const person = toPerson(a, a.id)
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <li className="bn-reco__card">
      <button type="button" className="bn-reco__hide" aria-label={`Masquer la suggestion ${person.name}`} onClick={onHide}><X size={16} aria-hidden="true" /></button>
      <Link to={`/u/${person.handle}`} className="bn-reco__who">
        <Avatar person={person} size={76} />
        <span className="bn-reco__name">{person.name}{person.verified ? <BadgeCheck size={15} aria-label="Compte certifié" /> : null}</span>
        <span className="bn-reco__reason">{a.reason || `@${person.handle}`}</span>
      </Link>
      <button
        type="button"
        className={'bn-reco__btn' + (on ? ' is-done' : '')}
        aria-pressed={on}
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            const r = await toggleFollow(person.id)
            const now = Boolean(r.followed) || Boolean(r.requested)
            setOn(now)
            if (now) setAuthorFollowing(person, true)
            toast(r.requested ? `Demande envoyée à ${person.name}` : now ? `Vous suivez ${person.name}` : `Vous ne suivez plus ${person.name}`)
          } catch (e) { toast(e instanceof Error ? e.message : 'Action impossible') } finally { setBusy(false) }
        }}
      >
        {on ? 'Abonné' : 'Suivre'}
      </button>
    </li>
  )
}

/** Encart « Suggestions pour vous » glissé dans le fil. */
export function AccountsCarousel({ accounts, title = 'Suggestions pour vous' }: { accounts: SuggestedAccount[]; title?: string }) {
  const [hidden, setHidden] = useState<string[]>([])
  const list = accounts.filter((a) => !hidden.includes(a.id))
  if (!list.length) return null
  return (
    <section className="bn-reco" aria-label={title}>
      <header className="bn-reco__head">
        <div><h2 className="bn-reco__title">{title}</h2><p className="bn-reco__sub">Des personnes que vous pourriez connaître</p></div>
        <Link to="/explore?onglet=personnes" className="bn-reco__all">Voir tout</Link>
      </header>
      <ul className="bn-reco__row">
        {list.map((a) => <AccountCard key={a.id} a={a} onHide={() => setHidden((h) => [...h, a.id])} />)}
      </ul>
    </section>
  )
}

function CommunityCard({ g }: { g: SuggestedCommunity }) {
  const [state, setState] = useState<'idle' | 'member' | 'pending'>('idle')
  const label = state === 'member' ? 'Membre' : state === 'pending' ? 'Demande envoyée' : g.join_policy === 'approval' ? 'Demander à rejoindre' : 'Rejoindre'
  return (
    <li className="bn-reco__card bn-reco__card--group">
      <Link to={`/messages/communautes/${g.id}`} className="bn-reco__group">
        <span className="bn-reco__cover">{g.cover_url || g.avatar_url ? <img src={g.cover_url || g.avatar_url || ''} alt="" loading="lazy" /> : null}</span>
        <span className="bn-reco__logo">{g.avatar_url ? <img src={g.avatar_url} alt="" loading="lazy" /> : <Users size={20} aria-hidden="true" />}</span>
        <span className="bn-reco__name">{g.name}</span>
        <span className="bn-reco__meta">{[g.category, members(g.member_count)].filter(Boolean).join(' · ')}</span>
        {g.reason ? <span className="bn-reco__reason bn-reco__reason--strong">{g.reason}</span> : null}
      </Link>
      <button
        type="button"
        className={'bn-reco__btn' + (state !== 'idle' ? ' is-done' : '')}
        disabled={state !== 'idle'}
        onClick={async () => {
          try {
            const r = await api<{ status?: string }>(`/groups/${g.id}/join`, { method: 'POST', body: '{}' })
            setState(r?.status === 'pending' ? 'pending' : 'member')
            toast(r?.status === 'pending' ? 'Demande envoyée' : `Bienvenue dans ${g.name}`)
          } catch (e) { toast(e instanceof Error ? e.message : 'Adhésion impossible') }
        }}
      >
        {label}
      </button>
    </li>
  )
}

/** Encart « Communautés pour vous » glissé dans le fil. */
export function CommunitiesCarousel({ communities }: { communities: SuggestedCommunity[] }) {
  if (!communities.length) return null
  return (
    <section className="bn-reco" aria-label="Communautés pour vous">
      <header className="bn-reco__head">
        <div><h2 className="bn-reco__title">Communautés pour vous</h2><p className="bn-reco__sub">Rejoignez des espaces autour de vos centres d’intérêt</p></div>
        <Link to="/messages/communautes/decouvrir" className="bn-reco__all">Voir tout</Link>
      </header>
      <ul className="bn-reco__row">{communities.map((g) => <CommunityCard key={g.id} g={g} />)}</ul>
    </section>
  )
}

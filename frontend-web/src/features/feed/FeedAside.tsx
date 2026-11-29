import { combinedHighlight, recommendedCommunities, suggestedAccounts } from '../../data/feed'
import { Link } from 'react-router-dom'
import type { Person } from '../../data/people'
import { toast, useFollow } from '../../lib/store'
import { useState, useSyncExternalStore } from 'react'
import { api } from '../../lib/api'
import { useApi } from '../../lib/useApi'
import { fetchFeed, fetchNotifications, setAuthorFollowing, toggleFollow, toPerson, unfollowedStore, type ApiAuthor } from '../../lib/brainet'
import { parseCombined } from '../../lib/combined'
import { Avatar } from '../../ui/Avatar'
import { VerifiedMark } from '../../ui/VerifiedMark'
import { openCookieSettings } from '../../lib/consent'

/** Bouton « Suivre » / « Suivi » partagé (abonnement conservé dans le navigateur). */
export function FollowText({ person, className = 'bn-rail__follow' }: { person: Person; className?: string }) {
  const [following, toggle] = useFollow(person.id)
  return (
    <button
      type="button"
      className={className + (following ? ' is-following' : '')}
      aria-pressed={following}
      aria-label={following ? `Ne plus suivre ${person.name}` : `Suivre ${person.name}`}
      onClick={() => {
        toggle()
        toast(following ? `Vous ne suivez plus ${person.name}` : `Vous suivez ${person.name}`)
      }}
    >
      {following ? 'Suivi' : 'Suivre'}
    </button>
  )
}

function LiveFollow({ person }: { person: Person }) {
  const [on, setOn] = useState(false)
  return (
    <button type="button" className={'bn-rail__follow' + (on ? ' is-following' : '')} aria-pressed={on}
      onClick={async () => {
        setOn(!on)
        try { const r = await toggleFollow(person.id); const now = Boolean(r.followed) || Boolean(r.requested); setOn(now); if (now) setAuthorFollowing(person, true); toast(now ? `Vous suivez ${person.name}` : `Vous ne suivez plus ${person.name}`) }
        catch (e) { setOn(on); toast(e instanceof Error ? e.message : 'Action impossible') }
      }}>
      {on ? 'Suivi' : 'Suivre'}
    </button>
  )
}

/** Colonne de l’accueil branchée sur l’API : suggestions, communautés publiques, dernière activité. */
function LiveAside() {
  const people = useApi('aside:people', () => api<(ApiAuthor & { bio?: string | null; reason?: string })[]>('/social/search/suggestions?limit=5'), 120_000)
  const groups = useApi('aside:communities', () => api<{ id: string; name: string; member_count?: number; description?: string | null; reason?: string }[]>('/social/search/suggestions/communities?limit=3'), 120_000)
  const notifs = useApi('aside:notifs', fetchNotifications, 60_000)
  const last = (notifs.data || [])[0]
  const unfollowed = useSyncExternalStore(unfollowedStore.subscribe, unfollowedStore.get)
  const suggested = [
    ...unfollowed.map((person) => ({ person, sub: 'Vous ne le suivez plus' })),
    ...(people.data || []).map((a) => ({ person: toPerson(a, a.id), sub: a.reason || a.bio || `@${toPerson(a, a.id).handle}` })),
  ].filter((x, i, l) => l.findIndex((y) => y.person.id === x.person.id) === i).slice(0, 5)
  const combinedQ = useApi('aside:combined', () => fetchFeed({ mediaType: 'combined', limit: 6 }), 120_000)
  const combined = [...(combinedQ.data || [])].sort((a, b) => b.likes + b.commentCount - (a.likes + a.commentCount))[0]
  return (
    <div className="bn-rail">
      <section className="bn-rail__section bn-rail__section--people" aria-labelledby="rail-people">
        <h2 id="rail-people" className="bn-rail__title">Des personnes à découvrir</h2>
        {people.loading && !people.data && !suggested.length ? [0, 1, 2].map((k) => (
          <div key={k} className="bn-rail__account" aria-hidden="true"><span className="bn-skel bn-skel--round" /><span className="bn-rail__account-id"><span className="bn-skel" style={{ width: '60%' }} /><span className="bn-skel" style={{ width: '40%', marginTop: 6 }} /></span></div>
        )) : suggested.length ? suggested.map(({ person, sub }) => (
          <div key={person.id} className="bn-rail__account">
            <Link to={`/u/${person.handle}`} className="bn-rail__link" aria-label={`Profil de ${person.name}`}><Avatar person={person} size={36} /></Link>
            <div className="bn-rail__account-id">
              <Link to={`/u/${person.handle}`} className="bn-rail__account-name bn-rail__link">{person.name}<VerifiedMark show={person.verified} /></Link>
              <span className="bn-rail__account-sub">{sub}</span>
            </div>
            <LiveFollow person={person} />
          </div>
        )) : <p className="bn-rail__meta">Aucune suggestion pour le moment.</p>}
      </section>
      {combined ? (
        <section className="bn-rail__section" aria-labelledby="rail-combined">
          <h2 id="rail-combined" className="bn-rail__title">Combinés à découvrir</h2>
          <Link to={`/combine/lecture?id=${combined.id}`} className="bn-rail__link bn-rail__combined">
            {combined.media?.src ? <img className="bn-rail__cover" src={combined.media.src} alt={`Couverture du Combiné « ${parseCombined(combined)?.title || ''} »`} loading="lazy" /> : <span className="bn-rail__cover bn-rail__cover--empty" aria-hidden="true">COMBINÉ</span>}
            <p className="bn-rail__body">{parseCombined(combined)?.title || combined.text || 'Combiné'}</p>
          </Link>
          <p className="bn-rail__meta">{combined.author.name} · {parseCombined(combined)?.parts.length ?? 0} partie{(parseCombined(combined)?.parts.length ?? 0) > 1 ? 's' : ''}</p>
          <Link to="/home?onglet=combines" onClick={() => sessionStorage.setItem('brainet_feed_tab', 'Combinés')} className="bn-rail__muted bn-rail__link">Voir tous les Combinés</Link>
        </section>
      ) : null}
      {groups.data?.length ? (
        <section className="bn-rail__section" aria-labelledby="rail-communities">
          <h2 id="rail-communities" className="bn-rail__title">Trouvez votre communauté</h2>
          {groups.data.slice(0, 3).map((c) => (
            <div key={c.id} style={{ display: 'contents' }}>
              <Link to={`/messages/communautes/${c.id}`} className="bn-rail__name bn-rail__link">{c.name}</Link>
              <p className="bn-rail__meta">{c.reason || `${c.member_count ?? 0} membre${(c.member_count ?? 0) > 1 ? 's' : ''}`}</p>
            </div>
          ))}
          <Link to="/messages/communautes/decouvrir" className="bn-rail__muted bn-rail__link">Voir toutes les communautés</Link>
        </section>
      ) : null}
      <section className="bn-rail__section bn-rail__section--activity" aria-labelledby="rail-activity">
        <h2 id="rail-activity" className="bn-rail__title">À retrouver</h2>
        <Link to="/notifications" className="bn-rail__muted bn-rail__link">{last ? last.title || last.message || last.body || 'Nouvelle notification' : 'Aucune nouvelle activité.'}</Link>
        <p className="bn-rail__small">
          <Link to="/help" className="bn-rail__link">Centre d’aide</Link> · <Link to="/help/regles" className="bn-rail__link">Règles</Link> ·{' '}
          <Link to="/help/confidentialite" className="bn-rail__link">Confidentialité</Link> ·{' '}
          <Link to="/cookies" className="bn-rail__link">Cookies</Link> ·{' '}
          <button type="button" className="bn-rail__link bn-rail__linkbtn" onClick={openCookieSettings}>Gérer les cookies</button>
        </p>
        <p className="bn-rail__small">© {new Date().getFullYear()} Brainet</p>
      </section>
    </div>
  )
}

/** Colonne « Découvertes et activité » de l’accueil (W-013). */
export function FeedAside() {
  if (!window.location.pathname.startsWith('/screen')) return <LiveAside />
  return (
    <div className="bn-rail">
      <section className="bn-rail__section bn-rail__section--people" aria-labelledby="rail-people">
        <h2 id="rail-people" className="bn-rail__title">Des personnes à découvrir</h2>
        {suggestedAccounts.map(({ person, subtitle }) => (
          <div key={person.id} className="bn-rail__account">
            <Link to={`/u/${person.handle}`} className="bn-rail__link" aria-label={`Profil de ${person.name}`}>
              <Avatar person={person} size={36} />
            </Link>
            <div className="bn-rail__account-id">
              <Link to={`/u/${person.handle}`} className="bn-rail__account-name bn-rail__link">{person.name}</Link>
              <span className="bn-rail__account-sub">{subtitle}</span>
            </div>
            <FollowText person={person} />
          </div>
        ))}
      </section>

      <section className="bn-rail__section" aria-labelledby="rail-combined">
        <h2 id="rail-combined" className="bn-rail__title">Combinés à découvrir</h2>
        <Link to="/combine/lecture" className="bn-rail__link" style={{ display: 'contents' }}>
          <img className="bn-rail__cover" src={combinedHighlight.cover} alt="Couverture du Combiné « Carnets du littoral »" loading="lazy" />
          <p className="bn-rail__body">{combinedHighlight.title}</p>
        </Link>
        <p className="bn-rail__meta">{combinedHighlight.meta}</p>
      </section>

      <section className="bn-rail__section" aria-labelledby="rail-communities">
        <h2 id="rail-communities" className="bn-rail__title">Trouvez votre communauté</h2>
        {recommendedCommunities.map((c) => (
          <div key={c.name} style={{ display: 'contents' }}>
            <Link to="/messages/communautes/regards-du-monde/decouvrir" className="bn-rail__name bn-rail__link">{c.name}</Link>
            <p className="bn-rail__meta">{c.meta}</p>
          </div>
        ))}
      </section>

      <section className="bn-rail__section bn-rail__section--activity" aria-labelledby="rail-activity">
        <h2 id="rail-activity" className="bn-rail__title">À retrouver</h2>
        <Link to="/notifications" className="bn-rail__muted bn-rail__link">Léa a répondu à votre commentaire.</Link>
        <p className="bn-rail__small">
          <Link to="/help" className="bn-rail__link">Centre d’aide</Link> · <Link to="/help/regles" className="bn-rail__link">Règles</Link> ·{' '}
          <Link to="/help/confidentialite" className="bn-rail__link">Confidentialité</Link> ·{' '}
          <Link to="/cookies" className="bn-rail__link">Cookies</Link> ·{' '}
          <button type="button" className="bn-rail__link bn-rail__linkbtn" onClick={openCookieSettings}>Gérer les cookies</button>
        </p>
        <p className="bn-rail__small">© 2026 Brainet</p>
      </section>
    </div>
  )
}

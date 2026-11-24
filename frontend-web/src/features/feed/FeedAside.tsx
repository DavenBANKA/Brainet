import { combinedHighlight, recommendedCommunities, suggestedAccounts } from '../../data/feed'
import { Link } from 'react-router-dom'
import type { Person } from '../../data/people'
import { toast, useFollow } from '../../lib/store'
import { useState } from 'react'
import { api } from '../../lib/api'
import { useApi } from '../../lib/useApi'
import { fetchNotifications, toggleFollow, toPerson, type ApiAuthor } from '../../lib/brainet'
import { Avatar } from '../../ui/Avatar'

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
        try { await toggleFollow(person.id); toast(on ? `Vous ne suivez plus ${person.name}` : `Vous suivez ${person.name}`) }
        catch (e) { setOn(on); toast(e instanceof Error ? e.message : 'Action impossible') }
      }}>
      {on ? 'Suivi' : 'Suivre'}
    </button>
  )
}

/** Colonne de l’accueil branchée sur l’API : suggestions, communautés publiques, dernière activité. */
function LiveAside() {
  const people = useApi('aside:people', () => api<(ApiAuthor & { bio?: string | null })[]>('/social/search/suggestions?limit=4'), 120_000)
  const groups = useApi('groups:public', () => api<{ id: string; name: string; member_count?: number; description?: string | null }[]>('/students/groups/public'), 120_000)
  const notifs = useApi('aside:notifs', fetchNotifications, 60_000)
  const last = (notifs.data || [])[0]
  return (
    <div className="bn-rail">
      {people.data?.length ? (
        <section className="bn-rail__section bn-rail__section--people" aria-labelledby="rail-people">
          <h2 id="rail-people" className="bn-rail__title">Des personnes à découvrir</h2>
          {people.data.map((a) => {
            const person = toPerson(a, a.id)
            return (
              <div key={person.id} className="bn-rail__account">
                <Link to={`/u/${person.handle}`} className="bn-rail__link" aria-label={`Profil de ${person.name}`}><Avatar person={person} size={36} /></Link>
                <div className="bn-rail__account-id">
                  <Link to={`/u/${person.handle}`} className="bn-rail__account-name bn-rail__link">{person.name}</Link>
                  <span className="bn-rail__account-sub">{a.bio || `@${person.handle}`}</span>
                </div>
                <LiveFollow person={person} />
              </div>
            )
          })}
        </section>
      ) : null}
      {groups.data?.length ? (
        <section className="bn-rail__section" aria-labelledby="rail-communities">
          <h2 id="rail-communities" className="bn-rail__title">Trouvez votre communauté</h2>
          {groups.data.slice(0, 3).map((c) => (
            <div key={c.id} style={{ display: 'contents' }}>
              <Link to={`/messages/communautes/${c.id}`} className="bn-rail__name bn-rail__link">{c.name}</Link>
              <p className="bn-rail__meta">{c.member_count ?? 0} membre{(c.member_count ?? 0) > 1 ? 's' : ''}</p>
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
          <Link to="/help/confidentialite" className="bn-rail__link">Confidentialité</Link>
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
          <Link to="/help/confidentialite" className="bn-rail__link">Confidentialité</Link>
        </p>
        <p className="bn-rail__small">© 2026 Brainet</p>
      </section>
    </div>
  )
}

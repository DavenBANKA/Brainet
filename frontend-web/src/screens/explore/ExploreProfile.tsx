import { BadgeCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { people } from '../../data/people'
import '../../features/explore/explore.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'

type ExploreProfileProps = {
  /** Requête d’origine, pour « ← Retour aux résultats · … ». */
  query?: string
}

/** W-031 — Accès à un profil public depuis la recherche (profil d’Ama Mensah, badge payant). */
export function ExploreProfile({ query = 'océan' }: ExploreProfileProps) {
  const ama = people.ama
  const [following, setFollowing] = useState(false)
  return (
    <AppLayout
      section="explore"
      navTone="public"
      aside={
        <div className="bn-profile-context">
          <h2 className="bn-public-context__title">À propos de ce profil</h2>
          <p className="bn-public-context__text">Ama partage publiquement ses photographies. Son badge correspond à un abonnement payant.</p>
          <p className="bn-public-context__legal">
            <Link to="/help">Brainet</Link> · <Link to="/help/confidentialite">Confidentialité</Link> · <Link to="/help/conditions">Conditions</Link>
          </p>
        </div>
      }
    >
      <div className="bn-public-profile">
        <div className="bn-public-profile__context">
          <h1 className="bn-public-profile__page">Explorer</h1>
          <Link to={`/explore/recherche?q=${encodeURIComponent(query)}&onglet=personnes`} className="bn-public-profile__back">
            ← Retour aux résultats · {query}
          </Link>
        </div>

        <section className="bn-public-profile__card" aria-label={`Profil de ${ama.name}`}>
          <div className="bn-public-profile__identity">
            <Avatar person={ama} size={88} className="bn-public-profile__avatar" decorative={false} />
            <div className="bn-public-profile__names">
              <h2 className="bn-public-profile__name">
                {ama.name}
                <span className="bn-public-profile__badge" title="Badge — abonnement payant">
                  <BadgeCheck size={17} strokeWidth={2} aria-label="Badge — abonnement payant" />
                </span>
              </h2>
              <p className="bn-public-profile__handle">@{ama.handle}</p>
            </div>
          </div>
          <p className="bn-public-profile__bio">Photographe à Cape Coast. Les couleurs d’un matin calme.</p>
          <p className="bn-public-profile__stats">{'48 publications     2,4 k abonnés     318 abonnements'}</p>
          <div className="bn-public-profile__actions">
            <button
              type="button"
              className={'bn-public-profile__follow' + (following ? ' is-following' : '')}
              aria-pressed={following}
              onClick={() => setFollowing((f) => !f)}
            >
              {following ? 'Abonné' : 'Suivre'}
            </button>
          </div>
          <p className="bn-public-profile__note">Profil public · Abonnement payant</p>
        </section>

        <div className="bn-public-profile__tabs" role="tablist" aria-label="Contenus du profil">
          <button type="button" role="tab" aria-selected="true" className="bn-public-profile__tab is-active">
            Publications
          </button>
        </div>

        <article className="bn-public-profile__post">
          <img src="/media/photos/cape-coast-profile.webp" alt="Pirogues sur la plage de Cape Coast, Ghana" width={331} height={214} loading="lazy" />
          <div className="bn-public-profile__post-text">
            <h3 className="bn-public-profile__post-title">Les couleurs d’un matin calme.</h3>
            <p className="bn-public-profile__post-caption">Cape Coast, Ghana · Les couleurs d’un matin calme. #RegardsDuMonde</p>
            <p className="bn-public-profile__post-date">
              <time dateTime="2026-10-05">5 octobre 2026</time>
            </p>
            <Link to="/p/post-cape-coast" className="bn-public-profile__post-link">
              Voir la publication
            </Link>
          </div>
        </article>
      </div>
    </AppLayout>
  )
}

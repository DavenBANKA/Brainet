import { combinedHighlight, recommendedCommunities, suggestedAccounts } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'

/** Colonne « Découvertes et activité » de l’accueil (W-013). */
export function FeedAside() {
  return (
    <div className="bn-rail">
      <section className="bn-rail__section bn-rail__section--people" aria-labelledby="rail-people">
        <h2 id="rail-people" className="bn-rail__title">Des personnes à découvrir</h2>
        {suggestedAccounts.map(({ person, subtitle }) => (
          <div key={person.id} className="bn-rail__account">
            <Avatar person={person} size={36} />
            <div className="bn-rail__account-id">
              <span className="bn-rail__account-name">{person.name}</span>
              <span className="bn-rail__account-sub">{subtitle}</span>
            </div>
            <button type="button" className="bn-rail__follow" aria-label={`Suivre ${person.name}`}>
              Suivre
            </button>
          </div>
        ))}
      </section>

      <section className="bn-rail__section" aria-labelledby="rail-combined">
        <h2 id="rail-combined" className="bn-rail__title">Combinés à découvrir</h2>
        <img className="bn-rail__cover" src={combinedHighlight.cover} alt="Couverture du Combiné « Carnets du littoral »" loading="lazy" />
        <p className="bn-rail__body">{combinedHighlight.title}</p>
        <p className="bn-rail__meta">{combinedHighlight.meta}</p>
      </section>

      <section className="bn-rail__section" aria-labelledby="rail-communities">
        <h2 id="rail-communities" className="bn-rail__title">Trouvez votre communauté</h2>
        {recommendedCommunities.map((c) => (
          <div key={c.name} style={{ display: 'contents' }}>
            <p className="bn-rail__name">{c.name}</p>
            <p className="bn-rail__meta">{c.meta}</p>
          </div>
        ))}
      </section>

      <section className="bn-rail__section bn-rail__section--activity" aria-labelledby="rail-activity">
        <h2 id="rail-activity" className="bn-rail__title">À retrouver</h2>
        <p className="bn-rail__muted">Léa a répondu à votre commentaire.</p>
        <p className="bn-rail__small">Centre d’aide · Règles · Confidentialité</p>
        <p className="bn-rail__small">© 2026 Brainet</p>
      </section>
    </div>
  )
}

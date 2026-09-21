import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Check, ChevronRight } from 'lucide-react';
import BadgeIcon from '../components/BadgeIcon';
import './BadgesPage.css';

const BLUE_TIERS = [
  {
    id: 'blue-1',
    name: 'Essentiel',
    price: 5,
    blurb: 'Entrée dans l’écosystème vérifié : visibilité de base et accès aux fonctions sociales prioritaires.',
    perks: ['Badge bleu affiché sur le profil', 'File d’attente support standard', 'Mises à jour produit']
  },
  {
    id: 'blue-2',
    name: 'Avancé',
    price: 15,
    blurb: 'Pour les profils actifs : meilleure visibilité dans les recherches et options de personnalisation.',
    perks: ['Tout Essentiel', 'Mise en avant modérée dans le fil', 'Personnalisation du profil étendue']
  },
  {
    id: 'blue-3',
    name: 'Élite',
    price: 60,
    blurb: 'Expérience complète réservée aux membres les plus engagés sur Brainet.',
    perks: ['Tout Avancé', 'Priorité sur les nouveautés IA', 'Support prioritaire & statut distinctif']
  }
];

const BadgesPage = () => {
  const navigate = useNavigate();

  return (
    <div className="badges-page badges-page--blue">
      <button type="button" className="badges-back" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} />
        Retour
      </button>

      <header className="badges-hero badges-hero--blue">
        <p className="badges-kicker">Offres particuliers</p>
        <h1 className="badges-title">Badges bleus</h1>
        <p className="badges-lead">
          Trois niveaux de badge vérifié bleu, du premier pas à l’expérience la plus complète. Tarifs transparents,
          facturation et activation gérées par Brainet après validation de votre demande.
        </p>
      </header>

      <section className="badges-pricing" aria-label="Offres badge bleu">
        <p className="badges-pricing-hint">Faites défiler pour comparer les offres</p>
        <div className="badges-pricing-grid">
          {BLUE_TIERS.map((tier, index) => (
            <article key={tier.id} className={`badges-tier-card ${index === 2 ? 'badges-tier-card--featured' : ''}`}>
              {index === 2 && <span className="badges-tier-ribbon">Le plus complet</span>}
              <div className="badges-tier-visual">
                <BadgeIcon type="verified" size={72} showTooltip={false} />
              </div>
              <h2 className="badges-tier-name">{tier.name}</h2>
              <p className="badges-tier-price">
                <span className="badges-tier-amount">{tier.price}</span>
                <span className="badges-tier-currency">€</span>
                <span className="badges-tier-period">TTC · offre indicative</span>
              </p>
              <p className="badges-tier-blurb">{tier.blurb}</p>
              <ul className="badges-tier-perks">
                {tier.perks.map((line) => (
                  <li key={line}>
                    <Check size={16} strokeWidth={2.5} aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="badges-tier-cta"
                onClick={() => navigate('/dashboard/feedback')}
              >
                Demander ce niveau
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="badges-enterprise-cta" aria-labelledby="entreprise-cta-title">
        <div className="badges-enterprise-cta-inner">
          <div className="badges-enterprise-cta-copy">
            <span className="badges-enterprise-cta-kicker">Organisations</span>
            <h2 id="entreprise-cta-title">Badges jaunes entreprise</h2>
            <p>
              Comptes certifiés pour les équipes, les marques et les structures professionnelles : offres dédiées,
              facturation et accompagnement commercial.
            </p>
          </div>
          <button
            type="button"
            className="badges-enterprise-cta-btn"
            onClick={() => navigate('/dashboard/badges/entreprise')}
          >
            <Building2 size={20} strokeWidth={2} aria-hidden />
            Voir les badges entreprise
            <ChevronRight size={18} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </section>
    </div>
  );
};

export default BadgesPage;

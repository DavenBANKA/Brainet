import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft } from 'lucide-react';
import BadgeIcon from '../components/BadgeIcon';
import './BadgesPage.css';

const GOLD_TIERS = [
  {
    id: 'ent-1',
    name: 'Business',
    price: 150,
    blurb: 'Certification entreprise pour PME et équipes : visibilité professionnelle, pages organisation et support dédié.',
    perks: ['Badge or entreprise sur le profil & la page org.', 'Vérification légale légère', 'Support commercial 5j/7']
  },
  {
    id: 'ent-2',
    name: 'Enterprise+',
    price: 1000,
    blurb: 'Pour grands comptes et partenariats : déploiement, intégrations et relation prioritaire avec Brainet.',
    perks: ['Tout Business', 'Account manager & SLA renforcé', 'Options API / intégrations sur devis']
  }
];

const BadgesEnterprisePage = () => {
  const navigate = useNavigate();

  return (
    <div className="badges-page badges-page--gold">
      <div className="badges-top-nav">
        <button type="button" className="badges-back" onClick={() => navigate('/dashboard/badges')}>
          <ChevronLeft size={18} />
          Badges bleus
        </button>
        <button type="button" className="badges-back badges-back--ghost" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
          Retour
        </button>
      </div>

      <header className="badges-hero badges-hero--gold">
        <p className="badges-kicker">Offres organisations</p>
        <h1 className="badges-title">Badges jaunes entreprise</h1>
        <p className="badges-lead">
          Deux niveaux de certification or pour les entreprises et institutions. Tarifs annuels indicatifs ; devis et
          contrat adaptés à votre structure après prise de contact.
        </p>
      </header>

      <section className="badges-pricing badges-pricing--gold" aria-label="Offres badge entreprise">
        <p className="badges-pricing-hint">Faites défiler pour comparer les offres</p>
        <div className="badges-pricing-grid badges-pricing-grid--two">
          {GOLD_TIERS.map((tier, index) => (
            <article key={tier.id} className={`badges-tier-card badges-tier-card--gold ${index === 1 ? 'badges-tier-card--featured-gold' : ''}`}>
              {index === 1 && <span className="badges-tier-ribbon badges-tier-ribbon--gold">Partenaire</span>}
              <div className="badges-tier-visual badges-tier-visual--gold">
                <BadgeIcon type="enterprise" size={72} showTooltip={false} />
              </div>
              <h2 className="badges-tier-name">{tier.name}</h2>
              <p className="badges-tier-price badges-tier-price--gold">
                <span className="badges-tier-amount">{tier.price.toLocaleString('fr-FR')}</span>
                <span className="badges-tier-currency">€</span>
                <span className="badges-tier-period"> / an</span>
              </p>
              <p className="badges-tier-blurb">{tier.blurb}</p>
              <ul className="badges-tier-perks badges-tier-perks--gold">
                {tier.perks.map((line) => (
                  <li key={line}>
                    <Check size={16} strokeWidth={2.5} aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="badges-tier-cta badges-tier-cta--gold"
                onClick={() => navigate('/dashboard/feedback')}
              >
                Contacter les ventes
              </button>
            </article>
          ))}
        </div>
      </section>

      <p className="badges-legal-note">
        Les montants sont communiqués à titre indicatif. Souscription soumise à validation Brainet et conditions
        contractuelles.
      </p>
    </div>
  );
};

export default BadgesEnterprisePage;

import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Values = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Nos Valeurs | Brainet"
        description="Les valeurs de Brainet : excellence radicale, innovation souveraine, inclusion d'élite et transparence auditée."
        url="https://www.lebrainet.com/values"
      />
      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div>
          <h1>Nos Valeurs</h1>
          <p className="legal-page__hero-sub">Les Piliers de notre Excellence</p>
        </header>

        <section className="legal-page__section">
          <h2>Core Principles</h2>
          <p>Une gouvernance éthique et technologique au service de l'expertise souveraine.</p>
        </section>

        <section className="legal-page__section">
          <h2>Les Quatre Piliers</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Excellence Radicale</h3>
              <p>Zéro compromis sur la rigueur et la précision technologique. Chaque détail compte.</p>
            </div>
            <div className="legal-page__card">
              <h3>Innovation Souveraine</h3>
              <p>Utiliser l'IA pour libérer le potentiel humain, pas pour le remplacer. La technologie au service de l'humain.</p>
            </div>
            <div className="legal-page__card">
              <h3>Inclusion d'Élite</h3>
              <p>L'excellence pour tous, indépendamment des frontières géographiques ou des moyens financiers.</p>
            </div>
            <div className="legal-page__card">
              <h3>Transparence Auditée</h3>
              <p>Communication ouverte sur nos processus et résultats certifiés. La confiance se gagne par la clarté.</p>
            </div>
          </div>
        </section>

        <div className="legal-page__footer-contact">
          <p>Alignez votre futur avec nos valeurs : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
        </div>
      </div>
      <PublicLegalStrip />
    </div>
  );
};

export default Values;
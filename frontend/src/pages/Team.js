import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Team = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Notre Équipe | Brainet"
        description="L'équipe Brainet : une coalition mondiale d'ingénieurs, de créateurs et de chercheurs dédiés à votre expérience."
        url="https://www.lebrainet.com/team"
      />
      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
          <h1>Notre Équipe</h1>
          <p className="legal-page__hero-sub">L'intelligence derrière la Technologie</p>
        </header>

        <section className="legal-page__section">
          <h2>Collectif d'Experts</h2>
          <p>Une coalition mondiale d'ingénieurs, de créateurs et de chercheurs dédiés à votre expérience. Chaque aspect de votre parcours Brainet est le fruit d'une collaboration entre les esprits les plus brillants des secteurs technologique et créatif.</p>
        </section>

        <section className="legal-page__section">
          <h2>Départements d'Expertise</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>IA & Systèmes</h3>
              <p>Conception des algorithmes souverains et de l'architecture centrale de Brainet.</p>
            </div>
            <div className="legal-page__card">
              <h3>Produit & Expérience</h3>
              <p>Conception des parcours utilisateur et des fonctionnalités basées sur les comportements sociaux.</p>
            </div>
            <div className="legal-page__card">
              <h3>Design d'Expérience</h3>
              <p>Interface et interactions haute résolution pour une navigation fluide et intuitive.</p>
            </div>
            <div className="legal-page__card">
              <h3>Gouvernance & Audit</h3>
              <p>Garantie du respect des standards internationaux et de la cybersécurité.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Nous Rejoindre</h2>
          <p>Nous recherchons en permanence des talents pour bâtir le futur des connexions professionnelles.</p>
          <div className="legal-page__footer-contact">
            <p>Candidatures : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
          </div>
        </section>
      </div>
      <PublicLegalStrip />
    </div>
  );
};

export default Team;
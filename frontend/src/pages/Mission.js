import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Mission = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Notre Mission | Brainet"
        description="La mission de Brainet : démocratiser l'excellence numérique en Afrique et dans le monde. Éliminer les barrières entre les professionnels avec l'IA."
        url="https://www.lebrainet.com/mission"
      />
      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></div>
          <h1>Notre Mission</h1>
          <p className="legal-page__hero-sub">Démocratiser l'Excellence Numérique</p>
        </header>

        <section className="legal-page__section">
          <h2>Notre Engagement</h2>
          <div className="legal-page__highlight">
            <p>Éliminer les barrières entre les individus en offrant à chacun les outils d'une connexion authentique et d'une visibilité professionnelle absolue.</p>
          </div>
          <p>Brainet ne se contente pas de mettre en relation. Nous construisons des ponts entre les talents et les opportunités, en utilisant l'IA pour ramener l'équité au cœur des interactions sociales.</p>
        </section>

        <section className="legal-page__section">
          <h2>Piliers Fondamentaux</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Inclusion Radicale</h3>
              <p>Accessible partout, sans contrainte de ressources ou de situation géographique.</p>
            </div>
            <div className="legal-page__card">
              <h3>Excellence Certifiée</h3>
              <p>Maintenir les standards les plus élevés pour garantir la qualité de votre réseau et de vos échanges.</p>
            </div>
            <div className="legal-page__card">
              <h3>Crédibilité</h3>
              <p>Partenariats avec les acteurs majeurs de l'industrie pour des opportunités reconnues.</p>
            </div>
            <div className="legal-page__card">
              <h3>Agilité</h3>
              <p>Cycles de connexion rapides et ultra-efficaces grâce à l'IA.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Impact</h2>
          <p><strong>10 000+</strong> carrières transformées grâce à notre communauté. Chaque ascension est le moteur de notre mission.</p>
        </section>

        <div className="legal-page__footer-contact">
          <p>Rejoignez la communauté : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
        </div>
      </div>
      <PublicLegalStrip />
    </div>
  );
};

export default Mission;
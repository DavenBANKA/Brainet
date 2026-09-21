import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Vision = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Notre Vision | Brainet"
        description="Découvrez la vision de Brainet : construire le réseau social professionnel de nouvelle génération, où les connexions créent des opportunités infinies."
        url="https://www.lebrainet.com/vision"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <h1>Notre Vision</h1>
          <p className="legal-page__hero-sub">Un réseau où chaque connexion crée une opportunité</p>
        </header>

        <section className="legal-page__section">
          <h2>Horyzons 2030</h2>
          <div className="legal-page__highlight">
            <p>Devenir le réseau social professionnel de référence en Afrique et dans le monde, en connectant les talents, les idées et les opportunités.</p>
          </div>
          <p>Nous croyons que chaque individu possède un potentiel unique qui ne demande qu'à être révélé par les bonnes rencontres et les bonnes conversations. Notre vision est de créer un écosystème digital où les professionnels se connectent, partagent et grandissent ensemble.</p>
          <p>Brainet n'est pas un simple réseau social — c'est une communauté vivante où les échanges sont authentiques, où chaque membre est valorisé, et où les relations professionnelles se construisent sur la confiance et l'entraide.</p>
        </section>

        <section className="legal-page__section">
          <h2>Nos piliers stratégiques</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Connexions Intelligentes</h3>
              <p>Un algorithme qui comprend vos centres d'intérêt et vous connecte avec les bonnes personnes au bon moment.</p>
            </div>
            <div className="legal-page__card">
              <h3>Communautés Sans Frontières</h3>
              <p>Des espaces d'échange où les professionnels du monde entier se retrouvent autour de passions et d'objectifs communs.</p>
            </div>
            <div className="legal-page__card">
              <h3>Innovation Permanente</h3>
              <p>R&D constante sur les fonctionnalités sociales pour repousser les limites de ce qu'un réseau peut offrir.</p>
            </div>
            <div className="legal-page__card">
              <h3>Expérience Premium</h3>
              <p>Une interface soignée, des outils puissants et une attention particulière à chaque détail de l'expérience utilisateur.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Le réseau du futur</h2>
          <p>Notre vision est de créer un écosystème où chaque professionnel peut s'exprimer librement, partager ses idées, découvrir de nouvelles opportunités et bâtir un réseau solide — le tout accompagné par une IA qui enrichit l'expérience sans la remplacer.</p>
          <p>Nous voulons que chaque personne, quel que soit son parcours ou sa localisation, puisse accéder à une communauté de qualité et construire des relations qui changent concrètement sa vie professionnelle et personnelle.</p>
        </section>

        <div className="legal-page__footer-contact">
          <p>Prêt à rejoindre le réseau ? <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
        </div>
      </div>

      <PublicLegalStrip />

      <style>{`
        .legal-page { background: #fff; min-height: 100vh; display: flex; flex-direction: column; }
        .legal-page__inner { max-width: 800px; margin: 0 auto; padding: 80px 24px 40px; flex: 1; }
        .legal-page__hero { text-align: center; margin-bottom: 60px; }
        .legal-page__hero-icon { width: 72px; height: 72px; margin: 0 auto 20px; background: #0a0a0a; border-radius: 18px; display: flex; align-items: center; justify-content: center; color: #fff; }
        .legal-page__hero h1 { font-size: 2.8rem; font-weight: 800; letter-spacing: -0.03em; color: #0a0a0a; margin: 0 0 12px; line-height: 1.15; }
        .legal-page__hero-sub { font-size: 1.15rem; color: #6b7280; margin: 0; }
        .legal-page__section { margin-bottom: 48px; }
        .legal-page__section h2 { font-size: 1.5rem; font-weight: 700; color: #0a0a0a; margin: 0 0 16px; padding-bottom: 12px; border-bottom: 2px solid #f3f4f6; }
        .legal-page__section p { line-height: 1.8; color: #4b5563; margin: 0 0 12px; font-size: 0.95rem; }
        .legal-page__highlight { background: #f9fafb; border-left: 4px solid #0a0a0a; padding: 24px; border-radius: 0 12px 12px 0; margin: 16px 0; }
        .legal-page__highlight p { font-size: 1.05rem; color: #1f2937; margin: 0; font-weight: 500; }
        .legal-page__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin: 16px 0; }
        .legal-page__card { background: #f9fafb; border: 1px solid #f3f4f6; border-radius: 12px; padding: 24px; transition: box-shadow .2s; }
        .legal-page__card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
        .legal-page__card h3 { font-size: 1rem; font-weight: 700; color: #0a0a0a; margin: 0 0 8px; }
        .legal-page__card p { font-size: 0.9rem; color: #6b7280; margin: 0; line-height: 1.6; }
        .legal-page__footer-contact { margin-top: 32px; padding-top: 24px; border-top: 2px solid #f3f4f6; text-align: center; }
        .legal-page__footer-contact p { font-size: 0.95rem; color: #6b7280; margin: 0; }
        .legal-page__footer-contact a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default Vision;

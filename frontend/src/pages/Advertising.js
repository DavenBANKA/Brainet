import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Advertising = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Publicité sur Brainet"
        description="Solutions publicitaires Brainet Ads : formats, ciblage et mesure pour toucher une audience engagée sur le réseau social."
        url="https://www.lebrainet.com/advertising"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
          </div>
          <h1>Solutions Publicitaires</h1>
          <p className="legal-page__hero-sub">Atteignez vos objectifs avec Brainet Ads</p>
        </header>

        <section className="legal-page__section">
          <h2>Pourquoi Brainet Ads ?</h2>
          <p>Brainet offre une plateforme publicitaire unique qui vous permet de toucher une audience hautement qualifiée et engagée. Nos solutions combinent ciblage précis, formats innovants et mesure de performance détaillée.</p>
        </section>

        <section className="legal-page__section">
          <h2>Avantages</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Audience engagée</h3>
              <p>Accédez à un réseau de professionnels actifs et de créateurs de contenu en quête de connexions pertinentes.</p>
            </div>
            <div className="legal-page__card">
              <h3>Ciblage précis</h3>
              <p>Ciblez par centres d'intérêt, secteur d'activité, localisation et comportement sur la plateforme.</p>
            </div>
            <div className="legal-page__card">
              <h3>ROI mesurable</h3>
              <p>Suivez vos performances en temps réel avec des analytics détaillés.</p>
            </div>
            <div className="legal-page__card">
              <h3>Solutions B2B</h3>
              <p>Options spécifiques pour le recrutement, les partenariats et la visibilité de marque.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Formats publicitaires</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Display</h3>
              <p>Bannières homepage, sidebar, interstitiels entre les publications du fil.</p>
            </div>
            <div className="legal-page__card">
              <h3>Contenu sponsorisé</h3>
              <p>Publications sponsorisées dans le feed, partenariats avec créateurs et études de cas.</p>
            </div>
            <div className="legal-page__card">
              <h3>Email marketing</h3>
              <p>Newsletters sponsorisées, emails dédiés, inclusions dans les récapitulatifs hebdomadaires.</p>
            </div>
            <div className="legal-page__card">
              <h3>Vidéo</h3>
              <p>Pre-roll 15-30s, mid-roll dans les vidéos longues, vidéos sponsorisées dans le feed.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Options de ciblage</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card"><h3>Démographique</h3><p>Âge, sexe, localisation, langue</p></div>
            <div className="legal-page__card"><h3>Professionnel</h3><p>Secteur, fonction, centres d'intérêt</p></div>
            <div className="legal-page__card"><h3>Comportemental</h3><p>Communautés suivies, interactions récentes</p></div>
            <div className="legal-page__card"><h3>Retargeting</h3><p>Utilisateurs ayant interagi avec votre marque</p></div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Contact commercial</h2>
          <div className="legal-page__footer-contact">
            <p>Email : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a> — Tél : +228 91596788</p>
          </div>
        </section>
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
        .legal-page__section a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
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

export default Advertising;

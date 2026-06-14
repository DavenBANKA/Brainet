import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const AdPreferences = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Préférences Publicitaires | Brainet"
        description="Gérez vos préférences publicitaires sur Brainet : publicités personnalisées, cookies, ciblage comportemental."
        url="https://www.lebrainet.com/ad-preferences"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </div>
          <h1>Préférences Publicitaires</h1>
          <p className="legal-page__hero-sub">Contrôlez votre expérience publicitaire</p>
        </header>

        <section className="legal-page__section">
          <h2>Gestion de vos préférences</h2>
          <p>Nous respectons votre vie privée et vous offrons un contrôle total sur votre expérience publicitaire. Cette page vous permet de gérer vos préférences concernant les publicités que vous voyez.</p>
        </section>

        <section className="legal-page__section">
          <h2>Types de publicités</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Personnalisées</h3>
              <p>Basées sur vos intérêts et votre activité sur Brainet pour une expérience plus pertinente.</p>
            </div>
            <div className="legal-page__card">
              <h3>Cookies publicitaires</h3>
              <p>Mesurent l'efficacité des publicités et limitent leur fréquence d'affichage.</p>
            </div>
            <div className="legal-page__card">
              <h3>Ciblage comportemental</h3>
              <p>Basé sur votre navigation et vos interactions avec la plateforme.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Données collectées</h2>
          <ul className="legal-page__list">
            <li>Pages visitées et contenu consulté</li>
            <li>Publications, communautés et profils consultés</li>
            <li>Interactions avec les publicités (clics, vues)</li>
            <li>Informations démographiques (âge, localisation générale)</li>
            <li>Type d'appareil et navigateur utilisés</li>
          </ul>
        </section>

        <section className="legal-page__section">
          <h2>Comment ça fonctionne ?</h2>
          <p>Nous utilisons des algorithmes pour analyser votre comportement (publications consultées, interactions, communautés suivies) et vous proposer des publicités alignées avec vos centres d'intérêt.</p>
        </section>

        <section className="legal-page__section">
          <h2>Retrait et désactivation</h2>
          <p>Vous pouvez à tout moment désactiver les publicités personnalisées depuis les paramètres de votre compte. Notez que cela ne réduira pas le nombre de publicités, mais elles seront moins pertinentes.</p>
          <p>Pour gérer les cookies, utilisez les paramètres de votre navigateur ou consultez notre <a href="/privacy">politique de confidentialité</a>.</p>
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
        .legal-page__list { list-style: none; padding: 0; margin: 14px 0; }
        .legal-page__list li { padding: 10px 0 10px 24px; position: relative; color: #4b5563; font-size: 0.95rem; line-height: 1.6; border-bottom: 1px solid #f9fafb; }
        .legal-page__list li::before { content: ''; position: absolute; left: 0; top: 16px; width: 8px; height: 8px; background: #0a0a0a; border-radius: 50%; opacity: 0.3; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default AdPreferences;

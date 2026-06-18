import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Privacy = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Politique de confidentialité | Brainet"
        description="Politique de confidentialité Brainet : données collectées, finalités, droits RGPD, sécurité et exercice de vos droits."
        url="https://www.lebrainet.com/privacy"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h1>Politique de confidentialité</h1>
          <p className="legal-page__hero-sub">Protection des données — Dernière mise à jour : 15 avril 2026</p>
        </header>

        <section className="legal-page__section">
          <h2>1. Responsable du traitement</h2>
          <p>Le responsable du traitement des données collectées via le Service est l'Éditeur de la plateforme Brainet. Pour toute question : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a>.</p>
        </section>

        <section className="legal-page__section">
          <h2>2. Données collectées</h2>
          <div className="legal-page__card-list">
            <div className="legal-page__card">
              <h3>Inscription</h3>
              <p>Identifiant, nom, prénom, email, photo de profil, numéro de téléphone (optionnel).</p>
            </div>
            <div className="legal-page__card">
              <h3>Usage</h3>
              <p>Publications, messages, interactions (likes, commentaires, abonnements), préférences.</p>
            </div>
            <div className="legal-page__card">
              <h3>Techniques</h3>
              <p>Adresse IP, type d'appareil et navigateur, journaux de sécurité et d'incident.</p>
            </div>
            <div className="legal-page__card">
              <h3>Volontaires</h3>
              <p>Messages au support, réponses aux enquêtes d'amélioration du produit.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>3. Finalités et bases légales</h2>
          <ul className="legal-page__list">
            <li><strong>Exécution du contrat</strong> — fourniture du compte, fil d'actualité, messagerie et fonctionnalités associées.</li>
            <li><strong>Intérêt légitime</strong> — sécurité du service, lutte contre la fraude et les abus, amélioration des performances, statistiques agrégées.</li>
            <li><strong>Obligations légales</strong> — conservation de certaines traces, réponse aux autorités compétentes.</li>
            <li><strong>Consentement</strong> — pour certaines communications ou cookies non essentiels (retirable à tout moment).</li>
          </ul>
        </section>

        <section className="legal-page__section">
          <h2>4. Destinataires des données</h2>
          <p>Les données sont accessibles aux équipes habilitées de l'Éditeur et à ses sous-traitants techniques (hébergeur, authentification, analyse d'audience) dans le respect de contrats encadrant la confidentialité et la conformité au RGPD.</p>
        </section>

        <section className="legal-page__section">
          <h2>5. Durée de conservation</h2>
          <p>Les données de compte sont conservées pendant la durée d'utilisation du Service, puis archivées ou supprimées après clôture du compte, sous réserve des obligations légales.</p>
        </section>

        <section className="legal-page__section">
          <h2>6. Sécurité</h2>
          <div className="legal-page__highlight">
            <p>L'Éditeur met en œuvre des mesures techniques et organisationnelles appropriées : chiffrement HTTPS, contrôle d'accès, sauvegardes, mise à jour des composants.</p>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>7. Vos droits RGPD</h2>
          <ul className="legal-page__list">
            <li>Droit d'accès et de rectification</li>
            <li>Droit à l'effacement (« droit à l'oubli »)</li>
            <li>Droit à la limitation du traitement</li>
            <li>Droit à la portabilité des données</li>
            <li>Droit d'opposition au traitement</li>
            <li>Droit de retirer votre consentement à tout moment</li>
            <li>Droit d'introduire une réclamation auprès de la CNIL</li>
          </ul>
          <p>Pour exercer vos droits : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
        </section>

        <section className="legal-page__section">
          <h2>8. Cookies et traceurs</h2>
          <p>Le Service peut utiliser des cookies strictement nécessaires au fonctionnement (session, sécurité) et, selon votre consentement, des cookies de mesure d'audience ou de personnalisation.</p>
        </section>

        <section className="legal-page__section">
          <h2>9. Évolution de la politique</h2>
          <p>Cette politique peut être mise à jour. La date de dernière mise à jour est indiquée en tête de document.</p>
        </section>
      </div>

      <PublicLegalStrip />

      <style>{`
        .legal-page { background: #fff; min-height: 100vh; display: flex; flex-direction: column; }
        .legal-page__inner { max-width: 800px; margin: 0 auto; padding: 80px 24px 40px; flex: 1; }
        .legal-page__hero { text-align: center; margin-bottom: 60px; }
        .legal-page__hero-icon { width: 72px; height: 72px; margin: 0 auto 20px; background: #0a0a0a; border-radius: 18px; display: flex; align-items: center; justify-content: center; color: #fff; }
        .legal-page__hero h1 { font-size: 2.8rem; font-weight: 800; letter-spacing: -0.03em; color: #0a0a0a; margin: 0 0 12px; line-height: 1.15; }
        .legal-page__hero-sub { font-size: 1rem; color: #6b7280; margin: 0; }
        .legal-page__section { margin-bottom: 40px; }
        .legal-page__section h2 { font-size: 1.35rem; font-weight: 700; color: #0a0a0a; margin: 0 0 14px; padding-bottom: 10px; border-bottom: 2px solid #f3f4f6; }
        .legal-page__section p { line-height: 1.8; color: #4b5563; margin: 0 0 10px; font-size: 0.95rem; }
        .legal-page__section a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        .legal-page__highlight { background: #f9fafb; border-left: 4px solid #0a0a0a; padding: 20px 24px; border-radius: 0 12px 12px 0; margin: 14px 0; }
        .legal-page__highlight p { color: #1f2937; margin: 0; font-weight: 500; }
        .legal-page__card-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin: 14px 0; }
        .legal-page__card { background: #f9fafb; border: 1px solid #f3f4f6; border-radius: 12px; padding: 20px; }
        .legal-page__card h3 { font-size: 0.95rem; font-weight: 700; color: #0a0a0a; margin: 0 0 6px; }
        .legal-page__card p { font-size: 0.88rem; color: #6b7280; margin: 0; line-height: 1.6; }
        .legal-page__list { list-style: none; padding: 0; margin: 14px 0; }
        .legal-page__list li { padding: 10px 0 10px 24px; position: relative; color: #4b5563; font-size: 0.95rem; line-height: 1.6; border-bottom: 1px solid #f9fafb; }
        .legal-page__list li::before { content: ''; position: absolute; left: 0; top: 16px; width: 8px; height: 8px; background: #0a0a0a; border-radius: 50%; opacity: 0.3; }
        .legal-page__list li strong { color: #0a0a0a; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__card-list { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default Privacy;
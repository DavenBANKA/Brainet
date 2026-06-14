import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Terms = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Conditions générales d'utilisation | Brainet"
        description="Conditions générales d'utilisation des services Brainet : compte, contenus, responsabilités et droits des utilisateurs."
        url="https://www.lebrainet.com/terms"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          </div>
          <h1>Conditions générales d'utilisation</h1>
          <p className="legal-page__hero-sub">Document juridique — Dernière mise à jour : 15 avril 2026</p>
        </header>

        <section className="legal-page__section">
          <h2>1. Objet</h2>
          <p>Les présentes CGU régissent l'accès et l'usage des services numériques Brainet, incluant le réseau social, la messagerie, les profils publics et les fonctionnalités associées.</p>
        </section>

        <section className="legal-page__section">
          <h2>2. Définitions</h2>
          <ul className="legal-page__list">
            <li><strong>Compte :</strong> espace personnel permettant d'accéder au Service après authentification.</li>
            <li><strong>Contenu :</strong> textes, images, vidéos, liens, messages et toute information publiée ou transmise par un Utilisateur.</li>
            <li><strong>Utilisateur :</strong> toute personne disposant d'un Compte ou naviguant sur les parties accessibles du Service.</li>
          </ul>
        </section>

        <section className="legal-page__section">
          <h2>3. Acceptation des CGU</h2>
          <p>La création d'un Compte ou l'utilisation continue du Service vaut acceptation pleine et entière des présentes CGU et de la <Link to="/privacy">Politique de confidentialité</Link>.</p>
        </section>

        <section className="legal-page__section">
          <h2>4. Compte & Sécurité</h2>
          <p>Vous vous engagez à fournir des informations exactes, à maintenir la confidentialité de vos identifiants et à notifier sans délai toute utilisation non autorisée de votre Compte.</p>
        </section>

        <section className="legal-page__section">
          <h2>5. Règles de conduite</h2>
          <ul className="legal-page__list">
            <li>Ne pas porter atteinte aux droits de tiers ou à l'ordre public</li>
            <li>Ne pas harceler, menacer ou usurper l'identité d'autrui</li>
            <li>Ne pas introduire de virus ou dispositifs perturbant la sécurité</li>
            <li>Ne pas extraire massivement de données sans autorisation</li>
          </ul>
          <div className="legal-page__note">L'Éditeur peut modérer, retirer tout Contenu et suspendre ou clôturer un Compte en cas de manquement grave ou répété.</div>
        </section>

        <section className="legal-page__section">
          <h2>6. Contenus publiés</h2>
          <p>Vous conservez vos droits sur vos contenus. Vous accordez à l'Éditeur une licence non exclusive, mondiale et gratuite pour héberger, reproduire et diffuser ces contenus sur le Service.</p>
        </section>

        <section className="legal-page__section">
          <h2>7. Propriété intellectuelle</h2>
          <p>La marque Brainet, l'interface, les logiciels et éléments graphiques sont protégés. Toute reproduction non autorisée est interdite.</p>
        </section>

        <section className="legal-page__section">
          <h2>8. Disponibilité</h2>
          <p>Le Service est fourni « en l'état ». L'Éditeur s'efforce d'en assurer la disponibilité mais ne garantit pas l'absence d'interruptions. Des fonctionnalités peuvent être ajoutées, modifiées ou retirées.</p>
        </section>

        <section className="legal-page__section">
          <h2>9. Responsabilité</h2>
          <p>Dans les limites prévues par la loi applicable, l'Éditeur ne saurait être tenu responsable des dommages indirects ou des litiges entre Utilisateurs.</p>
        </section>

        <section className="legal-page__section">
          <h2>10. Données personnelles</h2>
          <p>Le traitement des données est décrit dans la <Link to="/privacy">Politique de confidentialité</Link>, qui fait partie intégrante des présentes CGU.</p>
        </section>

        <section className="legal-page__section">
          <h2>11. Modification des CGU</h2>
          <p>Les CGU peuvent être mises à jour. L'usage du Service après publication vaut acceptation.</p>
        </section>

        <section className="legal-page__section">
          <h2>12. Droit applicable</h2>
          <p>Sauf disposition impérative contraire, les présentes CGU sont régies par le droit applicable dans le pays d'établissement de l'Éditeur.</p>
        </section>

        <div className="legal-page__footer-contact">
          <p>Pour toute question : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a></p>
        </div>
      </div>

      <PublicLegalStrip />

      <style>{`
        .legal-page { background: #fff; min-height: 100vh; display: flex; flex-direction: column; }
        .legal-page__inner { max-width: 800px; margin: 0 auto; padding: 80px 24px 40px; flex: 1; }
        .legal-page__hero { text-align: center; margin-bottom: 60px; }
        .legal-page__hero-icon { width: 72px; height: 72px; margin: 0 auto 20px; background: #0a0a0a; border-radius: 18px; display: flex; align-items: center; justify-content: center; color: #fff; }
        .legal-page__hero h1 { font-size: 2.8rem; font-weight: 800; letter-spacing: -0.03em; color: #0a0a0a; margin: 0 0 12px; line-height: 1.15; }
        .legal-page__hero-sub { font-size: 1rem; color: #6b7280; margin: 0; }
        .legal-page__section { margin-bottom: 32px; }
        .legal-page__section h2 { font-size: 1.35rem; font-weight: 700; color: #0a0a0a; margin: 0 0 12px; padding-bottom: 10px; border-bottom: 2px solid #f3f4f6; }
        .legal-page__section p { line-height: 1.8; color: #4b5563; margin: 0; font-size: 0.95rem; }
        .legal-page__section a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        .legal-page__list { list-style: none; padding: 0; margin: 12px 0; }
        .legal-page__list li { padding: 8px 0 8px 22px; position: relative; color: #4b5563; font-size: 0.95rem; line-height: 1.6; border-bottom: 1px solid #f9fafb; }
        .legal-page__list li::before { content: ''; position: absolute; left: 0; top: 14px; width: 7px; height: 7px; background: #0a0a0a; border-radius: 50%; opacity: 0.25; }
        .legal-page__list li strong { color: #0a0a0a; }
        .legal-page__note { background: #f9fafb; border: 1px solid #f3f4f6; padding: 16px 20px; border-radius: 10px; font-size: 0.9rem; color: #6b7280; margin: 12px 0; line-height: 1.6; }
        .legal-page__footer-contact { margin-top: 32px; padding-top: 24px; border-top: 2px solid #f3f4f6; text-align: center; }
        .legal-page__footer-contact p { font-size: 0.95rem; color: #6b7280; margin: 0; }
        .legal-page__footer-contact a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } }
      `}</style>
    </div>
  );
};

export default Terms;
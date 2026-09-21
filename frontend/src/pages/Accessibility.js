import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Accessibility = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Accessibilité | Brainet"
        description="Engagement d'accessibilité de Brainet : conformité WCAG 2.1 niveau AA, navigation au clavier, lecteurs d'écran."
        url="https://www.lebrainet.com/accessibility"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="1"/><path d="M12 14v4"/></svg>
          </div>
          <h1>Accessibilité</h1>
          <p className="legal-page__hero-sub">Brainet s'engage à rendre sa plateforme accessible à tous</p>
        </header>

        <section className="legal-page__section">
          <h2>Notre engagement</h2>
          <p>Brainet s'engage à garantir l'accessibilité numérique de sa plateforme pour tous les utilisateurs, y compris les personnes en situation de handicap. Nous nous efforçons continuellement d'améliorer l'expérience pour tous.</p>
        </section>

        <section className="legal-page__section">
          <h2>Conformité aux normes</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>WCAG 2.1 AA</h3>
              <p>Nous respectons les directives pour l'accessibilité des contenus Web 2.1 niveau AA.</p>
            </div>
            <div className="legal-page__card">
              <h3>Technologies assistives</h3>
              <p>Compatible avec les lecteurs d'écran, navigation au clavier et autres technologies.</p>
            </div>
            <div className="legal-page__card">
              <h3>Contraste élevé</h3>
              <p>Design optimisé pour une lisibilité maximale avec des contrastes appropriés.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Fonctionnalités</h2>
          <ul className="legal-page__list">
            <li>Navigation complète au clavier</li>
            <li>Étiquettes ARIA pour les lecteurs d'écran</li>
            <li>Textes alternatifs pour toutes les images</li>
            <li>Taille de police ajustable</li>
            <li>Transcriptions pour le contenu audio et vidéo</li>
            <li>Formulaires avec messages d'erreur explicites</li>
          </ul>
        </section>

        <section className="legal-page__section">
          <h2>Retour et assistance</h2>
          <p>Si vous rencontrez des difficultés d'accessibilité ou avez des suggestions :</p>
          <div className="legal-page__footer-contact">
            <p>Email : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a> — Tél : +228 91596788</p>
          </div>
          <p>Nous nous engageons à répondre sous 48 heures.</p>
        </section>

        <section className="legal-page__section">
          <h2>Améliorations continues</h2>
          <p>L'accessibilité est un parcours continu. Nous effectuons régulièrement des audits et apportons des améliorations pour garantir une expérience optimale.</p>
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
        .legal-page__footer-contact { margin: 16px 0; padding: 16px 20px; background: #f9fafb; border-radius: 12px; border: 1px solid #f3f4f6; text-align: center; }
        .legal-page__footer-contact p { font-size: 0.95rem; color: #6b7280; margin: 0; }
        .legal-page__footer-contact a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default Accessibility;

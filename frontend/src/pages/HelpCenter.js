import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const HelpCenter = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Centre d'Aide | Brainet"
        description="Trouvez des réponses à vos questions sur Brainet. Documentation, guides, FAQ et support pour vous accompagner dans votre expérience."
        url="https://www.lebrainet.com/help-center"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><circle cx="12" cy="17" r=".5"/></svg>
          </div>
          <h1>Centre d'Aide</h1>
          <p className="legal-page__hero-sub">Tout ce qu'il faut savoir pour profiter pleinement de Brainet</p>
        </header>

        <section className="legal-page__section">
          <h2>Ressources</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Documentation</h3>
              <p>Guides officiels sur l'utilisation de la plateforme et de ses fonctionnalités.</p>
            </div>
            <div className="legal-page__card">
              <h3>Fonctionnalités</h3>
              <p>Comprendre comment tirer le meilleur parti du fil d'actualité, des communautés et de la messagerie.</p>
            </div>
            <div className="legal-page__card">
              <h3>Sécurité</h3>
              <p>Tout sur la protection de vos données, la confidentialité et la gestion de votre compte.</p>
            </div>
            <div className="legal-page__card">
              <h3>Contact Direct</h3>
              <p>Échangez avec notre équipe pour un support personnalisé.</p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Questions fréquentes</h2>

          <div className="legal-page__faq">
            <h3>Comment créer un compte Brainet ?</h3>
            <p>Rendez-vous sur la page d'inscription, renseignez votre email et créez votre profil en quelques minutes. Vous pouvez également vous connecter via Google.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment personnaliser mon profil ?</h3>
            <p>Accédez à Paramètres → Profil pour modifier votre photo, votre bio, vos informations personnelles et vos préférences de confidentialité.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment rejoindre une communauté ?</h3>
            <p>Explorez les communautés disponibles depuis l'onglet Communautés et cliquez sur "Rejoindre". Vous pouvez aussi créer votre propre communauté.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment fonctionne l'assistant IA ?</h3>
            <p>L'assistant IA Brainet est disponible 24/7 dans votre interface pour répondre à vos questions, vous aider à rédiger du contenu ou vous suggérer des connexions pertinentes.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment signaler un contenu ou un utilisateur ?</h3>
            <p>Sur chaque publication ou profil, cliquez sur les trois points puis sélectionnez "Signaler". Notre équipe de modération traite les signalements sous 24 heures.</p>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Besoin d'aide supplémentaire ?</h2>
          <p>Notre équipe est disponible pour répondre à toutes vos questions :</p>
          <div className="legal-page__footer-contact">
            <p>Email : <a href="mailto:contact@lebrainet.com">contact@lebrainet.com</a> — Tél : +228 91596788</p>
          </div>
          <p>Nous nous engageons à répondre sous 48 heures.</p>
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
        .legal-page__faq { background: #f9fafb; padding: 20px 24px; border-radius: 12px; border-left: 4px solid #0a0a0a; margin-bottom: 14px; }
        .legal-page__faq h3 { font-size: 0.95rem; font-weight: 700; color: #0a0a0a; margin: 0 0 8px; }
        .legal-page__faq p { font-size: 0.9rem; color: #6b7280; margin: 0; line-height: 1.6; }
        .legal-page__footer-contact { margin: 16px 0; padding: 16px 20px; background: #f9fafb; border-radius: 12px; border: 1px solid #f3f4f6; text-align: center; }
        .legal-page__footer-contact p { font-size: 0.95rem; color: #6b7280; margin: 0; }
        .legal-page__footer-contact a { color: #0a0a0a; text-decoration: underline; text-underline-offset: 3px; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default HelpCenter;

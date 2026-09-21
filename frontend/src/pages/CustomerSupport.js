import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const CustomerSupport = () => {
  return (
    <div className="legal-page">
      <SEO
        title="Assistance Clientèle | Brainet"
        description="Support client Brainet : assistance technique, FAQ, contact par email. Notre équipe est là pour vous accompagner."
        url="https://www.lebrainet.com/customer-support"
      />

      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <h1>Assistance Clientèle</h1>
          <p className="legal-page__hero-sub">Notre équipe est là pour vous accompagner</p>
        </header>

        <section className="legal-page__section">
          <h2>Comment pouvons-nous vous aider ?</h2>
          <p>Notre équipe d'assistance est dédiée à vous fournir un support de qualité. Que vous ayez une question technique, besoin d'aide pour utiliser une fonctionnalité, ou des suggestions à partager, nous sommes à votre écoute.</p>
        </section>

        <section className="legal-page__section">
          <h2>Canaux de contact</h2>
          <div className="legal-page__grid">
            <div className="legal-page__card">
              <h3>Email</h3>
              <p>Pour toute demande, écrivez-nous à :</p>
              <p className="legal-page__contact-link"><a href="mailto:support@lebrainet.com">support@lebrainet.com</a></p>
            </div>
            <div className="legal-page__card">
              <h3>Téléphone</h3>
              <p>Notre ligne directe :</p>
              <p className="legal-page__contact-link"><a href="tel:+22891596788">+228 91596788</a></p>
            </div>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Questions fréquentes</h2>

          <div className="legal-page__faq">
            <h3>Comment réinitialiser mon mot de passe ?</h3>
            <p>Cliquez sur "Mot de passe oublié" sur la page de connexion et suivez les instructions envoyées par email.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment mettre à jour mon profil ?</h3>
            <p>Accédez à Paramètres → Profil et modifiez vos informations. N'oubliez pas de cliquer sur "Enregistrer".</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment supprimer mon compte ?</h3>
            <p>Rendez-vous dans Paramètres → Compte → Supprimer mon compte. La suppression est définitive après 30 jours.</p>
          </div>

          <div className="legal-page__faq">
            <h3>Comment bloquer un utilisateur ?</h3>
            <p>Sur le profil de l'utilisateur, cliquez sur les trois points puis sélectionnez "Bloquer". Vous ne recevrez plus de notifications de sa part.</p>
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Support technique</h2>
          <p>Pour toute assistance technique avancée, incluez un maximum de détails dans votre demande (captures d'écran, messages d'erreur, navigateur) pour un traitement plus rapide.</p>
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
        .legal-page__contact-link { font-weight: 700; font-size: 1rem !important; margin-top: 8px !important; }
        .legal-page__contact-link a { color: #0a0a0a !important; }
        .legal-page__faq { background: #f9fafb; padding: 20px 24px; border-radius: 12px; border-left: 4px solid #0a0a0a; margin-bottom: 14px; }
        .legal-page__faq h3 { font-size: 0.95rem; font-weight: 700; color: #0a0a0a; margin: 0 0 8px; }
        .legal-page__faq p { font-size: 0.9rem; color: #6b7280; margin: 0; line-height: 1.6; }
        @media (max-width: 640px) { .legal-page__inner { padding: 40px 16px; } .legal-page__hero h1 { font-size: 2rem; } .legal-page__grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
};

export default CustomerSupport;

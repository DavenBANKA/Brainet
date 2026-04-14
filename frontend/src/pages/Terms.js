import React from 'react';
import { Scale } from 'lucide-react';
import SEO from '../components/SEO';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import './SolutionPages.css';

const Terms = () => {
  return (
    <div className="info-page-pro">
      <SEO 
        title="Conditions Générales d'Utilisation"
        description="Conditions générales d'utilisation de Brainet : cadre réglementaire, propriété intellectuelle, intégrité des certifications et protocoles d'usage de la plateforme."
        url="https://www.lebrainet.com/terms"
      />
      <PublicNav />
      {/* º LEGAL HERO */}
      <header className="info-hero-hq">
        <div className="hq-bg-mask">
          <div className="hq-gradient-mask" style={{ background: 'var(--bg-tertiary)' }}></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Scale size={12} />
            <span>PROTOCOLES D'UTILISATION</span>
          </div>
          <h1>Conditions Générales <span>d'Usage</span>.</h1>
          <p className="hq-lead">Le cadre réglementaire régissant votre progression au sein de l'écosystème Brainet.</p>
        </div>
      </header>

      {/* œÅ" LEGAL CONTENT */}
      <section className="content-section-hq">
        <div className="container-hq">
          <div className="legal-matrix-hq">
            <div className="legal-card-pro">
              <h2>1. Adhésion au Standard</h2>
              <p>L'utilisation de la plateforme Brainet implique l'acceptation sans réserve des protocoles décrits ici. Ce standard garantit la qualité et l'intégrité de l'expérience académique pour l'ensemble de la communauté d'élite.</p>
            </div>

            <div className="legal-card-pro">
              <h2>2. Cadre Opérationnel de l'IA</h2>
              <p>L'intelligence artificielle génératrice de cours est un outil d'accompagnement. Bien que hautement précise, ses recommandations sont recalculées quotidiennement pour refléter votre niveau réel. L'utilisateur accepte cette nature adaptative du service.</p>
            </div>

            <div className="legal-card-pro">
              <h2>3. Propriété Intellectuelle HQ</h2>
              <p>Tous les algorithmes, architectures de cours, interfaces et marques (Brainet, Brainet-Guard) sont la propriété exclusive du groupe Sovereign EdTech. Toute reproduction est soumise à un protocole de licence strict.</p>
            </div>

            <div className="legal-card-pro">
              <h2>4. Intégrité des Certifications</h2>
              <p>Les certifications émises sont cryptographiques et uniques. Toute tentative de falsification ou de partage de compte entraîne la suspension immédiate du profil et l'annulation des acquis souverains.</p>
            </div>

            <div className="legal-card-pro">
              <h2>5. Résolution de Litiges</h2>
              <p>Tout différend relatif à l'utilisation du service sera soumis à un audit de conformité interne avant toute procédure de médiation institutionnelle.</p>
            </div>

            <div className="text-center-pro" style={{ marginTop: '4rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>Mise à jour : Janvier 2026 | <a href="mailto:contact@lebrainet.com" style={{ color: 'var(--accent-primary)', fontWeight: 800 }}>contact@lebrainet.com</a></p>
            </div>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Terms;

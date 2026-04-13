import React from 'react';
import { Heart, Shield, Users, Lightbulb, Rocket, CheckCircle2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const Values = () => {
  const navigate = useNavigate();

  return (
    <div className="solution-page-pro">
      <SEO 
        title="Nos Valeurs"
        description="Les valeurs de Brainet : excellence radicale, innovation souveraine, inclusion d'élite et transparence auditée. Une gouvernance éthique et technologique au service de l'expertise."
        url="https://www.lebrainet.com/values"
      />
      <PublicNav />

      {/* ðŸ›ï¸ ELITE HERO VALUES */}
      <header className="solution-hero-hq">
        <div className="hq-bg-mask">
          <div className="hq-gradient-mask" style={{ background: 'var(--bg-tertiary)' }}></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Heart size={12} />
            <span>CORE PRINCIPLES</span>
          </div>
          <h1>Les Piliers de notre <span>Excellence</span>.</h1>
          <p className="hq-lead">Une gouvernance É©thique et technologique au service de l'expertise souveraine.</p>
        </div>
      </header>

      {/* ðŸ’Ž VALUES MATRIX */}
      <section className="strategy-section-hq">
        <div className="container-hq">
          <div className="bento-matrix-mini">
            <div className="bm-card">
              <div className="icon-badge-pro blue"><Shield size={24} /></div>
              <h4>Excellence Radicale</h4>
              <p>ZÉ©ro compromis sur la rigueur acadÉ©mique et la prÉ©cision technologique.</p>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro purple"><Lightbulb size={24} /></div>
              <h4>Innovation Souveraine</h4>
              <p>Utiliser l'IA pour libÉ©rer le potentiel humain, pas pour le remplacer.</p>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro orange"><Users size={24} /></div>
              <h4>Inclusion d'élite</h4>
              <p>L'excellence pour tous, indÉ©pendamment des frontiÉ¨res gÉ©ographiques.</p>
            </div>
            <div className="bm-card">
              <div className="icon-badge-pro green"><CheckCircle2 size={24} /></div>
              <h4>Transparence AuditÉ©e</h4>
              <p>Communication ouverte sur nos processus et rÉ©sultats certifiÉ©s.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ðŸ† VALUES CTA */}
      <section className="vision-cta-hq">
        <div className="container-hq">
          <div className="cta-box-glass">
            <h3>Alignez votre Futur.</h3>
            <p>Rejoignez un É©cosystÉ¨me qui partage vos ambitions et respecte votre intÉ©gritÉ©.</p>
            <button className="premium-button ripple" onClick={() => navigate('/register')}>
              DÉ©marrer mon Ascension <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Values;

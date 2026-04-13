import React from 'react';
import { Target, Globe, Award, CheckCircle2, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const Mission = () => {
  const navigate = useNavigate();

  return (
    <div className="solution-page-pro">
      <SEO 
        title="Notre Mission"
        description="La mission de Brainet : démocratiser l'excellence numérique en Afrique et dans le monde. Éliminer les barrières de la connaissance avec l'IA et offrir à chacun les outils d'une souveraineté intellectuelle."
        url="https://www.lebrainet.com/mission"
      />
      <PublicNav />

      {/* 'º ELITE HERO MISSION */}
      <header className="solution-hero-hq">
        <div className="hq-bg-mask">
          <img src="/b.jpg" alt="Global Mission" className="hq-img-bg" />
          <div className="hq-gradient-mask"></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Target size={12} />
            <span>IMPACT GLOBAL</span>
          </div>
          <h1>Démocratiser l'Excellence <span>Numérique</span>.</h1>
          <p className="hq-lead">éliminer les barrières de la connaissance en offrant é  chaque individu les outils d'une souveraineté intellectuelle absolue.</p>
        </div>
      </header>

      {/* 🏗️ STRATEGIC CORE */}
      <section className="strategy-section-hq">
        <div className="container-hq">
          <div className="strategy-grid">
            <div className="strategy-text">
              <div className="tag-pro">NOTRE ENGAGEMENT</div>
              <h2>Une architecture pour <span>tous</span>.</h2>
              <p>Brainet ne se contente pas de distribuer du savoir. Nous construisons des ponts entre le potentiel latent et le succès concret, en utilisant l'IA pour ramener l'équité au cÉ…'œur de l'éducation.</p>

              <div className="v-feature-stack">
                <div className="v-f-item">
                  <div className="v-f-icon"><Globe size={20} /></div>
                  <div>
                    <h4>Inclusion Radicale</h4>
                    <p>Accessible partout, sans contrainte de ressources ou de situation géographique.</p>
                  </div>
                </div>
                <div className="v-f-item">
                  <div className="v-f-icon"><ShieldCheck size={20} /></div>
                  <div>
                    <h4>Excellence Certifiée</h4>
                    <p>Maintenir les standards académiques les plus élevés pour garantir la valeur de vos acquis.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="strategy-visual">
              <div className="bento-matrix-mini">
                <div className="bm-card">
                  <Award size={32} className="bm-icon orange" />
                  <h4>Crédibilité</h4>
                  <p>Partenariats avec les leaders mondiaux de l'industrie.</p>
                </div>
                <div className="bm-card">
                  <Zap size={32} className="bm-icon purple" />
                  <h4>Agilité</h4>
                  <p>Cycles d'apprentissage rapides et ultra-efficaces.</p>
                </div>
                <div className="bm-card large">
                  <div className="trend-box">
                    <CheckCircle2 size={48} className="bm-icon green" />
                    <div className="trend-stats">
                      <strong>10k+</strong>
                      <span>Carrières transformées</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* '  MISSION CTA */}
      <section className="vision-cta-hq">
        <div className="container-hq">
          <div className="cta-box-glass">
            <h3>Participez é  la révolution.</h3>
            <p>Votre ascension est le moteur de notre mission. Ensemble, redéfinissons les frontières du possible.</p>
            <button className="premium-button ripple" onClick={() => navigate('/register')}>
              Rejoindre la Communauté <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Mission;


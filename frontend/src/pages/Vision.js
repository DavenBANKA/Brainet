import React from 'react';
import { Eye, Sparkles, Target, TrendingUp, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const Vision = () => {
  const navigate = useNavigate();

  return (
    <div className="solution-page-pro">
      <SEO 
        title="Notre Vision"
        description="Transformer l'éducation mondiale en une architecture de croissance infinie pilotée par Brainet. Découvrez notre vision souveraine de l'apprentissage."
        keywords="vision brainet, lebrainet, éducation future, apprentissage IA, transformation éducative, innovation pédagogique, réseau social africain, african social network, plateforme éducative afrique"
        url="https://www.lebrainet.com/vision"
      />
      <PublicNav />

      {/* ELITE HERO VISION */}
      <header className="solution-hero-hq">
        <div className="hq-bg-mask">
          <img src="/a.jpg" alt="Future Vision" className="hq-img-bg" />
          <div className="hq-gradient-mask"></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Eye size={12} />
            <span>HORIZON 2030</span>
          </div>
          <h1>Une Vision <span>Souveraine</span> de l'Apprentissage.</h1>
          <p className="hq-lead">Transformer l'éducation mondiale en une architecture de croissance infinie pilotée par Brainet.</p>
        </div>
      </header>

      {/* COMPREHENSIVE STRATEGY */}
      <section className="strategy-section-hq">
        <div className="container-hq">
          <div className="strategy-grid">
            <div className="strategy-text">
              <div className="tag-pro">INGÉNIERIE D'AVENIR</div>
              <h2>L'apprentissage ne doit plus être <span>linéaire</span>.</h2>
              <p>Nous croyons que chaque individu possède un potentiel unique qui est souvent étouffé par les systèmes académiques rigides. Notre vision est de briser ces barrières grâce à une technologie qui comprend l'humain.</p>

              <div className="v-feature-stack">
                <div className="v-f-item">
                  <div className="v-f-icon"><Cpu size={20} /></div>
                  <div>
                    <h4>Symbiose Humain-IA</h4>
                    <p>Créer un mentor numérique capable de comprendre les subtilités cognitives de chaque apprenant.</p>
                  </div>
                </div>
                <div className="v-f-item">
                  <div className="v-f-icon"><ShieldCheck size={20} /></div>
                  <div>
                    <h4>Certifications Sans Frontières</h4>
                    <p>Établir un standard de validation universel, sécurisé et instantanément vérifiable dans le monde entier.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="strategy-visual">
              <div className="bento-matrix-mini">
                <div className="bm-card">
                  <Sparkles size={32} className="bm-icon blue" />
                  <h4>Innovation</h4>
                  <p>R&D constante sur les réseaux neuronaux pédagogiques.</p>
                </div>
                <div className="bm-card">
                  <Target size={32} className="bm-icon purple" />
                  <h4>Focus</h4>
                  <p>Zéro distraction. 100% efficacité sur 30 jours.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VISION CTA */}
      <section className="vision-cta-hq">
        <div className="container-hq">
          <div className="cta-box-glass">
            <h2>Prêt à intégrer le futur ?</h2>
            <p>Rejoignez un écosystème où la connaissance est une structure de pouvoir. Votre ascension commence ici.</p>
            <button className="cta-btn-royal" onClick={() => navigate('/register')}>
              Démarrer l'Expérience <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Vision;

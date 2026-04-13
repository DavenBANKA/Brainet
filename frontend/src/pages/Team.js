import React from 'react';
import { Users as UsersRound, Brain, BookOpen, Sparkles, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const Team = () => {
  const navigate = useNavigate();

  return (
    <div className="solution-page-pro">
      <SEO 
        title="Notre Équipe"
        description="L'équipe Brainet : une coalition mondiale de chercheurs, pédagogues et ingénieurs dédiés à votre ascension. Experts en IA, ingénierie pédagogique et design d'expérience."
        url="https://www.lebrainet.com/team"
      />
      <PublicNav />

      {/* 'º ELITE HERO TEAM */}
      <header className="solution-hero-hq">
        <div className="hq-bg-mask">
          <img src="/c.jpg" alt="Expert Team" className="hq-img-bg" />
          <div className="hq-gradient-mask"></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <UsersRound size={12} />
            <span>COLLECTIF D'EXPERTS</span>
          </div>
          <h1>L'intelligence derrière la <span>Technologie</span>.</h1>
          <p className="hq-lead">Une coalition mondiale de chercheurs, pédagogues et ingénieurs dédiés é  votre ascension.</p>
        </div>
      </header>

      {/* 🏗️ EXPERTISE DEPARTMENTS */}
      <section className="strategy-section-hq">
        <div className="container-hq">
          <div className="strategy-text" style={{ maxWidth: '800px', margin: '0 auto 6rem', textAlign: 'center' }}>
            <div className="tag-pro">COEUR D'INGéNIERIE</div>
            <h2>Une synergie multidisciplinaire <span>d'exception</span>.</h2>
            <p>Chaque aspect de votre parcours Brainet est le fruit d'une collaboration entre les esprits les plus brillants des secteurs technologique et académique.</p>
          </div>

          <div className="bento-matrix-pro" style={{ gridTemplateRows: 'auto' }}>
            {/* Dept 1 */}
            <div className="bm-card">
              <div className="icon-badge-pro blue"><Cpu size={32} /></div>
              <h4>IA & Systèmes</h4>
              <p>Conception des algorithmes souverains et de l'architecture centrale Brainet-Guard.</p>
            </div>

            {/* Dept 2 */}
            <div className="bm-card">
              <div className="icon-badge-pro purple"><BookOpen size={32} /></div>
              <h4>Ingénierie Pédagogique</h4>
              <p>Structure des parcours de haute fidélité basés sur les sciences cognitives.</p>
            </div>

            {/* Dept 3 */}
            <div className="bm-card">
              <div className="icon-badge-pro orange"><Sparkles size={32} /></div>
              <h4>Design d'Expérience</h4>
              <p>Interface et interactions haute résolution pour un focus cognitif maximal.</p>
            </div>

            {/* Dept 4 */}
            <div className="bm-card">
              <div className="icon-badge-pro green"><ShieldCheck size={32} /></div>
              <h4>Gouvernance & Audit</h4>
              <p>Garantie du respect des standards académiques mondiaux et de la cybersécurité.</p>
            </div>
          </div>
        </div>
      </section>

      {/* '  TEAM CTA */}
      <section className="vision-cta-hq">
        <div className="container-hq">
          <div className="cta-box-glass">
            <h3>Envie de rejoindre le collectif ?</h3>
            <p>Nous recherchons en permanence des talents souverains pour bé¢tir le futur de la connaissance.</p>
            <button className="premium-button ripple" onClick={() => navigate('/contact')}>
              Explorer les opportunités <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Team;


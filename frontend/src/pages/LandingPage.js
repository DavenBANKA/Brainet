import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Target,
  Users,
  BarChart3,
  Globe,
  Award,
  ArrowRight,
  ShieldCheck,
  Rocket,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  Command,
  Activity,
  Lock
} from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-page">
      <SEO 
        title="Brainet"
        description="Brainet - Le réseau social professionnel africain dédié à l'apprentissage et à l'excellence. Connectez-vous, apprenez et développez vos compétences avec l'IA. Une alternative innovante aux réseaux sociaux traditionnels."
        url="https://www.lebrainet.com"
      />
      <PublicNav />

      {/* 'º ELITE HERO SECTION */}
      <header className="hero-elite">
        <div className="hero-bg-overlay">
          <img src="/a.jpg" alt="Background" className="hero-img-bg" />
          <div className="hero-gradient-overlay"></div>
        </div>

        <div className="hero-container">
          <div className="hero-content-pro">
            <div className="premium-badge-pro">
              <Sparkles size={14} className="sparkle-icon" />
              <span>LE RÉSEAU SOCIAL DE L'EXCELLENCE</span>
            </div>
            <h1>Le réseau social où l'intelligence <span>recalcule</span> l'avenir.</h1>
            <p className="hero-subtitle">
              Brainet est le premier écosystème social fusionnant interactions d'élite et ingénierie pédagogique par IA.
              Connectez-vous, collaborez et accélérez votre carrière grâce à notre architecture souveraine.
            </p>
            <div className="hero-btn-group">
              <button className="premium-button ripple" onClick={() => navigate('/register')}>
                Démarrer mon Ascension
                <ArrowRight size={20} />
              </button>
              <button className="btn-secondary-pro" onClick={() => navigate('/login')}>
                <PlayCircle size={18} />
                Découvrir la méthode
              </button>
            </div>


          </div>
        </div>
      </header>

      {/* ''” INSTITUTIONAL PARTNERS */}
      <section className="institutional-presence">
        <div className="full-container">
          <p className="partners-label">ILS DéPLOYENT Brainet POUR LEURS éQUIPES</p>
          <div className="partners-scroll">
            <div className="partner-logo">GLOBAL TECH</div>
            <div className="partner-logo">ZENITH BANK</div>
            <div className="partner-logo">ECOWAS</div>
            <div className="partner-logo">AURORA CORP</div>
            <div className="partner-logo">NEXUS SOLUTIONS</div>
          </div>
        </div>
      </section>

      {/* 🏗️ SECTION 02: L'INGéNIERIE Brainet (BENTO ELITE) */}
      <section className="value-section-high-fidelity">
        <div className="section-intro-pro">
          <div className="intro-badge-elite">L'INGéNIERIE Brainet</div>
          <h2>Conçu pour les <span>Standardistes </span> de demain.</h2>
          <p className="intro-lead-pro">Une plateforme qui ne se contente pas de former, elle structure votre pensée stratégique et sécurise votre ascension.</p>
        </div>

        <div className="bento-matrix-pro">
          {/* Main Brainet Card */}
          <div className="bento-card-elite span-two">
            <div className="bento-vignette">
              <img src="/b.jpg" alt="AI Deep Learning" />
              <div className="vignette-overlay"></div>
            </div>
            <div className="bento-body-pro">
              <div className="icon-badge-pro"><Target size={24} /></div>
              <h3>Précision Algorithmique</h3>
              <p>Votre parcours est recalculé chaque matin en fonction de vos performances réelles, garantissant une progression sans temps morts.</p>
              <div className="bento-tags-pro">
                <span><CheckCircle2 size={14} /> Audit de compétences IA</span>
                <span><CheckCircle2 size={14} /> Flux adaptatif 24/7</span>
              </div>
            </div>
          </div>

          {/* Mentorship Card */}
          <div className="bento-card-elite">
            <div className="bento-body-pro">
              <div className="icon-badge-pro purple"><Zap size={24} /></div>
              <h3>Assistance Souveraine</h3>
              <p>Un mentor personnel Brainet AI capable de résoudre les problématiques académiques les plus complexes.</p>
            </div>
            <div className="bento-footer-media">
              <img src="/c.jpg" alt="Tech Interaction" />
            </div>
          </div>

          {/* Global Recognition Card */}
          <div className="bento-card-elite text-center-pro">
            <div className="bento-body-pro flex-center">
              <div className="icon-badge-pro orange"><Globe size={24} /></div>
              <h3>Standard Global</h3>
              <p>Certifications cryptées reconnues é  l'échelle internationale pour les carrières d'élite.</p>
              <div className="security-seal-mini">
                <ShieldCheck size={40} className="seal-icon" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 🏛️ SECTION 03: LE PROTOCOLE SOUVERAIN (ENTERPRISE) */}
      <section className="enterprise-sovereign-hq">
        <div className="container-max">
          <div className="sovereign-layout">
            <div className="sovereign-visual-stack">
              <div className="dashboard-preview-hq">
                <img src="/d.jpg" alt="Enterprise Dashboard" className="hq-img" />

              </div>
              <div className="floating-data-card">
                <Lock size={20} className="lock-icon-gold" />
                <div>
                  <strong>Brainet-GUARD'ž¢</strong>
                  <span>Protocoles de sécurité actifs</span>
                </div>
              </div>
            </div>

            <div className="sovereign-text-hq">
              <div className="badge-hq"><Command size={14} /> SOLUTIONS ORGANISATIONNELLES</div>
              <h2>Le Standard HP pour les <span>Gouvernances </span>.</h2>
              <p className="lead-hq">Pilotez la montée en compétences de vos effectifs avec une vue d'ensemble souveraine. Brainet Entreprise offre un contré´le analytique sans précédent.</p>

              <div className="hq-feature-list">
                <div className="hq-f-item">
                  <div className="hq-f-icon"><BarChart3 size={20} /></div>
                  <div>
                    <h4>Analytics de Haute Résolution</h4>
                    <p>Identifiez les zones de brillance et les besoins en formation stratégiques de vos effectifs.</p>
                  </div>
                </div>
                <div className="hq-f-item">
                  <div className="hq-f-icon"><ShieldCheck size={20} /></div>
                  <div>
                    <h4>Vérification de Conformité</h4>
                    <p>Validez les acquis avec des protocoles d'examens sécurisés et infalsifiables.</p>
                  </div>
                </div>
              </div>

              <button className="premium-button ripple" onClick={() => navigate('/organization/register')}>
                Déployer Brainet Entreprise
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* '  SECTION 04: FINAL ASCENSION CTA */}
      <section className="cta-ascension-hq">
        <div className="cta-bg-wrapper-hq">
          <img src="/e.jpg" alt="Elite Success" className="cta-img-bg-hq" />
          <div className="cta-mask-hq"></div>
        </div>
        <div className="cta-container-pro">
          <div className="cta-content-hq">
            <Award size={64} className="award-icon-royal" />
            <h2>Intégrez le futur de <span>l'Expertise</span>.</h2>
            <p>Rejoignez les milliers de leaders qui transforment leur potentiel en souveraineté professionnelle avec Brainet.</p>
            <div className="cta-btn-stack">
              <button className="premium-button-hq" onClick={() => navigate('/register')}>Démarrer l'Expérience</button>
              <button className="btn-secondary-transparent" onClick={() => navigate('/contact')}>Contacter un conseiller</button>
            </div>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default LandingPage;


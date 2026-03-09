import React from 'react';
import { ArrowLeft, Info, Building2, Users, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import './LegalPage.css';

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="legal-page">
      <SEO 
        title="À propos de Brainet"
        description="Fondée en 2026, Brainet est le premier réseau social dédié à l'excellence. Un écosystème où l'interaction sociale rencontre l'intelligence artificielle."
        keywords="à propos brainet, lebrainet, réseau social éducatif, plateforme apprentissage, innovation éducative, IA éducation, réseau social afrique, african social network, social network africa"
        url="https://www.lebrainet.com/about"
      />
      <button className="back-button" onClick={() => navigate(-1)}>
        <ArrowLeft size={20} />
        Retour
      </button>

      <div className="legal-hero">
        <div className="legal-icon-wrapper">
          <Info size={48} />
        </div>
        <h1>À propos de Brainet</h1>
        <p className="legal-subtitle">Le premier réseau social dédié à l'excellence</p>
      </div>

      <div className="legal-content">
        <section className="legal-section">
          <h2>Notre histoire</h2>
          <p>
            Fondée en 2026, Brainet est avant tout un réseau social innovant conçu pour connecter les esprits.
            Bien plus qu'une simple plateforme d'apprentissage, c'est un écosystème où l'interaction sociale
            rencontre l'intelligence artificielle pour transformer la manière dont nous partageons et acquérons
            les connaissances. Notre architecture sociale permet une collaboration fluide, tandis que nos
            outils d'IA additionnels viennent enrichir l'expérience en personnalisant le parcours de chaque utilisateur.
          </p>
        </section>

        <section className="legal-section">
          <h2>Notre mission</h2>
          <div className="mission-box">
            <Target size={40} style={{ color: 'var(--accent-primary)' }} />
            <p className="mission-text">
              Démocratiser l'excellence à travers un réseau social puissant qui exploite l'intelligence artificielle
              pour offrir des connexions pertinentes et des outils d'apprentissage personnalisés à des millions d'utilisateurs à travers le monde.
            </p>
          </div>
        </section>

        <section className="legal-section">
          <h2>Nos valeurs</h2>
          <div className="feature-grid">
            <div className="feature-card">
              <h3>Excellence</h3>
              <p>Nous visons l'excellence dans tout ce que nous faisons, de la technologie à l'expérience utilisateur.</p>
            </div>
            <div className="feature-card">
              <h3>Innovation</h3>
              <p>Nous repoussons constamment les limites de ce qui est possible dans l'apprentissage en ligne.</p>
            </div>
            <div className="feature-card">
              <h3>Accessibilité</h3>
              <p>L'éducation de qualité doit être accessible à tous, partout dans le monde.</p>
            </div>
            <div className="feature-card">
              <h3>Personnalisation</h3>
              <p>Chaque apprenant est unique et mérite un parcours adapté à ses besoins spécifiques.</p>
            </div>
          </div>
        </section>



        <section className="legal-section">
          <h2>Notre équipe</h2>
          <p>
            Brainet est porté par une équipe passionnée de techniciens, pédagogues, chercheurs en IA et designers UX qui partagent
            une vision commune : transformer l'éducation grâce à la technologie. Ensemble, nous travaillons chaque jour pour créer
            la meilleure expérience d'apprentissage possible.
          </p>
        </section>

        <section className="legal-section">
          <h2>Contactez-nous</h2>
          <div className="contact-box">
            <div className="contact-item">
              <Building2 size={24} />
              <div>
                <strong>Siège social</strong>
                <p>Lomé, Togo</p>
              </div>
            </div>
            <div className="contact-item">
              <Users size={24} />
              <div>
                <strong>Relations presse</strong>
                <p>contact@lebrainet.com</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="legal-footer">
        <p>Dernière mise à jour : Janvier 2026</p>
        <p>© 2026 Brainet Corporation</p>
      </div>
    </div>
  );
};

export default About;

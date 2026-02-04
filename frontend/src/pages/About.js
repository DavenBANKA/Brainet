import React from 'react';
import { ArrowLeft, Info, Building2, Users, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './LegalPage.css';

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="legal-page">
      <button className="back-button" onClick={() => navigate(-1)}>
        <ArrowLeft size={20} />
        Retour
      </button>

      <div className="legal-hero">
        <div className="legal-icon-wrapper">
          <Info size={48} />
        </div>
        <h1>À propos de Brainet</h1>
        <p className="legal-subtitle">L'avenir de l'apprentissage intelligent</p>
      </div>

      <div className="legal-content">
        <section className="legal-section">
          <h2>Notre histoire</h2>
          <p>
            Fondée en 2024, Brainet Corporation est née d'une vision audacieuse : révolutionner l'apprentissage en combinant l'intelligence artificielle
            de pointe avec les meilleures pratiques pédagogiques. Notre plateforme utilise des algorithmes d'IA avancés pour personnaliser l'expérience
            d'apprentissage de chaque utilisateur, créant ainsi un parcours unique adapté à ses besoins, son rythme et ses objectifs.
          </p>
        </section>

        <section className="legal-section">
          <h2>Notre mission</h2>
          <div className="mission-box">
            <Target size={40} style={{ color: 'var(--accent-primary)' }} />
            <p className="mission-text">
              Démocratiser l'accès à une éducation de qualité supérieure en exploitant la puissance de l'intelligence artificielle
              pour offrir des parcours d'apprentissage personnalisés, engageants et efficaces à des millions d'apprenants à travers le monde.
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
          <h2>En chiffres</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>500K+</h3>
              <p>Utilisateurs actifs</p>
            </div>
            <div className="stat-card">
              <h3>1000+</h3>
              <p>Cours disponibles</p>
            </div>
            <div className="stat-card">
              <h3>95%</h3>
              <p>Taux de satisfaction</p>
            </div>
            <div className="stat-card">
              <h3>50+</h3>
              <p>Pays couverts</p>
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
                <p>123 Avenue de l'Innovation, 75001 Paris, France</p>
              </div>
            </div>
            <div className="contact-item">
              <Users size={24} />
              <div>
                <strong>Relations presse</strong>
                <p>press@brainet.com</p>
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

import React from 'react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>À propos d'Intelli</h1>
          <p>Révolutionner l'apprentissage en ligne avec l'intelligence artificielle</p>
        </div>
      </div>

      <div className="info-content">
        <section className="info-section">
          <h2>Notre Histoire</h2>
          <p>
            Intelli est née d'une vision simple mais puissante : rendre l'éducation de qualité accessible à tous, 
            partout dans le monde. Fondée en 2026, notre plateforme combine l'intelligence artificielle de pointe 
            avec une approche pédagogique éprouvée pour créer des expériences d'apprentissage personnalisées et efficaces.
          </p>
        </section>

        <section className="info-section">
          <h2>Notre Approche</h2>
          <p>
            Nous croyons que chaque apprenant est unique. C'est pourquoi notre technologie d'IA génère des cours 
            sur mesure, adaptés au niveau et aux objectifs de chaque étudiant. Avec des modules quotidiens, 
            des évaluations régulières et un suivi personnalisé, nous garantissons une progression constante.
          </p>
        </section>

        <section className="info-section">
          <h2>Notre Impact</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">10,000+</div>
              <div className="stat-label">Étudiants actifs</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">500+</div>
              <div className="stat-label">Cours disponibles</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">95%</div>
              <div className="stat-label">Taux de satisfaction</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">24/7</div>
              <div className="stat-label">Support disponible</div>
            </div>
          </div>
        </section>

        <section className="info-section">
          <h2>Nos Valeurs</h2>
          <div className="values-grid">
            <div className="value-item">
              <div className="value-icon">🎯</div>
              <h3>Excellence</h3>
              <p>Nous visons l'excellence dans chaque aspect de notre plateforme</p>
            </div>
            <div className="value-item">
              <div className="value-icon">🤝</div>
              <h3>Accessibilité</h3>
              <p>L'éducation de qualité doit être accessible à tous</p>
            </div>
            <div className="value-item">
              <div className="value-icon">💡</div>
              <h3>Innovation</h3>
              <p>Nous innovons constamment pour améliorer l'apprentissage</p>
            </div>
            <div className="value-item">
              <div className="value-icon">🌍</div>
              <h3>Impact</h3>
              <p>Nous créons un impact positif dans la vie de nos étudiants</p>
            </div>
          </div>
        </section>

        <section className="cta-section">
          <h2>Prêt à commencer votre parcours ?</h2>
          <p>Rejoignez des milliers d'étudiants qui transforment leur avenir avec Intelli</p>
          <button className="cta-button" onClick={() => navigate('/register')}>
            Commencer gratuitement
          </button>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
};

export default About;

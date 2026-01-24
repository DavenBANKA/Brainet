import React from 'react';
import { Target } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './SolutionPages.css';

const Mission = () => {
  return (
    <div className="solution-page">
      <PublicNav />

      {/* Mission Section */}
      <section className="solution-section mission-section">
        <div className="solution-content">
          <div className="solution-header">
            <Target size={48} />
            <h2>Notre Mission</h2>
            <p className="solution-subtitle">Démocratiser l'accès à l'éducation de qualité</p>
          </div>
          <div className="solution-body">
            <div className="solution-text-block">
              <h3>Rendre l'apprentissage accessible à tous</h3>
              <p>
                Notre mission est simple mais ambitieuse : permettre à chaque personne, quel que soit son origine, 
                sa localisation ou ses moyens financiers, d'accéder à une éducation de classe mondiale. Nous utilisons 
                l'intelligence artificielle pour créer des expériences d'apprentissage personnalisées qui s'adaptent 
                aux besoins uniques de chaque étudiant.
              </p>
              <p>
                Nous nous engageons à éliminer les barrières traditionnelles de l'éducation : coûts élevés, 
                contraintes géographiques, horaires rigides et contenu standardisé. Notre plateforme offre une 
                flexibilité totale tout en maintenant les plus hauts standards de qualité pédagogique.
              </p>
            </div>
            <div className="mission-stats">
              <div className="mission-stat-card">
                <div className="stat-icon">🎓</div>
                <div className="stat-content">
                  <span className="stat-number">10,000+</span>
                  <span className="stat-label">Étudiants formés</span>
                  <p>Des milliers de vies transformées grâce à nos formations</p>
                </div>
              </div>
              <div className="mission-stat-card">
                <div className="stat-icon">🌍</div>
                <div className="stat-content">
                  <span className="stat-number">50+</span>
                  <span className="stat-label">Pays couverts</span>
                  <p>Une présence mondiale pour un impact local</p>
                </div>
              </div>
              <div className="mission-stat-card">
                <div className="stat-icon">⚡</div>
                <div className="stat-content">
                  <span className="stat-number">95%</span>
                  <span className="stat-label">Taux de satisfaction</span>
                  <p>Excellence reconnue par nos apprenants</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Mission;

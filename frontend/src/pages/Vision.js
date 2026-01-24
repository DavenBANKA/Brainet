import React from 'react';
import { Eye, Sparkles, Target, TrendingUp } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './SolutionPages.css';

const Vision = () => {
  return (
    <div className="solution-page">
      <PublicNav />

      {/* Vision Section */}
      <section className="solution-section vision-section">
        <div className="solution-content">
          <div className="solution-header">
            <Eye size={48} />
            <h2>Notre Vision</h2>
            <p className="solution-subtitle">Transformer l'éducation pour un avenir meilleur</p>
          </div>
          <div className="solution-body">
            <div className="solution-text-block">
              <h3>L'avenir de l'apprentissage est ici</h3>
              <p>
                Nous croyons en un monde où l'éducation de qualité est accessible à tous, partout et à tout moment. 
                Notre vision est de révolutionner la façon dont les gens apprennent en combinant l'intelligence 
                artificielle de pointe avec des méthodologies pédagogiques éprouvées.
              </p>
              <p>
                Dans les années à venir, nous imaginons une plateforme où chaque apprenant dispose d'un mentor IA 
                personnel qui comprend son style d'apprentissage unique, ses forces et ses faiblesses. Une plateforme 
                qui s'adapte en temps réel pour offrir l'expérience d'apprentissage la plus efficace possible.
              </p>
            </div>
            <div className="solution-grid">
              <div className="solution-card">
                <Sparkles size={32} />
                <h4>Innovation Continue</h4>
                <p>Nous investissons massivement dans la recherche et le développement pour rester à la pointe de la technologie éducative.</p>
              </div>
              <div className="solution-card">
                <Target size={32} />
                <h4>Accessibilité Universelle</h4>
                <p>Notre objectif est de rendre l'éducation de qualité accessible à 100 millions d'apprenants d'ici 2030.</p>
              </div>
              <div className="solution-card">
                <TrendingUp size={32} />
                <h4>Impact Mesurable</h4>
                <p>Nous mesurons notre succès par la transformation réelle de la vie de nos étudiants et leur progression professionnelle.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Vision;

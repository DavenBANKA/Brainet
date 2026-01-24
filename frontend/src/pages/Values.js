import React from 'react';
import { Heart, Shield, Users, Lightbulb, Rocket, CheckCircle } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './SolutionPages.css';

const Values = () => {
  return (
    <div className="solution-page">
      <PublicNav />

      {/* Values Section */}
      <section className="solution-section values-section">
        <div className="solution-content">
          <div className="solution-header">
            <Heart size={48} />
            <h2>Nos Valeurs</h2>
            <p className="solution-subtitle">Les principes qui guident chacune de nos actions</p>
          </div>
          <div className="solution-body">
            <div className="values-grid">
              <div className="value-card">
                <div className="value-icon">
                  <Shield size={40} />
                </div>
                <h3>Excellence</h3>
                <p>
                  Nous ne faisons aucun compromis sur la qualité. Chaque cours, chaque module, chaque exercice 
                  est conçu avec le plus grand soin pour offrir la meilleure expérience d'apprentissage possible. 
                  Notre équipe d'experts travaille sans relâche pour maintenir les plus hauts standards.
                </p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <Users size={40} />
                </div>
                <h3>Inclusivité</h3>
                <p>
                  L'éducation est un droit, pas un privilège. Nous nous engageons à créer une plateforme 
                  accessible à tous, indépendamment du contexte socio-économique, du niveau d'éducation initial 
                  ou des capacités physiques. Chacun mérite sa chance de réussir.
                </p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <Lightbulb size={40} />
                </div>
                <h3>Innovation</h3>
                <p>
                  Nous repoussons constamment les limites de ce qui est possible dans l'éducation en ligne. 
                  En combinant IA, science cognitive et design thinking, nous créons des expériences 
                  d'apprentissage qui étaient impossibles il y a quelques années seulement.
                </p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <Heart size={40} />
                </div>
                <h3>Bienveillance</h3>
                <p>
                  Apprendre peut être difficile et frustrant. C'est pourquoi nous créons un environnement 
                  bienveillant où l'erreur est vue comme une opportunité d'apprentissage. Notre communauté 
                  est basée sur le soutien mutuel et l'encouragement.
                </p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <Rocket size={40} />
                </div>
                <h3>Impact</h3>
                <p>
                  Nous mesurons notre succès par l'impact réel que nous avons sur la vie de nos étudiants. 
                  Chaque promotion professionnelle, chaque nouveau projet lancé, chaque compétence maîtrisée 
                  est une victoire que nous célébrons ensemble.
                </p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <CheckCircle size={40} />
                </div>
                <h3>Transparence</h3>
                <p>
                  Nous croyons en une communication ouverte et honnête. Nos méthodes, nos résultats et nos 
                  défis sont partagés avec notre communauté. Cette transparence crée la confiance et nous 
                  aide à nous améliorer continuellement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Values;

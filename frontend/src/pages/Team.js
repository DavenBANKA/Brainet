import React from 'react';
import { Users as UsersRound, Brain, BookOpen, Sparkles, Users } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './SolutionPages.css';

const Team = () => {
  return (
    <div className="solution-page">
      <PublicNav />

      {/* Team Section */}
      <section className="solution-section team-section">
        <div className="solution-content">
          <div className="solution-header">
            <UsersRound size={48} />
            <h2>Notre Équipe</h2>
            <p className="solution-subtitle">Les experts passionnés qui rendent tout cela possible</p>
          </div>
          <div className="solution-body">
            <div className="solution-text-block">
              <h3>Une équipe multidisciplinaire d'exception</h3>
              <p>
                Notre équipe réunit des experts en intelligence artificielle, en pédagogie, en design d'expérience 
                utilisateur et en développement logiciel. Ensemble, nous formons une équipe passionnée par l'éducation 
                et déterminée à créer la meilleure plateforme d'apprentissage au monde.
              </p>
              <p>
                Chaque membre de notre équipe apporte une expertise unique et une perspective différente. Cette 
                diversité de compétences et de points de vue est notre plus grande force et nous permet d'innover 
                constamment pour mieux servir nos étudiants.
              </p>
            </div>
            <div className="team-departments">
              <div className="department-card">
                <div className="department-icon">
                  <Brain size={48} />
                </div>
                <h4>Équipe IA & Technologie</h4>
                <p>
                  Nos ingénieurs en intelligence artificielle et data scientists développent les algorithmes 
                  qui personnalisent l'expérience d'apprentissage. Ils travaillent avec les dernières avancées 
                  en machine learning pour créer des systèmes toujours plus intelligents et adaptatifs.
                </p>
                <ul>
                  <li>15+ ingénieurs IA et ML</li>
                  <li>Doctorats de Stanford, MIT, Oxford</li>
                  <li>Publications dans les meilleures conférences</li>
                </ul>
              </div>
              <div className="department-card">
                <div className="department-icon">
                  <BookOpen size={48} />
                </div>
                <h4>Équipe Pédagogique</h4>
                <p>
                  Nos experts en éducation et en sciences cognitives conçoivent les parcours d'apprentissage 
                  et s'assurent que chaque cours respecte les meilleures pratiques pédagogiques. Ils collaborent 
                  avec des professeurs universitaires et des professionnels de l'industrie.
                </p>
                <ul>
                  <li>20+ experts en pédagogie</li>
                  <li>Spécialistes en sciences cognitives</li>
                  <li>Partenariats avec universités prestigieuses</li>
                </ul>
              </div>
              <div className="department-card">
                <div className="department-icon">
                  <Sparkles size={48} />
                </div>
                <h4>Équipe Design & UX</h4>
                <p>
                  Nos designers créent des interfaces intuitives et engageantes qui rendent l'apprentissage 
                  agréable. Chaque pixel est pensé pour faciliter la compréhension et maintenir la motivation 
                  des étudiants tout au long de leur parcours.
                </p>
                <ul>
                  <li>10+ designers UX/UI</li>
                  <li>Prix internationaux de design</li>
                  <li>Tests utilisateurs continus</li>
                </ul>
              </div>
              <div className="department-card">
                <div className="department-icon">
                  <Users size={48} />
                </div>
                <h4>Équipe Support & Communauté</h4>
                <p>
                  Notre équipe de support est disponible 24/7 pour aider nos étudiants. Ils animent également 
                  notre communauté, organisent des événements et s'assurent que chaque étudiant se sente 
                  soutenu dans son parcours d'apprentissage.
                </p>
                <ul>
                  <li>Support multilingue 24/7</li>
                  <li>Temps de réponse moyen: 2 heures</li>
                  <li>Événements communautaires hebdomadaires</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default Team;

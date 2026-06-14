import React from 'react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './InfoPages.css';

const Careers = () => {
  const navigate = useNavigate();

  const positions = [
    {
      id: 1,
      title: "Ingénieur IA Senior",
      department: "Technologie",
      location: "Remote",
      type: "Temps plein"
    },
    {
      id: 2,
      title: "Designer UX/UI",
      department: "Design",
      location: "Remote",
      type: "Temps plein"
    },
    {
      id: 3,
      title: "Développeur Full Stack",
      department: "Technologie",
      location: "Remote",
      type: "Temps plein"
    },
    {
      id: 4,
      title: "Content Manager",
      department: "Marketing",
      location: "Remote",
      type: "Temps plein"
    },
    {
      id: 5,
      title: "Customer Success Manager",
      department: "Support",
      location: "Remote",
      type: "Temps plein"
    }
  ];

  return (
    <div className="info-page">
      <SEO 
        title="Carrières"
        description="Rejoignez l'équipe Brainet. Postes ouverts en remote : ingénieur IA, développeur full stack, designer UX/UI. Construisons ensemble l'avenir des réseaux sociaux professionnels en Afrique."
        url="https://www.lebrainet.com/careers"
      />
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Rejoignez l'équipe Brainet</h1>
          <p>Construisons ensemble l'avenir des réseaux sociaux professionnels</p>
        </div>
      </div>

      <div className="info-content">
        <section className="info-section">
          <h2>Pourquoi Brainet ?</h2>
          <div className="benefits-grid">
            <div className="benefit-card">
              <div className="benefit-icon">🏛️</div>
              <h3>Innovation</h3>
              <p>Travaillez sur des technologies de pointe en IA et réseaux sociaux</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">🌍</div>
              <h3>Remote First</h3>
              <p>Travaillez de n'importe où dans le monde</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">🚀</div>
              <h3>Croissance</h3>
              <p>Développez vos compétences avec des formations continues</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">💰</div>
              <h3>Rémunération</h3>
              <p>Salaires compétitifs et avantages attractifs</p>
            </div>
          </div>
        </section>

        <section className="info-section">
          <h2>Postes ouverts</h2>
          <div className="positions-list">
            {positions.map(position => (
              <div key={position.id} className="position-card">
                <div className="position-info">
                  <h3>{position.title}</h3>
                  <div className="position-meta">
                    <span className="position-tag">{position.department}</span>
                    <span className="position-tag">{position.location}</span>
                    <span className="position-tag">{position.type}</span>
                  </div>
                </div>
                <button className="position-apply">Postuler »</button>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-section">
          <h2>Vous ne trouvez pas le poste idéal ?</h2>
          <p>Envoyez-nous une candidature spontanée, nous sommes toujours à la recherche de talents</p>
          <button className="cta-button" onClick={() => navigate('/contact')}>
            Nous contacter
          </button>
        </section>
      </div>

      <PublicLegalStrip />
    </div>
  );
};

export default Careers;

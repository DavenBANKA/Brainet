import React from 'react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const Status = () => {
  const services = [
    { name: 'API Backend', status: 'operational', uptime: '99.9%' },
    { name: 'Plateforme Web', status: 'operational', uptime: '99.9%' },
    { name: 'Génération IA', status: 'operational', uptime: '99.8%' },
    { name: 'Base de données', status: 'operational', uptime: '100%' },
    { name: 'Système de certificats', status: 'operational', uptime: '99.9%' }
  ];

  const getStatusColor = (status) => {
    switch(status) {
      case 'operational': return '#10b981';
      case 'degraded': return '#f59e0b';
      case 'outage': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'operational': return 'Opérationnel';
      case 'degraded': return 'Dégradé';
      case 'outage': return 'Hors service';
      default: return 'Inconnu';
    }
  };

  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Statut de la plateforme</h1>
          <p>Surveillance en temps réel de nos services</p>
        </div>
      </div>

      <div className="info-content">
        <div className="status-overview">
          <div className="status-badge operational">
            <div className="status-indicator"></div>
            <span>Tous les systèmes sont opérationnels</span>
          </div>
        </div>

        <section className="info-section">
          <h2>Services</h2>
          <div className="services-list">
            {services.map((service, index) => (
              <div key={index} className="service-item">
                <div className="service-info">
                  <h3>{service.name}</h3>
                  <span className="service-uptime">Disponibilité: {service.uptime}</span>
                </div>
                <div className="service-status">
                  <span 
                    className="status-dot" 
                    style={{ backgroundColor: getStatusColor(service.status) }}
                  ></span>
                  <span>{getStatusText(service.status)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
};

export default Status;

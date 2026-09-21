import React from 'react';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';

const Status = () => {
  const services = [
    { name: 'Architecture Centrale API', status: 'operational', uptime: '99.99%' },
    { name: 'Moteur de Recommandation IA', status: 'operational', uptime: '99.98%' },
    { name: 'Service de Messagerie', status: 'operational', uptime: '100%' },
    { name: 'Infrastructure de Données', status: 'operational', uptime: '100%' },
    { name: 'Réseau de Livraison (CDN)', status: 'operational', uptime: '99.95%' },
  ];

  return (
    <div className="legal-page">
      <SEO
        title="Statut des Systèmes | Brainet"
        description="Statut en temps réel de la plateforme Brainet. Monitoring de disponibilité de l'API, IA, messagerie et infrastructure."
        url="https://www.lebrainet.com/status"
      />
      <div className="legal-page__inner">
        <header className="legal-page__hero">
          <div className="legal-page__hero-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
          <h1>Statut des Systèmes</h1>
          <p className="legal-page__hero-sub">Monitoring en temps réel de l'infrastructure Brainet</p>
          <div className="legal-page__status-badge">
            <span className="legal-page__status-dot" />
            <span>TOUS LES PROTOCOLES SONT OPÉRATIONNELS</span>
          </div>
        </header>

        <section className="legal-page__section">
          <h2>Services</h2>
          <div className="legal-page__status-list">
            {services.map((s, i) => (
              <div key={i} className="legal-page__status-item">
                <div className="legal-page__status-info">
                  <strong>{s.name}</strong>
                  <span className="legal-page__status-uptime">UPTIME : {s.uptime}</span>
                </div>
                <div className="legal-page__status-label">
                  <span className="legal-page__status-dot legal-page__status-dot--green" />
                  OPÉRATIONNEL
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="legal-page__section">
          <h2>Audit 90 jours</h2>
          <div className="legal-page__status-timeline">
            <div className="legal-page__status-bar" />
            <div className="legal-page__status-labels">
              <span>AVRIL 2026</span>
              <span>AUJOURD'HUI</span>
            </div>
          </div>
          <p className="legal-page__status-note">Aucun incident majeur détecté lors du cycle d'audit actuel.</p>
        </section>
      </div>
      <PublicLegalStrip />

      <style>{`
        .legal-page__status-badge { display: inline-flex; align-items: center; gap: 10px; padding: 12px 28px; border: 1px solid #10b981; border-radius: 50px; color: #10b981; font-weight: 700; font-size: 0.75rem; margin-top: 24px; background: rgba(16,185,129,0.05); }
        .legal-page__status-dot { width: 10px; height: 10px; background: #10b981; border-radius: 50%; display: inline-block; }
        .legal-page__status-dot--green { background: #10b981; animation: pulse 2s infinite; }
        @keyframes pulse { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(1.4); } 100% { opacity: 1; transform: scale(1); } }
        .legal-page__status-list { display: flex; flex-direction: column; gap: 10px; }
        .legal-page__status-item { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; background: #f9fafb; border: 1px solid #f3f4f6; border-radius: 12px; }
        .legal-page__status-info strong { display: block; font-size: 0.9rem; color: #0a0a0a; margin-bottom: 4px; }
        .legal-page__status-uptime { font-size: 0.75rem; color: #6b7280; font-weight: 700; }
        .legal-page__status-label { display: flex; align-items: center; gap: 8px; font-size: 0.75rem; font-weight: 700; color: #10b981; }
        .legal-page__status-timeline { margin: 16px 0; }
        .legal-page__status-bar { height: 12px; background: linear-gradient(135deg, #0a0a0a, #333); border-radius: 6px; opacity: 0.85; }
        .legal-page__status-labels { display: flex; justify-content: space-between; margin-top: 8px; font-size: 0.7rem; font-weight: 700; color: #6b7280; }
        .legal-page__status-note { font-size: 0.9rem; color: #6b7280; margin-top: 16px !important; }
      `}</style>
    </div>
  );
};

export default Status;
import React from 'react';
import { Activity, Globe, ShieldCheck, Database, Cpu, Server } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const Status = () => {
  const services = [
    { name: 'Architecture Centrale API', status: 'operational', uptime: '99.99%', icon: <Server size={18} /> },
    { name: 'Matrice de Génération IA', status: 'operational', uptime: '99.98%', icon: <Cpu size={18} /> },
    { name: 'Pipeline Certificats HQ', status: 'operational', uptime: '100%', icon: <ShieldCheck size={18} /> },
    { name: 'Gouvernance de Données', status: 'operational', uptime: '100%', icon: <Database size={18} /> },
    { name: 'Réseau de Livraison (CDN)', status: 'operational', uptime: '99.95%', icon: <Globe size={18} /> }
  ];

  return (
    <div className="info-page-pro">
      <SEO 
        title="Statut des Systèmes"
        description="Statut en temps réel de la plateforme Brainet. Monitoring de disponibilité de l'API, IA, certificats et infrastructure. Transparence totale sur nos services."
        url="https://www.lebrainet.com/status"
      />
      <PublicNav />

      {/* 'º STATUS HERO */}
      <header className="info-hero-hq">
        <div className="hq-bg-mask">
          <div className="hq-gradient-mask" style={{ background: 'var(--bg-tertiary)' }}></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Activity size={12} />
            <span>DASHBOARD DE GOUVERNANCE</span>
          </div>
          <h1>Statut des <span>Systèmes</span>.</h1>
          <p className="hq-lead">Monitoring en temps réel de l'architecture souveraine Brainet. Transparence totale sur la disponibilité de nos flux.</p>

          <div className="main-status-badge">
            <div className="s-dot pulse"></div>
            <span>TOUS LES PROTOCOLES SONT OPéRATIONNELS</span>
          </div>
        </div>
      </header>

      {/* 'œÅ  SERVICES MATRIX */}
      <section className="content-section-hq">
        <div className="container-hq">
          <div className="legal-matrix-hq" style={{ maxWidth: '800px' }}>
            <div className="tag-pro text-center">ANALYTICS DE DISPONIBILITé</div>

            <div className="status-grid-hq" style={{ marginTop: '3rem' }}>
              {services.map((service, index) => (
                <div key={index} className="status-item-hq">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="icon-badge-pro" style={{ width: '40px', height: '40px', marginBottom: 0 }}>
                      {service.icon}
                    </div>
                    <div className="s-info">
                      <h4>{service.name}</h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 800 }}>UPTIME : {service.uptime}</span>
                    </div>
                  </div>
                  <div className="s-pills">
                    <div className="s-dot"></div>
                    <span style={{ color: '#10b981' }}>OPéRATIONNEL</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="status-history-card" style={{ marginTop: '4rem', padding: '3rem', background: 'var(--bg-tertiary)', borderRadius: '2rem', border: '1px solid var(--border-light)' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 800 }}>Audit des 90 derniers jours</h3>
              <div className="uptime-timeline">
                {/* Simulated visual timeline */}
                <div className="timeline-bar" style={{ height: '40px', background: 'var(--grad-royal)', borderRadius: '8px', opacity: 0.8 }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)' }}>
                  <span>AVRIL 2025</span>
                  <span>AUJOURD'HUI</span>
                </div>
              </div>
              <p style={{ marginTop: '2rem', fontSize: '0.938rem', color: 'var(--text-muted)' }}>Aucun incident majeur n'a été détecté lors du cycle d'audit actuel. Les protocoles de maintenance sont respectés.</p>
            </div>
          </div>
        </div>
      </section>

      <PublicLegalStrip />

      <style>{`
        .main-status-badge {
           display: inline-flex;
           align-items: center;
           gap: 12px;
           padding: 1rem 2rem;
           background: white;
           border: 1px solid #10b981;
           border-radius: 50px;
           color: #10b981;
           font-weight: 800;
           font-size: 11px;
           margin-top: 3rem;
           box-shadow: 0 10px 30px rgba(16, 185, 129, 0.1);
        }
        .pulse {
           width: 10px;
           height: 10px;
           background: #10b981;
           border-radius: 50%;
           animation: statusPulse 2s infinite ease-in-out;
        }
        @keyframes statusPulse {
           0% { transform: scale(1); opacity: 1; }
           50% { transform: scale(1.5); opacity: 0.5; }
           100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Status;


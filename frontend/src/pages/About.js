import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Globe, Zap, Heart, ArrowRight, Target, Shield } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import SEO from '../components/SEO';
import PublicLegalStrip from '../components/PublicLegalStrip';
import '../pages/PublicPages.css';

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="pn__page">
      <SEO
        title="À propos de Brainet"
        description="Fondée en 2026, Brainet est le réseau social de nouvelle génération dédié à l'excellence."
      />
      <PublicNav />

      <div className="pn__page-body">

        {/* ── HERO ── */}
        <section className="pub-hero">
          <div className="pub-hero-inner">
            <span className="pub-hero-badge">
              <Users size={14} strokeWidth={2.2} />
              NOTRE HISTOIRE
            </span>
            <h1 className="pub-hero-title">
              Le réseau social dédié à l&apos;<span>Excellence</span>.
            </h1>
            <p className="pub-hero-sub">
              Fondée en 2026, Brainet est un écosystème où l&apos;interaction sociale rencontre
              l&apos;intelligence artificielle pour transformer la manière dont nous partageons,
              échangeons et construisons ensemble.
            </p>
          </div>
        </section>

        {/* ── MISSION ── */}
        <section className="pub-section pub-section--alt">
          <div className="pub-container--narrow">
            <span className="pub-label">NOTRE MISSION</span>
            <h2 className="pub-section-title">
              Démocratiser <span>l&apos;excellence</span>.
            </h2>

            <blockquote
              style={{
                borderLeft: '4px solid #0c3366',
                background: 'rgba(12,51,102,0.04)',
                padding: '32px',
                borderRadius: '0 16px 16px 0',
                margin: '32px 0',
                fontFamily: "'Outfit', sans-serif",
                fontSize: '1.1rem',
                lineHeight: '1.75',
                color: '#0f172a',
                fontStyle: 'normal',
              }}
            >
              "Démocratiser l&apos;excellence à travers un réseau social puissant qui exploite
              l&apos;intelligence artificielle pour offrir des connexions pertinentes et des outils
              de personnalisation à des millions d&apos;utilisateurs."
            </blockquote>

            <p
              style={{
                fontSize: '1rem',
                lineHeight: '1.8',
                color: '#475569',
                margin: 0,
              }}
            >
              Chez Brainet, nous croyons que des connexions authentiques sont le moteur du
              progrès. Chaque fonctionnalité que nous concevons vise à rapprocher les personnes
              partageant des ambitions communes, à valoriser les expertises individuelles et à
              créer un environnement où la collaboration devient naturelle et fructueuse.
            </p>
          </div>
        </section>

        {/* ── VALUES ── */}
        <section className="pub-section">
          <div className="pub-container">
            <span className="pub-label">NOS VALEURS</span>
            <h2 className="pub-section-title">
              Ce qui nous <span>guide</span>.
            </h2>

            <div className="pub-cards-grid">
              {/* Card 1 */}
              <div className="pub-card">
                <div className="pub-card-icon pub-card-icon--blue">
                  <Users size={22} strokeWidth={2} />
                </div>
                <h3 className="pub-card-title">Connexions Intelligentes</h3>
                <p className="pub-card-text">
                  Un algorithme qui comprend vos centres d&apos;intérêt et vous connecte avec
                  les bonnes personnes au bon moment.
                </p>
              </div>

              {/* Card 2 */}
              <div className="pub-card">
                <div className="pub-card-icon pub-card-icon--purple">
                  <Globe size={22} strokeWidth={2} />
                </div>
                <h3 className="pub-card-title">Communautés Sans Frontières</h3>
                <p className="pub-card-text">
                  Des espaces d&apos;échange thématiques et des groupes privés pour des
                  discussions de qualité.
                </p>
              </div>

              {/* Card 3 */}
              <div className="pub-card">
                <div className="pub-card-icon pub-card-icon--green">
                  <Shield size={22} strokeWidth={2} />
                </div>
                <h3 className="pub-card-title">Confiance &amp; Sécurité</h3>
                <p className="pub-card-text">
                  Un environnement sécurisé où chaque interaction est encadrée par des standards
                  éthiques stricts.
                </p>
              </div>

              {/* Card 4 */}
              <div className="pub-card">
                <div className="pub-card-icon pub-card-icon--orange">
                  <Zap size={22} strokeWidth={2} />
                </div>
                <h3 className="pub-card-title">Innovation Continue</h3>
                <p className="pub-card-text">
                  Des fonctionnalités qui évoluent constamment pour répondre aux besoins réels
                  de nos membres.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── CONTACT ── */}
        <section className="pub-section pub-section--alt">
          <div className="pub-container--narrow">
            <span className="pub-label">CONTACT</span>
            <h2 className="pub-section-title">
              Prenons <span>contact</span>.
            </h2>

            {/* Contact cards */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '16px',
                marginBottom: '48px',
                flexWrap: 'wrap',
              }}
            >
              {/* Email card */}
              <div
                className="pub-card"
                style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}
              >
                <div className="pub-card-icon pub-card-icon--blue" style={{ flexShrink: 0 }}>
                  <Heart size={20} strokeWidth={2} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
                    Email
                  </p>
                  <a
                    href="mailto:contact@lebrainet.com"
                    style={{ color: '#0c3366', fontWeight: 600, fontSize: '0.95rem', textDecoration: 'none' }}
                  >
                    contact@lebrainet.com
                  </a>
                </div>
              </div>

              {/* Website card */}
              <div
                className="pub-card"
                style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}
              >
                <div className="pub-card-icon pub-card-icon--purple" style={{ flexShrink: 0 }}>
                  <Globe size={20} strokeWidth={2} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
                    Site web
                  </p>
                  <a
                    href="https://www.lebrainet.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0c3366', fontWeight: 600, fontSize: '0.95rem', textDecoration: 'none' }}
                  >
                    www.lebrainet.com
                  </a>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="pub-stats-row">
              <div className="pub-stat">
                <span className="pub-stat-value">2026</span>
                <span className="pub-stat-label">Année de fondation</span>
              </div>
              <div className="pub-stat">
                <span className="pub-stat-value">Afrique &amp; Monde</span>
                <span className="pub-stat-label">Zone de couverture</span>
              </div>
              <div className="pub-stat">
                <span className="pub-stat-value">24/7</span>
                <span className="pub-stat-label">Disponibilité</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="pub-section">
          <div className="pub-container">
            <div className="pub-cta-banner">
              <h2>Rejoignez la communauté.</h2>
              <p>
                Des milliers de professionnels font déjà confiance à Brainet pour développer
                leur réseau et accélérer leur carrière.
              </p>
              <button
                className="pub-btn-primary"
                onClick={() => navigate('/register')}
              >
                Créer un compte gratuit
                <ArrowRight size={18} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>

      </div>{/* /pn__page-body */}

      <PublicLegalStrip />
    </div>
  );
}
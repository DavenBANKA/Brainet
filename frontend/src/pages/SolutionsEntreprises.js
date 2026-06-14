import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  BarChart3,
  Users,
  ShieldCheck,
  Globe,
  Zap,
  ArrowRight,
  CheckCircle,
} from 'lucide-react'
import PublicNav from '../components/PublicNav'
import SEO from '../components/SEO'
import '../pages/PublicPages.css'

export default function SolutionsEntreprises() {
  const navigate = useNavigate()

  return (
    <div className="pn__page">
      <SEO
        title="Solutions Entreprises | Brainet"
        description="Solutions Brainet pour entreprises"
      />
      <PublicNav />

      <div className="pn__page-body">

        {/* ── A) HERO ── */}
        <section className="pub-hero">
          <div className="pub-hero-inner">
            <span className="pub-hero-badge">
              <Building2 size={15} strokeWidth={2.2} />
              BUSINESS SOLUTIONS
            </span>

            <h1 className="pub-hero-title">
              L'excellence à l'échelle de votre{' '}
              <span>Organisation</span>.
            </h1>

            <p className="pub-hero-sub">
              Déployez une infrastructure de connexion souveraine pour vos équipes.
              Gouvernance RH, analytics et communautés privées en un seul réseau.
            </p>

            <div className="pub-hero-actions">
              <button
                className="pub-btn-primary"
                onClick={() => navigate('/organization/register')}
              >
                Démarrer le déploiement
                <ArrowRight size={17} strokeWidth={2.2} />
              </button>
              <button className="pub-btn-secondary">En savoir plus</button>
            </div>
          </div>
        </section>

        {/* ── B) STATS ── */}
        <section className="pub-section pub-section--alt">
          <div className="pub-container">
            <h2 className="pub-section-title">
              Des résultats <span>mesurables</span>
            </h2>

            <div className="pub-stats-row">
              <div className="pub-stat-item">
                <span className="pub-stat-value">+40%</span>
                <span className="pub-stat-label">engagement collaborateur</span>
              </div>
              <div className="pub-stat-item">
                <span className="pub-stat-value">-30%</span>
                <span className="pub-stat-label">turnover</span>
              </div>
              <div className="pub-stat-item">
                <span className="pub-stat-value">100%</span>
                <span className="pub-stat-label">données souveraines</span>
              </div>
              <div className="pub-stat-item">
                <span className="pub-stat-value">24/7</span>
                <span className="pub-stat-label">support dédié</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── C) FEATURES ── */}
        <section className="pub-section">
          <div className="pub-container">
            <span className="pub-label">GOUVERNANCE RH</span>

            <h2 className="pub-section-title">
              Prenez le contrôle du <span>Capital Humain</span>.
            </h2>

            <p className="pub-section-desc">
              Brainet Entreprise offre aux départements RH une visibilité totale
              sur les interactions et l'engagement des collaborateurs.
            </p>

            <div className="pub-split">
              {/* Left – feature rows */}
              <div className="pub-split-text">
                <div className="pub-feature-row">
                  <div className="pub-feature-icon">
                    <BarChart3 size={22} strokeWidth={2} />
                  </div>
                  <div>
                    <h4 className="pub-feature-title">Analytics de Haute Résolution</h4>
                    <p className="pub-feature-desc">
                      Tableaux de bord pour identifier les experts internes et les
                      dynamiques d'équipe.
                    </p>
                  </div>
                </div>

                <div className="pub-feature-row">
                  <div className="pub-feature-icon">
                    <Users size={22} strokeWidth={2} />
                  </div>
                  <div>
                    <h4 className="pub-feature-title">Gestion Multi-Utilisateurs</h4>
                    <p className="pub-feature-desc">
                      Inscrivez vos équipes en masse et pilotez leurs interactions
                      depuis une console centrale.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right – visual cards */}
              <div className="pub-split-visual">
                <div className="pub-cards-grid--2">
                  <div className="pub-mini-card">
                    <div className="pub-card-icon pub-card-icon--blue">
                      <ShieldCheck size={22} strokeWidth={2} />
                    </div>
                    <h4 className="pub-mini-card-title">Conformité</h4>
                    <p className="pub-mini-card-desc">
                      Protocoles de modération répondant aux standards industriels.
                    </p>
                  </div>

                  <div className="pub-mini-card">
                    <div className="pub-card-icon pub-card-icon--purple">
                      <Globe size={22} strokeWidth={2} />
                    </div>
                    <h4 className="pub-mini-card-title">Global Access</h4>
                    <p className="pub-mini-card-desc">
                      Réseau multilingue pour vos filiales internationales.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── D) PRICING ── */}
        <section className="pub-section pub-section--alt">
          <div className="pub-container">
            <span className="pub-label">TARIFICATION</span>

            <h2 className="pub-section-title">
              Simple, <span>transparent</span>.
            </h2>

            <div className="pub-pricing-grid">
              {/* Starter */}
              <div className="pub-pricing-card">
                <div className="pub-pricing-header">
                  <h3 className="pub-pricing-name">Starter</h3>
                  <p className="pub-pricing-scope">Jusqu'à 50 collaborateurs</p>
                  <div className="pub-pricing-price">
                    <span className="pub-pricing-amount">50€</span>
                    <span className="pub-pricing-period">/mois</span>
                  </div>
                </div>
                <ul className="pub-pricing-list">
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Réseau privé d'entreprise
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Analytics de base
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Support email
                  </li>
                </ul>
                <button
                  className="pub-btn-secondary pub-pricing-cta"
                  onClick={() => navigate('/organization/register')}
                >
                  Commencer
                </button>
              </div>

              {/* Institutionnel (featured) */}
              <div className="pub-pricing-card pub-pricing-card--featured">
                <div className="pub-pricing-header">
                  <h3 className="pub-pricing-name">Institutionnel</h3>
                  <p className="pub-pricing-scope">Collaborateurs illimités</p>
                  <div className="pub-pricing-price">
                    <span className="pub-pricing-amount">100€</span>
                    <span className="pub-pricing-period">/mois</span>
                  </div>
                </div>
                <ul className="pub-pricing-list">
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Tout de Starter +
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Analytics avancés
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Support prioritaire 24/7
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Déploiement assisté
                  </li>
                  <li>
                    <CheckCircle size={16} strokeWidth={2.2} />
                    Conformité RGPD
                  </li>
                </ul>
                <button
                  className="pub-btn-primary pub-pricing-cta"
                  onClick={() => navigate('/organization/register')}
                >
                  Démarrer le déploiement
                  <ArrowRight size={16} strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── E) CTA ── */}
        <section className="pub-section">
          <div className="pub-container">
            <div className="pub-cta-banner">
              <h2>Établissez votre Standard.</h2>
              <p>
                Rejoignez les institutions qui pilotent le futur du travail avec
                Brainet.
              </p>
              <button
                className="pub-btn-primary"
                onClick={() => navigate('/organization/register')}
              >
                Démarrer le déploiement
                <ArrowRight size={17} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}

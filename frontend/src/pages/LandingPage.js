import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PublicFooter from '../components/PublicFooter';
import PublicNav from '../components/PublicNav';
import {
  Zap,
  Award,
  Users,
  Clock,
  ArrowRight,
  Target,
  Brain,
  BookOpen,
  CheckCircle,
  TrendingUp,
  Sparkles,
  Shield,
  Rocket,
  BarChart,
  MessageCircle,
  Video,
  FileText,
  Code,
  Lightbulb,
  ChevronDown,
  Eye,
  Heart,
  Star,
  UsersRound
} from 'lucide-react';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Rediriger vers le dashboard si déjà connecté
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const features = [
    {
      icon: <Brain size={32} />,
      title: "IA Personnalisée",
      description: "Cours générés par intelligence artificielle adaptés à votre niveau et vos objectifs"
    },
    {
      icon: <Target size={32} />,
      title: "Programme sur 30 jours",
      description: "Un parcours structuré et progressif pour maîtriser votre sujet en un mois"
    },
    {
      icon: <Zap size={32} />,
      title: "Apprentissage Rapide",
      description: "Modules quotidiens optimisés pour un apprentissage efficace et durable"
    },
    {
      icon: <Award size={32} />,
      title: "Certification",
      description: "Obtenez un certificat reconnu à la fin de votre formation"
    },
    {
      icon: <Clock size={32} />,
      title: "À votre rythme",
      description: "Apprenez quand vous voulez, où vous voulez, selon votre emploi du temps"
    },
    {
      icon: <Users size={32} />,
      title: "Communauté Active",
      description: "Rejoignez des milliers d'apprenants motivés et partagez votre expérience"
    }
  ];

  const stats = [
    { number: "10,000+", label: "Étudiants actifs" },
    { number: "∞", label: "Cours illimités" },
    { number: "100%", label: "Taux de satisfaction" },
    { number: "30", label: "Jours pour réussir" }
  ];



  return (
    <div className="landing-page">
      {/* Navigation */}
      <PublicNav />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            Maîtrisez n'importe quelle compétence
            <span className="gradient-text"> en 30 jours</span>
          </h1>
          <p className="hero-description">
            Des formations personnalisées générées par IA, adaptées à votre niveau.
            Apprenez à votre rythme avec un programme structuré et des exercices pratiques.
          </p>
          <div className="hero-cta">
            <button className="btn-hero-primary" onClick={() => navigate('/register')}>
              Commencer gratuitement
              <ArrowRight size={20} />
            </button>
            <button className="btn-hero-secondary">
              Voir une démo
            </button>
          </div>
          <div className="hero-stats">
            {stats.map((stat, index) => (
              <div key={index} className="hero-stat">
                <div className="stat-number">{stat.number}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-section">
        <div className="section-header">
          <h2>Pourquoi choisir notre plateforme ?</h2>
          <p>Des fonctionnalités pensées pour votre réussite</p>
        </div>
        
        {/* Grid de features principales */}
        <div className="features-grid">
          {features.map((feature, index) => (
            <div key={index} className="feature-card">
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Feature détaillée 1 - Image à gauche, texte à droite */}
        <div className="feature-detail-section">
          <div className="feature-detail-content reverse">
            <div className="feature-detail-visual">
              <div className="visual-image-card">
                <img src="/a.jpg" alt="Cours complets" />
              </div>
            </div>
            <div className="feature-detail-text">
              <div className="feature-badge">
                <Sparkles size={16} />
                <span>Contenu Premium</span>
              </div>
              <h3>Des cours complets et structurés</h3>
              <p>
                Chaque formation est soigneusement conçue par notre intelligence artificielle pour vous offrir 
                un parcours d'apprentissage optimal. Avec plus de 500 cours disponibles couvrant tous les domaines, 
                vous trouverez forcément la formation qui correspond à vos objectifs.
              </p>
              <ul className="feature-list">
                <li><CheckCircle size={20} /> Contenu généré par IA de dernière génération</li>
                <li><CheckCircle size={20} /> Modules quotidiens adaptés à votre progression</li>
                <li><CheckCircle size={20} /> Exercices pratiques avec corrections détaillées</li>
                <li><CheckCircle size={20} /> Quiz interactifs pour valider vos acquis</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Feature détaillée 2 - Texte à gauche, image à droite */}
        <div className="feature-detail-section alt-bg">
          <div className="feature-detail-content">
            <div className="feature-detail-text">
              <div className="feature-badge">
                <Target size={16} />
                <span>Personnalisé</span>
              </div>
              <h3>Un apprentissage adapté à votre niveau</h3>
              <p>
                Notre système d'intelligence artificielle analyse votre profil et vos objectifs pour créer 
                un programme de formation sur mesure. Que vous soyez débutant ou expert, chaque cours est 
                calibré pour maximiser votre progression et votre compréhension.
              </p>
              <div className="feature-metrics">
                <div className="metric-card">
                  <TrendingUp size={32} />
                  <div className="metric-info">
                    <span className="metric-number">95%</span>
                    <span className="metric-label">Taux de réussite</span>
                  </div>
                </div>
                <div className="metric-card">
                  <Users size={32} />
                  <div className="metric-info">
                    <span className="metric-number">10K+</span>
                    <span className="metric-label">Étudiants actifs</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="feature-detail-visual">
              <div className="visual-image-card">
                <img src="/b.jpg" alt="Apprentissage personnalisé" />
              </div>
            </div>
          </div>
        </div>

        {/* Feature détaillée 3 - Image à gauche, texte à droite */}
        <div className="feature-detail-section">
          <div className="feature-detail-content reverse">
            <div className="feature-detail-visual">
              <div className="visual-image-card">
                <img src="/c.jpg" alt="Certification" />
              </div>
            </div>
            <div className="feature-detail-text">
              <div className="feature-badge">
                <Award size={16} />
                <span>Certification</span>
              </div>
              <h3>Obtenez des certificats reconnus</h3>
              <p>
                À l'issue de chaque formation, vous recevez un certificat officiel attestant de vos nouvelles 
                compétences. Ces certificats sont reconnus par les entreprises et peuvent être partagés sur 
                LinkedIn, ajoutés à votre CV ou présentés lors d'entretiens d'embauche.
              </p>
              <ul className="feature-list">
                <li><CheckCircle size={20} /> Certificat personnalisé avec votre nom</li>
                <li><CheckCircle size={20} /> Validation des compétences acquises</li>
                <li><CheckCircle size={20} /> Partage facile sur les réseaux professionnels</li>
                <li><CheckCircle size={20} /> Reconnaissance par les employeurs</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Section avec 3 colonnes */}
        <div className="feature-detail-section alt-bg">
          <div className="section-header">
            <h2>Des outils puissants pour apprendre efficacement</h2>
            <p>Tout ce dont vous avez besoin pour réussir votre formation</p>
          </div>
          <div className="tools-grid">
            <div className="tool-card">
              <div className="tool-icon">
                <Video size={40} />
              </div>
              <h4>Contenu Multimédia</h4>
              <p>
                Des leçons enrichies avec du texte, des exemples de code, des schémas explicatifs 
                et des ressources complémentaires pour une compréhension optimale.
              </p>
            </div>
            <div className="tool-card">
              <div className="tool-icon">
                <Code size={40} />
              </div>
              <h4>Exercices Pratiques</h4>
              <p>
                Mettez en pratique vos connaissances avec des exercices concrets et des projets 
                réels. Chaque exercice inclut une solution détaillée.
              </p>
            </div>
            <div className="tool-card">
              <div className="tool-icon">
                <BarChart size={40} />
              </div>
              <h4>Suivi de Progression</h4>
              <p>
                Visualisez votre avancement en temps réel avec des statistiques détaillées, 
                des graphiques de progression et des objectifs personnalisés.
              </p>
            </div>
          </div>
        </div>

        {/* Feature détaillée 4 - Texte à gauche, image à droite */}
        <div className="feature-detail-section">
          <div className="feature-detail-content">
            <div className="feature-detail-text">
              <div className="feature-badge">
                <Rocket size={16} />
                <span>Performance</span>
              </div>
              <h3>Apprenez à votre rythme, sans contrainte</h3>
              <p>
                La flexibilité est au cœur de notre plateforme. Accédez à vos cours 24h/24, 7j/7, 
                depuis n'importe quel appareil. Que vous préfériez étudier tôt le matin, pendant 
                votre pause déjeuner ou tard le soir, votre formation s'adapte à votre emploi du temps.
              </p>
              <div className="feature-highlights">
                <div className="highlight-item">
                  <Clock size={24} />
                  <div>
                    <strong>Accès illimité</strong>
                    <p>Disponible 24h/24 sur tous vos appareils</p>
                  </div>
                </div>
                <div className="highlight-item">
                  <Zap size={24} />
                  <div>
                    <strong>Apprentissage rapide</strong>
                    <p>Modules optimisés de 15-30 minutes</p>
                  </div>
                </div>
                <div className="highlight-item">
                  <Target size={24} />
                  <div>
                    <strong>Objectifs clairs</strong>
                    <p>Progression mesurable jour après jour</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="feature-detail-visual">
              <div className="visual-image-card">
                <img src="/d.jpg" alt="Flexibilité" />
              </div>
            </div>
          </div>
        </div>

        {/* Section communauté */}
        <div className="feature-detail-section alt-bg">
          <div className="feature-detail-content reverse">
            <div className="feature-detail-visual">
              <div className="visual-image-card">
                <img src="/e.jpg" alt="Communauté" />
              </div>
            </div>
            <div className="feature-detail-text">
              <div className="feature-badge">
                <Users size={16} />
                <span>Communauté</span>
              </div>
              <h3>Rejoignez une communauté d'apprenants passionnés</h3>
              <p>
                Vous n'êtes jamais seul dans votre apprentissage. Notre communauté active de plus de 
                10 000 étudiants est là pour vous soutenir, répondre à vos questions et partager 
                leurs expériences. Échangez avec des personnes qui partagent les mêmes objectifs que vous.
              </p>
              <ul className="feature-list">
                <li><CheckCircle size={20} /> Forums de discussion actifs et modérés</li>
                <li><CheckCircle size={20} /> Sessions de mentorat avec des experts</li>
                <li><CheckCircle size={20} /> Groupes d'étude et projets collaboratifs</li>
                <li><CheckCircle size={20} /> Événements en ligne et webinaires exclusifs</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Section Tarification */}
        <div className="pricing-section-compact">
          <div className="pricing-content-wrapper">
            <div className="pricing-text-side">
              <div className="pricing-badge-premium">
                <Star size={16} />
                <span>Offre Entreprise</span>
              </div>
              <h2>Formez vos équipes sans limite</h2>
              <p className="pricing-description">
                Une solution B2B complète pour développer les compétences de vos employés, étudiants et élèves 
                avec des formations IA personnalisées et un suivi en temps réel.
              </p>
              
              <div className="pricing-highlights-compact">
                <div className="highlight-compact">
                  <CheckCircle size={18} />
                  <span>Étudiants illimités</span>
                </div>
                <div className="highlight-compact">
                  <CheckCircle size={18} />
                  <span>Dashboard entreprise</span>
                </div>
                <div className="highlight-compact">
                  <CheckCircle size={18} />
                  <span>Certificats officiels</span>
                </div>
                <div className="highlight-compact">
                  <CheckCircle size={18} />
                  <span>Support prioritaire</span>
                </div>
              </div>
            </div>

            <div className="pricing-card-side">
              <div className="pricing-card-compact">
                <div className="price-display">
                  <span className="price-number">100€</span>
                  <span className="price-text">par mois</span>
                </div>
                <p className="price-subtitle">Accès illimité pour toute votre équipe</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="how-it-works-section">
        <div className="section-header">
          <h2>Comment ça marche ?</h2>
          <p>Commencez votre apprentissage en 3 étapes simples</p>
        </div>
        <div className="steps-container">
          <div className="step-card">
            <div className="step-number">1</div>
            <h3>Choisissez votre formation</h3>
            <p>Sélectionnez le sujet que vous souhaitez maîtriser parmi notre catalogue</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step-card">
            <div className="step-number">2</div>
            <h3>L'IA génère votre programme</h3>
            <p>Un cours personnalisé de 30 jours est créé instantanément pour vous</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step-card">
            <div className="step-number">3</div>
            <h3>Apprenez et progressez</h3>
            <p>Suivez votre module quotidien, pratiquez et obtenez votre certificat</p>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Prêt à transformer votre carrière ?</h2>
          <p>Rejoignez des milliers d'étudiants qui ont déjà commencé leur parcours</p>
          <button className="btn-cta" onClick={() => navigate('/register')}>
            Commencer gratuitement
            <ArrowRight size={20} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <PublicFooter />
    </div>
  );
};

export default LandingPage;

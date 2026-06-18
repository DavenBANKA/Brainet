import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronDown, Globe, ArrowRight, CheckCircle, Monitor, Smartphone, Gift, Shield, Zap, Users, Menu, X } from 'lucide-react';
import SEO from '../components/SEO';
import { useLanguage } from '../context/LanguageContext';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownTimeoutRef = useRef(null);

  // State for interactive mockup showcase
  const [activeTab, setActiveTab] = useState('feed');

  // Mobile menu states
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileDropdown, setExpandedMobileDropdown] = useState(null);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const toggleMobileDropdown = (name) => {
    setExpandedMobileDropdown(expandedMobileDropdown === name ? null : name);
  };

  // Prevent background scrolling when mobile menu drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  const openDropdown = (name) => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(name);
  };
  const closeDropdown = () => {
    dropdownTimeoutRef.current = setTimeout(() => setActiveDropdown(null), 200);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'fr' ? 'en' : 'fr');
  };

  const homeSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Brainet",
    "url": "https://www.lebrainet.com",
    "description": "Le réseau social professionnel dédié à l'excellence.",
  };

  // Local translations for landing page details
  const strings = {
    fr: {
      heroTitle: "Le réseau social qui réinvente la façon dont vous connectez",
      heroSubtitle: "Partagez vos moments, rejoignez des communautés qui vous ressemblent et restez connecté avec ceux qui comptent — tout dans un seul réseau.",
      loginBtn: "Connexion",
      signupLink: "S'inscrire",
      signupBtn: "Créer un compte",
      discoverText: "Trouvez le groupe qui vous convient",
      discoverLink: "Découvrir",
      guideText: "Découvrez comment les autres utilisent Brainet",
      guideLink: "Guide Brainet",
      tabFeed: "Flux principal",
      tabCommunities: "Communautés",
      tabTools: "Espaces & Outils",
      tabFeedDesc: "Suivez les actualités importantes, partagez des posts et restez connecté.",
      tabCommunitiesDesc: "Rejoignez ou créez des groupes de discussion thématiques.",
      tabToolsDesc: "Organisez vos réunions en direct, partages et calendriers.",
      features: "Fonctionnalités",
      solutions: "Solutions",
      ressources: "Ressources",
      about: "À propos",
      trustText: "Le réseau social qui rassemble tout le monde",
    },
    en: {
      heroTitle: "The social network that reinvents how you connect",
      heroSubtitle: "Share your moments, join communities that feel like you and stay connected with those who matter — all in one network.",
      loginBtn: "Log in",
      signupLink: "Sign up",
      signupBtn: "Sign Up",
      discoverText: "Find the right group for you",
      discoverLink: "Discover",
      guideText: "Check out how others are using Brainet",
      guideLink: "Brainet Guide",
      tabFeed: "Main Feed",
      tabCommunities: "Communities",
      tabTools: "Spaces & Tools",
      tabFeedDesc: "Follow key updates, share posts, and stay connected.",
      tabCommunitiesDesc: "Join or build focused groups and thematic communities.",
      tabToolsDesc: "Manage live sessions, collaborative documents, and calendars.",
      features: "Features",
      solutions: "Solutions",
      ressources: "Resources",
      about: "About",
      trustText: "The social network that brings everyone together",
    }
  };

  const s = strings[language] || strings.fr;

  const dropdowns = {
    solutions: {
      label: s.solutions,
      items: [
        { label: language === 'fr' ? 'Pour Entreprises' : 'For Enterprises', desc: language === 'fr' ? 'Gouvernance et pilotage RH' : 'HR governance and steering', path: '/solutions/entreprises' },
        { label: language === 'fr' ? 'Pour Individuels' : 'For Individuals', desc: language === 'fr' ? 'Architecture de carrière' : 'Career architecture', path: '/solutions/individuels' },
      ]
    },
    plateforme: {
      label: s.features,
      items: [
        { label: language === 'fr' ? 'Horizon 2030' : 'Horizon 2030', desc: language === 'fr' ? 'Notre vision' : 'Our vision', path: '/vision' },
        { label: language === 'fr' ? 'Impact Global' : 'Global Impact', desc: language === 'fr' ? "Démocratiser l'excellence" : 'Democratizing excellence', path: '/mission' },
        { label: language === 'fr' ? 'Statut Système' : 'System Status', desc: language === 'fr' ? 'Sécurité et disponibilité' : 'Security and availability', path: '/status' },
      ]
    },
    ressources: {
      label: s.ressources,
      items: [
        { label: 'Blog', desc: language === 'fr' ? 'Actualités et insights' : 'News and insights', path: '/blog' },
        { label: s.about, desc: language === 'fr' ? 'Notre histoire' : 'Our history', path: '/about' },
        { label: language === 'fr' ? 'Carrières' : 'Careers', desc: language === 'fr' ? 'Rejoignez-nous' : 'Join us', path: '/careers' },
        { label: language === 'fr' ? "Centre d'aide" : 'Help Center', desc: language === 'fr' ? 'Support et FAQ' : 'Support and FAQ', path: '/help-center' },
      ]
    }
  };

  // Mockup images mapping
  const mockupImages = {
    feed: '/accueil/2.png',
    communities: '/accueil/3.png',
    tools: '/accueil/4.png'
  };

  return (
    <div className="lp">
      <SEO
        title="Brainet | Le réseau social professionnel d'excellence"
        description="Brainet - Le réseau social professionnel dédié à l'excellence."
        url="https://www.lebrainet.com"
        schema={homeSchema}
      />

      {/* Sticky Navigation */}
      <nav className="lp__nav">
        <div className="lp__nav-inner">
          <div className="lp__nav-left">
            <div className="lp__nav-brand" onClick={() => { setIsMobileMenuOpen(false); navigate('/'); }}>
              <span className="lp__nav-brand-text">Brainet</span>
            </div>
          </div>

          <div className="lp__nav-actions">
            <div className="lp__nav-links">
              <Link to="/about" className="lp__nav-link">{s.about}</Link>

              {Object.entries(dropdowns).map(([key, dd]) => (
                <div
                  key={key}
                  className="lp__dropdown"
                  onMouseEnter={() => openDropdown(key)}
                  onMouseLeave={closeDropdown}
                >
                  <button className={`lp__nav-link lp__nav-drop ${activeDropdown === key ? 'active' : ''}`}>
                    {dd.label}
                    <ChevronDown size={14} className={`lp__chevron ${activeDropdown === key ? 'rotated' : ''}`} />
                  </button>
                  {activeDropdown === key && (
                    <div className="lp__dropdown-panel">
                      {dd.items.map((item, i) => (
                        <Link key={i} to={item.path} className="lp__dropdown-item">
                          <strong>{item.label}</strong>
                          <span>{item.desc}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Language Toggle */}
            <button className="lp__btn-lang" onClick={toggleLanguage} title="Changer de langue">
              <Globe size={18} />
              <span>{language.toUpperCase()}</span>
            </button>

            <button className="lp__nav-signup-link" onClick={() => navigate('/register')}>{s.signupLink}</button>
            <button className="lp__btn-login" onClick={() => navigate('/login')}>{s.loginBtn}</button>
          </div>

          {/* Hamburger Menu Trigger */}
          {!isMobileMenuOpen && (
            <button className="lp__hamburger" onClick={toggleMobileMenu} aria-label="Toggle menu">
              <Menu size={26} />
            </button>
          )}
        </div>

        {/* Mobile Navigation Drawer Overlay */}
        <div className={`lp__mobile-overlay ${isMobileMenuOpen ? 'active' : ''}`} onClick={toggleMobileMenu} />
        
        {/* Mobile Navigation Drawer */}
        <div className={`lp__mobile-drawer ${isMobileMenuOpen ? 'open' : ''}`}>
          <div className="lp__mobile-drawer-header">
            <span className="lp__mobile-drawer-logo" onClick={() => { setIsMobileMenuOpen(false); navigate('/'); }}>Brainet</span>
            <button className="lp__mobile-drawer-close" onClick={toggleMobileMenu} aria-label="Close menu">
              <X size={26} />
            </button>
          </div>

          <div className="lp__mobile-drawer-content">
            <div className="lp__mobile-nav-links">
              <Link to="/about" className="lp__mobile-nav-link" onClick={toggleMobileMenu}>
                {s.about}
              </Link>

              {Object.entries(dropdowns).map(([key, dd]) => {
                const isExpanded = expandedMobileDropdown === key;
                return (
                  <div key={key} className="lp__mobile-dropdown">
                    <button className="lp__mobile-nav-link lp__mobile-nav-drop" onClick={() => toggleMobileDropdown(key)}>
                      {dd.label}
                      <ChevronDown size={16} className={`lp__mobile-chevron ${isExpanded ? 'rotated' : ''}`} />
                    </button>
                    <div className={`lp__mobile-dropdown-panel ${isExpanded ? 'expanded' : ''}`}>
                      {dd.items.map((item, i) => (
                        <Link key={i} to={item.path} className="lp__mobile-dropdown-item" onClick={toggleMobileMenu}>
                          <strong>{item.label}</strong>
                          <span>{item.desc}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lp__mobile-drawer-footer">
              {/* Language Selector */}
              <button className="lp__mobile-btn-lang" onClick={toggleLanguage}>
                <Globe size={18} />
                <span>{language.toUpperCase() === 'FR' ? 'English (EN)' : 'Français (FR)'}</span>
              </button>

              <div className="lp__mobile-cta-buttons">
                <button className="lp__mobile-btn-signup" onClick={() => { toggleMobileMenu(); navigate('/register'); }}>
                  {s.signupBtn}
                </button>
                <button className="lp__mobile-btn-login" onClick={() => { toggleMobileMenu(); navigate('/login'); }}>
                  {s.loginBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="lp__hero">
        <div className="lp__hero-container">
          {/* Left Side: Mockups */}
          <div className="lp__hero-visual">
            <div className="lp__mockup-wrapper">
              <div className="lp__mockup-shadow"></div>
              <img 
                src={mockupImages[activeTab]} 
                alt="Brainet Product Mockup" 
                className="lp__mockup-image"
              />
            </div>

            {/* Interactive Showcase Switcher */}
            <div className="lp__showcase-selector">
              <button 
                className={`lp__showcase-tab ${activeTab === 'feed' ? 'active' : ''}`}
                onClick={() => setActiveTab('feed')}
              >
                <strong>{s.tabFeed}</strong>
                <span>{s.tabFeedDesc}</span>
              </button>
              <button 
                className={`lp__showcase-tab ${activeTab === 'communities' ? 'active' : ''}`}
                onClick={() => setActiveTab('communities')}
              >
                <strong>{s.tabCommunities}</strong>
                <span>{s.tabCommunitiesDesc}</span>
              </button>
              <button 
                className={`lp__showcase-tab ${activeTab === 'tools' ? 'active' : ''}`}
                onClick={() => setActiveTab('tools')}
              >
                <strong>{s.tabTools}</strong>
                <span>{s.tabToolsDesc}</span>
              </button>
            </div>
          </div>

          {/* Right Side: Text & Actions */}
          <div className="lp__hero-text">
            <div className="lp__badge">
              <CheckCircle size={16} className="lp__badge-icon" />
              <span>{s.trustText}</span>
            </div>

            <h1 className="lp__title">
              {s.heroTitle}
            </h1>

            <p className="lp__subtitle">
              {s.heroSubtitle}
            </p>

            <div className="lp__cta-box">
              <button className="lp__btn-hero-login" onClick={() => navigate('/login')}>
                {s.loginBtn}
                <ArrowRight size={20} className="lp__btn-icon" />
              </button>
              
              <button className="lp__btn-hero-signup" onClick={() => navigate('/register')}>
                {s.signupBtn}
              </button>
            </div>

            <div className="lp__secondary-actions">
              <div className="lp__action-item">
                <span>{s.discoverText}</span>
                <Link to="/dashboard/explore" className="lp__action-link">{s.discoverLink}</Link>
              </div>
              <div className="lp__action-item">
                <span>{s.guideText}</span>
                <Link to="/help-center" className="lp__action-link">{s.guideLink}</Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Video Showcase Section */}
      <section className="lp__showcase-sec">
        <div className="lp__showcase-container">
          <div className="lp__showcase-center-header">
            <span className="lp__showcase-tagline">
              {language === 'fr' ? "DÉCOUVREZ BRAINET" : "DISCOVER BRAINET"}
            </span>
            <h2 className="lp__showcase-main-title">
              {language === 'fr' ? "Une expérience sociale comme jamais" : "A social experience like never before"}
            </h2>
            <p className="lp__showcase-sub-desc">
              {language === 'fr' ? "Plongez dans un réseau pensé pour vous connecter, partager et vivre ensemble." : "Dive into a network designed to connect, share and live together."}
            </p>
          </div>

          <div className="lp__showcase-video-wrapper">
            <div className="lp__browser-mockup">
              <div className="lp__browser-bar">
                <span className="lp__dot dot-red"></span>
                <span className="lp__dot dot-yellow"></span>
                <span className="lp__dot dot-green"></span>
                <span className="lp__browser-address">lebrainet.com</span>
              </div>
              <div className="lp__browser-content">
                <video 
                  ref={videoRef}
                  src="https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/accueil/6.mp4" 
                  loop 
                  muted 
                  playsInline 
                  className="lp__showcase-video"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3rd Section — Three Videos Layout */}
      <section className="lp__videos-sec">
        <div className="lp__videos-container">
          <div className="lp__videos-center-header">
            <span className="lp__showcase-tagline">
              {language === 'fr' ? "EXPLOREZ EN IMAGES" : "EXPLORE IN PICTURES"}
            </span>
            <h2 className="lp__showcase-main-title">
              {language === 'fr' ? "Tout ce que Brainet a à offrir" : "Everything Brainet has to offer"}
            </h2>
          </div>

          {/* Dispersed mixed icons across the section */}
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--1" />
          <img src="/images/comments.png" alt="" className="lp__fi lp__fi--2" />
          <img src="/images/comments.png" alt="" className="lp__fi lp__fi--3" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--4" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--5" />
          <img src="/images/comments.png" alt="" className="lp__fi lp__fi--6" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--7" />
          <img src="/images/comments.png" alt="" className="lp__fi lp__fi--8" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--9" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--10" />
          <img src="/images/comments.png" alt="" className="lp__fi lp__fi--11" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--12" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--13" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--14" />
          <img src="/images/jaime.png" alt="" className="lp__fi lp__fi--15" />

          <div className="lp__videos-grid">
            <div className="lp__videos-top">
              <div className="lp__browser-mockup">
                <div className="lp__browser-bar">
                  <span className="lp__dot dot-red"></span>
                  <span className="lp__dot dot-yellow"></span>
                  <span className="lp__dot dot-green"></span>
                  <span className="lp__browser-address">lebrainet.com/feed</span>
                </div>
                <div className="lp__browser-content">
                  <video 
                    src="https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/accueil/6.mp4" 
                    loop muted playsInline autoPlay
                    className="lp__showcase-video"
                  />
                </div>
              </div>
            </div>

            {/* Bottom two videos — side by side */}
            <div className="lp__videos-bottom">
              <div className="lp__browser-mockup">
                <div className="lp__browser-bar">
                  <span className="lp__dot dot-red"></span>
                  <span className="lp__dot dot-yellow"></span>
                  <span className="lp__dot dot-green"></span>
                  <span className="lp__browser-address">lebrainet.com/communities</span>
                </div>
                <div className="lp__browser-content">
                  <video 
                    src="https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/accueil/23.mp4" 
                    loop muted playsInline autoPlay
                    className="lp__showcase-video"
                  />
                </div>
              </div>

              <div className="lp__browser-mockup">
                <div className="lp__browser-bar">
                  <span className="lp__dot dot-red"></span>
                  <span className="lp__dot dot-yellow"></span>
                  <span className="lp__dot dot-green"></span>
                  <span className="lp__browser-address">lebrainet.com/live</span>
                </div>
                <div className="lp__browser-content">
                  <video 
                    src="https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/accueil/17.mp4" 
                    loop muted playsInline autoPlay
                    className="lp__showcase-video"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4th Section — App Info */}
      <section className="lp__info-sec">
        <div className="lp__info-container">
          <div className="lp__info-header">
            <span className="lp__showcase-tagline">
              {language === 'fr' ? "POURQUOI BRAINET" : "WHY BRAINET"}
            </span>
            <h2 className="lp__showcase-main-title">
              {language === 'fr' ? "Tout ce qu'il faut, rien à payer" : "Everything you need, nothing to pay"}
            </h2>
            <p className="lp__info-subtitle">
              {language === 'fr'
                ? "Une plateforme complète, accessible gratuitement sur tous vos appareils."
                : "A complete platform, accessible for free on all your devices."}
            </p>
          </div>

          <div className="lp__info-grid">
            <div className="lp__info-card lp__info-card--glass">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--glass">
                <Monitor size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "Application Web" : "Web App"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Accédez à Brainet directement depuis votre navigateur, sans installation."
                  : "Access Brainet directly from your browser, no installation needed."}
              </p>
            </div>

            <div className="lp__info-card lp__info-card--smoke">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--smoke">
                <Smartphone size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "Application APK" : "APK App"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Téléchargez l'application Android et emportez Brainet partout avec vous."
                  : "Download the Android app and take Brainet everywhere with you."}
              </p>
            </div>

            <div className="lp__info-card lp__info-card--glass">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--glass">
                <Gift size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "100% Gratuit" : "100% Free"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Toutes les fonctionnalités sont gratuites. Pas de frais cachés, pas d'abonnement."
                  : "All features are free. No hidden fees, no subscription."}
              </p>
            </div>

            <div className="lp__info-card lp__info-card--smoke">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--smoke">
                <Shield size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "Sécurisé" : "Secure"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Vos données sont protégées avec un chiffrement de bout en bout."
                  : "Your data is protected with end-to-end encryption."}
              </p>
            </div>

            <div className="lp__info-card lp__info-card--glass">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--glass">
                <Zap size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "Rapide" : "Fast"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Interface fluide et réactive pour une expérience sans latence."
                  : "Smooth and responsive interface for a lag-free experience."}
              </p>
            </div>

            <div className="lp__info-card lp__info-card--smoke">
              <div className="lp__info-icon-wrap lp__info-icon-wrap--smoke">
                <Users size={28} />
              </div>
              <h3 className="lp__info-card-title">
                {language === 'fr' ? "Communautés" : "Communities"}
              </h3>
              <p className="lp__info-card-desc">
                {language === 'fr'
                  ? "Rejoignez des milliers de communautés ou créez la vôtre."
                  : "Join thousands of communities or create your own."}
              </p>
            </div>
          </div>

          <div className="lp__info-cta">
            <button className="lp__btn-hero-login" onClick={() => navigate('/register')}>
              {language === 'fr' ? "Commencer gratuitement" : "Get started for free"}
              <ArrowRight size={20} className="lp__btn-icon" />
            </button>
          </div>
        </div>
      </section>

      {/* 5th Section — Fullscreen Video Immersion */}
      <section className="lp__immersion-sec">
        <video
          src="https://pub-13c89ef678914d929bc2329478dd3849.r2.dev/accueil/2.mp4"
          loop
          muted
          playsInline
          autoPlay
          className="lp__immersion-video"
        />
        <div className="lp__immersion-overlay">
          <div className="lp__immersion-content">
            <span className="lp__immersion-tagline">
              {language === 'fr' ? "VIVEZ L'EXPÉRIENCE" : "LIVE THE EXPERIENCE"}
            </span>
            <h2 className="lp__immersion-title">
              {language === 'fr' ? "Brainet, comme vous ne l'avez jamais vu" : "Brainet, like you've never seen it"}
            </h2>
            <p className="lp__immersion-desc">
              {language === 'fr'
                ? "Plongez dans un réseau pensé pour vous. Chaque détail, chaque interaction, chaque moment — reinventé."
                : "Dive into a network designed for you. Every detail, every interaction, every moment — reinvented."}
            </p>
            <button className="lp__btn-hero-login lp__immersion-btn" onClick={() => navigate('/register')}>
              {language === 'fr' ? "Rejoindre Brainet" : "Join Brainet"}
              <ArrowRight size={20} className="lp__btn-icon" />
            </button>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="lp__footer">
        <div className="lp__footer-top">
          <div className="lp__footer-brand">
            <span className="lp__footer-logo">Brainet</span>
            <p className="lp__footer-tagline">
              {language === 'fr'
                ? "Le réseau social professionnel dédié à l'excellence."
                : "The professional social network dedicated to excellence."}
            </p>
          </div>

          <div className="lp__footer-cols">
            <div className="lp__footer-col">
              <h4 className="lp__footer-col-title">{s.features}</h4>
              <ul className="lp__footer-col-list">
                <li><Link to="/feed">{language === 'fr' ? 'Flux principal' : 'Main Feed'}</Link></li>
                <li><Link to="/communities">{language === 'fr' ? 'Communautés' : 'Communities'}</Link></li>
                <li><Link to="/live">{language === 'fr' ? 'Espaces & Outils' : 'Spaces & Tools'}</Link></li>
                <li><Link to="/vision">Horizon 2030</Link></li>
                <li><Link to="/status">{language === 'fr' ? 'Statut Système' : 'System Status'}</Link></li>
              </ul>
            </div>

            <div className="lp__footer-col">
              <h4 className="lp__footer-col-title">{s.solutions}</h4>
              <ul className="lp__footer-col-list">
                <li><Link to="/solutions/entreprises">{language === 'fr' ? 'Pour Entreprises' : 'For Enterprises'}</Link></li>
                <li><Link to="/solutions/individuels">{language === 'fr' ? 'Pour Individuels' : 'For Individuals'}</Link></li>
                <li><Link to="/mission">{language === 'fr' ? 'Impact Global' : 'Global Impact'}</Link></li>
              </ul>
            </div>

            <div className="lp__footer-col">
              <h4 className="lp__footer-col-title">{s.ressources}</h4>
              <ul className="lp__footer-col-list">
                <li><Link to="/blog">Blog</Link></li>
                <li><Link to="/about">{s.about}</Link></li>
                <li><Link to="/careers">{language === 'fr' ? 'Carrières' : 'Careers'}</Link></li>
                <li><Link to="/help-center">{language === 'fr' ? "Centre d'aide" : 'Help Center'}</Link></li>
              </ul>
            </div>

            <div className="lp__footer-col">
              <h4 className="lp__footer-col-title">{language === 'fr' ? 'Légal' : 'Legal'}</h4>
              <ul className="lp__footer-col-list">
                <li><Link to="/privacy">{language === 'fr' ? 'Confidentialité' : 'Privacy'}</Link></li>
                <li><Link to="/terms">{language === 'fr' ? 'Conditions' : 'Terms'}</Link></li>
                <li><Link to="/cookies">{language === 'fr' ? 'Cookies' : 'Cookies'}</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="lp__footer-giant">
          <span className="lp__footer-giant-text">Brainet</span>
        </div>

        <div className="lp__footer-bottom">
          <p>© {new Date().getFullYear()} Brainet. {language === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}</p>
          <div className="lp__footer-stores">
            <a href="https://play.google.com/store" target="_blank" rel="noopener noreferrer" className="lp__store-btn" aria-label="Google Play">
              <svg viewBox="0 0 512 512" width="22" height="22" fill="currentColor"><path d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 60.1-34.1c18-14.3 18-46.5-1.2-60.8zM104.6 499l280.8-161.2-60.1-60.1L104.6 499z"/></svg>
              <div className="lp__store-btn-text">
                <span className="lp__store-btn-small">{language === 'fr' ? 'TÉLÉCHARGER SUR' : 'GET IT ON'}</span>
                <span className="lp__store-btn-big">Google Play</span>
              </div>
            </a>
            <a href="https://www.apple.com/app-store/" target="_blank" rel="noopener noreferrer" className="lp__store-btn" aria-label="App Store">
              <svg viewBox="0 0 512 512" width="22" height="22" fill="currentColor"><path d="M255.9 120.9l9.1-15.7c5.6-9.8 18.1-13.1 27.9-7.5 9.8 5.6 13.1 18.1 7.5 27.9l-87.5 151.5h63.3c20.5 0 31.8 23.7 22.6 40.3H145.2c-11.2 0-20.4-9.2-20.4-20.4s9.2-20.4 20.4-20.4h52.3l58.4-101.7zM187 347.3l-23.5 40.7c-5.6 9.8-18.1 13.1-27.9 7.5-9.8-5.6-13.1-18.1-7.5-27.9l17.2-29.8c13.1-8.2 28.7-6.3 41.7 9.5zm107.5-141.5l36.8-63.7c5.6-9.8 18.1-13.1 27.9-7.5 9.8 5.6 13.1 18.1 7.5 27.9l-36.8 63.7c-5.6 9.8-18.1 13.1-27.9 7.5-9.8-5.6-13.1-18.1-7.5-27.9zm-58.3 126.3h125.3c11.2 0 20.4 9.2 20.4 20.4s-9.2 20.4-20.4 20.4H306.6l23.5 40.7c5.6 9.8 2.3 22.3-7.5 27.9-9.8 5.6-22.3 2.3-27.9-7.5l-40.7-70.5-40.7 70.5c-5.6 9.8-18.1 13.1-27.9 7.5-9.8-5.6-13.1-18.1-7.5-27.9l87.5-151.5c-3.1-5.6-4.8-12-4.8-18.8 0-22.1 17.9-40 40-40s40 17.9 40 40-17.9 40-40 40c-4.2 0-8.2-.6-12-1.8z"/></svg>
              <div className="lp__store-btn-text">
                <span className="lp__store-btn-small">{language === 'fr' ? 'TÉLÉCHARGER DANS' : 'DOWNLOAD ON THE'}</span>
                <span className="lp__store-btn-big">App Store</span>
              </div>
            </a>
          </div>
          <div className="lp__footer-bottom-links">
            <Link to="/privacy">{language === 'fr' ? 'Confidentialité' : 'Privacy'}</Link>
            <Link to="/terms">{language === 'fr' ? 'Conditions' : 'Terms'}</Link>
            <Link to="/help-center">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

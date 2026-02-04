import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Eye,
  Target,
  Menu,
  X,
  Zap,
  ArrowRight,
  Building2,
  Rocket
} from 'lucide-react';
import './PublicNav.css';

const PublicNav = () => {
  const navigate = useNavigate();
  const [showSolutionsMenu, setShowSolutionsMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuTimeoutRef = React.useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleMouseEnter = () => {
    if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    setShowSolutionsMenu(true);
  };

  const handleMouseLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setShowSolutionsMenu(false);
    }, 200);
  };

  const toggleMobileMenu = () => setMobileMenuOpen(!mobileMenuOpen);
  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setShowSolutionsMenu(false);
  };

  return (
    <nav className={`public-nav-hq ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-container-hq">
        {/* BRAND IDENTITY */}
        <div className="nav-brand-hq" onClick={() => navigate('/')}>
          <img src="/logo.png" alt="Brainet" className="logo-main" />
          <div className="brand-divider"></div>
          <span className="brand-tagline">PLATFORME D'ÉLITE</span>
        </div>

        {/* NAVIGATION ARCHITECTURE */}
        <div className={`nav-links-executive ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <div className="nav-link-group">
            <a href="/" className="nav-item-pro" onClick={(e) => { e.preventDefault(); navigate('/'); closeMobileMenu(); }}>
              Accueil
            </a>

            <div
              className="nav-dropdown-hq"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button className={`nav-drop-button ${showSolutionsMenu ? 'active' : ''}`}>
                Solutions
                <ChevronDown size={14} className={`chevron-anim ${showSolutionsMenu ? 'rotated' : ''}`} />
              </button>

              {showSolutionsMenu && (
                <div className="megamenu-panel">
                  <div className="megamenu-bridge"></div>
                  <div className="megamenu-grid">
                    <div className="megamenu-section">
                      <span className="section-label-hq">NOS ARCHITECTURES</span>
                      <div className="megamenu-items">
                        <a href="/solutions/entreprises" onClick={(e) => { e.preventDefault(); navigate('/solutions/entreprises'); closeMobileMenu(); }}>
                          <div className="item-icon blue"><Building2 size={18} /></div>
                          <div className="item-text">
                            <strong>Pour Entreprises</strong>
                            <p>Gouvernance et pilotage RH.</p>
                          </div>
                        </a>
                        <a href="/solutions/individuels" onClick={(e) => { e.preventDefault(); navigate('/solutions/individuels'); closeMobileMenu(); }}>
                          <div className="item-icon orange"><Zap size={18} /></div>
                          <div className="item-text">
                            <strong>Pour Individuels</strong>
                            <p>Architecture de carrière 30j.</p>
                          </div>
                        </a>
                      </div>
                    </div>

                    <div className="megamenu-section">
                      <span className="section-label-hq">PLATEFORME</span>
                      <div className="megamenu-items">
                        <a href="/vision" onClick={(e) => { e.preventDefault(); navigate('/vision'); closeMobileMenu(); }}>
                          <div className="item-icon purple"><Eye size={18} /></div>
                          <div className="item-text">
                            <strong>Horizon 2030</strong>
                            <p>Notre vision souveraine.</p>
                          </div>
                        </a>
                        <a href="/mission" onClick={(e) => { e.preventDefault(); navigate('/mission'); closeMobileMenu(); }}>
                          <div className="item-icon green"><Target size={18} /></div>
                          <div className="item-text">
                            <strong>Impact Global</strong>
                            <p>Démocratiser l'excellence.</p>
                          </div>
                        </a>
                      </div>
                    </div>

                    <div className="megamenu-featured">
                      <div className="featured-card-hq">
                        <div className="badge-featured">ELITE HQ</div>
                        <h4>Brainet-Guard™</h4>
                        <p>Découvrez notre standard de sécurité cryptographique.</p>
                        <button className="btn-text-only" onClick={() => { navigate('/status'); closeMobileMenu(); }}>
                          Statut Système <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <a href="/blog" className="nav-item-pro" onClick={(e) => { e.preventDefault(); navigate('/blog'); closeMobileMenu(); }}>
              Ressources
            </a>
          </div>
        </div>

        {/* ACTION CENTER */}
        <div className="nav-actions-hq hide-mobile">
          <button className="btn-login-executive" onClick={() => navigate('/login')}>Connexion</button>
          <button className="btn-register-elite" onClick={() => navigate('/register')}>
            Réserver mon accès
            <Rocket size={16} />
          </button>
        </div>

        {/* MOBILE TRIGGER */}
        <button className="mobile-trigger-hq" onClick={toggleMobileMenu}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </nav>
  );
};

export default PublicNav;


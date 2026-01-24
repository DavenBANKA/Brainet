import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Eye, Target, Heart, Users as UsersRound, Menu, X } from 'lucide-react';
import './PublicNav.css';

const PublicNav = () => {
  const navigate = useNavigate();
  const [showSolutionsMenu, setShowSolutionsMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuTimeoutRef = React.useRef(null);

  const handleMouseEnter = () => {
    if (menuTimeoutRef.current) {
      clearTimeout(menuTimeoutRef.current);
    }
    setShowSolutionsMenu(true);
  };

  const handleMouseLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setShowSolutionsMenu(false);
    }, 200);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setShowSolutionsMenu(false);
  };

  return (
    <nav className="landing-nav public-nav">
      <div className="nav-container">
        <div className="nav-logo" onClick={() => navigate('/')}>
          <img src="/logo.png" alt="Logo" style={{ height: '120px', width: 'auto', objectFit: 'contain' }} />
        </div>
        
        {/* Desktop Menu */}
        <div className={`nav-links ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          {/* Close button inside menu for mobile */}
          <button className="mobile-close-btn" onClick={closeMobileMenu}>
            <X size={24} />
          </button>
          
          <a href="/#features" onClick={(e) => { e.preventDefault(); navigate('/'); setTimeout(() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }), 100); closeMobileMenu(); }}>
            Fonctionnalités
          </a>
          <div 
            className="nav-dropdown"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <button className="nav-dropdown-trigger" onClick={() => setShowSolutionsMenu(!showSolutionsMenu)}>
              Solutions
              <ChevronDown size={16} />
            </button>
            {showSolutionsMenu && (
              <div className="dropdown-menu">
                <a href="#" onClick={(e) => { e.preventDefault(); navigate('/vision'); closeMobileMenu(); }}>
                  <Eye size={20} />
                  <div>
                    <strong>Notre Vision</strong>
                    <span>L'avenir de l'apprentissage</span>
                  </div>
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); navigate('/mission'); closeMobileMenu(); }}>
                  <Target size={20} />
                  <div>
                    <strong>Notre Mission</strong>
                    <span>Démocratiser l'éducation</span>
                  </div>
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); navigate('/values'); closeMobileMenu(); }}>
                  <Heart size={20} />
                  <div>
                    <strong>Nos Valeurs</strong>
                    <span>Ce qui nous guide</span>
                  </div>
                </a>
                <a href="#" onClick={(e) => { e.preventDefault(); navigate('/team'); closeMobileMenu(); }}>
                  <UsersRound size={20} />
                  <div>
                    <strong>Notre Équipe</strong>
                    <span>Les experts derrière la plateforme</span>
                  </div>
                </a>
              </div>
            )}
          </div>
          
          {/* Mobile Actions */}
          <div className="mobile-nav-actions">
            <button className="btn-ghost" onClick={() => { navigate('/login'); closeMobileMenu(); }}>
              Connexion
            </button>
          </div>
        </div>
        
        {/* Desktop Actions */}
        <div className="nav-actions hide-mobile">
          <button className="btn-ghost" onClick={() => navigate('/login')}>
            Connexion
          </button>
        </div>
        
        {/* Mobile Menu Toggle */}
        <button className={`mobile-menu-toggle ${mobileMenuOpen ? 'menu-open' : ''}`} onClick={toggleMobileMenu}>
          <Menu size={24} />
        </button>
      </div>
      
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={closeMobileMenu}></div>
      )}
    </nav>
  );
};

export default PublicNav;

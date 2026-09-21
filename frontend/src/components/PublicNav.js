import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChevronDown, Globe, ArrowRight, Building2, Zap, Eye, Target, BookOpen, Users, PhoneCall, BarChart3 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import './PublicNav.css';

const PublicNav = () => {
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownTimeoutRef = useRef(null);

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

  const isFr = language === 'fr';

  const dropdowns = {
    solutions: {
      label: isFr ? 'Solutions' : 'Solutions',
      items: [
        {
          icon: <Building2 size={18} />,
          color: 'blue',
          label: isFr ? 'Pour Entreprises' : 'For Enterprises',
          desc: isFr ? 'Gouvernance et pilotage RH' : 'HR governance and steering',
          path: '/solutions/entreprises'
        },
        {
          icon: <Zap size={18} />,
          color: 'orange',
          label: isFr ? 'Pour Individuels' : 'For Individuals',
          desc: isFr ? 'Architecture de carrière' : 'Career architecture',
          path: '/solutions/individuels'
        },
      ]
    },
    plateforme: {
      label: isFr ? 'Fonctionnalités' : 'Features',
      items: [
        {
          icon: <Eye size={18} />,
          color: 'purple',
          label: isFr ? 'Horizon 2030' : 'Horizon 2030',
          desc: isFr ? 'Notre vision stratégique' : 'Our strategic vision',
          path: '/vision'
        },
        {
          icon: <Target size={18} />,
          color: 'green',
          label: isFr ? 'Impact Global' : 'Global Impact',
          desc: isFr ? "Démocratiser l'excellence" : 'Democratizing excellence',
          path: '/mission'
        },
        {
          icon: <BarChart3 size={18} />,
          color: 'blue',
          label: isFr ? 'Statut Système' : 'System Status',
          desc: isFr ? 'Sécurité et disponibilité' : 'Security and availability',
          path: '/status'
        },
      ]
    },
    ressources: {
      label: isFr ? 'Ressources' : 'Resources',
      items: [
        {
          icon: <BookOpen size={18} />,
          color: 'purple',
          label: 'Blog',
          desc: isFr ? 'Actualités et insights' : 'News and insights',
          path: '/blog'
        },
        {
          icon: <Users size={18} />,
          color: 'blue',
          label: isFr ? 'À propos' : 'About',
          desc: isFr ? 'Notre histoire' : 'Our history',
          path: '/about'
        },
        {
          icon: <Zap size={18} />,
          color: 'orange',
          label: isFr ? 'Carrières' : 'Careers',
          desc: isFr ? 'Rejoignez-nous' : 'Join us',
          path: '/careers'
        },
        {
          icon: <PhoneCall size={18} />,
          color: 'green',
          label: isFr ? "Centre d'aide" : 'Help Center',
          desc: isFr ? 'Support et FAQ' : 'Support and FAQ',
          path: '/help-center'
        },
      ]
    }
  };

  return (
    <nav className="pn__nav">
      <div className="pn__nav-inner">
        <div className="pn__nav-left">
          <div className="pn__nav-brand" onClick={() => navigate('/')}>
            <span className="pn__nav-brand-text">Brainet</span>
          </div>
        </div>

        <div className="pn__nav-actions">
          <div className="pn__nav-links">
            <Link to="/about" className="pn__nav-link">
              {isFr ? 'À propos' : 'About'}
            </Link>

            {Object.entries(dropdowns).map(([key, dd]) => (
              <div
                key={key}
                className="pn__dropdown"
                onMouseEnter={() => openDropdown(key)}
                onMouseLeave={closeDropdown}
              >
                <button className={`pn__nav-link pn__nav-drop ${activeDropdown === key ? 'active' : ''}`}>
                  {dd.label}
                  <ChevronDown size={14} className={`pn__chevron ${activeDropdown === key ? 'rotated' : ''}`} />
                </button>
                {activeDropdown === key && (
                  <div className="pn__dropdown-panel">
                    {dd.items.map((item, i) => (
                      <Link key={i} to={item.path} className="pn__dropdown-item">
                        <span className={`pn__dd-icon pn__dd-icon--${item.color}`}>{item.icon}</span>
                        <span className="pn__dd-text">
                          <strong>{item.label}</strong>
                          <span>{item.desc}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button className="pn__btn-lang" onClick={toggleLanguage} title="Changer de langue">
            <Globe size={16} />
            <span>{language.toUpperCase()}</span>
          </button>

          <button className="pn__nav-signup-link" onClick={() => navigate('/register')}>
            {isFr ? "S'inscrire" : 'Sign up'}
          </button>
          <button className="pn__btn-login" onClick={() => navigate('/login')}>
            {isFr ? 'Connexion' : 'Log in'}
            <ArrowRight size={16} className="pn__btn-icon" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default PublicNav;

import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  ChevronRight,
  ChevronLeft,
  Info as InfoIcon,
  User,
  ShieldCheck,
  Bell,
  Palette,
  Languages,
  LogOut,
  Trash2
} from 'lucide-react';
import './Info.css';

const ICON = 20;
const STROKE = 2;

const Info = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Détection Desktop
  const isDesktop = typeof window !== 'undefined' && window.innerWidth > 1024;

  // Navigation interne : 'menu' (liste principale) ou un ID de section
  const [currentView, setCurrentView] = useState(isDesktop ? 'empty' : 'menu');

  // Mise à jour de la vue par défaut si on change de taille d'écran
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024 && currentView === 'menu') {
        setCurrentView('empty');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [currentView]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setCurrentView(tab);
  }, [searchParams]);

  const menuSections = [
    {
      title: t('info_my_space'),
      items: [
        {
          id: 'account',
          label: t('info_account'),
          sub: t('info_account_sub'),
          icon: User,
          color: '#0c3366',
          action: () => navigate('/dashboard/account')
        },
        {
          id: 'security',
          label: t('info_security'),
          sub: t('info_security_sub'),
          icon: ShieldCheck,
          color: '#16a34a',
          action: () => navigate('/dashboard/security')
        },
        {
          id: 'notifications-list',
          label: t('info_notifications'),
          sub: t('info_notifications_sub'),
          icon: Bell,
          color: '#f59e0b',
          action: () => navigate('/dashboard/notifications-list')
        },
        {
          id: 'appearance',
          label: t('info_appearance'),
          sub: t('info_appearance_sub'),
          icon: Palette,
          color: '#8b5cf6',
          action: () => navigate('/dashboard/appearance')
        },
        {
          id: 'language',
          label: t('info_language'),
          sub: t('info_language_sub'),
          icon: Languages,
          color: '#0ea5e9',
          action: () => navigate('/dashboard/language')
        },
        {
          id: 'logout',
          label: language === 'en' ? 'Log out' : 'Déconnexion',
          sub: language === 'en' ? 'Sign out of your account' : 'Quitter votre session',
          icon: LogOut,
          color: '#ef4444',
          action: () => navigate('/dashboard/logout')
        },
        {
          id: 'delete-account',
          label: language === 'en' ? 'Delete account' : 'Supprimer le compte',
          sub: language === 'en' ? 'Permanently delete your data' : 'Supprimer définitivement vos données',
          icon: Trash2,
          color: '#dc2626',
          action: () => navigate('/dashboard/delete-account')
        }
      ]
    }
  ];

  const renderMenuView = () => (
    <div className={`info-menu-view ${isDesktop ? 'desktop-sidebar' : ''}`}>
      {menuSections.length > 0 ? (
        menuSections.map((section, sIdx) => (
          <div key={sIdx} className="info-menu-section">
            <h3 className="info-menu-section-title">{section.title}</h3>
            <div className="info-menu-list">
              {section.items.map((item) => (
                <button
                  key={item.id}
                  className={`info-menu-item ${currentView === item.id ? 'active' : ''}`}
                  onClick={() => item.action ? item.action() : setCurrentView(item.id)}
                >
                  <div className="info-menu-item-icon" style={{ backgroundColor: `${item.color}15`, color: item.color }}>
                    <item.icon size={ICON} strokeWidth={STROKE} />
                  </div>
                  <div className="info-menu-item-text">
                    <span className="info-menu-item-label">{item.label}</span>
                    {!isDesktop && <span className="info-menu-item-sub">{item.sub}</span>}
                  </div>
                  {!isDesktop && <ChevronRight size={18} className="info-menu-item-arrow" />}
                </button>
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="info-empty-menu-hint">
          Aucun outil disponible pour le moment.
        </div>
      )}
    </div>
  );

  return (
    <div className={`info-page-v2 ${isDesktop ? 'info-desktop-layout' : ''}`}>
      {!isDesktop && (
        <header className="info-header-v2">
          {currentView !== 'menu' && (
            <button className="info-back-btn" onClick={() => setCurrentView('menu')}>
              <ChevronLeft size={24} />
            </button>
          )}
          <h1 className="info-title-v2">
            {currentView === 'menu' ? t('info_title') : t('info_my_space')}
          </h1>
        </header>
      )}

      <div className="info-content-v2">
        {isDesktop ? (
          <>
            <div className="info-sidebar-container">
              <div className="info-sidebar-header">
                <InfoIcon size={24} />
                <h2>{t('info_title')}</h2>
              </div>
              {renderMenuView()}
            </div>
            <div className="info-main-panel">
              <div className="info-panel-v2">
                {/* Contenu vide */}
              </div>
            </div>
          </>
        ) : (
          <>
            {currentView === 'menu' && renderMenuView()}
            {currentView !== 'menu' && (
              <div className="info-panel-v2">
                {/* Contenu vide */}
              </div>
            )}
          </>
        )}
      </div>

      <div className="info-footer-spacer" />
    </div>
  );
};

export default Info;


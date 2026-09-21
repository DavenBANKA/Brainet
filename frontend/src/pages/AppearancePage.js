import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Sun, Moon, Monitor, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import './AppearancePage.css';

const THEME_IDS = [
  { id: 'light', icon: Sun,     color: '#f59e0b', labelKey: 'appearance_light', subKey: 'appearance_light_sub' },
  { id: 'dark',  icon: Moon,    color: '#6366f1', labelKey: 'appearance_dark',  subKey: 'appearance_dark_sub'  },
  { id: 'auto',  icon: Monitor, color: '#0c3366', labelKey: 'appearance_auto',  subKey: 'appearance_auto_sub'  }
];

const applyTheme = (theme) => {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark-theme');
  } else if (theme === 'light') {
    document.documentElement.classList.remove('dark-theme');
  } else if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) {
      document.documentElement.classList.add('dark-theme');
    } else {
      document.documentElement.classList.remove('dark-theme');
    }
  }
};

const AppearancePage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [currentTheme, setCurrentTheme] = useState(
    () => localStorage.getItem('theme') || 'light'
  );

  useEffect(() => { applyTheme(currentTheme); }, []);

  const handleSelect = (themeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem('theme', themeId);
    applyTheme(themeId);
  };

  const previewLabel =
    currentTheme === 'dark' ? t('appearance_mode_dark') :
    currentTheme === 'auto' ? t('appearance_mode_auto') :
    t('appearance_mode_light');

  return (
    <div className="appearance-page">
      <header className="appearance-header">
        <button className="appearance-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={22} />
        </button>
        <h1 className="appearance-title">{t('appearance_title')}</h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="appearance-body">
        {/* Preview */}
        <div className={`appearance-preview ${currentTheme === 'dark' ? 'appearance-preview--dark' : ''}`}>
          <div className="appearance-preview-bar">
            <div className="appearance-preview-dot" />
            <div className="appearance-preview-dot" />
            <div className="appearance-preview-dot" />
          </div>
          <div className="appearance-preview-content">
            <div className="appearance-preview-avatar" />
            <div className="appearance-preview-lines">
              <div className="appearance-preview-line appearance-preview-line--name" />
              <div className="appearance-preview-line appearance-preview-line--sub" />
            </div>
          </div>
          <div className="appearance-preview-card">
            <div className="appearance-preview-line appearance-preview-line--full" />
            <div className="appearance-preview-line appearance-preview-line--half" />
          </div>
          <div className="appearance-preview-label">{previewLabel}</div>
        </div>

        {/* Theme options */}
        <div className="appearance-section">
          <h2 className="appearance-section-title">{t('appearance_theme')}</h2>
          <div className="appearance-options">
            {THEME_IDS.map(theme => {
              const Icon = theme.icon;
              const isActive = currentTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  className={`appearance-option ${isActive ? 'appearance-option--active' : ''}`}
                  onClick={() => handleSelect(theme.id)}
                >
                  <div className="appearance-option-icon" style={{ background: `${theme.color}15`, color: theme.color }}>
                    <Icon size={20} strokeWidth={2} />
                  </div>
                  <div className="appearance-option-text">
                    <span className="appearance-option-label">{t(theme.labelKey)}</span>
                    <span className="appearance-option-sub">{t(theme.subKey)}</span>
                  </div>
                  <div className={`appearance-option-check ${isActive ? 'appearance-option-check--active' : ''}`}>
                    {isActive && <Check size={14} strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppearancePage;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { ChevronLeft, Check, Globe } from 'lucide-react';
import './LanguagePage.css';

const LANGUAGES = [
  {
    code: 'fr',
    label: 'Français',
    sub: 'French',
    flag: '🇫🇷'
  },
  {
    code: 'en',
    label: 'English',
    sub: 'Anglais',
    flag: '🇬🇧'
  }
];

const LanguagePage = () => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const [selected, setSelected] = useState(language);

  const handleSelect = (code) => {
    setSelected(code);
    setLanguage(code);
  };

  return (
    <div className="lang-page">
      {/* Header */}
      <header className="lang-header">
        <button
          className="lang-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Retour"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="lang-title">{t('language_title')}</h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="lang-body">
        {/* Icône globe */}
        <div className="lang-globe-section">
          <div className="lang-globe-icon">
            <Globe size={32} strokeWidth={1.5} />
          </div>
          <p className="lang-globe-hint">{t('language_hint')}</p>
        </div>

        {/* Liste des langues */}
        <div className="lang-section">
          <h2 className="lang-section-title">{t('language_available')}</h2>
          <div className="lang-options">
            {LANGUAGES.map(lang => {
              const isActive = selected === lang.code;
              return (
                <button
                  key={lang.code}
                  className={`lang-option ${isActive ? 'lang-option--active' : ''}`}
                  onClick={() => handleSelect(lang.code)}
                >
                  <span className="lang-flag">{lang.flag}</span>
                  <div className="lang-option-text">
                    <span className="lang-option-label">{lang.label}</span>
                    <span className="lang-option-sub">{lang.sub}</span>
                  </div>
                  <div className={`lang-option-check ${isActive ? 'lang-option-check--active' : ''}`}>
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

export default LanguagePage;

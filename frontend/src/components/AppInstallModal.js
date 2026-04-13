import React, { useState, useEffect, useCallback } from 'react';
import { X, Download, Monitor, Smartphone, Apple, Shield, Zap, Users } from 'lucide-react';
import './AppInstallModal.css';

const AppInstallModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('desktop');

  const handleDownload = useCallback((platform) => {
    let downloadUrl = '';
    let fileName = '';

    switch (platform) {
      case 'windows':
        downloadUrl = '/Brainet-Setup.exe';
        fileName = 'Brainet-Setup.exe';
        break;
      case 'macos':
        downloadUrl = '/Brainet-Setup.dmg';
        fileName = 'Brainet-Setup.dmg';
        break;
      case 'linux':
        downloadUrl = '/Brainet-Setup.AppImage';
        fileName = 'Brainet-Setup.AppImage';
        break;
      case 'android':
        downloadUrl = '/Brainet.apk';
        fileName = 'Brainet.apk';
        break;
      case 'ios':
        downloadUrl = '/Brainet.ipa';
        fileName = 'Brainet.ipa';
        break;
      default:
        return;
    }

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="install-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="install-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-dialog-title"
      >
        <div className="install-modal-accent" aria-hidden />

        <header className="modal-header">
          <div className="header-content">
            <div className="brand-section">
              <div className="brand-logo">
                <img src="/logo.png" alt="" className="logo-image" />
              </div>
              <div className="brand-text">
                <h2 id="install-dialog-title" className="install-brand-title">
                  Installer Brainet
                </h2>
                <p className="install-brand-sub">Clients natifs pour bureau et mobile</p>
              </div>
            </div>
            <button type="button" className="close-button" onClick={onClose} aria-label="Fermer">
              <X size={20} strokeWidth={2} />
            </button>
          </div>
        </header>

        <nav className="modal-navigation" aria-label="Plateforme">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'desktop' ? 'active' : ''}`}
            onClick={() => setActiveTab('desktop')}
          >
            <Monitor size={18} strokeWidth={2} />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'android' ? 'active' : ''}`}
            onClick={() => setActiveTab('android')}
          >
            <Smartphone size={18} strokeWidth={2} />
            <span>Android</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'ios' ? 'active' : ''}`}
            onClick={() => setActiveTab('ios')}
          >
            <Apple size={18} strokeWidth={2} />
            <span>iOS</span>
          </button>
        </nav>

        <div className="modal-content">
          {activeTab === 'desktop' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon desktop" aria-hidden>
                  <Monitor size={36} strokeWidth={1.75} />
                </div>
                <h3 className="page-hero-title">Applications bureau</h3>
                <p className="page-hero-desc">
                  Installez Brainet sur Windows, macOS ou Linux pour une expérience complète.
                </p>
              </div>

              <div className="desktop-platforms">
                <div className="platform-option">
                  <div className="platform-header">
                    <div className="platform-name">
                      <h4>Windows</h4>
                      <span>Installateur</span>
                    </div>
                    <div className="platform-details">
                      <span className="badge">72 Mo</span>
                      <span className="badge">10 / 11</span>
                    </div>
                  </div>
                  <button type="button" className="download-button primary" onClick={() => handleDownload('windows')}>
                    <Download size={16} strokeWidth={2} />
                    Télécharger
                  </button>
                </div>

                <div className="platform-option">
                  <div className="platform-header">
                    <div className="platform-name">
                      <h4>macOS</h4>
                      <span>Image disque</span>
                    </div>
                    <div className="platform-details">
                      <span className="badge">75 Mo</span>
                      <span className="badge">10.15+</span>
                    </div>
                  </div>
                  <button type="button" className="download-button primary" onClick={() => handleDownload('macos')}>
                    <Download size={16} strokeWidth={2} />
                    Télécharger
                  </button>
                </div>

                <div className="platform-option">
                  <div className="platform-header">
                    <div className="platform-name">
                      <h4>Linux</h4>
                      <span>AppImage</span>
                    </div>
                    <div className="platform-details">
                      <span className="badge">70 Mo</span>
                      <span className="badge">Ubuntu 18+</span>
                    </div>
                  </div>
                  <button type="button" className="download-button primary" onClick={() => handleDownload('linux')}>
                    <Download size={16} strokeWidth={2} />
                    Télécharger
                  </button>
                </div>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={22} strokeWidth={2} />
                  <h3>Sécurité</h3>
                  <p>Chiffrement et bonnes pratiques d’authentification</p>
                </div>
                <div className="feature-card">
                  <Zap size={22} strokeWidth={2} />
                  <h3>Performance</h3>
                  <p>Interface réactive, pensée pour le travail quotidien</p>
                </div>
                <div className="feature-card">
                  <Users size={22} strokeWidth={2} />
                  <h3>Réseau</h3>
                  <p>Accès à votre fil, messages et groupes</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Étapes</h4>
                <ol className="install-steps-list">
                  <li>Choisissez votre système</li>
                  <li>Téléchargez puis lancez l’installateur</li>
                  <li>Ouvrez Brainet et connectez-vous</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon android" aria-hidden>
                  <Smartphone size={36} strokeWidth={1.75} />
                </div>
                <h3 className="page-hero-title">Application Android</h3>
                <p className="page-hero-desc">Restez connecté à votre réseau professionnel sur Android.</p>
              </div>

              <div className="download-card">
                <div className="download-info">
                  <h3>Brainet pour Android</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">25 Mo</span>
                    <span className="badge">Android 7+</span>
                  </div>
                </div>
                <button type="button" className="download-button android" onClick={() => handleDownload('android')}>
                  <Download size={18} strokeWidth={2} />
                  Télécharger l’APK
                </button>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={22} strokeWidth={2} />
                  <h3>Notifications</h3>
                  <p>Alertes pour l’activité de votre réseau</p>
                </div>
                <div className="feature-card">
                  <Zap size={22} strokeWidth={2} />
                  <h3>Interface</h3>
                  <p>Navigation fluide sur téléphone et tablette</p>
                </div>
                <div className="feature-card">
                  <Users size={22} strokeWidth={2} />
                  <h3>Messages</h3>
                  <p>Conversations avec vos contacts</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Installation (APK)</h4>
                <ol className="install-steps-list">
                  <li>Autorisez les sources fiables / inconnues si demandé</li>
                  <li>Ouvrez le fichier APK téléchargé</li>
                  <li>Validez l’installation puis lancez l’app</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'ios' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon ios" aria-hidden>
                  <Apple size={36} strokeWidth={1.75} />
                </div>
                <h3 className="page-hero-title">Application iOS</h3>
                <p className="page-hero-desc">Brainet sur iPhone et iPad.</p>
              </div>

              <div className="download-card">
                <div className="download-info">
                  <h3>Brainet pour iOS</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">30 Mo</span>
                    <span className="badge">iOS 13+</span>
                  </div>
                </div>
                <button type="button" className="download-button ios" onClick={() => handleDownload('ios')}>
                  <Download size={18} strokeWidth={2} />
                  Télécharger l’IPA
                </button>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={22} strokeWidth={2} />
                  <h3>Confidentialité</h3>
                  <p>Respect des réglages et sécurité iOS</p>
                </div>
                <div className="feature-card">
                  <Zap size={22} strokeWidth={2} />
                  <h3>Design</h3>
                  <p>Interface claire et lisible</p>
                </div>
                <div className="feature-card">
                  <Users size={22} strokeWidth={2} />
                  <h3>Intégration</h3>
                  <p>Raccourcis et recherche selon votre usage</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Installation (IPA)</h4>
                <ol className="install-steps-list">
                  <li>Téléchargez le fichier IPA</li>
                  <li>Utilisez un outil du type AltStore ou Sideloadly</li>
                  <li>Accordez la confiance au profil si nécessaire</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        <footer className="modal-footer">
          <p className="footer-info">
            <span>© 2026 Brainet</span>
            <span className="footer-dot" aria-hidden />
            <span>Toutes plateformes</span>
            <span className="footer-dot" aria-hidden />
            <span>Données protégées</span>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default AppInstallModal;

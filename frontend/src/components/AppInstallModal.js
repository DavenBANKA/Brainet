import React, { useState } from 'react';
import { X, Download, Monitor, Smartphone, Apple, Shield, Zap, Users, Star, Lock } from 'lucide-react';
import './AppInstallModal.css';

const AppInstallModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('desktop');
  
  if (!isOpen) return null;

  const handleDownload = (platform) => {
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
  };

  return (
    <div className="install-modal-overlay" onClick={onClose}>
      <div className="install-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="modal-header">
          <div className="header-content">
            <div className="brand-section">
              <div className="brand-logo">
                <img src="/logo.png" alt="Brainet" className="logo-image" />
              </div>
              <div className="brand-text">
                <h1>• Brainet</h1>
                <p>• Réseau Social Professionnel</p>
              </div>
            </div>
            <button className="close-button" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="modal-navigation">
          <button 
            className={`nav-tab ${activeTab === 'desktop' ? 'active' : ''}`}
            onClick={() => setActiveTab('desktop')}
          >
            <Monitor size={18} />
            <span>Desktop</span>
          </button>
          <button 
            className={`nav-tab ${activeTab === 'android' ? 'active' : ''}`}
            onClick={() => setActiveTab('android')}
          >
            <Smartphone size={18} />
            <span>Android</span>
          </button>
          <button 
            className={`nav-tab ${activeTab === 'ios' ? 'active' : ''}`}
            onClick={() => setActiveTab('ios')}
          >
            <Apple size={18} />
            <span>iOS</span>
          </button>
        </div>

        {/* Content */}
        <div className="modal-content">
          {activeTab === 'desktop' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon desktop">
                  <Monitor size={40} />
                </div>
                <h2>Applications Desktop</h2>
                <p>Expérience complète sur Windows, macOS et Linux avec toutes les fonctionnalités avancées</p>
              </div>

              <div className="desktop-platforms">
                <div className="platform-option">
                  <div className="platform-header">
                    <div className="platform-name">
                      <h4>Windows</h4>
                      <span>Installateur automatique</span>
                    </div>
                    <div className="platform-details">
                      <span className="badge">72 MB</span>
                      <span className="badge">Windows 10/11</span>
                    </div>
                  </div>
                  <button 
                    className="download-button primary"
                    onClick={() => handleDownload('windows')}
                  >
                    <Download size={16} />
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
                      <span className="badge">75 MB</span>
                      <span className="badge">macOS 10.15+</span>
                    </div>
                  </div>
                  <button 
                    className="download-button primary"
                    onClick={() => handleDownload('macos')}
                  >
                    <Download size={16} />
                    Télécharger
                  </button>
                </div>

                <div className="platform-option">
                  <div className="platform-header">
                    <div className="platform-name">
                      <h4>Linux</h4>
                      <span>Application portable</span>
                    </div>
                    <div className="platform-details">
                      <span className="badge">70 MB</span>
                      <span className="badge">Ubuntu 18.04+</span>
                    </div>
                  </div>
                  <button 
                    className="download-button primary"
                    onClick={() => handleDownload('linux')}
                  >
                    <Download size={16} />
                    Télécharger
                  </button>
                </div>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={24} />
                  <h3>Sécurité Enterprise</h3>
                  <p>Chiffrement bout-en-bout et authentification multi-facteurs</p>
                </div>
                <div className="feature-card">
                  <Zap size={24} />
                  <h3>Performance Native</h3>
                  <p>Interface fluide optimisée pour la productivité professionnelle</p>
                </div>
                <div className="feature-card">
                  <Users size={24} />
                  <h3>Collaboration Avancée</h3>
                  <p>Outils de travail en équipe et gestion de projets intégrés</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Installation par plateforme</h4>
                <div className="steps">
                  <div className="step">
                    <div className="step-number">1</div>
                    <span>Choisir votre système d'exploitation</span>
                  </div>
                  <div className="step">
                    <div className="step-number">2</div>
                    <span>Télécharger et installer</span>
                  </div>
                  <div className="step">
                    <div className="step-number">3</div>
                    <span>Lancer Brainet</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon android">
                  <Smartphone size={40} />
                </div>
                <h2>Application Android</h2>
                <p>Restez connecté à votre réseau professionnel en mobilité sur Android</p>
              </div>

              <div className="download-card">
                <div className="download-info">
                  <h3>Brainet Mobile pour Android</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">25 MB</span>
                    <span className="badge">Android 7.0+</span>
                  </div>
                </div>
                <button 
                  className="download-button android"
                  onClick={() => handleDownload('android')}
                >
                  <Download size={18} />
                  Télécharger
                </button>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={24} />
                  <h3>Notifications Push</h3>
                  <p>Restez informé en temps réel des activités de votre réseau</p>
                </div>
                <div className="feature-card">
                  <Zap size={24} />
                  <h3>Interface Native</h3>
                  <p>Design Material optimisé pour Android avec animations fluides</p>
                </div>
                <div className="feature-card">
                  <Users size={24} />
                  <h3>Chat en Temps Réel</h3>
                  <p>Messagerie instantanée avec vos contacts professionnels</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Installation manuelle</h4>
                <div className="steps">
                  <div className="step">
                    <div className="step-number">1</div>
                    <span>Autoriser les sources inconnues</span>
                  </div>
                  <div className="step">
                    <div className="step-number">2</div>
                    <span>Télécharger et installer l'APK</span>
                  </div>
                  <div className="step">
                    <div className="step-number">3</div>
                    <span>Ouvrir l'application</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ios' && (
            <div className="content-page">
              <div className="page-hero">
                <div className="hero-icon ios">
                  <Apple size={40} />
                </div>
                <h2>Application iOS</h2>
                <p>L'excellence du réseau social professionnel sur iPhone et iPad</p>
              </div>

              <div className="download-card">
                <div className="download-info">
                  <h3>Brainet Mobile pour iOS</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">30 MB</span>
                    <span className="badge">iOS 13.0+</span>
                  </div>
                </div>
                <button 
                  className="download-button ios"
                  onClick={() => handleDownload('ios')}
                >
                  <Download size={18} />
                  Télécharger
                </button>
              </div>

              <div className="features-section">
                <div className="feature-card">
                  <Shield size={24} />
                  <h3>Sécurité iOS</h3>
                  <p>Protection avancée avec Touch ID, Face ID et chiffrement iOS</p>
                </div>
                <div className="feature-card">
                  <Zap size={24} />
                  <h3>Design Natif</h3>
                  <p>Interface élégante suivant les guidelines Apple Human Interface</p>
                </div>
                <div className="feature-card">
                  <Users size={24} />
                  <h3>Intégration Système</h3>
                  <p>Widgets iOS, Siri Shortcuts et intégration Spotlight</p>
                </div>
              </div>

              <div className="installation-guide">
                <h4>Installation manuelle</h4>
                <div className="steps">
                  <div className="step">
                    <div className="step-number">1</div>
                    <span>Télécharger le fichier IPA</span>
                  </div>
                  <div className="step">
                    <div className="step-number">2</div>
                    <span>Installer via AltStore ou Sideloadly</span>
                  </div>
                  <div className="step">
                    <div className="step-number">3</div>
                    <span>Faire confiance au certificat</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <div className="footer-info">
            <span>© 2026 Brainet Corporation</span>
            <span>•</span>
            <span>Toutes plateformes</span>
            <span>•</span>
            <span>Sécurisé & Privé</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AppInstallModal;
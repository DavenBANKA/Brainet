import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Download,
  Monitor,
  Smartphone,
  Apple,
  Shield,
  Share,
  AlertCircle,
  Layers
} from 'lucide-react';
import './AppInstallModal.css';

const isStandaloneDisplay = () => {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch {
    /* ignore */
  }
  return window.navigator.standalone === true;
};

/** Déjà dans la coque native Capacitor (WebView), si @capacitor/core est chargé */
const isCapacitorNative = () => {
  try {
    return typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
};

const AppInstallModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('desktop');
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState(null);
  const [pwaInstallOutcome, setPwaInstallOutcome] = useState(null);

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
    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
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

  /** À l’ouverture : toujours partir sur « Desktop » pour que mobile et bureau voient les 3 plateformes (Bureau, Android, iOS). */
  useEffect(() => {
    if (!isOpen) return;
    setPwaInstallOutcome(null);
    setActiveTab('desktop');
  }, [isOpen]);

  const handlePwaInstall = useCallback(async () => {
    if (!deferredPwaPrompt) return;
    try {
      deferredPwaPrompt.prompt();
      const { outcome } = await deferredPwaPrompt.userChoice;
      setPwaInstallOutcome(outcome);
      if (outcome === 'accepted') {
        setDeferredPwaPrompt(null);
      }
    } catch {
      setPwaInstallOutcome('dismissed');
    }
  }, [deferredPwaPrompt]);

  if (!isOpen) return null;

  const siteHost =
    typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : 'Brainet';

  return (
    <div
      className="install-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="install-modal install-modal--compact"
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
                <div className="install-brand-chips" aria-label="Formats disponibles">
                  <span className="install-chip">PWA</span>
                  <span className="install-chip">Web app</span>
                  <span className="install-chip">APK</span>
                  <span className="install-chip">IPA</span>
                </div>
              </div>
            </div>
            <button type="button" className="close-button" onClick={onClose} aria-label="Fermer">
              <X size={16} strokeWidth={2.25} />
            </button>
          </div>
        </header>

        <nav className="modal-navigation" aria-label="Plateforme">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'desktop' ? 'active' : ''}`}
            onClick={() => setActiveTab('desktop')}
          >
            <Monitor size={14} strokeWidth={2} />
            <span>Bureau</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'android' ? 'active' : ''}`}
            onClick={() => setActiveTab('android')}
          >
            <Smartphone size={14} strokeWidth={2} />
            <span>Android</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'ios' ? 'active' : ''}`}
            onClick={() => setActiveTab('ios')}
          >
            <Apple size={14} strokeWidth={2} />
            <span>iOS</span>
          </button>
        </nav>

        <div className="modal-content">
          {activeTab === 'desktop' && (
            <div className="content-page">
              <div className="page-hero page-hero--compact">
                <div className="hero-icon desktop" aria-hidden>
                  <Monitor size={22} strokeWidth={2} />
                </div>
                <div className="page-hero-text">
                  <h3 className="page-hero-title">Windows, macOS, Linux</h3>
                  <p className="page-hero-desc">Installateurs officiels pour poste de travail.</p>
                </div>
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
                    <Download size={14} strokeWidth={2} />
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
                    <Download size={14} strokeWidth={2} />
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
                    <Download size={14} strokeWidth={2} />
                    Télécharger
                  </button>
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
              <div className="page-hero page-hero--compact">
                <div className="hero-icon android" aria-hidden>
                  <Smartphone size={22} strokeWidth={2} />
                </div>
                <div className="page-hero-text">
                  <h3 className="page-hero-title">Android</h3>
                  <p className="page-hero-desc">PWA via Chrome, ou APK si besoin.</p>
                </div>
              </div>

              {isCapacitorNative() && (
                <div className="install-native-notice" role="status">
                  <Layers size={14} strokeWidth={2} aria-hidden />
                  <p>Vous utilisez déjà l’application Brainet (WebView native).</p>
                </div>
              )}

              {isStandaloneDisplay() && !isCapacitorNative() && (
                <div className="install-native-notice install-native-notice--success" role="status">
                  <Shield size={14} strokeWidth={2} aria-hidden />
                  <p>Brainet est déjà ajouté à votre écran d’accueil (mode application).</p>
                </div>
              )}

              {!isStandaloneDisplay() && !isCapacitorNative() && (
                <>
                  <div className="install-pwa-card">
                    <div className="install-pwa-card-head">
                      <h4 className="install-pwa-card-title">Chrome — installation PWA</h4>
                      <p className="install-pwa-card-desc">Icône sur l’écran d’accueil, expérience plein écran.</p>
                    </div>
                    {deferredPwaPrompt ? (
                      <button type="button" className="download-button android install-pwa-primary" onClick={handlePwaInstall}>
                        <Download size={14} strokeWidth={2} />
                        Installer (Chrome)
                      </button>
                    ) : (
                      <div className="install-pwa-unavailable">
                        <AlertCircle size={14} strokeWidth={2} aria-hidden />
                        <span>
                          Le navigateur ne propose pas encore le bouton d’installation. Utilisez le plan B ci‑dessous
                          (menu Chrome) ou l’APK.
                        </span>
                      </div>
                    )}
                    {pwaInstallOutcome === 'dismissed' && (
                      <div className="install-pwa-dismissed" role="alert">
                        <AlertCircle size={14} strokeWidth={2} aria-hidden />
                        <div>
                          <strong>Installation refusée ou fermée</strong>
                          <p>
                            Pas de souci : ajoutez Brainet à l’écran d’accueil comme une app Capacitor packagée en PWA —
                            même rendu plein écran une fois lancé depuis l’icône.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="install-capacitor-fallback">
                    <h4 className="install-capacitor-fallback-title">
                      <Layers size={14} strokeWidth={2} aria-hidden />
                      Sans invite Chrome — écran d’accueil
                    </h4>
                    <ol className="install-capacitor-steps">
                      <li>
                        Ouvrez <strong>{siteHost}</strong> dans <strong>Google Chrome</strong> (pas le navigateur du
                        fabricant si possible).
                      </li>
                      <li>
                        Appuyez sur le menu <strong>⋮</strong> en haut à droite.
                      </li>
                      <li>
                        Choisissez <strong>« Installer l’application »</strong> ou{' '}
                        <strong>« Ajouter à l’écran d’accueil »</strong> selon la version de Chrome.
                      </li>
                      <li>Validez : l’icône Brainet apparaît comme une application installée.</li>
                    </ol>
                    <p className="install-capacitor-note">
                      Si cette option manque (stratégie du constructeur, navigateur obsolète), utilisez le téléchargement
                      APK ci‑dessous.
                    </p>
                  </div>
                </>
              )}

              <div className="download-card install-apk-card">
                <div className="download-info">
                  <h3>Brainet pour Android (APK)</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">25 Mo</span>
                    <span className="badge">Android 7+</span>
                  </div>
                  <p className="install-apk-hint">Alternative lorsque Chrome refuse d’installer ou pour appareils sans Play Store.</p>
                </div>
                <button type="button" className="download-button android" onClick={() => handleDownload('android')}>
                  <Download size={14} strokeWidth={2} />
                  APK
                </button>
              </div>

              <div className="installation-guide">
                <h4>Installation de l’APK</h4>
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
              <div className="page-hero page-hero--compact">
                <div className="hero-icon ios" aria-hidden>
                  <Apple size={22} strokeWidth={2} />
                </div>
                <div className="page-hero-text">
                  <h3 className="page-hero-title">iPhone &amp; iPad</h3>
                  <p className="page-hero-desc">
                    Safari : <strong>Partager</strong> → <strong>Sur l’écran d’accueil</strong>.
                  </p>
                </div>
              </div>

              {isCapacitorNative() && (
                <div className="install-native-notice" role="status">
                  <Layers size={14} strokeWidth={2} aria-hidden />
                  <p>Vous utilisez déjà l’application Brainet (WebView native).</p>
                </div>
              )}

              {isStandaloneDisplay() && !isCapacitorNative() && (
                <div className="install-native-notice install-native-notice--success" role="status">
                  <Shield size={14} strokeWidth={2} aria-hidden />
                  <p>Brainet est déjà sur votre écran d’accueil (mode application).</p>
                </div>
              )}

              {!isStandaloneDisplay() && !isCapacitorNative() && (
                <div className="install-capacitor-fallback install-capacitor-fallback--ios">
                  <h4 className="install-capacitor-fallback-title">
                    <Share size={14} strokeWidth={2} aria-hidden />
                    Étapes Safari
                  </h4>
                  <ol className="install-capacitor-steps">
                    <li>
                      Ouvrez <strong>{siteHost}</strong> dans <strong>Safari</strong> (requis pour « Sur l’écran d’accueil
                      »).
                    </li>
                    <li>
                      Appuyez sur le bouton <strong>Partager</strong>{' '}
                      <span className="install-ios-icon-inline" aria-hidden>
                        <Share size={14} strokeWidth={2} />
                      </span>{' '}
                      (carré avec flèche).
                    </li>
                    <li>
                      Faites défiler la ligne de partage et touchez <strong>Sur l’écran d’accueil</strong> (icône plus dans
                      un carré).
                    </li>
                    <li>Validez : l’icône Brainet apparaît sur l’accueil et se lance en plein écran.</li>
                  </ol>
                  <p className="install-capacitor-note">
                    Si vous aviez refusé une invite ou fermé Safari trop tôt, recommencez ces étapes — c’est le même principe
                    que l’empaquetage web d’une app Capacitor.
                  </p>
                </div>
              )}

              <div className="download-card install-ipa-card">
                <div className="download-info">
                  <h3>Brainet pour iOS (IPA)</h3>
                  <div className="version-badges">
                    <span className="badge">v1.0.0</span>
                    <span className="badge">30 Mo</span>
                    <span className="badge">iOS 13+</span>
                  </div>
                  <p className="install-apk-hint">
                    Réservé aux profils avancés (sideload). La méthode Safari ci‑dessus suffit pour la plupart des usages.
                  </p>
                </div>
                <button type="button" className="download-button ios" onClick={() => handleDownload('ios')}>
                  <Download size={14} strokeWidth={2} />
                  IPA
                </button>
              </div>

              <div className="installation-guide">
                <h4>IPA (avancé)</h4>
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
          <p className="footer-info">© 2026 Brainet</p>
        </footer>
      </div>
    </div>
  );
};

export default AppInstallModal;

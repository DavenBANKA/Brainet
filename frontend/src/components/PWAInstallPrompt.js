import React, { useState, useEffect } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import './PWAInstallPrompt.css';

const PWAInstallPrompt = () => {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showPrompt, setShowPrompt] = useState(false);
    const [isIOS, setIsIOS] = useState(false);

    useEffect(() => {
        // iOS detection
        const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        setIsIOS(isIOSDevice);

        const handleBeforeInstall = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            if (!window.matchMedia('(display-mode: standalone)').matches) {
                setShowPrompt(true);
            }
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);

        if (isIOSDevice && !window.matchMedia('(display-mode: standalone)').matches) {
            const timer = setTimeout(() => setShowPrompt(true), 3000);
            return () => {
                clearTimeout(timer);
                window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            };
        }

        return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            setDeferredPrompt(null);
            setShowPrompt(false);
        }
    };

    if (!showPrompt) return null;

    return (
        <div className="pwa-prompt-overlay">
            <div className="pwa-prompt-card fadeIn">
                <button className="close-prompt" onClick={() => setShowPrompt(false)}>
                    <X size={20} />
                </button>

                <div className="pwa-icon">
                    <img src={`${process.env.PUBLIC_URL || ''}/icon-192.png`} alt="" />
                </div>

                <div className="pwa-text">
                    <h3>Installer Brainet</h3>
                    <p>Ajoutez l'application à votre écran d'accueil pour une expérience optimale.</p>
                </div>

                {isIOS ? (
                    <div className="ios-instructions">
                        <p className="step">
                            <Share size={18} /> 1. Appuyez sur le bouton 'Partager'
                        </p>
                        <p className="step">
                            <PlusSquare size={18} /> 2. Puis sur 'Sur l'écran d'accueil'
                        </p>
                    </div>
                ) : (
                    <button className="install-button" onClick={handleInstallClick}>
                        <Download size={18} />
                        Installer maintenant
                    </button>
                )}
            </div>
        </div>
    );
};

export default PWAInstallPrompt;

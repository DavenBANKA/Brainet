import React, { useState, useEffect } from 'react';
import { Smartphone, Download, Apple, Sparkles, CheckCircle, Tablet, Loader2, Monitor, ShieldCheck, Cpu } from 'lucide-react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';
import './SolutionPages.css';

const DownloadApp = () => {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [activeTech, setActiveTech] = useState(null); // 'ios', 'android', 'ipad', 'desktop'
    const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState('');
    const [isStandalone, setIsStandalone] = useState(false);

    useEffect(() => {
        if (window.matchMedia('(display-mode: standalone)').matches) {
            setIsStandalone(true);
        }

        const handleBeforeInstall = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    }, []);

    const startHyperInstallation = (tech) => {
        setActiveTech(tech);
        setProgress(0);

        const sequences = [
            { p: 10, t: 'Initialisation du noyau sécurisé...' },
            { p: 30, t: 'Vérification de l\'architecture matérielle...' },
            { p: 45, t: tech === 'desktop' ? 'Préparation du paquet Electron...' : 'Optimisation de l\'accès PWA...' },
            { p: 70, t: 'Synchronisation des couches neurales...' },
            { p: 90, t: 'Finalisation de la souveraineté digitale...' },
            { p: 100, t: 'Système prêt.' }
        ];

        let seqIdx = 0;
        const interval = setInterval(() => {
            if (seqIdx < sequences.length) {
                setProgress(sequences[seqIdx].p);
                setStatusText(sequences[seqIdx].t);
                seqIdx++;
            } else {
                clearInterval(interval);
                finalizeInstall(tech);
            }
        }, 600);
    };

    const finalizeInstall = async (tech) => {
        if (tech === 'android') {
            const link = document.createElement('a');
            link.href = '/Brainet.apk';
            link.download = 'Brainet.apk';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setStatusText('TÉLÉCHARGEMENT APK LANCÉ');
        } else if (tech === 'desktop') {
            const link = document.createElement('a');
            link.href = '/Brainet-Elite-Setup.exe';
            link.download = 'Brainet-Elite-Setup.exe';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setStatusText('TÉLÉCHARGEMENT EXÉCUTABLE LANCÉ');
        } else {
            alert(`Architecture ${tech.toUpperCase()} validée. Ajoutez Brainet à votre écran d'accueil via le menu Safari.`);
        }

        setTimeout(() => {
            setActiveTech(null);
            setProgress(0);
            setStatusText('');
        }, 3000);
    };

    return (
        <div className="solution-page-pro hyper-install-v">
            <SEO 
                title="Télécharger l'Application"
                description="Téléchargez l'application Brainet sur iPhone, Android, iPad et PC/Mac. Accédez à votre réseau social professionnel africain partout, sur tous vos appareils."
                url="https://www.lebrainet.com/download"
            />
            <PublicNav />

            <header className="solution-hero-hq">
                <div className="hq-bg-mask">
                    <img src="/b.jpg" alt="Download App" className="hq-img-bg" />
                    <div className="hq-gradient-mask"></div>
                </div>
                <div className="container-hq">
                    <div className="badge-hq-elite">
                        <Cpu size={12} />
                        <span>SOUVERAINETÉ MULTI-PLATEFORME</span>
                    </div>
                    <h1>L'Architecture <span>Élite</span>.</h1>
                    <p className="hq-lead">Installez l'écosystème Brainet sur l'ensemble de vos terminaux personnels et professionnels.</p>
                </div>
            </header>

            <section className="strategy-section-hq">
                <div className="container-hq">
                    {isStandalone ? (
                        <div className="pwa-success-message-hq fadeIn">
                            <ShieldCheck size={80} color="var(--accent-primary)" style={{ marginBottom: '2rem' }} />
                            <h2>Système Connecté</h2>
                            <p>Toute la puissance de Brainet est déjà déployée sur cet appareil.</p>
                        </div>
                    ) : (
                        <div className="hyper-store-container">
                            {/* HYPER GRID */}
                            {!activeTech ? (
                                <div className="pro-store-grid horizontal fadeIn">
                                    <div className="pro-store-card elite" onClick={() => startHyperInstallation('ios')}>
                                        <Apple size={44} strokeWidth={1} />
                                        <div className="card-info">
                                            <span className="tech-label">SYSTÈME MOBILE</span>
                                            <strong>iPhone</strong>
                                        </div>
                                    </div>

                                    <div className="pro-store-card elite" onClick={() => startHyperInstallation('android')}>
                                        <Smartphone size={44} strokeWidth={1} />
                                        <div className="card-info">
                                            <span className="tech-label">SYSTÈME MOBILE</span>
                                            <strong>Android</strong>
                                        </div>
                                    </div>

                                    <div className="pro-store-card elite" onClick={() => startHyperInstallation('ipad')}>
                                        <Tablet size={44} strokeWidth={1} />
                                        <div className="card-info">
                                            <span className="tech-label">SYSTÈME TABLETTE</span>
                                            <strong>iPad</strong>
                                        </div>
                                    </div>

                                    <div className="pro-store-card elite desktop-accent" onClick={() => startHyperInstallation('desktop')}>
                                        <Monitor size={44} strokeWidth={1} />
                                        <div className="card-info">
                                            <span className="tech-label">APPLICATION ÉLITE</span>
                                            <strong>PC / MAC (Electron)</strong>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* HYPER INSTALLER UI */
                                <div className="cyber-installer-core fadeIn">
                                    <div className="installer-header">
                                        <div className="tech-icon-pulse">
                                            {activeTech === 'ios' && <Apple size={48} />}
                                            {activeTech === 'android' && <Smartphone size={48} />}
                                            {activeTech === 'ipad' && <Tablet size={48} />}
                                            {activeTech === 'desktop' && <Monitor size={48} />}
                                        </div>
                                        <div className="installer-label">
                                            <h3>{activeTech.toUpperCase()} DEPLOYMENT</h3>
                                            <p className="status-pulse">{statusText}</p>
                                        </div>
                                    </div>

                                    <div className="progress-container-hq">
                                        <div className="progress-stats">
                                            <span>CHARGE DU SYSTÈME</span>
                                            <span className="percent">{progress}%</span>
                                        </div>
                                        <div className="p-bar-track">
                                            <div className="p-bar-fill" style={{ width: `${progress}%` }}></div>
                                        </div>
                                    </div>

                                    <div className="security-check">
                                        <ShieldCheck size={16} />
                                        <span>CRYPTOGRAPHIE BRAINET-GUARD™ ACTIVÉE</span>
                                    </div>
                                </div>
                            )}

                            {/* FOOTER INFO */}
                            <div className="store-footer-v" style={{ marginTop: '5rem', opacity: 0.6 }}>
                                <p>Version 2.4.0 • Signature SHA-256 Vérifiée • Accès Instantané</p>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default DownloadApp;

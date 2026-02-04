import React from 'react';
import { ArrowLeft, Smartphone, Download, Apple, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './LegalPage.css';

const DownloadApp = () => {
    const navigate = useNavigate();

    return (
        <div className="legal-page">
            <button className="back-button" onClick={() => navigate(-1)}>
                <ArrowLeft size={20} />
                Retour
            </button>

            <div className="legal-hero">
                <div className="legal-icon-wrapper">
                    <Smartphone size={48} />
                </div>
                <h1>Téléchargez l'application Brainet</h1>
                <p className="legal-subtitle">Apprenez où que vous soyez, à tout moment</p>
            </div>

            <div className="legal-content">
                <section className="legal-section">
                    <h2>L'apprentissage mobile avec Brainet</h2>
                    <p>
                        Emportez Brainet partout avec vous grâce à nos applications mobiles iOS et Android. Profitez d'une expérience
                        d'apprentissage fluide et optimisée pour mobile, avec toutes les fonctionnalités de la plateforme web à portée de main.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Téléchargez maintenant</h2>
                    <div className="download-buttons">
                        <a href="#" className="download-btn-app">
                            <Apple size={32} />
                            <div>
                                <span className="small-text">Télécharger sur</span>
                                <strong>App Store</strong>
                            </div>
                        </a>
                        <a href="#" className="download-btn-app">
                            <Play size={32} />
                            <div>
                                <span className="small-text">Disponible sur</span>
                                <strong>Google Play</strong>
                            </div>
                        </a>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Fonctionnalités de l'application</h2>
                    <div className="feature-grid">
                        <div className="feature-card">
                            <Download size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Mode hors ligne</h3>
                            <p>Téléchargez vos cours préférés et apprenez sans connexion internet.</p>
                        </div>
                        <div className="feature-card">
                            <Smartphone size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Interface optimisée</h3>
                            <p>Design repensé pour une navigation fluide sur mobile et tablette.</p>
                        </div>
                        <div className="feature-card">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                            <h3>Notifications push</h3>
                            <p>Restez informé de vos progrès et des nouveaux contenus disponibles.</p>
                        </div>
                        <div className="feature-card">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <h3>Synchronisation</h3>
                            <p>Vos progrès sont automatiquement synchronisés entre tous vos appareils.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Configuration requise</h2>
                    <div className="requirements-grid">
                        <div className="requirement-box">
                            <Apple size={40} style={{ color: '#000' }} />
                            <h3>iOS</h3>
                            <ul className="legal-list">
                                <li>iOS 14.0 ou version ultérieure</li>
                                <li>Compatible iPhone, iPad et iPod touch</li>
                                <li>Environ 150 MB d'espace de stockage</li>
                            </ul>
                        </div>
                        <div className="requirement-box">
                            <Play size={40} style={{ color: '#3DDC84' }} />
                            <h3>Android</h3>
                            <ul className="legal-list">
                                <li>Android 8.0 (Oreo) ou version ultérieure</li>
                                <li>Compatible smartphones et tablettes</li>
                                <li>Environ 120 MB d'espace de stockage</li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Nouveautés de la dernière version</h2>
                    <div className="changelog">
                        <div className="version-item">
                            <h3>Version 3.2.0 <span className="version-badge">Nouveau</span></h3>
                            <ul className="legal-list">
                                <li>Nouvelle interface pour le chat IA Brainet</li>
                                <li>Amélioration des performances de lecture vidéo</li>
                                <li>Mode sombre optimisé</li>
                                <li>Corrections de bugs et améliorations de stabilité</li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Avis des utilisateurs</h2>
                    <div className="reviews-section">
                        <div className="rating-summary">
                            <div className="big-rating">4.8 ★</div>
                            <p>Note moyenne sur 50 000+ avis</p>
                        </div>
                        <div className="review-card">
                            <div className="stars">★★★★★</div>
                            <p>"Application excellente, interface intuitive et fonctionnalités complètes. Le mode hors ligne est parfait pour apprendre dans le métro !"</p>
                            <strong>- Marie L.</strong>
                        </div>
                        <div className="review-card">
                            <div className="stars">★★★★★</div>
                            <p>"Synchronisation parfaite avec la version web. Je peux commencer un cours sur mon PC et le terminer sur mon téléphone."</p>
                            <strong>- Thomas D.</strong>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Assistance</h2>
                    <p>
                        Besoin d'aide avec l'application mobile ? Consultez notre <a href="/help-center" target="_blank">centre d'aide</a> ou
                        contactez notre équipe support à <strong>mobile-support@brainet.com</strong>.
                    </p>
                </section>
            </div>

            <div className="legal-footer">
                <p>Dernière mise à jour : Janvier 2026</p>
                <p>© 2026 Brainet Corporation</p>
            </div>
        </div>
    );
};

export default DownloadApp;

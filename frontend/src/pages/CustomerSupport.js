import React from 'react';
import { ArrowLeft, Headphones, Mail, Phone, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './LegalPage.css';

const CustomerSupport = () => {
    const navigate = useNavigate();

    return (
        <div className="legal-page">
            <button className="back-button" onClick={() => navigate(-1)}>
                <ArrowLeft size={20} />
                Retour
            </button>

            <div className="legal-hero">
                <div className="legal-icon-wrapper">
                    <Headphones size={48} />
                </div>
                <h1>Assistance Clientèle</h1>
                <p className="legal-subtitle">Notre équipe est là pour vous accompagner</p>
            </div>

            <div className="legal-content">
                <section className="legal-section">
                    <h2>Comment pouvons-nous vous aider ?</h2>
                    <p>
                        Notre équipe d'assistance clientèle est dédiée à vous fournir un support de qualité supérieure.
                        Que vous ayez une question technique, besoin d'aide pour utiliser une fonctionnalité, ou des suggestions
                        à partager, nous sommes à votre écoute.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Canaux de contact</h2>
                    <div className="feature-grid">
                        <div className="feature-card">
                            <Mail size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Email</h3>
                            <p>support@brainet.com</p>
                            <span className="time-badge">Réponse sous 24h</span>
                        </div>
                        <div className="feature-card">
                            <Phone size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Téléphone</h3>
                            <p>+33 1 XX XX XX XX</p>
                            <span className="time-badge">Lun-Ven 9h-18h</span>
                        </div>
                        <div className="feature-card">
                            <Headphones size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Chat en direct</h3>
                            <p>Disponible dans l'application</p>
                            <span className="time-badge">Lun-Ven 9h-19h</span>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Questions fréquentes</h2>
                    <div className="faq-list">
                        <div className="faq-item">
                            <h3>Comment réinitialiser mon mot de passe ?</h3>
                            <p>Cliquez sur "Mot de passe oublié" sur la page de connexion et suivez les instructions envoyées par email.</p>
                        </div>
                        <div className="faq-item">
                            <h3>Comment mettre à jour mes informations de profil ?</h3>
                            <p>Accédez à Paramètres → Profil et modifiez vos informations. N'oubliez pas de cliquer sur "Enregistrer".</p>
                        </div>
                        <div className="faq-item">
                            <h3>Puis-je annuler mon abonnement à tout moment ?</h3>
                            <p>Oui, vous pouvez annuler votre abonnement depuis la section "Abonnement" dans vos paramètres, sans pénalité.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Horaires d'ouverture</h2>
                    <div className="hours-box">
                        <div className="hour-item">
                            <Clock size={20} />
                            <div>
                                <strong>Du lundi au vendredi</strong>
                                <p>9h00 - 19h00 (CET)</p>
                            </div>
                        </div>
                        <div className="hour-item">
                            <Clock size={20} />
                            <div>
                                <strong>Samedi</strong>
                                <p>10h00 - 16h00 (CET)</p>
                            </div>
                        </div>
                        <div className="hour-item">
                            <Clock size={20} />
                            <div>
                                <strong>Dimanche</strong>
                                <p>Fermé (support email uniquement)</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Support technique</h2>
                    <p>
                        Pour toute assistance technique avancée, notre équipe d'ingénieurs est disponible. Incluez au maximum de détails
                        dans votre demande (captures d'écran, messages d'erreur, navigateur utilisé) pour un traitement plus rapide.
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

export default CustomerSupport;

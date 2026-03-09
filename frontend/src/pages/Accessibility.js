import React from 'react';
import { ArrowLeft, Shield, Scale, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import './LegalPage.css';

const Accessibility = () => {
    const navigate = useNavigate();

    return (
        <div className="legal-page">
            <SEO 
                title="Accessibilité"
                description="Engagement d'accessibilité de Brainet : conformité WCAG 2.1 niveau AA, navigation au clavier, lecteurs d'écran. Une plateforme accessible à tous."
                url="https://www.lebrainet.com/accessibility"
            />
            <button className="back-button" onClick={() => navigate(-1)}>
                <ArrowLeft size={20} />
                Retour
            </button>

            <div className="legal-hero">
                <div className="legal-icon-wrapper">
                    <Shield size={48} />
                </div>
                <h1>Accessibilité</h1>
                <p className="legal-subtitle">Brainet s'engage à rendre sa plateforme accessible à tous</p>
            </div>

            <div className="legal-content">
                <section className="legal-section">
                    <h2>Notre engagement</h2>
                    <p>
                        Brainet Corporation s'engage à garantir l'accessibilité numérique de sa plateforme d'apprentissage pour tous les utilisateurs,
                        y compris les personnes en situation de handicap. Nous nous efforçons continuellement d'améliorer l'expérience utilisateur
                        pour tous et d'appliquer les normes d'accessibilité pertinentes.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Conformité aux normes</h2>
                    <div className="feature-grid">
                        <div className="feature-card">
                            <h3>WCAG 2.1 Niveau AA</h3>
                            <p>Nous respectons les directives pour l'accessibilité des contenus Web (WCAG) 2.1 niveau AA.</p>
                        </div>
                        <div className="feature-card">
                            <h3>Technologies assistives</h3>
                            <p>Compatible avec les lecteurs d'écran, la navigation au clavier et autres technologies d'assistance.</p>
                        </div>
                        <div className="feature-card">
                            <h3>Contraste élevé</h3>
                            <p>Design optimisé pour assurer une lisibilité maximale avec des contrastes de couleurs appropriés.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Fonctionnalités d'accessibilité</h2>
                    <ul className="legal-list">
                        <li>Navigation complète au clavier</li>
                        <li>Étiquettes ARIA pour les lecteurs d'écran</li>
                        <li>Textes alternatifs pour toutes les images</li>
                        <li>Taille de police ajustable</li>
                        <li>Transcriptions pour le contenu audio et vidéo</li>
                        <li>Formulaires clairement étiquetés avec des messages d'erreur explicites</li>
                    </ul>
                </section>

                <section className="legal-section">
                    <h2>Retour d'expérience et assistance</h2>
                    <p>
                        Si vous rencontrez des difficultés d'accessibilité sur notre plateforme ou si vous avez des suggestions d'amélioration,
                        nous vous encourageons vivement à nous contacter :
                    </p>
                    <div className="contact-box">
                        <p><strong>Email :</strong> contact@lebrainet.com</p>
                        <p><strong>Téléphone :</strong> +228 91586788</p>
                        <p>Nous nous engageons à répondre dans un délai de 48 heures.</p>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Améliorations continues</h2>
                    <p>
                        L'accessibilité est un parcours continu. Nous effectuons régulièrement des audits d'accessibilité et apportons des améliorations
                        à notre plateforme pour garantir une expérience optimale pour tous nos utilisateurs.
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

export default Accessibility;

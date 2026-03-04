import React from 'react';
import { ArrowLeft, Target, Megaphone, Cookie } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import './LegalPage.css';

const AdPreferences = () => {
    const navigate = useNavigate();

    return (
        <div className="legal-page">
            <SEO 
                title="Préférences Publicitaires"
                description="Gérez vos préférences publicitaires sur Brainet : publicités personnalisées, cookies, ciblage comportemental. Contrôlez votre expérience."
                url="https://www.lebrainet.com/ad-preferences"
            />
            <button className="back-button" onClick={() => navigate(-1)}>
                <ArrowLeft size={20} />
                Retour
            </button>

            <div className="legal-hero">
                <div className="legal-icon-wrapper">
                    <Target size={48} />
                </div>
                <h1>Préférences Publicitaires</h1>
                <p className="legal-subtitle">Contrôlez votre expérience publicitaire</p>
            </div>

            <div className="legal-content">
                <section className="legal-section">
                    <h2>Gestion de vos préférences</h2>
                    <p>
                        Chez Brainet, nous respectons votre vie privée et vous offrons un contrôle total sur votre expérience publicitaire.
                        Cette page vous permet de gérer vos préférences concernant les publicités que vous voyez et les données utilisées pour les personnaliser.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Types de publicités</h2>
                    <div className="feature-grid">
                        <div className="feature-card">
                            <Megaphone size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Publicités personnalisées</h3>
                            <p>Basées sur vos intérêts et votre activité sur Brainet pour une expérience plus pertinente.</p>
                        </div>
                        <div className="feature-card">
                            <Cookie size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Cookies publicitaires</h3>
                            <p>Permettent de mesurer l'efficacité des publicités et de limiter leur fréquence d'affichage.</p>
                        </div>
                        <div className="feature-card">
                            <Target size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Ciblage comportemental</h3>
                            <p>Basé sur votre navigation et vos interactions avec notre plateforme.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Vos choix</h2>
                    <div className="preference-list">
                        <div className="preference-item">
                            <div className="preference-header">
                                <h3>Accepter les publicités personnalisées</h3>
                                <div className="toggle-switch">
                                    <input type="checkbox" id="personalized-ads" defaultChecked />
                                    <label htmlFor="personalized-ads"></label>
                                </div>
                            </div>
                            <p>Recevez des publicités adaptées à vos centres d'intérêt pour une expérience plus pertinente.</p>
                        </div>

                        <div className="preference-item">
                            <div className="preference-header">
                                <h3>Partager mes données avec des partenaires</h3>
                                <div className="toggle-switch">
                                    <input type="checkbox" id="share-data" />
                                    <label htmlFor="share-data"></label>
                                </div>
                            </div>
                            <p>Autoriser le partage anonymisé de vos données avec nos partenaires publicitaires de confiance.</p>
                        </div>

                        <div className="preference-item">
                            <div className="preference-header">
                                <h3>Mesure d'audience</h3>
                                <div className="toggle-switch">
                                    <input type="checkbox" id="analytics" defaultChecked />
                                    <label htmlFor="analytics"></label>
                                </div>
                            </div>
                            <p>Nous aider à comprendre comment vous utilisez notre plateforme pour l'améliorer.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Données collectées</h2>
                    <ul className="legal-list">
                        <li>Pages visitées et contenu consulté</li>
                        <li>Cours suivis et compétences développées</li>
                        <li>Interactions avec les publicités (clics, vues)</li>
                        <li>Informations démographiques (âge, localisation générale)</li>
                        <li>Type d'appareil et navigateur utilisés</li>
                    </ul>
                </section>

                <section className="legal-section">
                    <h2>Comment fonctionnent les publicités personnalisées ?</h2>
                    <p>
                        Nous utilisons des algorithmes d'apprentissage automatique pour analyser votre comportement sur notre plateforme
                        (cours consultés, compétences recherchées, etc.) et vous proposer des publicités alignées avec vos objectifs d'apprentissage.
                        Par exemple, si vous suivez des cours de programmation, vous pourriez voir des publicités pour des outils de développement ou
                        des certifications professionnelles.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Retrait et désactivation</h2>
                    <p>
                        Vous pouvez à tout moment désactiver les publicités personnalisées en utilisant les boutons ci-dessus.
                        Notez que cela ne réduira pas le nombre de publicités que vous voyez, mais elles seront moins pertinentes
                        par rapport à vos intérêts.
                    </p>
                    <p>
                        Pour gérer les cookies, vous pouvez également utiliser les paramètres de votre navigateur ou visiter notre
                        <a href="/privacy" target="_blank"> politique de confidentialité</a>.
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

export default AdPreferences;

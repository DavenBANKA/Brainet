import React from 'react';
import { TrendingUp, Users, Building2, Target } from 'lucide-react';
import SEO from '../components/SEO';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import './LegalPage.css';

const Advertising = () => {
    return (
        <div className="legal-page legal-page--with-nav">
            <SEO
                title="Publicité sur Brainet"
                description="Solutions publicitaires Brainet Ads : formats, ciblage et mesure pour toucher une audience engagée."
                url="https://www.lebrainet.com/advertising"
            />
            <PublicNav />

            <div className="legal-hero">
                <div className="legal-icon-wrapper">
                    <TrendingUp size={48} />
                </div>
                <h1>Solutions Publicitaires</h1>
                <p className="legal-subtitle">Atteignez vos objectifs avec Brainet Ads</p>
            </div>

            <div className="legal-content">
                <section className="legal-section">
                    <h2>Publicité sur Brainet</h2>
                    <p>
                        Brainet offre une plateforme publicitaire unique qui vous permet de toucher une audience hautement qualifiée
                        et engagée dans l'apprentissage et le développement professionnel. Nos solutions publicitaires combinent ciblage
                        précis, formats innovants et mesure de performance détaillée.
                    </p>
                </section>

                <section className="legal-section">
                    <h2>Pourquoi faire de la publicité sur Brainet ?</h2>
                    <div className="feature-grid">
                        <div className="feature-card">
                            <Users size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Audience qualifiée</h3>
                            <p>Accédez à un réseau d'apprenants actifs et de professionnels en quête de développement.</p>
                        </div>
                        <div className="feature-card">
                            <Target size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Ciblage précis</h3>
                            <p>Ciblez par compétences, secteur d'activité, niveau d'expérience et objectifs de carrière.</p>
                        </div>
                        <div className="feature-card">
                            <TrendingUp size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>ROI mesurable</h3>
                            <p>Suivez vos performances en temps réel avec des analytics détaillés et des rapports personnalisés.</p>
                        </div>
                        <div className="feature-card">
                            <Building2 size={32} style={{ color: 'var(--accent-primary)' }} />
                            <h3>Solutions B2B</h3>
                            <p>Options spécifiques pour le recrutement, la formation d'entreprise et les solutions SaaS.</p>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Formats publicitaires</h2>
                    <div className="ad-formats">
                        <div className="ad-format-item">
                            <h3>Publicités display</h3>
                            <p>Bannières et visuels stratégiquement placés dans le parcours utilisateur.</p>
                            <ul>
                                <li>Bannières homepage (728x90, 300x250)</li>
                                <li>Bannières sidebar dans les cours</li>
                                <li>Interstitiels entre les modules</li>
                            </ul>
                        </div>

                        <div className="ad-format-item">
                            <h3>Contenu sponsorisé</h3>
                            <p>Créez des cours ou modules sponsorisés en partenariat avec Brainet.</p>
                            <ul>
                                <li>Cours sponsorisés mis en avant</li>
                                <li>Webinaires partenaires</li>
                                <li>Études de cas et success stories</li>
                            </ul>
                        </div>

                        <div className="ad-format-item">
                            <h3>Email marketing</h3>
                            <p>Campagnes ciblées envoyées à nos segments d'utilisateurs.</p>
                            <ul>
                                <li>Newsletters sponsorisées</li>
                                <li>Emails dédiés (sous conditions)</li>
                                <li>Inclusions dans les récapitulatifs hebdomadaires</li>
                            </ul>
                        </div>

                        <div className="ad-format-item">
                            <h3>Publicités vidéo</h3>
                            <p>Formats vidéo pre-roll, mid-roll dans le contenu vidéo de la plateforme.</p>
                            <ul>
                                <li>Pre-roll 15-30 secondes</li>
                                <li>Mid-roll dans les vidéos longues</li>
                                <li>Vidéos sponsorisées dans le feed</li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section className="legal-section">
                    <h2>Options de ciblage</h2>
                    <div className="targeting-grid">
                        <div className="targeting-item">
                            <strong>Démographique</strong>
                            <p>Âge, sexe, localisation, langue</p>
                        </div>
                        <div className="targeting-item">
                            <strong>Professionnel</strong>
                            <p>Secteur, fonction, niveau d'expérience, entreprise</p>
                        </div>
                        <div className="targeting-item">
                            <strong>Comportemental</strong>
                            <p>Cours suivis, compétences recherchées, activité sur la plateforme</p>
                        </div>
                        <div className="targeting-item">
                            <strong>Retargeting</strong>
                            <p>Utilisateurs ayant interagi avec votre marque ou contenu</p>
                        </div>
                    </div>
                </section>



                <section className="legal-section">
                    <h2>Contactez notre équipe commerciale</h2>
                    <div className="contact-box">
                        <p>Pour discuter de vos objectifs publicitaires et créer une campagne sur mesure :</p>
                        <p><strong>Email :</strong> contact@lebrainet.com</p>
                        <p><strong>Téléphone :</strong> +228 91596788</p>
                    </div>
                </section>
            </div>

            <PublicLegalStrip />
        </div>
    );
};

export default Advertising;

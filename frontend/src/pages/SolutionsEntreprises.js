import React from 'react';
import { Building2, BarChart3, Users, ShieldCheck, ArrowRight, CheckCircle2, Globe, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

const SolutionsEntreprises = () => {
    const navigate = useNavigate();

    return (
        <div className="solution-page-pro">
            <SEO 
                title="Solutions Entreprises"
                description="Solutions Brainet pour entreprises : plateforme de formation professionnelle avec analytics RH, gestion multi-utilisateurs et certifications. Déployez l'excellence académique à l'échelle de votre organisation."
                url="https://www.lebrainet.com/solutions/entreprise"
            />
            <PublicNav />

            {/* 'º ELITE HERO ENTERPRISE */}
            <header className="solution-hero-hq">
                <div className="hq-bg-mask">
                    <img src="/d.jpg" alt="Enterprise Solutions" className="hq-img-bg" />
                    <div className="hq-gradient-mask"></div>
                </div>
                <div className="container-hq">
                    <div className="badge-hq-elite">
                        <Building2 size={12} />
                        <span>BUSINESS SOLUTIONS</span>
                    </div>
                    <h1>L'Ingénierie des Compétences pour <span>Organisations </span>.</h1>
                    <p className="hq-lead">Déployez un standard d'excellence académique é  l'échelle de votre entreprise avec une plateforme de monitoring souveraine.</p>
                </div>
            </header>

            {/* 🏗️ EXECUTIVE FEATURES */}
            <section className="strategy-section-hq">
                <div className="container-hq">
                    <div className="strategy-grid">
                        <div className="strategy-text">
                            <div className="tag-pro">GOUVERNANCE RH</div>
                            <h2>Prenez le contré´le du <span>Capital Intellectuel </span>.</h2>
                            <p>Brainet Entreprise offre aux départements RH une visibilité totale sur la montée en compétences des collaborateurs, garantissant un ROI immédiat sur vos budgets formation.</p>

                            <div className="v-feature-stack">
                                <div className="v-f-item">
                                    <div className="v-f-icon"><BarChart3 size={20} /></div>
                                    <div>
                                        <h4>Analytics de Haute Résolution</h4>
                                        <p>Tableaux de bord d'aide é  la décision pour identifier les experts internes et les besoins de formation.</p>
                                    </div>
                                </div>
                                <div className="v-f-item">
                                    <div className="v-f-icon"><Users size={20} /></div>
                                    <div>
                                        <h4>Gestion Multi-Utilisateurs</h4>
                                        <p>Inscrivez vos équipes en masse et pilotez leurs parcours respectifs depuis une console centrale.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="strategy-visual">
                            <div className="bento-matrix-mini">
                                <div className="bm-card">
                                    <ShieldCheck size={32} className="bm-icon blue" />
                                    <h4>Conformité</h4>
                                    <p>Protocoles d'examens sécurisés répondant aux standards industriels.</p>
                                </div>
                                <div className="bm-card">
                                    <Globe size={32} className="bm-icon purple" />
                                    <h4>Global Access</h4>
                                    <p>Formation multilingue cohérente pour vos filiales internationales.</p>
                                </div>
                                <div className="bm-card large">
                                    <div className="trend-box">
                                        <Zap size={48} className="bm-icon orange" />
                                        <div className="trend-stats">
                                            <strong>100'š¬</strong>
                                            <span>Forfait Institutionnel / Mois</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* '  ENTERPRISE CTA */}
            <section className="vision-cta-hq">
                <div className="container-hq">
                    <div className="cta-box-glass">
                        <h3>établissez votre Standard.</h3>
                        <p>Rejoignez les institutions qui pilotent le futur du travail avec Brainet. Inscription simplifiée et déploiement immédiat.</p>
                        <button className="premium-button ripple" onClick={() => navigate('/organization/register')}>
                            Démarrer le Déploiement <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </section>

            <PublicLegalStrip />
        </div>
    );
};

export default SolutionsEntreprises;


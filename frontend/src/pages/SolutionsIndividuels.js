import React from 'react';
import { Target, Zap, Award, CheckCircle2, ArrowRight, ShieldCheck, Sparkles, Command } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import SEO from '../components/SEO';
import './SolutionPages.css';

/** Alias : même composant que PublicLegalStrip (nom PublicFooter toléré par ESLint). */
const PublicFooter = PublicLegalStrip;

const SolutionsIndividuels = () => {
    const navigate = useNavigate();

    return (
        <div className="solution-page-pro">
            <SEO 
                title="Solutions Individuelles"
                description="Solutions Brainet pour particuliers : parcours d'apprentissage personnalisés avec IA, certifications d'élite et mentor personnel 24/7. Transformez votre expertise en autorité sur le marché mondial."
                url="https://www.lebrainet.com/solutions/individuel"
            />
            <PublicNav />

            {/* 'º ELITE HERO INDIVIDUALS */}
            <header className="solution-hero-hq">
                <div className="hq-bg-mask">
                    <img src="/e.jpg" alt="Individual Success" className="hq-img-bg" />
                    <div className="hq-gradient-mask"></div>
                </div>
                <div className="container-hq">
                    <div className="badge-hq-elite">
                        <Sparkles size={12} />
                        <span>INDIVIDUAL ASCENSION</span>
                    </div>
                    <h1>L'Assise souveraine de votre <span>Carrière</span>.</h1>
                    <p className="hq-lead">Brainet structure des programmes de haute précision pour transformer votre expertise en autorité sur le marché mondial.</p>
                </div>
            </header>

            {/* 🏗️ PERSONAL STRATEGY */}
            <section className="strategy-section-hq">
                <div className="container-hq">
                    <div className="strategy-grid">
                        <div className="strategy-text">
                            <div className="tag-pro">INGéNIERIE PERSONNELLE</div>
                            <h2>30 jours pour changer de <span>Dimension</span>.</h2>
                            <p>Oubliez les formations passives. Brainet utilise une matrice IA pour ajuster chaque seconde de votre apprentissage é  votre courbe cognitive réelle.</p>

                            <div className="v-feature-stack">
                                <div className="v-f-item">
                                    <div className="v-f-icon"><Command size={20} /></div>
                                    <div>
                                        <h4>Parcours Piloté par la Donnée</h4>
                                        <p>Chaque module est recalibré quotidiennement pour éliminer vos lacunes spécifiques.</p>
                                    </div>
                                </div>
                                <div className="v-f-item">
                                    <div className="v-f-icon"><Award size={20} /></div>
                                    <div>
                                        <h4>Certifications d'élite</h4>
                                        <p>Obtenez des validations académiques souveraines, sécurisées par protocole cryptographique.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="strategy-visual">
                            <div className="bento-matrix-mini">
                                <div className="bm-card">
                                    <Zap size={32} className="bm-icon purple" />
                                    <h4>Assistance 24/7</h4>
                                    <p>Un mentor personnel IA disponible en temps réel.</p>
                                </div>
                                <div className="bm-card">
                                    <ShieldCheck size={32} className="bm-icon blue" />
                                    <h4>Souveraineté</h4>
                                    <p>Prenez possesion de vos compétences é  vie.</p>
                                </div>
                                <div className="bm-card large">
                                    <div className="trend-box">
                                        <Target size={48} className="bm-icon orange" />
                                        <div className="trend-stats">
                                            <strong>100%</strong>
                                            <span>Adaptativité IA</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* '  INDIVIDUAL CTA */}
            <section className="vision-cta-hq">
                <div className="container-hq">
                    <div className="cta-box-glass">
                        <h3>Lancez votre Ascension.</h3>
                        <p>Rejoignez les milliers de professionnels qui ne se contentent plus du standard. Devenez une autorité.</p>
                        <button className="premium-button ripple" onClick={() => navigate('/register')}>
                            Commencer l'Expérience <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </section>

            <PublicFooter />
        </div>
    );
};

export default SolutionsIndividuels;


import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    ShoppingBag,
    Star,
    Lock,
    CheckCircle,
    Shield,
    Zap,
    Award,
    TrendingUp,
    ChevronRight,
    Trophy,
    Clock,
    UserCircle,
    Palette,
    Building2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { VerifiedBadge, GoldBadge, GovernmentBadge } from '../components/RealBadges';
import './RewardsPage.css';

const RewardsPage = () => {
    const { user } = useAuth();
    const [rewards, setRewards] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [userStats, setUserStats] = useState({ xp_points: 0, level: 1, activity_history: [] });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('performance');
    const [activeCategory, setActiveCategory] = useState('all');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [rewardsRes, invRes, statsRes] = await Promise.all([
                axios.get('/gamification/rewards'),
                axios.get(`/gamification/inventory/${user.id}`),
                axios.get(`/gamification/stats/${user.id}/student`)
            ]);
            setRewards(rewardsRes.data);
            setInventory(invRes.data);
            setUserStats(statsRes.data);
        } catch (error) {
            console.error('Erreur boutique:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePurchase = async (reward) => {
        if (userStats.xp_points < reward.cost) return;

        try {
            await axios.post('/gamification/rewards/buy', {
                userId: user.id,
                userType: 'student',
                rewardId: reward.id
            });
            loadData();
        } catch (error) {
            alert(error.response?.data?.error || "Erreur lors de l'acquisition.");
        }
    };

    const isOwned = (rewardId) => inventory.some(item => item.reward_id === rewardId);

    const categories = [
        { id: 'all', label: 'Toute la Collection', icon: <ShoppingBag size={18} /> },
        { id: 'badge', label: 'Prestige & Badges', icon: <Trophy size={18} /> },
        { id: 'frame', label: 'Identité Visuelle', icon: <UserCircle size={18} /> },
        { id: 'access', label: 'Accès Privilégiés', icon: <Zap size={18} /> }
    ];

    const filteredRewards = activeCategory === 'all'
        ? rewards
        : rewards.filter(r => r.type === activeCategory);

    // Dynamic Level Progress calculation
    const xpBase = (userStats.level - 1) * 500;
    const progressXP = userStats.xp_points - xpBase;
    const progressPercent = Math.min(100, (progressXP / 500) * 100);

    if (loading) return (
        <div className="fb-dashboard-container">
            <div className="elite-loader-container fadeIn">
                <div className="elite-spinner"></div>
                <p className="loading-text-elite">SYNCHRONISATION DES SUCCÈS...</p>
            </div>
        </div>
    );

    return (
        <div className="rewards-elite-container fadeIn">
            {/* 1. ELITE NAVIGATION TABS */}
            <div className="rewards-nav-tabs">
                <button
                    className={`nav-tab-item ${activeTab === 'performance' ? 'active' : ''}`}
                    onClick={() => setActiveTab('performance')}
                >
                    <Trophy size={20} />
                    <span>Tableau des Succès</span>
                </button>
                <button
                    className={`nav-tab-item ${activeTab === 'shop' ? 'active' : ''}`}
                    onClick={() => setActiveTab('shop')}
                >
                    <ShoppingBag size={20} />
                    <span>Boutique de Prestige</span>
                </button>
                <button
                    className={`nav-tab-item ${activeTab === 'badges' ? 'active' : ''}`}
                    onClick={() => setActiveTab('badges')}
                >
                    <CheckCircle size={20} />
                    <span>Badges Premium</span>
                </button>
            </div>

            {activeTab === 'performance' ? (
                <div className="performance-dashboard">
                    {/* STATS OVERVIEW */}
                    <div className="stats-hero-grid">
                        <div className="stat-main-card level-card">
                            <div className="card-glass-effect"></div>
                            <div className="level-badge-giant">
                                <span className="lvl-text">NIVEAU</span>
                                <span className="lvl-num">{userStats.level}</span>
                            </div>
                            <div className="level-progress-container">
                                <div className="progress-labels">
                                    <span>{userStats.xp_points} XP TOTAL</span>
                                    <span>NIVEAU {userStats.level + 1}</span>
                                </div>
                                <div className="progress-track">
                                    <div className="progress-fill" style={{ width: `${progressPercent}%` }}>
                                        <div className="progress-glow"></div>
                                    </div>
                                </div>
                                <p className="xp-needed-text">Encore {500 - (userStats.xp_points % 500)} XP pour passer au niveau suivant.</p>
                            </div>
                        </div>

                        <div className="stats-mini-row">
                            <div className="stat-mini-card">
                                <div className="mini-icon orange"><TrendingUp size={24} /></div>
                                <div className="mini-info">
                                    <strong>{userStats.streak || 0} Jours</strong>
                                    <span>Série Actuelle</span>
                                </div>
                            </div>
                            <div className="stat-mini-card">
                                <div className="mini-icon blue"><Award size={24} /></div>
                                <div className="mini-info">
                                    <strong>{inventory.length}</strong>
                                    <span>Badges Obtenus</span>
                                </div>
                            </div>
                            <div className="stat-mini-card">
                                <div className="mini-icon purple"><Clock size={24} /></div>
                                <div className="mini-info">
                                    <strong>{userStats.studyTime || "0h"}</strong>
                                    <span>Temps d'Étude</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="dashboard-content-grid">
                        {/* SKILLS RADAR */}
                        <div className="content-card shadow-pro">
                            <div className="card-header-elite">
                                <h3><Palette size={18} /> Profil de Compétences</h3>
                                <div className="private-badge">Analyse Cognitve</div>
                            </div>
                            <div className="skills-grid">
                                {(userStats.skillsRadar && userStats.skillsRadar.length > 0 ? userStats.skillsRadar : [
                                    { name: 'Mémoire', val: 54 },
                                    { name: 'Vitesse', val: 62 },
                                    { name: 'Logique', val: 57 },
                                    { name: 'Focus', val: 58 },
                                    { name: 'Créativité', val: 95 }
                                ]).map((skill, idx) => (
                                    <div key={idx} className="skill-row">
                                        <div className="skill-info">
                                            <span>{skill.name}</span>
                                            <strong>{skill.val}%</strong>
                                        </div>
                                        <div className="skill-bar-container">
                                            <div className="skill-bar-fill" style={{ width: `${skill.val}%` }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ACHIEVEMENT TIMELINE */}
                        <div className="content-card shadow-pro">
                            <div className="card-header-elite">
                                <h3><Award size={18} /> Derniers Succès</h3>
                                <button className="text-link-btn" onClick={() => setActiveTab('shop')}>Voir tout</button>
                            </div>
                            <div className="timeline-list">
                                {/* Dynamic Inventory Items */}
                                {inventory.slice(0, 3).map((item, idx) => (
                                    <div key={idx} className="timeline-item unlocked">
                                        <div className="timeline-icon">
                                            {item.reward?.type === 'badge' ? <Trophy size={16} /> : <Zap size={16} />}
                                        </div>
                                        <div className="timeline-text">
                                            <strong>{item.reward?.name}</strong>
                                            <span>Acquis via la boutique</span>
                                        </div>
                                        <div className="unlock-date">Débloqué</div>
                                    </div>
                                ))}

                                {/* Always show basic achievement */}
                                <div className="timeline-item unlocked">
                                    <div className="timeline-icon"><TrendingUp size={16} /></div>
                                    <div className="timeline-text">
                                        <strong>Pionnier Brainet</strong>
                                        <span>Compte créé avec succès</span>
                                    </div>
                                    <div className="unlock-date">Débloqué</div>
                                </div>

                                {userStats.level > 1 && (
                                    <div className="timeline-item unlocked">
                                        <div className="timeline-icon"><Trophy size={16} /></div>
                                        <div className="timeline-text">
                                            <strong>Premier Pas</strong>
                                            <span>Atteindre le Niveau 2</span>
                                        </div>
                                        <div className="unlock-date">Débloqué</div>
                                    </div>
                                )}

                                {inventory.length === 0 && userStats.level === 1 && (
                                    <div className="timeline-item locked">
                                        <div className="timeline-icon"><Lock size={16} /></div>
                                        <div className="timeline-text">
                                            <strong>Maître de Série</strong>
                                            <span>7 jours d'activité consécutifs</span>
                                        </div>
                                        <div className="unlock-date">En cours</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : activeTab === 'shop' ? (
                <div className="shop-main-layout">
                    {/* 2. COLLECTION FILTER SIDEBAR */}
                    <aside className="shop-sidebar">
                        <div className="filter-card-elite shadow-pro">
                            <div className="filter-header-pro">TRANSFORMEZ VOTRE XP</div>
                            <div className="filter-nav-pro">
                                {categories.map(cat => (
                                    <button
                                        key={cat.id}
                                        className={`filter-item-pro ${activeCategory === cat.id ? 'active' : ''}`}
                                        onClick={() => setActiveCategory(cat.id)}
                                    >
                                        <div className="cat-icon-box">{cat.icon}</div>
                                        <span>{cat.label}</span>
                                        <ChevronRight size={14} className="cat-arrow" />
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="curator-note">
                            <Shield size={20} color="#1e40af" />
                            <h4>Garanti Brainet-Core</h4>
                            <p>Chaque privilège est une certification authentique de vos compétences.</p>
                        </div>
                    </aside>

                    {/* 3. REWARDS GRID GALLERY */}
                    <section className="shop-gallery">
                        <div className="gallery-header-elite">
                            <h3>{categories.find(c => c.id === activeCategory).label}</h3>
                            <span className="gallery-count">{filteredRewards.length} Pièces Disponibles</span>
                        </div>

                        <div className="rewards-elite-grid">
                            {filteredRewards.map(reward => {
                                const owned = isOwned(reward.id);
                                const canAfford = userStats.xp_points >= reward.cost;
                                let tierClass = "badge-tier-bronze";
                                if (reward.cost >= 2000) tierClass = "badge-tier-platinum";
                                else if (reward.cost >= 1000) tierClass = "badge-tier-gold";

                                return (
                                    <div key={reward.id} className={`reward-card-elite shadow-pro ${tierClass} ${owned ? 'owned' : ''} ${!canAfford && !owned ? 'locked' : ''}`}>
                                        <div className="card-top-accent"></div>
                                        <div className="reward-visual-nexus">
                                            <div className="reward-icon-floating">
                                                {reward.type === 'frame' ? <Palette size={32} /> :
                                                    reward.type === 'badge' ? <Award size={32} /> :
                                                        reward.type === 'access' ? <Zap size={32} /> : <Star size={32} />}
                                            </div>
                                            {owned && <div className="owned-ribbon">ACQUIS</div>}
                                        </div>
                                        <div className="reward-body-pro">
                                            <h4>{reward.name}</h4>
                                            <p>{reward.description || "Un privilège exclusif."}</p>
                                            <div className="reward-price-tag">
                                                <Star size={12} fill="currentColor" />
                                                <span>{reward.cost} XP</span>
                                            </div>
                                        </div>
                                        <div className="reward-action-footer">
                                            {owned ? (
                                                <button className="btn-action-pro acquired" disabled>
                                                    <CheckCircle size={16} /> UTILISER
                                                </button>
                                            ) : (
                                                <button
                                                    className={`btn-action-pro ${canAfford ? 'buy' : 'insufficient'}`}
                                                    disabled={!canAfford}
                                                    onClick={() => handlePurchase(reward)}
                                                >
                                                    {canAfford ? (
                                                        <>DÉBLOQUER <ChevronRight size={14} /></>
                                                    ) : (
                                                        <><Lock size={14} /> XP INSUFFISANT</>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>
            ) : activeTab === 'badges' ? (
                <div className="badges-premium-container">
                    {/* PREMIUM BADGES HEADER */}
                    <div className="premium-header-hero">
                        <div className="hero-content">
                            <Shield size={48} className="hero-icon" />
                            <h2>Badges de Certification Brainet</h2>
                            <p>Démarquez-vous avec un badge certifié et accédez à des fonctionnalités exclusives</p>
                        </div>
                    </div>

                    {/* BADGES GRID */}
                    <div className="premium-badges-grid">
                        {/* BADGE BLEU VÉRIFIÉ */}
                        <div className="premium-badge-card verified-badge">
                            <div className="badge-card-glow"></div>
                            <div className="badge-header">
                                <div className="badge-icon-premium blue">
                                    <VerifiedBadge size={60} />
                                </div>
                                <div className="badge-label-new">Premium</div>
                            </div>
                            <h3>Badge Bleu Vérifié</h3>
                            <p className="badge-subtitle">Pour utilisateurs individuels</p>
                            <div className="badge-pricing">
                                <span className="price-amount">$5</span>
                                <span className="price-period">/ mois</span>
                                <div className="price-annual">ou $50 / an</div>
                            </div>
                            <ul className="badge-features">
                                <li><CheckCircle size={14} /> Badge de vérification bleu</li>
                                <li><CheckCircle size={14} /> Priorité dans les recherches</li>
                                <li><CheckCircle size={14} /> Profil mis en avant</li>
                                <li><CheckCircle size={14} /> Support prioritaire</li>
                                <li><CheckCircle size={14} /> Statistiques avancées</li>
                            </ul>
                            <button className="badge-cta-btn blue-btn">
                                Souscrire Maintenant
                            </button>
                        </div>

                        {/* BADGE OR - BUSINESS BASIC */}
                        <div className="premium-badge-card enterprise-badge popular">
                            <div className="popular-ribbon">✨ Plus Populaire</div>
                            <div className="badge-card-glow"></div>
                            <div className="badge-header">
                                <div className="badge-icon-premium gold">
                                    <GoldBadge size={60} />
                                </div>
                                <div className="badge-label-new">Business</div>
                            </div>
                            <h3>Badge Or - Business Basic</h3>
                            <p className="badge-subtitle">Pour petites entreprises</p>
                            <div className="badge-pricing">
                                <span className="price-amount">$150</span>
                                <span className="price-period">/ mois</span>
                                <div className="price-annual">ou $1,500 / an</div>
                            </div>
                            <ul className="badge-features">
                                <li><CheckCircle size={14} /> Badge or certifié</li>
                                <li><CheckCircle size={14} /> Jusqu'à 10 employés</li>
                                <li><CheckCircle size={14} /> Dashboard entreprise</li>
                                <li><CheckCircle size={14} /> Analytics de base</li>
                                <li><CheckCircle size={14} /> Support email prioritaire</li>
                                <li><CheckCircle size={14} /> API basique</li>
                            </ul>
                            <button className="badge-cta-btn gold-btn">
                                Souscrire Maintenant
                            </button>
                        </div>

                        {/* BADGE OR - BUSINESS FULL */}
                        <div className="premium-badge-card enterprise-badge">
                            <div className="badge-card-glow"></div>
                            <div className="badge-header">
                                <div className="badge-icon-premium gold">
                                    <GoldBadge size={60} />
                                </div>
                                <div className="badge-label-new">Business Pro</div>
                            </div>
                            <h3>Badge Or - Full Access</h3>
                            <p className="badge-subtitle">Solution complète entreprise</p>
                            <div className="badge-pricing">
                                <span className="price-amount">$1,000</span>
                                <span className="price-period">/ mois</span>
                                <div className="price-annual">ou $10,000 / an</div>
                            </div>
                            <ul className="badge-features">
                                <li><CheckCircle size={14} /> Badge or premium</li>
                                <li><CheckCircle size={14} /> Employés illimités</li>
                                <li><CheckCircle size={14} /> Toutes fonctionnalités</li>
                                <li><CheckCircle size={14} /> Analytics avancés & BI</li>
                                <li><CheckCircle size={14} /> Support 24/7 dédié</li>
                                <li><CheckCircle size={14} /> API complète + webhooks</li>
                                <li><CheckCircle size={14} /> White-label disponible</li>
                                <li><CheckCircle size={14} /> Account manager</li>
                            </ul>
                            <button className="badge-cta-btn gold-btn">
                                Souscrire Maintenant
                            </button>
                        </div>

                        {/* BADGE GRIS GOUVERNEMENTAL */}
                        <div className="premium-badge-card government-badge">
                            <div className="badge-card-glow"></div>
                            <div className="badge-header">
                                <div className="badge-icon-premium gray">
                                    <GovernmentBadge size={60} />
                                </div>
                                <div className="badge-label-new">Gouvernement</div>
                            </div>
                            <h3>Badge Gris Officiel</h3>
                            <p className="badge-subtitle">Entités publiques & gouvernementales</p>
                            <div className="badge-pricing">
                                <span className="price-amount">$1,000</span>
                                <span className="price-period">/ mois</span>
                                <div className="price-annual">ou $10,000 / an</div>
                            </div>
                            <ul className="badge-features">
                                <li><CheckCircle size={14} /> Badge gouvernemental</li>
                                <li><CheckCircle size={14} /> Contrat personnalisé</li>
                                <li><CheckCircle size={14} /> Conformité RGPD/ISO</li>
                                <li><CheckCircle size={14} /> Hébergement sécurisé</li>
                                <li><CheckCircle size={14} /> Support 24/7 dédié</li>
                                <li><CheckCircle size={14} /> Formation incluse</li>
                                <li><CheckCircle size={14} /> SLA 99.9%</li>
                                <li><CheckCircle size={14} /> Audit sécurité régulier</li>
                            </ul>
                            <button className="badge-cta-btn gray-btn">
                                Nous Contacter
                            </button>
                        </div>
                    </div>

                    {/* FOOTER NOTE */}
                    <div className="premium-footer-note">
                        <div className="footer-note-card">
                            <div className="note-icon">
                                <Zap size={24} />
                            </div>
                            <div className="note-content">
                                <h4>💡 À savoir sur les Badges Premium</h4>
                                <ul>
                                    <li>✓ Tous les badges sont renouvelables automatiquement</li>
                                    <li>✓ Annulation possible à tout moment sans frais</li>
                                    <li>✓ Aucun remboursement après activation</li>
                                    <li>✓ Paiement sécurisé par PayDunya</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </div >
    );
};

export default RewardsPage;


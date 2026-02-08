import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, Building2, ShieldCheck, Check, Sparkles } from 'lucide-react';
import axios from 'axios';
import './BadgeShop.css';

const BadgeShop = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);

    const plans = [
        {
            id: 'verified',
            name: 'Badge Bleu Vérifié',
            subtitle: 'Premium Individuel',
            icon: CheckCircle,
            color: '#2563eb',
            price: 5,
            period: 'mois',
            badgeType: 'verified',
            features: [
                'Badge de vérification bleu',
                'Priorité dans les recherches',
                'Profil mis en avant',
                'Support prioritaire',
                'Statistiques avancées'
            ],
            userType: 'student',
            popular: false
        },
        {
            id: 'enterprise_basic',
            name: 'Badge Or - Business Basic',
            subtitle: 'Pour petites entreprises',
            icon: Building2,
            color: '#f59e0b',
            price: 150,
            period: 'mois',
            annualPrice: 2000,
            badgeType: 'enterprise',
            features: [
                'Badge or certifié',
                'Jusqu\'à 10 employés',
                'Tableau de bord entreprise',
                'Analytics de base',
                'Support email prioritaire',
                'Intégration API basique'
            ],
            userType: 'organization',
            popular: true
        },
        {
            id: 'enterprise_full',
            name: 'Badge Or - Business Full Access',
            subtitle: 'Solution complète entreprise',
            icon: Building2,
            color: '#f59e0b',
            price: 1000,
            period: 'mois',
            annualPrice: 10000,
            badgeType: 'enterprise',
            features: [
                'Badge or certifié premium',
                'Employés illimités',
                'Toutes les fonctionnalités',
                'Analytics avancés & BI',
                'Support 24/7 dédié',
                'API complète + webhooks',
                'White-label disponible',
                'Account manager dédié'
            ],
            userType: 'organization',
            popular: false
        },
        {
            id: 'government',
            name: 'Badge Gris Gouvernemental',
            subtitle: 'Entités publiques & gouvernementales',
            icon: ShieldCheck,
            color: '#6b7280',
            price: 1000,
            period: 'mois',
            badgeType: 'government',
            features: [
                'Badge gouvernemental certifié',
                'Contrat sur-mesure',
                'Conformité RGPD/ISO',
                'Hébergement sécurisé',
                'Support dédié 24/7',
                'Formation incluse',
                'SLA garanti 99.9%',
                'Audit de sécurité régulier'
            ],
            userType: 'organization',
            popular: false,
            requiresContact: true
        }
    ];

    const handlePurchase = async (plan) => {
        if (plan.requiresContact) {
            // Redirect to contact form for government badges
            window.location.href = '/contact?subject=government-badge';
            return;
        }

        setLoading(true);
        setSelectedPlan(plan.id);

        try {
            // TODO: Integrate with actual payment provider (Stripe, PayPal, etc.)
            // For now, simulate payment

            const response = await axios.post('/badges/award', {
                userId: user.id,
                userType: plan.userType,
                badgeType: plan.badgeType,
                paymentMethod: 'stripe', // Will be actual payment provider
                expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
            });

            if (response.data) {
                alert(`✅ Badge "${plan.name}" activé avec succès !`);
                window.location.reload();
            }
        } catch (error) {
            console.error('Purchase error:', error);
            alert('❌ Erreur lors de l\'achat. Veuillez réessayer.');
        } finally {
            setLoading(false);
            setSelectedPlan(null);
        }
    };

    return (
        <div className="badge-shop">
            <div className="shop-header">
                <div className="header-content">
                    <Sparkles className="header-icon" size={48} />
                    <h1>Boutique des Badges Brainet</h1>
                    <p>Démarquez-vous avec un badge certifié et accédez à des fonctionnalités premium</p>
                </div>
            </div>

            <div className="plans-grid">
                {plans.map((plan) => {
                    const Icon = plan.icon;
                    return (
                        <div
                            key={plan.id}
                            className={`plan-card ${plan.popular ? 'popular' : ''}`}
                            style={{ '--plan-color': plan.color }}
                        >
                            {plan.popular && (
                                <div className="popular-badge">
                                    <Sparkles size={14} />
                                    <span>Plus Populaire</span>
                                </div>
                            )}

                            <div className="plan-header">
                                <div className="plan-icon" style={{ background: `${plan.color}22`, color: plan.color }}>
                                    <Icon size={32} />
                                </div>
                                <h3>{plan.name}</h3>
                                <p className="plan-subtitle">{plan.subtitle}</p>
                            </div>

                            <div className="plan-pricing">
                                <div className="price-main">
                                    <span className="currency">$</span>
                                    <span className="amount">{plan.price}</span>
                                    <span className="period">/ {plan.period}</span>
                                </div>
                                {plan.annualPrice && (
                                    <div className="price-annual">
                                        ou ${plan.annualPrice} / an
                                    </div>
                                )}
                            </div>

                            <ul className="plan-features">
                                {plan.features.map((feature, idx) => (
                                    <li key={idx}>
                                        <Check size={18} style={{ color: plan.color }} />
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>

                            <button
                                className="plan-cta"
                                style={{
                                    background: plan.color,
                                    opacity: loading && selectedPlan === plan.id ? 0.7 : 1
                                }}
                                onClick={() => handlePurchase(plan)}
                                disabled={loading}
                            >
                                {loading && selectedPlan === plan.id ? (
                                    <span>Traitement...</span>
                                ) : plan.requiresContact ? (
                                    <span>Nous Contacter</span>
                                ) : (
                                    <span>Souscrire Maintenant</span>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="shop-footer">
                <div className="footer-note">
                    <h4>💡 À savoir</h4>
                    <ul>
                        <li>Tous les badges sont renouvelables automatiquement</li>
                        <li>Annulation possible à tout moment sans frais</li>
                        <li>Garantie satisfait ou remboursé 14 jours</li>
                        <li>Paiement sécurisé par Stripe</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default BadgeShop;

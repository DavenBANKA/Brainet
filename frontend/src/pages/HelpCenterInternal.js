
import React, { useState, useMemo } from 'react';
import {
    Search,
    MessageCircle,
    BookOpen,
    Zap,
    ShieldCheck,
    FileText,
    LifeBuoy,
    ChevronRight,
    PlayCircle,
    Smartphone,
    Mail,
    X
} from 'lucide-react';
import './HelpCenterInternal.css';

const HelpCenterInternal = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const [showAll, setShowAll] = useState(false);

    const categories = [
        { id: 'all', label: 'Toutes les aides', icon: LifeBuoy },
        { id: 'account', label: 'Mon Compte', icon: ShieldCheck },
        { id: 'courses', label: 'Formations & IA', icon: BookOpen },
        { id: 'social', label: 'Réseau Social', icon: Zap },
        { id: 'billing', label: 'Plan Premium', icon: FileText },
    ];

    const faqs = [
        // CATEGORY: COURSES
        {
            category: 'courses',
            question: "Comment fonctionne l'IA Brainet dans mes cours ?",
            answer: "L'IA analyse vos réponses aux quiz et feedbacks quotidiens pour restructurer votre programme du lendemain, assurant une courbe d'apprentissage optimale."
        },
        {
            category: 'courses',
            question: "Est-ce que je peux prolonger un parcours de 30 jours ?",
            answer: "Oui, si vous n'avez pas terminé tous les modules, vous pouvez demander une extension de 7 jours via les paramètres du cours."
        },
        {
            category: 'courses',
            question: "Comment sont générés les exercices pratiques ?",
            answer: "Nos algorithmes génèrent des exercices basés sur des cas réels d'entreprise, adaptés dynamiquement à votre niveau actuel maé®trise."
        },
        {
            category: 'courses',
            question: "Puis-je suivre plusieurs formations simultanément ?",
            answer: "Brainet permet de suivre jusqu'à 3 formations en parallèle pour les membres Premium, afin de garantir une concentration maximale."
        },

        // CATEGORY: SOCIAL
        {
            category: 'social',
            question: "Comment rejoindre un Cercle d'Expertise ?",
            answer: "Allez dans l'onglet 'Communautés' et recherchez le sujet qui vous passionne. Certains cercles sont publics, d'autres nécessitent une invitation."
        },
        {
            category: 'social',
            question: "Puis-je créer mon propre groupe privé ?",
            answer: "Absolument. En tant que membre Premium, vous pouvez initier votre propre cercle et inviter d'autres experts à collaborer."
        },
        {
            category: 'social',
            question: "Comment fonctionne le système de badges sociaux ?",
            answer: "Plus vous contribuez aux discussions et aidez les autres membres, plus vous gagnez de karma, débloquant des badges d'autorité dans votre domaine."
        },

        // CATEGORY: BILLING
        {
            category: 'billing',
            question: "Que contient le Plan Premium ?",
            answer: "Le plan Premium débloque l'IA Brainet illimitée, l'accès aux Groupes Privés, et les certifications certifiées Ceritox é  la fin de chaque parcours."
        },
        {
            category: 'billing',
            question: "Comment obtenir une facture pour mon entreprise ?",
            answer: "Toutes vos factures sont disponibles dans 'Configuration' > 'Facturation'. Vous pouvez y ajouter vos informations de TVA."
        },
        {
            category: 'billing',
            question: "Quelles sont les méthodes de paiement acceptées ?",
            answer: "Nous acceptons les cartes bancaires (Visa, Mastercard, Amex), PayPal et les virements bancaires pour les comptes Entreprise."
        },

        // CATEGORY: ACCOUNT
        {
            category: 'account',
            question: "Puis-je modifier mon avatar après l'inscription ?",
            answer: "Oui, rendez-vous dans 'Configuration' puis 'Profil' pour mettre à jour votre photo et vos informations personnelles."
        },
        {
            category: 'account',
            question: "Comment activer l'authentification à deux facteurs (2FA) ?",
            answer: "Sécurisez votre compte dans 'Configuration' > 'Sécurité'. Nous recommandons l'usage d'une application comme Google Authenticator."
        },
        {
            category: 'account',
            question: "Comment supprimer mon compte et mes données ?",
            answer: "Vous pouvez demander la clôture de votre compte via l'onglet Sécurité. Conformément au RGPD, toutes vos données seront anonymisées."
        }
    ];

    // Dynamic filtering logic
    const filteredFaqs = useMemo(() => {
        let result = faqs;

        // Filter by category
        if (activeCategory !== 'all') {
            result = result.filter(f => f.category === activeCategory);
        }

        // Filter by search query
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            result = result.filter(f =>
                f.question.toLowerCase().includes(query) ||
                f.answer.toLowerCase().includes(query)
            );
        }

        return result;
    }, [activeCategory, searchQuery]);

    // Slice for "featured" view vs "show all"
    const displayedFaqs = showAll ? filteredFaqs : filteredFaqs.slice(0, 4);

    return (
        <div className="help-internal-page fadeIn">
            <header className="help-hero-elite">
                <div className="help-hero-content">
                    <div className="help-badge">
                        <LifeBuoy size={14} />
                        <span>Support Ceritox Elite</span>
                    </div>
                    <h1>Bienvenue au <span>Centre d'Aide</span></h1>
                    <p>Comment pouvons-nous vous accompagner dans votre ascension aujourd'hui ?</p>

                    <div className="help-search-box-pro">
                        <Search size={22} color="var(--accent-primary)" />
                        <input
                            type="text"
                            placeholder="Rechercher une solution, un guide ou un tutoriel..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                                <X size={18} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <div className="help-content-container">
                {/* Categories Grid */}
                <div className="help-categories-grid">
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            className={`category-card-pro ${activeCategory === cat.id ? 'active' : ''}`}
                            onClick={() => {
                                setActiveCategory(cat.id);
                                setShowAll(false); // Reset showAll when changing category
                            }}
                        >
                            <div className="cat-icon">
                                <cat.icon size={24} />
                            </div>
                            <span>{cat.label}</span>
                        </button>
                    ))}
                </div>

                <div className="help-main-layout">
                    {/* FAQ List */}
                    <div className="help-faq-section">
                        <div className="section-header-pro">
                            <h3>
                                {searchQuery ? `Résultats pour "${searchQuery}"` : "Questions fréquentes"}
                                <span className="results-count">({filteredFaqs.length})</span>
                            </h3>
                            {!showAll && filteredFaqs.length > 4 && (
                                <button className="view-all-btn" onClick={() => setShowAll(true)}>
                                    Voir tout <ChevronRight size={14} />
                                </button>
                            )}
                            {showAll && (
                                <button className="view-all-btn" onClick={() => setShowAll(false)}>
                                    Réduire
                                </button>
                            )}
                        </div>

                        <div className="faq-matrix">
                            {displayedFaqs.length === 0 ? (
                                <div className="help-empty-state">
                                    <Search size={48} className="empty-icon" />
                                    <h4>Aucun résultat trouvé</h4>
                                    <p>Essayez avec d'autres mots-clés ou changez de catégorie.</p>
                                    <button className="btn-reset-help" onClick={() => {
                                        setSearchQuery('');
                                        setActiveCategory('all');
                                    }}>Réinitialiser</button>
                                </div>
                            ) : (
                                displayedFaqs.map((faq, i) => (
                                    <div key={i} className="faq-item-elite">
                                        <div className="faq-question">
                                            <div className="question-dot"></div>
                                            <h4>{faq.question}</h4>
                                        </div>
                                        <p className="faq-answer">{faq.answer}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Contact & Resources Sidebar */}
                    <aside className="help-sidebar-resources">
                        <div className="resource-card-pro gradient-bg">
                            <h4>Guide Rapide IA</h4>
                            <p>Maé®trisez les commandes de l'IA Brainet en 5 minutes.</p>
                            <button className="btn-resource"><PlayCircle size={18} /> Voir la vidéo</button>
                        </div>

                        <div className="contact-card-lite">
                            <h4>Besoin d'un Mentor ?</h4>
                            <div className="contact-options">
                                <div className="contact-option-item">
                                    <Mail size={18} />
                                    <div className="co-text">
                                        <strong>Par Email</strong>
                                        <span>support@brainet.ai</span>
                                    </div>
                                </div>
                                <div className="contact-option-item">
                                    <MessageCircle size={18} />
                                    <div className="co-text">
                                        <strong>Live Chat</strong>
                                        <span>Disponible 24/7 (IA)</span>
                                    </div>
                                </div>
                                <div className="contact-option-item">
                                    <Smartphone size={18} />
                                    <div className="co-text">
                                        <strong>Téléphone</strong>
                                        <span>+33 1 88 00 22 (Elite)</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default HelpCenterInternal;

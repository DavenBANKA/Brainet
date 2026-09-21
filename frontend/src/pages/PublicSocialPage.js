import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
import SEO from '../components/SEO';
import axios from 'axios';
import { getAvatarUrl } from '../utils/imageUtils';
import { 
    LogIn, 
    UserPlus, 
    Eye, 
    MessageCircle, 
    Heart,
    Share2,
    Info,
    User,
    Sparkles,
    Trophy,
    Users,
    TrendingUp,
    Plus,
    Menu,
    ChevronDown
} from 'lucide-react';
import './PublicSocialPage.css';

const PublicSocialPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const postId = searchParams.get('post');
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [popularUsers, setPopularUsers] = useState([]);
    const [showMobileJoinMenu, setShowMobileJoinMenu] = useState(false);
    const [showMobileMembersMenu, setShowMobileMembersMenu] = useState(false);

    // Charger les utilisateurs populaires
    useEffect(() => {
        const loadPopularUsers = async () => {
            try {
                const response = await axios.get('/gamification/leaderboard?limit=6');
                setPopularUsers(response.data);
            } catch (error) {
                console.error('Error loading popular users:', error);
            }
        };
        loadPopularUsers();
    }, []);

    const handleActionClick = (_action) => {
        if (user) {
            // Si l'utilisateur est connecté, rediriger vers le dashboard
            if (postId) {
                navigate(`/dashboard/social?post=${postId}`);
            } else {
                navigate('/dashboard/social');
            }
        } else {
            // Si pas connecté, montrer le prompt de connexion
            setShowLoginPrompt(true);
        }
    };

    const handleLogin = () => {
        navigate('/login');
    };

    const handleRegister = () => {
        navigate('/register');
    };

    const getInitials = (name) => {
        if (!name) return 'U';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    };

    const feedSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Fil Social Public | Brainet",
        "description": "Découvrez les dernières publications de la communauté Brainet. Réseau social, IA et excellence en Afrique.",
        "url": "https://www.lebrainet.com/social",
        "publisher": {
            "@type": "Organization",
            "name": "Brainet",
            "logo": "https://www.lebrainet.com/logo.png"
        }
    };

    return (
        <div className="public-social-page">
            <SEO 
                title="Fil Social Public"
                description="Explorez le fil d'actualité de Brainet, le réseau social professionnel africain. Découvrez des contenus sur les connexions, l'IA et les communautés."
                url="https://www.lebrainet.com/social"
                schema={feedSchema}
            />
            {/* Header public */}
            <div className="public-header">
                <div className="header-logo">
                    <img src="/blo.png" alt="Brainet" className="logo-image" />
                    <span className="logo-text">Brainet</span>
                </div>
                
                {/* MENU MOBILE */}
                <div className="mobile-menu-buttons">
                    <button 
                        className="mobile-icon-btn"
                        onClick={() => {
                            setShowMobileJoinMenu(!showMobileJoinMenu);
                            setShowMobileMembersMenu(false);
                        }}
                        title="Rejoindre Brainet"
                    >
                        <UserPlus size={20} />
                    </button>
                    
                    <button 
                        className="mobile-icon-btn"
                        onClick={() => {
                            setShowMobileMembersMenu(!showMobileMembersMenu);
                            setShowMobileJoinMenu(false);
                        }}
                        title="Membres populaires"
                    >
                        <Users size={20} />
                    </button>
                </div>
            </div>
            
            {/* DROPDOWN MENUS MOBILES */}
            {showMobileJoinMenu && (
                <div className="mobile-dropdown-overlay" onClick={() => setShowMobileJoinMenu(false)}>
                    <div className="mobile-dropdown-content join-menu" onClick={e => e.stopPropagation()}>
                        <div className="mobile-welcome-card">
                            <div className="welcome-header">
                                <Sparkles size={24} color="#0c3366" />
                                <h2>Rejoignez Brainet</h2>
                            </div>
                            <p className="welcome-description">
                                Découvrez une communauté de professionnels passionnés et accélérez votre réseau.
                            </p>
                            <div className="welcome-features">
                                <div className="feature-item">
                                    <Heart size={16} />
                                    <span>Interagir avec la communauté</span>
                                </div>
                                <div className="feature-item">
                                    <MessageCircle size={16} />
                                    <span>Participer aux discussions</span>
                                </div>
                                <div className="feature-item">
                                    <Trophy size={16} />
                                    <span>Gagner des badges et XP</span>
                                </div>
                                <div className="feature-item">
                                    <TrendingUp size={16} />
                                    <span>Suivre votre progression</span>
                                </div>
                            </div>
                            <div className="welcome-actions">
                                <button className="btn-primary-sidebar" onClick={handleRegister}>
                                    <UserPlus size={18} />
                                    Créer un compte
                                </button>
                                <button className="btn-secondary-sidebar" onClick={handleLogin}>
                                    <LogIn size={18} />
                                    Se connecter
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {showMobileMembersMenu && (
                <div className="mobile-dropdown-overlay" onClick={() => setShowMobileMembersMenu(false)}>
                    <div className="mobile-dropdown-content members-menu" onClick={e => e.stopPropagation()}>
                        <div className="mobile-suggestions-card">
                            <div className="suggestions-header">
                                <Users size={20} />
                                <h3>Membres populaires</h3>
                            </div>
                            <div className="suggestions-list">
                                {popularUsers.slice(0, 5).map((user, index) => (
                                    <div key={user.student_id} className="suggestion-item">
                                        <div className="suggestion-rank">#{index + 1}</div>
                                        <div className="suggestion-avatar">
                                            {user.student?.avatar_url ? (
                                                <img 
                                                    src={getAvatarUrl(user.student.avatar_url)} 
                                                    alt="avatar" 
                                                />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    {getInitials(user.student?.firstName || user.student?.first_name || 'U')}
                                                </div>
                                            )}
                                        </div>
                                        <div className="suggestion-info">
                                            <div className="suggestion-name">
                                                {user.student?.firstName || user.student?.first_name} {user.student?.lastName || user.student?.last_name}
                                            </div>
                                            <div className="suggestion-stats">
                                                Niveau {user.level} • {user.xp_points} XP
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button className="btn-view-all" onClick={handleRegister}>
                                Voir tous les membres
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="public-main-container">
                {/* SIDEBAR GAUCHE FIXE */}
                <div className="public-sidebar">
                    {/* Carte de connexion */}
                    <div className="public-welcome-card">
                        <div className="welcome-header">
                            <Sparkles size={24} color="#0c3366" />
                            <h2>Rejoignez Brainet</h2>
                        </div>
                        <p className="welcome-description">
                            Découvrez une communauté de professionnels passionnés et accélérez votre réseau.
                        </p>
                        <div className="welcome-features">
                            <div className="feature-item">
                                <Heart size={16} />
                                <span>Interagir avec la communauté</span>
                            </div>
                            <div className="feature-item">
                                <MessageCircle size={16} />
                                <span>Participer aux discussions</span>
                            </div>
                            <div className="feature-item">
                                <Trophy size={16} />
                                <span>Gagner des badges et XP</span>
                            </div>
                            <div className="feature-item">
                                <TrendingUp size={16} />
                                <span>Suivre votre progression</span>
                            </div>
                        </div>
                        <div className="welcome-actions">
                            <button className="btn-primary-sidebar" onClick={handleRegister}>
                                <UserPlus size={18} />
                                Créer un compte
                            </button>
                            <button className="btn-secondary-sidebar" onClick={handleLogin}>
                                <LogIn size={18} />
                                Se connecter
                            </button>
                        </div>
                    </div>

                    {/* Carte des suggestions */}
                    <div className="public-suggestions-card">
                        <div className="suggestions-header">
                            <Users size={20} />
                            <h3>Membres populaires</h3>
                        </div>
                        <div className="suggestions-list">
                            {popularUsers.slice(0, 5).map((user, index) => (
                                <div key={user.student_id} className="suggestion-item">
                                    <div className="suggestion-rank">#{index + 1}</div>
                                    <div className="suggestion-avatar">
                                            {user.student?.avatar_url ? (
                                                <img 
                                                    src={getAvatarUrl(user.student.avatar_url)} 
                                                    alt="avatar" 
                                                />
                                            ) : (
                                            <div className="avatar-placeholder">
                                                {getInitials(user.student?.firstName || user.student?.first_name || 'U')}
                                            </div>
                                        )}
                                    </div>
                                    <div className="suggestion-info">
                                        <div className="suggestion-name">
                                            {user.student?.firstName || user.student?.first_name} {user.student?.lastName || user.student?.last_name}
                                        </div>
                                        <div className="suggestion-stats">
                                            Niveau {user.level} • {user.xp_points} XP
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button className="btn-view-all" onClick={handleRegister}>
                            Voir tous les membres
                        </button>
                    </div>
                </div>

                {/* CONTENU PRINCIPAL - POSTS */}
                <div className="public-content">
                    <SocialFeed
                        user={user}
                        filterMode="global"
                        isPublicView={!user}
                        onActionClick={handleActionClick}
                        targetPostId={postId}
                        smartFeedEnabled={!!user}
                    />
                </div>
            </div>

            {/* Login Prompt Modal */}
            {showLoginPrompt && !user && (
                <div className="login-prompt-overlay" onClick={() => setShowLoginPrompt(false)}>
                    <div className="login-prompt-modal" onClick={e => e.stopPropagation()}>
                        <div className="login-prompt-header">
                            <h3>Rejoignez Brainet</h3>
                            <p>Connectez-vous pour interagir avec la communauté</p>
                        </div>
                        <div className="login-prompt-features">
                            <div className="feature-item">
                                <Heart size={20} />
                                <span>Liker les posts</span>
                            </div>
                            <div className="feature-item">
                                <MessageCircle size={20} />
                                <span>Commenter et discuter</span>
                            </div>
                            <div className="feature-item">
                                <Share2 size={20} />
                                <span>Partager du contenu</span>
                            </div>
                            <div className="feature-item">
                                <Eye size={20} />
                                <span>Suivre vos créateurs préférés</span>
                            </div>
                        </div>
                        <div className="login-prompt-actions">
                            <button className="btn-primary-full" onClick={handleLogin}>
                                Se connecter
                            </button>
                            <button className="btn-secondary-full" onClick={handleRegister}>
                                Créer un compte
                            </button>
                        </div>
                        <button className="close-prompt" onClick={() => setShowLoginPrompt(false)}>
                            Continuer en visiteur
                        </button>
                    </div>
                </div>
            )}

            {/* FOOTER SIMPLE */}
            <div className="simple-footer">
                <button 
                    className="footer-link"
                    onClick={() => window.open('https://about-brainet.vercel.app', '_blank')}
                >
                    À propos
                </button>
                <span className="footer-separator">•</span>
                <button 
                    className="footer-link"
                    onClick={() => navigate('/terms')}
                >
                    Conditions d'utilisation
                </button>
            </div>
        </div>
    );
};

export default PublicSocialPage;
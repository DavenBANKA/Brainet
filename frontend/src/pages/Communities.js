import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Globe,
    Users,
    Plus,
    Search,
    ArrowRight,
    Award,
    TrendingUp,
    Shield,
    MessageSquare,
    Zap,
    X,
    Eye,
    PlusCircle,
    ChevronRight,
    Sparkles
} from 'lucide-react';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { useAuth } from '../context/AuthContext';
import './Communities.css';

const Communities = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [communities, setCommunities] = useState([]);
    const [myGroups, setMyGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSearching, setIsSearching] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('all'); // all, trending, joined
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [allRes, myRes] = await Promise.all([
                axios.get('/students/groups/public'),
                axios.get(`/students/${user.id}/groups`)
            ]);
            setCommunities(allRes.data);
            setMyGroups(myRes.data);
        } catch (error) {
            console.error('Erreur data communities:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async (id) => {
        try {
            await axios.post(`/students/${user.id}/groups/${id}/join`, { accessCode: null });
            fetchData();
            // Optional: add a real notification system here later
        } catch (error) {
            alert(error.response?.data?.error || "Erreur lors de l'adhésion.");
        }
    };

    const handleCreateCommunity = async () => {
        if (!newCommunity.name.trim()) return;
        try {
            await axios.post(`/students/${user.id}/communities`, newCommunity);
            setNewCommunity({ name: '', description: '' });
            setShowCreateModal(false);
            fetchData();
        } catch (error) {
            console.error('Erreur creation:', error);
            alert("Erreur lors de la création de la communauté.");
        }
    };

    const isMember = (id) => myGroups.some(g => String(g.group?.id) === String(id));

    const handleSearchChange = (e) => {
        const val = e.target.value;
        setSearchTerm(val);

        if (val) {
            setIsSearching(true);
            // Artificial delay for "dynamic pro" feel
            const timer = setTimeout(() => {
                setIsSearching(false);
                // Log interest in search term
                if (val.length > 3) {
                    axios.post('/courses/log-interest', { userId: user.id, subject: val })
                        .catch(() => { });
                }
            }, 500);
            return () => clearTimeout(timer);
        } else {
            setIsSearching(false);
        }
    };

    const filteredCommunities = communities.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.description?.toLowerCase() || '').includes(searchTerm.toLowerCase());

        // Si recherche active, montrer tous les résultats correspondants
        if (searchTerm) {
            if (filter === 'joined') return matchesSearch && isMember(c.id);
            return matchesSearch;
        }

        // Sans recherche, montrer uniquement les populaires (sauf pour "Mes Cercles")
        if (filter === 'joined') return isMember(c.id);
        if (filter === 'trending') return c.member_count > 5;
        
        // Par défaut (filter === 'all'), montrer uniquement les populaires
        return c.member_count > 5;
    });

    if (loading) return (
        <div className="my-courses">
            <div className="elite-loader-container fadeIn" style={{ padding: '8rem 0' }}>
                <div className="elite-spinner"></div>
                <p className="loading-text-elite">SYNCHRONISATION DES RÉSEAUX...</p>
            </div>
        </div>
    );

    return (
        <div className="communities-page-container">
            {/* ELITE PAGE HEADER */}
            <header className="page-header-elite">
                <div className="header-text-block">
                    <h1 className="academy-title">Cercles de Recherche</h1>
                    <p className="academy-subtitle">Écosystème Social & Intelligence Collective</p>
                </div>

                <button className="create-comm-btn-hq" onClick={() => setShowCreateModal(true)}>
                    <PlusCircle size={20} />
                    <span>Lancer un cercle</span>
                </button>
            </header>

            {/* ACTION BAR: SEARCH & FILTERS */}
            <div className="communities-action-bar">
                <div className={`elite-search-wrapper ${isSearching ? 'is-searching' : ''}`}>
                    {isSearching ? (
                        <div className="search-spinner-mini"></div>
                    ) : (
                        <Search size={22} className="search-icon-hero" />
                    )}
                    <input
                        type="text"
                        placeholder="Rechercher parmi toutes les communautés..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                    {searchTerm && (
                        <button className="clear-search-btn" onClick={() => setSearchTerm('')} title="Effacer">
                            <X size={18} />
                        </button>
                    )}
                </div>
                {!searchTerm && filter === 'all' && (
                    <div className="search-hint-text">
                        <Search size={14} />
                        <span>Utilisez la recherche pour découvrir toutes les communautés</span>
                    </div>
                )}
            </div>

            {/* MOBILE FILTER NAV - Only visible on small screens */}
            <div className="mobile-filter-nav">
                <button className={`mobile-filter-item ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                    EXPLORER
                </button>
                <button className={`mobile-filter-item ${filter === 'trending' ? 'active' : ''}`} onClick={() => setFilter('trending')}>
                    TRENDING
                </button>
                <button className={`mobile-filter-item ${filter === 'joined' ? 'active' : ''}`} onClick={() => setFilter('joined')}>
                    MES CERCLES
                </button>
            </div>

            <div className="communities-main-layout">
                {/* EXPLORER SIDEBAR */}
                <aside className="communities-filter-sidebar">
                    <div className="filter-group-pro">
                        <h4>Navigation</h4>
                        <nav className="filter-nav-pro">
                            <div className={`filter-item-pro ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                                <Globe size={20} />
                                <span>Explorer tout</span>
                            </div>
                            <div className={`filter-item-pro ${filter === 'trending' ? 'active' : ''}`} onClick={() => setFilter('trending')}>
                                <TrendingUp size={20} />
                                <span>Trending</span>
                            </div>
                            <div className={`filter-item-pro ${filter === 'joined' ? 'active' : ''}`} onClick={() => setFilter('joined')}>
                                <Users size={20} />
                                <span>Mes Cercles</span>
                            </div>
                        </nav>
                    </div>

                    <div className="sidebar-insight-card">
                        <div className="insight-item">
                            <span>Membres actifs</span>
                            <strong>{communities.reduce((acc, curr) => acc + (curr.member_count || 0), 0)}+</strong>
                        </div>
                        <div className="insight-item">
                            <span>Sujets de recherche</span>
                            <strong>{communities.length}</strong>
                        </div>
                        <div className="insight-item" style={{ marginBottom: 0 }}>
                            <span>Partage de savoir</span>
                            <strong>Actif</strong>
                        </div>
                    </div>
                </aside>

                {/* MAIN CONTENT GRID */}
                <section className="communities-grid-section">
                    <div className="section-header-elite">
                        <h2 className="section-title-elite">
                            {searchTerm ? 'Résultats de recherche' :
                                filter === 'trending' ? 'À la une cette semaine' : 
                                filter === 'joined' ? 'Mes abonnements' : 
                                'Communautés populaires'}
                        </h2>
                        <span className="count-badge-elite">{filteredCommunities.length} {searchTerm ? 'résultat(s)' : 'communauté(s)'}</span>
                    </div>

                    <div className="communities-list-container">
                        {filteredCommunities.length > 0 ? (
                            filteredCommunities.map(c => (
<<<<<<< HEAD
                                <div key={c.id} className="comm-card-elite shadow-pro">
                                    <span className="comm-type-badge">{c.member_count > 10 ? 'Populaire' : 'Nouveau'}</span>

                                    <div className="comm-icon-ring ripple-elite">
                                        {c.avatar_url ? (
                                            <img src={resolveMediaUrl(c.avatar_url)} alt={c.name} className="comm-avatar-mini" />
                                        ) : (
                                            <Users size={28} />
                                        )}
                                    </div>

                                    <div className="comm-info-stack">
                                        <h3>{c.name}</h3>
                                        <div className="comm-member-count">
                                            <Sparkles size={14} className="sparkle-gold" />
                                            <span>{c.member_count || 0} membres actifs</span>
=======
                                <div key={c.id} className="comm-list-item">
                                    <div className="comm-list-left">
                                        <div className="comm-avatar-circle">
                                            {c.avatar_url ? (
                                                <img src={`http://localhost:5000${c.avatar_url}`} alt={c.name} />
                                            ) : (
                                                <Users size={24} />
                                            )}
                                        </div>
                                        
                                        <div className="comm-list-info">
                                            <h3 className="comm-list-title">{c.name}</h3>
                                            <p className="comm-list-desc">{c.description || "Un espace dédié à la recherche et au partage de connaissances."}</p>
                                            <div className="comm-list-meta">
                                                <span className="meta-item">
                                                    <Users size={14} />
                                                    {c.member_count || 0} membres
                                                </span>
                                                <span className="meta-divider">•</span>
                                                <span className="meta-item">Public</span>
                                            </div>
>>>>>>> origin/main
                                        </div>
                                    </div>
                                    
                                    <div className="comm-list-actions">
                                        <button
                                            className={`btn-list-action ${isMember(c.id) ? 'joined' : ''}`}
                                            onClick={() => isMember(c.id) ? navigate(`/dashboard/group/${c.id}`) : handleJoin(c.id)}
                                        >
                                            {isMember(c.id) ? 'Voir' : 'Rejoindre'}
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-comm-state shadow-pro">
                                <div className="empty-comm-visual">
                                    <div className="empty-icon-ring-pro">
                                        <Search size={44} className="icon-main" />
                                        <div className="sparkle-dot-elite s1"></div>
                                        <div className="sparkle-dot-elite s2"></div>
                                    </div>
                                </div>
                                <div className="empty-comm-content">
                                    <h3>Aucun cercle trouvé</h3>
                                    <p>Ajustez vos filtres ou créez votre propre communauté de recherche pour commencer à collaborer.</p>
                                    <button className="create-comm-btn-hq empty-create-btn" onClick={() => setShowCreateModal(true)}>
                                        <Plus size={18} />
                                        Lancer un cercle maintenant
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* CREATE COMMUNITY MODAL */}
            {showCreateModal && (
                <div className="elite-modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="elite-modal-card fadeIn" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-pro">
                            <h3>Lancer un nouveau cercle</h3>
                            <button className="modal-close-btn-pro" onClick={() => setShowCreateModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body-pro">
                            <div className="form-group-elite">
                                <label>Nom du cercle</label>
                                <input
                                    className="elite-input"
                                    placeholder="Ex: Intelligence Artificielle & Santé"
                                    value={newCommunity.name}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Description & Vision</label>
                                <textarea
                                    className="elite-textarea"
                                    placeholder="Quels sont les objectifs de ce cercle ?"
                                    value={newCommunity.description}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                    style={{ height: '140px' }}
                                />
                            </div>
                        </div>
                        <div className="modal-footer-pro">
                            <button
                                className="create-comm-btn-hq modal-submit-btn"
                                disabled={!newCommunity.name.trim()}
                                onClick={handleCreateCommunity}
                            >
                                CRÉER LA COMMUNAUTÉ
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Communities;

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Globe, Users, Plus, Search, TrendingUp, X, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import EliteLoading from '../components/EliteLoading';
import { getAvatarUrl } from '../utils/imageUtils';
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

    useEffect(() => {
        if (!showCreateModal) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setShowCreateModal(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showCreateModal]);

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

        // Sans recherche
        if (filter === 'joined') return isMember(c.id);
        if (filter === 'trending') return c.member_count > 5;
        // « Tout voir » : liste complète des communautés
        return true;
    });

    if (loading) return <EliteLoading />;

    return (
        <div className="communities-page-container">
            <header className="communities-page-header">
                <div className="communities-header-lead">
                    <div className="communities-header-icon" aria-hidden>
                        <Globe size={28} strokeWidth={2.25} />
                    </div>
                    <div className="communities-header-copy">
                        <h1 className="communities-page-title">Communautés</h1>
                        <p className="communities-page-subtitle">
                            Groupes thématiques ouverts : explorez, rejoignez ou créez un espace aligné sur votre
                            activité.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="communities-btn-primary communities-create-fab"
                    onClick={() => setShowCreateModal(true)}
                >
                    <PlusCircle size={18} strokeWidth={2} />
                    <span>Créer une communauté</span>
                </button>
            </header>

            {/* ACTION BAR: SEARCH & FILTERS */}
            <div className="communities-toolbar">
                <div className={`communities-search ${isSearching ? 'is-searching' : ''}`}>
                    {isSearching ? (
                        <div className="communities-search-spin" />
                    ) : (
                        <Search size={18} strokeWidth={2} className="communities-search-icon" />
                    )}
                    <input
                        type="search"
                        placeholder="Rechercher par nom ou description…"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        aria-label="Rechercher une communauté"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            className="communities-search-clear"
                            onClick={() => setSearchTerm('')}
                            title="Effacer"
                        >
                            <X size={16} strokeWidth={2} />
                        </button>
                    )}
                </div>
                {!searchTerm && filter === 'all' && (
                    <p className="communities-search-hint">
                        Astuce : la recherche filtre la liste affichée selon vos mots-clés.
                    </p>
                )}
            </div>

            {/* MOBILE FILTER NAV - Only visible on small screens */}
            <div className="mobile-filter-nav">
                <button
                    type="button"
                    className={`mobile-filter-item ${filter === 'all' ? 'active' : ''}`}
                    onClick={() => setFilter('all')}
                >
                    Explorer
                </button>
                <button
                    type="button"
                    className={`mobile-filter-item ${filter === 'trending' ? 'active' : ''}`}
                    onClick={() => setFilter('trending')}
                >
                    À la une
                </button>
                <button
                    type="button"
                    className={`mobile-filter-item ${filter === 'joined' ? 'active' : ''}`}
                    onClick={() => setFilter('joined')}
                >
                    Mes groupes
                </button>
            </div>

            <div className="communities-main-layout">
                {/* EXPLORER SIDEBAR */}
                <aside className="communities-filter-sidebar">
                    <div className="communities-nav-card">
                        <p className="communities-nav-label">Affichage</p>
                        <nav className="communities-nav-list">
                            <button
                                type="button"
                                className={`communities-nav-item ${filter === 'all' ? 'is-active' : ''}`}
                                onClick={() => setFilter('all')}
                            >
                                <Globe size={18} strokeWidth={2} />
                                <span>Tout voir</span>
                            </button>
                            <button
                                type="button"
                                className={`communities-nav-item ${filter === 'trending' ? 'is-active' : ''}`}
                                onClick={() => setFilter('trending')}
                            >
                                <TrendingUp size={18} strokeWidth={2} />
                                <span>À la une</span>
                            </button>
                            <button
                                type="button"
                                className={`communities-nav-item ${filter === 'joined' ? 'is-active' : ''}`}
                                onClick={() => setFilter('joined')}
                            >
                                <Users size={18} strokeWidth={2} />
                                <span>Mes groupes</span>
                            </button>
                        </nav>
                    </div>

                    <div className="communities-stats-card">
                        <p className="communities-nav-label">Aperçu</p>
                        <div className="communities-stat-row">
                            <span>Membres (toutes communautés)</span>
                            <strong>{communities.reduce((acc, curr) => acc + (curr.member_count || 0), 0)}</strong>
                        </div>
                        <div className="communities-stat-row">
                            <span>Communautés listées</span>
                            <strong>{communities.length}</strong>
                        </div>
                    </div>
                </aside>

                {/* MAIN CONTENT GRID */}
                <section className="communities-main-panel">
                    <div className="communities-section-head">
                        <h2 className="communities-section-title">
                            {searchTerm
                                ? 'Résultats'
                                : filter === 'trending'
                                  ? 'À la une'
                                  : filter === 'joined'
                                    ? 'Mes groupes'
                                    : 'Toutes les communautés'}
                        </h2>
                        <span className="communities-count-pill">
                            {filteredCommunities.length}{' '}
                            {filteredCommunities.length > 1 ? 'éléments' : 'élément'}
                        </span>
                    </div>

                    <div className="communities-list-shell">
                        {filteredCommunities.length > 0 ? (
                            filteredCommunities.map((c) => (
                                <article key={c.id} className="comm-list-item">
                                    <div className="comm-list-left">
                                        <div className="comm-avatar-circle">
                                            {c.avatar_url ? (
                                                <img src={getAvatarUrl(c.avatar_url)} alt={c.name} />
                                            ) : (
                                                <Users size={22} strokeWidth={2} />
                                            )}
                                        </div>

                                        <div className="comm-list-info">
                                            <h3 className="comm-list-title">{c.name}</h3>
                                            <p className="comm-list-desc">
                                                {c.description ||
                                                    'Communauté ouverte — échanges et ressources autour de ce thème.'}
                                            </p>
                                            <div className="comm-list-meta">
                                                <span className="meta-item">
                                                    <Users size={14} strokeWidth={2} />
                                                    {c.member_count || 0} membre{(c.member_count || 0) !== 1 ? 's' : ''}
                                                </span>
                                                <span className="meta-divider" aria-hidden>
                                                    ·
                                                </span>
                                                <span className="meta-item">Visible par tous</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="comm-list-actions">
                                        <button
                                            type="button"
                                            className={`comm-list-cta ${isMember(c.id) ? 'is-member' : ''}`}
                                            onClick={() =>
                                                isMember(c.id) ? navigate(`/dashboard/group/${c.id}`) : handleJoin(c.id)
                                            }
                                        >
                                            {isMember(c.id) ? 'Ouvrir' : 'Rejoindre'}
                                        </button>
                                    </div>
                                </article>
                            ))
                        ) : (
                            <div className="communities-empty">
                                <div className="communities-empty-icon" aria-hidden>
                                    <Search size={36} strokeWidth={1.75} />
                                </div>
                                <h3 className="communities-empty-title">Aucun résultat</h3>
                                <p className="communities-empty-text">
                                    Élargissez la recherche, changez de filtre ou créez une nouvelle communauté.
                                </p>
                                <button type="button" className="communities-btn-primary communities-empty-btn" onClick={() => setShowCreateModal(true)}>
                                    <Plus size={18} strokeWidth={2} />
                                    Créer une communauté
                                </button>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* CREATE COMMUNITY MODAL */}
            {showCreateModal && (
                <div className="communities-modal-overlay" onClick={() => setShowCreateModal(false)} role="presentation">
                    <div
                        className="communities-modal"
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="communities-modal-title"
                    >
                        <div className="communities-modal-accent" aria-hidden />
                        <div className="communities-modal-head">
                            <h3 id="communities-modal-title">Nouvelle communauté</h3>
                            <button
                                type="button"
                                className="communities-modal-close"
                                onClick={() => setShowCreateModal(false)}
                                aria-label="Fermer"
                            >
                                <X size={20} strokeWidth={2} />
                            </button>
                        </div>
                        <div className="communities-modal-body">
                            <div className="communities-field">
                                <label htmlFor="comm-name">Nom</label>
                                <input
                                    id="comm-name"
                                    className="communities-input"
                                    placeholder="Ex. Marketing digital — bonnes pratiques"
                                    value={newCommunity.name}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                />
                            </div>
                            <div className="communities-field">
                                <label htmlFor="comm-desc">Description</label>
                                <textarea
                                    id="comm-desc"
                                    className="communities-textarea"
                                    placeholder="Objectifs, public visé, règles de participation…"
                                    value={newCommunity.description}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                    rows={5}
                                />
                            </div>
                        </div>
                        <div className="communities-modal-foot">
                            <button type="button" className="communities-btn-ghost" onClick={() => setShowCreateModal(false)}>
                                Annuler
                            </button>
                            <button
                                type="button"
                                className="communities-btn-primary"
                                disabled={!newCommunity.name.trim()}
                                onClick={handleCreateCommunity}
                            >
                                Créer
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Communities;

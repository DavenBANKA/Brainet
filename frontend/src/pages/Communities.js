import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate, NavLink } from 'react-router-dom';
import { Globe, Users, Plus, Search, TrendingUp, X, PlusCircle, Lock, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import EliteLoading from '../components/EliteLoading';
import { getAvatarUrl } from '../utils/imageUtils';
import { useHubCompactLayout } from '../hooks/useHubCompactLayout';
import './PrivateGroupsPage.css';
import './Communities.css';

const Communities = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const compact = useHubCompactLayout();
    const [communities, setCommunities] = useState([]);
    const [myGroups, setMyGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSearching, setIsSearching] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('all');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });
    const [joinLoadingMap, setJoinLoadingMap] = useState({});
    const [joinNotice, setJoinNotice] = useState(null);
    const joinNoticeTimerRef = useRef(null);
    const searchDebounceRef = useRef(null);
    const myPrivateGroups = (myGroups || []).filter((g) => g.group?.type === 'closed');
    const studentId = user?.uid || user?.id;
    const isMember = (id) => myGroups.some((g) => String(g.group?.id) === String(id));

    useEffect(() => {
        if (!studentId) return;
        fetchData();
    }, [studentId]);

    useEffect(() => {
        if (!showCreateModal) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setShowCreateModal(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showCreateModal]);

    useEffect(() => {
        return () => {
            if (joinNoticeTimerRef.current) {
                clearTimeout(joinNoticeTimerRef.current);
            }
        };
    }, []);

    const showJoinNotice = (message, tone = 'info') => {
        if (joinNoticeTimerRef.current) {
            clearTimeout(joinNoticeTimerRef.current);
        }
        setJoinNotice({ message, tone });
        joinNoticeTimerRef.current = setTimeout(() => {
            setJoinNotice(null);
            joinNoticeTimerRef.current = null;
        }, 4300);
    };

    const getJoinErrorMessage = (error) => {
        const status = error?.response?.status;
        const apiMsg = error?.response?.data?.error;
        if (status === 403) {
            return apiMsg || 'Accès refusé : seule une invitation de l\'administrateur du groupe permet de rejoindre ce groupe privé.';
        }
        return apiMsg || "Erreur lors de l'adhésion.";
    };

    const fetchData = async () => {
        if (!studentId) return;
        try {
            const [allRes, myRes] = await Promise.all([
                axios.get('/students/groups/public'),
                axios.get(`/students/${studentId}/groups`)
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
        if (!studentId) {
            showJoinNotice("Session invalide. Veuillez vous reconnecter.", 'error');
            return;
        }
        if (!id || joinLoadingMap[id]) return;
        setJoinLoadingMap((prev) => ({ ...prev, [id]: true }));
        try {
            await axios.post(`/students/${studentId}/groups/${id}/join`, { accessCode: null });
            setMyGroups((prev) => {
                if (prev.some((g) => String(g.group?.id) === String(id))) return prev;
                const target = communities.find((c) => String(c.id) === String(id));
                if (!target) return prev;
                return [{ group: target, joined_at: new Date().toISOString(), status: 'active' }, ...prev];
            });
            await fetchData();
            showJoinNotice('Communauté rejointe avec succès.', 'success');
        } catch (error) {
            showJoinNotice(getJoinErrorMessage(error), 'error');
        } finally {
            setJoinLoadingMap((prev) => ({ ...prev, [id]: false }));
        }
    };

    const handleCreateCommunity = async () => {
        if (!studentId) {
            showJoinNotice("Session invalide. Veuillez vous reconnecter.", 'error');
            return;
        }
        if (!newCommunity.name.trim()) return;
        try {
            await axios.post(`/students/${studentId}/communities`, newCommunity);
            setNewCommunity({ name: '', description: '' });
            setShowCreateModal(false);
            fetchData();
            showJoinNotice('Communauté créée avec succès.', 'success');
        } catch (error) {
            showJoinNotice(error.response?.data?.error || "Erreur lors de la création.", 'error');
        }
    };

    const handleSearchChange = (e) => {
        const val = e.target.value;
        setSearchTerm(val);
        if (searchDebounceRef.current) {
            clearTimeout(searchDebounceRef.current);
            searchDebounceRef.current = null;
        }
        if (val) {
            setIsSearching(true);
            searchDebounceRef.current = setTimeout(() => {
                setIsSearching(false);
                if (val.length > 3) {
                    axios.post('/courses/log-interest', { userId: studentId || user?.id || user?.uid, subject: val }).catch(() => {});
                }
                searchDebounceRef.current = null;
            }, 500);
        } else {
            setIsSearching(false);
        }
    };

    const filteredCommunities = communities.filter((c) => {
        const matchesSearch =
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.description?.toLowerCase() || '').includes(searchTerm.toLowerCase());

        if (searchTerm) {
            if (filter === 'joined') return matchesSearch && isMember(c.id);
            return matchesSearch;
        }
        if (filter === 'joined') return isMember(c.id);
        if (filter === 'trending') return c.member_count > 5;
        return true;
    });

    const sectionTitle = searchTerm
        ? 'Résultats'
        : filter === 'trending'
          ? 'À la une'
          : filter === 'joined'
            ? 'Mes groupes'
            : 'Toutes les communautés';

    const onRowActivate = (c) => {
        if (joinLoadingMap[c.id]) return;
        if (isMember(c.id)) {
            navigate(`/dashboard/group/${c.id}`);
        } else {
            handleJoin(c.id);
        }
    };

    const createModal = showCreateModal && (
        <div
            className={`communities-modal-overlay${compact ? ' pg-wa-modal-overlay' : ''}`}
            onClick={() => setShowCreateModal(false)}
            role="presentation"
        >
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
                        Créer la communauté
                    </button>
                </div>
            </div>
        </div>
    );

    if (loading) return <EliteLoading />;

    if (compact) {
        return (
            <>
                <div className="pg-wa-root">
                    <div className="pg-wa-top">
                        <div className="pg-wa-top-row">
                            <button
                                type="button"
                                className="pg-wa-back"
                                onClick={() => navigate('/dashboard')}
                                aria-label="Retour au tableau de bord"
                                title="Retour"
                            >
                                <ChevronLeft size={22} strokeWidth={2.25} />
                            </button>
                            <div className="pg-wa-head-copy">
                                <h1 className="pg-wa-title">Communautés</h1>
                                <p className="pg-wa-sub">
                                    Groupes thématiques ouverts : explorez, rejoignez ou créez un espace aligné sur votre
                                    activité.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="pg-wa-create"
                                onClick={() => setShowCreateModal(true)}
                                title="Créer une communauté"
                            >
                                <PlusCircle size={18} strokeWidth={2} />
                                <span>Créer</span>
                            </button>
                        </div>
                    </div>

                    <div className="pg-wa-tabs" role="tablist" aria-label="Type d'espace">
                        <NavLink
                            to="/dashboard/communities"
                            end
                            className={({ isActive }) => `pg-wa-tab${isActive ? ' is-active' : ''}`}
                        >
                            <Globe size={17} strokeWidth={2} aria-hidden />
                            Communautés ouvertes
                        </NavLink>
                        <NavLink
                            to="/dashboard/private-groups"
                            className={({ isActive }) => `pg-wa-tab${isActive ? ' is-active' : ''}`}
                        >
                            <Lock size={17} strokeWidth={2} aria-hidden />
                            Groupes privés
                        </NavLink>
                    </div>

                    <div className="pg-wa-strip" role="note">
                        <Globe size={15} strokeWidth={2} aria-hidden />
                        <span>
                            Les communautés ouvertes sont visibles par tous les étudiants Brainet. Rejoignez un thème ou
                            lancez le vôtre.
                        </span>
                    </div>

                    {joinNotice && (
                        <div className={`communities-join-notice communities-join-notice--${joinNotice.tone}`} role="status" aria-live="polite">
                            {joinNotice.message}
                        </div>
                    )}

                    <div className="pg-wa-search-block">
                        <div className={`pg-wa-search-inner ${isSearching ? 'is-searching' : ''}`}>
                            {isSearching ? (
                                <div className="pg-wa-search-spin" aria-hidden />
                            ) : (
                                <Search size={18} strokeWidth={2} className="pg-wa-search-icon" aria-hidden />
                            )}
                            <input
                                type="search"
                                placeholder="Rechercher par nom ou description…"
                                value={searchTerm}
                                onChange={handleSearchChange}
                                aria-label="Rechercher une communauté"
                                autoComplete="off"
                            />
                            {searchTerm ? (
                                <button
                                    type="button"
                                    className="pg-wa-search-clear"
                                    onClick={() => setSearchTerm('')}
                                    title="Effacer"
                                    aria-label="Effacer la recherche"
                                >
                                    <X size={16} strokeWidth={2} />
                                </button>
                            ) : null}
                        </div>
                    </div>

                    <div className="pg-wa-filter-row" role="toolbar" aria-label="Filtrer la liste">
                        <button
                            type="button"
                            className={`pg-wa-chip${filter === 'all' ? ' is-active' : ''}`}
                            onClick={() => setFilter('all')}
                        >
                            Explorer
                        </button>
                        <button
                            type="button"
                            className={`pg-wa-chip${filter === 'trending' ? ' is-active' : ''}`}
                            onClick={() => setFilter('trending')}
                        >
                            À la une
                        </button>
                        <button
                            type="button"
                            className={`pg-wa-chip${filter === 'joined' ? ' is-active' : ''}`}
                            onClick={() => setFilter('joined')}
                        >
                            Mes groupes
                        </button>
                    </div>

                    <div className="pg-wa-list-shell">
                        <div className="pg-wa-list-head">
                            <h2 className="pg-wa-list-title--sentence">{sectionTitle}</h2>
                            <span className="pg-wa-count">
                                {filteredCommunities.length} {filteredCommunities.length > 1 ? 'éléments' : 'élément'}
                            </span>
                        </div>

                        {filteredCommunities.length > 0 ? (
                            <div className="pg-wa-conv-list" role="list">
                                {filteredCommunities.map((c) => {
                                    const av = c.avatar_url ? getAvatarUrl(c.avatar_url) : null;
                                    const desc =
                                        (c.description && String(c.description).trim()) ||
                                        'Communauté ouverte — échanges et ressources autour de ce thème.';
                                    const preview = `${desc} · ${c.member_count || 0} membre${(c.member_count || 0) !== 1 ? 's' : ''}`;
                                    const member = isMember(c.id);
                                    return (
                                        <button
                                            key={c.id}
                                            type="button"
                                            className="pg-wa-row"
                                            onClick={() => onRowActivate(c)}
                                            disabled={!!joinLoadingMap[c.id]}
                                            role="listitem"
                                            title={c.name}
                                        >
                                            <div className="pg-wa-avatar" aria-hidden>
                                                {av ? <img src={av} alt="" /> : <Users size={22} strokeWidth={2} />}
                                            </div>
                                            <div className="pg-wa-row-body">
                                                <div className="pg-wa-row-top">
                                                    <span className="pg-wa-name">{c.name}</span>
                                                    <span
                                                        className={`pg-wa-time${member ? ' pg-wa-time--muted' : ' pg-wa-time--cta'}`}
                                                    >
                                                        {member ? 'Ouvrir' : joinLoadingMap[c.id] ? 'Connexion…' : 'Rejoindre'}
                                                    </span>
                                                </div>
                                                <div className="pg-wa-row-bottom">
                                                    <span className="pg-wa-preview">{preview}</span>
                                                    <span className="pg-wa-badge">Ouvert</span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="pg-wa-empty">
                                <div className="pg-wa-empty-icon" aria-hidden>
                                    <Search size={32} strokeWidth={1.75} />
                                </div>
                                <h3>Aucun résultat</h3>
                                <p>
                                    Élargissez la recherche, changez de filtre ou créez une nouvelle communauté.
                                </p>
                                <button type="button" className="pg-wa-empty-btn" onClick={() => setShowCreateModal(true)}>
                                    <Plus size={18} strokeWidth={2} />
                                    Créer une communauté
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                {createModal}
            </>
        );
    }

    /* ——— Desktop : mise en page d’origine (conteneur centré, sidebar, cartes) ——— */
    return (
        <>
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

                    <div className="communities-header-actions">
                        <button
                            type="button"
                            className="communities-btn-primary communities-create-fab"
                            onClick={() => setShowCreateModal(true)}
                        >
                            <PlusCircle size={18} strokeWidth={2} />
                            <span>Créer une communauté</span>
                        </button>
                    </div>
                </header>

                <nav className="communities-hub-nav" aria-label="Choisir le type d'espace de groupe">
                    <NavLink
                        to="/dashboard/communities"
                        end
                        className={({ isActive }) => `communities-hub-link${isActive ? ' is-active' : ''}`}
                    >
                        <Globe size={16} strokeWidth={2} aria-hidden />
                        Communautés ouvertes
                    </NavLink>
                    <NavLink
                        to="/dashboard/private-groups"
                        className={({ isActive }) => `communities-hub-link${isActive ? ' is-active' : ''}`}
                    >
                        <Lock size={16} strokeWidth={2} aria-hidden />
                        Groupes privés
                    </NavLink>
                </nav>

                <div className="communities-toolbar">
                    {joinNotice && (
                        <div className={`communities-join-notice communities-join-notice--${joinNotice.tone}`} role="status" aria-live="polite">
                            {joinNotice.message}
                        </div>
                    )}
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

                        <div className="communities-nav-card" style={{ marginTop: '1rem' }}>
                            <p className="communities-nav-label">
                                <Lock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                                Groupes privés
                            </p>
                            <p className="communities-sidebar-hint" style={{ marginTop: 0 }}>
                                Espaces fermés : seuls les membres invités voient le groupe.
                            </p>
                            {myPrivateGroups.length > 0 ? (
                                <>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
                                        {myPrivateGroups.map((g) => (
                                            <li key={g.group?.id} style={{ marginBottom: '0.5rem' }}>
                                                <button
                                                    type="button"
                                                    className="communities-nav-item"
                                                    style={{ width: '100%', justifyContent: 'flex-start' }}
                                                    onClick={() => navigate(`/dashboard/group/${g.group.id}`)}
                                                >
                                                    <Lock size={16} />
                                                    <span style={{ textAlign: 'left' }}>{g.group?.name}</span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                    <NavLink to="/dashboard/private-groups" className="communities-sidebar-link" style={{ marginTop: 12 }}>
                                        Vue détaillée des groupes privés
                                    </NavLink>
                                </>
                            ) : (
                                <NavLink to="/dashboard/private-groups" className="communities-sidebar-link" style={{ marginTop: 10 }}>
                                    <Lock size={16} aria-hidden />
                                    Créer ou gérer des groupes privés
                                </NavLink>
                            )}
                        </div>
                    </aside>

                    <section className="communities-main-panel">
                        <div className="communities-section-head">
                            <h2 className="communities-section-title">{sectionTitle}</h2>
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
                                                disabled={!isMember(c.id) && !!joinLoadingMap[c.id]}
                                                onClick={() =>
                                                    isMember(c.id) ? navigate(`/dashboard/group/${c.id}`) : handleJoin(c.id)
                                                }
                                            >
                                                {isMember(c.id) ? 'Ouvrir' : joinLoadingMap[c.id] ? 'Connexion…' : 'Rejoindre'}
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
                                    <button
                                        type="button"
                                        className="communities-btn-primary communities-empty-btn"
                                        onClick={() => setShowCreateModal(true)}
                                    >
                                        <Plus size={18} strokeWidth={2} />
                                        Créer une communauté
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
            {createModal}
        </>
    );
};

export default Communities;

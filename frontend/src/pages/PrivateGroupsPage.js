import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate, NavLink } from 'react-router-dom';
import { Lock, PlusCircle, X, Globe, ChevronLeft, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrainetLoadCard } from '../components/RouteTransitionLoader';
import { getAvatarUrl } from '../utils/imageUtils';
import { useHubCompactLayout } from '../hooks/useHubCompactLayout';
import './PrivateGroupsPage.css';
import './Communities.css';

function formatJoinedShort(iso) {
    if (!iso) return null;
    try {
        const d = new Date(iso);
        return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    } catch {
        return null;
    }
}

function formatMemberSinceLabel(iso) {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch {
        return '';
    }
}

const PrivateGroupsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const compact = useHubCompactLayout();
    const [myGroups, setMyGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [form, setForm] = useState({ name: '', description: '' });
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);
    const noticeTimerRef = useRef(null);
    const studentId = user?.uid || user?.id;

    const showNotice = (message, tone = 'info') => {
        if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        setNotice({ message, tone });
        noticeTimerRef.current = setTimeout(() => {
            setNotice(null);
            noticeTimerRef.current = null;
        }, 4500);
    };

    useEffect(() => () => { if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current); }, []);

    const privateGroups = (myGroups || []).filter((g) => g.group?.type === 'closed');

    const fetchMine = async () => {
        if (!studentId) return;
        try {
            const { data } = await axios.get(`/students/${studentId}/groups`);
            setMyGroups(data || []);
        } catch (e) {
            console.error('PrivateGroupsPage fetch:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMine();
    }, [studentId]);

    useEffect(() => {
        if (!showCreateModal) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setShowCreateModal(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showCreateModal]);

    const handleCreate = async () => {
        if (!studentId) {
            showNotice('Session invalide. Veuillez vous reconnecter.', 'error');
            return;
        }
        const name = form.name.trim();
        if (!name || saving) return;
        setSaving(true);
        try {
            await axios.post(`/students/${studentId}/private-groups`, {
                name,
                description: form.description.trim() || undefined
            });
            setForm({ name: '', description: '' });
            setShowCreateModal(false);
            showNotice('Groupe privé créé avec succès !', 'success');
            await fetchMine();
        } catch (e) {
            const msg =
                e.response?.data?.error ||
                e.response?.data?.message ||
                (e.message && String(e.message)) ||
                'Impossible de créer le groupe privé.';
            showNotice(msg, 'error');
        } finally {
            setSaving(false);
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
                aria-labelledby="private-modal-title"
            >
                <div className="communities-modal-accent" aria-hidden />
                <div className="communities-modal-head">
                    <h3 id="private-modal-title">Nouveau groupe privé</h3>
                    <button
                        type="button"
                        className="communities-modal-close"
                        onClick={() => setShowCreateModal(false)}
                        aria-label="Fermer"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="communities-modal-body">
                    <p className="communities-search-hint" style={{ marginBottom: 16 }}>
                        Ce groupe ne sera pas affiché dans l’exploration des communautés. Vous inviterez les membres depuis
                        la fiche du groupe après création.
                    </p>
                    <div className="communities-field">
                        <label htmlFor="pg-name">Nom</label>
                        <input
                            id="pg-name"
                            className="communities-input"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="Ex. Projet équipe Alpha"
                            autoFocus
                            autoComplete="off"
                        />
                    </div>
                    <div className="communities-field">
                        <label htmlFor="pg-desc">Description (optionnel)</label>
                        <textarea
                            id="pg-desc"
                            className="communities-textarea"
                            rows={5}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Objectif du groupe…"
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
                        disabled={!form.name.trim() || saving}
                        onClick={handleCreate}
                    >
                        {saving ? 'Création…' : 'Créer'}
                    </button>
                </div>
            </div>
        </div>
    );

    if (compact) {
        return (
            <>
                <div className="pg-wa-root">
                    {notice && (
                        <div className={`communities-join-notice communities-join-notice--${notice.tone}`} role="status" aria-live="polite">
                            {notice.message}
                        </div>
                    )}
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
                                <h1 className="pg-wa-title">Groupes privés</h1>
                                <p className="pg-wa-sub">
                                    Espaces visibles uniquement par les membres : vous êtes administrateur et vous invitez
                                    des comptes Brainet par e-mail. Non listés dans l’exploration des communautés.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="pg-wa-create"
                                onClick={() => setShowCreateModal(true)}
                                title="Nouveau groupe privé"
                            >
                                <PlusCircle size={18} strokeWidth={2} />
                                <span>Nouveau</span>
                            </button>
                        </div>
                    </div>

                    <div className="pg-wa-tabs" role="tablist" aria-label="Type d’espace">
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
                        <Lock size={15} strokeWidth={2} aria-hidden />
                        <span>
                            Les personnes invitées doivent déjà avoir un compte Brainet. Vos cercles n’apparaissent pas
                            dans l’exploration publique.
                        </span>
                    </div>

                    <div className="pg-wa-list-shell">
                        <div className="pg-wa-list-head">
                            <h2>Vos groupes privés</h2>
                            {!loading && privateGroups.length > 0 && (
                                <span className="pg-wa-count">
                                    {privateGroups.length} groupe{privateGroups.length > 1 ? 's' : ''}
                                </span>
                            )}
                        </div>

                        {loading ? (
                            <div className="private-groups-inline-loading" role="status" aria-live="polite">
                                <BrainetLoadCard message="Chargement de vos groupes…" title={null} />
                            </div>
                        ) : privateGroups.length === 0 ? (
                            <div className="pg-wa-empty">
                                <div className="pg-wa-empty-icon" aria-hidden>
                                    <Lock size={32} strokeWidth={1.75} />
                                </div>
                                <h3>Aucun groupe privé</h3>
                                <p>
                                    Créez un cercle restreint pour votre équipe ou votre promotion, puis invitez des
                                    membres depuis la fiche du groupe.
                                </p>
                                <button type="button" className="pg-wa-empty-btn" onClick={() => setShowCreateModal(true)}>
                                    <PlusCircle size={18} strokeWidth={2} />
                                    Créer un groupe privé
                                </button>
                            </div>
                        ) : (
                            <div className="pg-wa-conv-list" role="list">
                                {privateGroups.map((entry) => {
                                    const joined = formatJoinedShort(entry.joined_at);
                                    const g = entry.group;
                                    const desc = (g?.description && String(g.description).trim()) || '';
                                    const sinceLabel = formatMemberSinceLabel(entry.joined_at);
                                    const previewLine =
                                        sinceLabel && desc
                                            ? `Membre depuis le ${sinceLabel} · ${desc}`
                                            : sinceLabel
                                              ? `Membre depuis le ${sinceLabel}`
                                              : desc || 'Groupe privé — membres sur invitation uniquement.';
                                    const av = g?.avatar_url ? getAvatarUrl(g.avatar_url) : null;
                                    return (
                                        <button
                                            key={g?.id}
                                            type="button"
                                            className="pg-wa-row"
                                            onClick={() => navigate(`/dashboard/group/${g.id}`)}
                                            role="listitem"
                                            title={g?.name}
                                        >
                                            <div className="pg-wa-avatar" aria-hidden>
                                                {av ? <img src={av} alt="" /> : <Lock size={22} strokeWidth={2} />}
                                            </div>
                                            <div className="pg-wa-row-body">
                                                <div className="pg-wa-row-top">
                                                    <span className="pg-wa-name">{g?.name}</span>
                                                    {joined ? <span className="pg-wa-time">{joined}</span> : null}
                                                </div>
                                                <div className="pg-wa-row-bottom">
                                                    <span className="pg-wa-preview">{previewLine}</span>
                                                    <span className="pg-wa-badge">Privé</span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
                {createModal}
            </>
        );
    }

    /* ——— Desktop : même esprit que l’ancienne page Communautés (conteneur, sidebar, cartes) ——— */
    return (
        <>
            <div className="communities-page-container">
                {notice && (
                    <div className={`communities-join-notice communities-join-notice--${notice.tone}`} role="status" aria-live="polite" style={{ marginBottom: 12 }}>
                        {notice.message}
                    </div>
                )}
                <header className="communities-page-header">
                    <div className="communities-header-lead">
                        <div className="communities-header-icon" aria-hidden>
                            <Lock size={28} strokeWidth={2.25} />
                        </div>
                        <div className="communities-header-copy">
                            <h1 className="communities-page-title">Groupes privés</h1>
                            <p className="communities-page-subtitle">
                                Espaces visibles uniquement par les membres : vous invitez des comptes Brainet par
                                e-mail. Non listés dans l’exploration des communautés.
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
                            <span>Nouveau groupe privé</span>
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

                <p className="communities-search-hint" style={{ marginBottom: 20 }}>
                    Les personnes invitées doivent déjà avoir un compte Brainet. Les groupes privés n’apparaissent pas dans
                    l’exploration publique.
                </p>

                <div className="communities-main-layout">
                    <aside className="communities-filter-sidebar">
                        <div className="communities-nav-card">
                            <p className="communities-nav-label">Navigation</p>
                            <NavLink to="/dashboard/communities" className="communities-sidebar-link">
                                <Globe size={16} aria-hidden />
                                Voir les communautés ouvertes
                            </NavLink>
                        </div>
                        <div className="communities-stats-card">
                            <p className="communities-nav-label">Résumé</p>
                            <div className="communities-stat-row">
                                <span>Groupes privés</span>
                                <strong>{loading ? '…' : privateGroups.length}</strong>
                            </div>
                        </div>
                    </aside>

                    <section className="communities-main-panel">
                        <div className="communities-section-head">
                            <h2 className="communities-section-title">Vos groupes privés</h2>
                            {!loading && privateGroups.length > 0 && (
                                <span className="communities-count-pill">
                                    {privateGroups.length} groupe{privateGroups.length > 1 ? 's' : ''}
                                </span>
                            )}
                        </div>

                        <div className="communities-list-shell">
                            {loading ? (
                                <div className="private-groups-inline-loading" role="status" aria-live="polite">
                                    <BrainetLoadCard message="Chargement de vos groupes…" title={null} />
                                </div>
                            ) : privateGroups.length === 0 ? (
                                <div className="communities-empty">
                                    <div className="communities-empty-icon" aria-hidden>
                                        <Lock size={36} strokeWidth={1.75} />
                                    </div>
                                    <h3 className="communities-empty-title">Aucun groupe privé</h3>
                                    <p className="communities-empty-text">
                                        Créez un cercle restreint pour votre équipe ou votre promotion, puis invitez des
                                        membres depuis la fiche du groupe.
                                    </p>
                                    <button
                                        type="button"
                                        className="communities-btn-primary communities-empty-btn"
                                        onClick={() => setShowCreateModal(true)}
                                    >
                                        <PlusCircle size={18} strokeWidth={2} />
                                        Créer un groupe privé
                                    </button>
                                </div>
                            ) : (
                                privateGroups.map((entry) => {
                                    const g = entry.group;
                                    const sinceLabel = formatMemberSinceLabel(entry.joined_at);
                                    const av = g?.avatar_url ? getAvatarUrl(g.avatar_url) : null;
                                    const desc =
                                        (g?.description && String(g.description).trim()) ||
                                        'Groupe privé — membres sur invitation uniquement.';
                                    return (
                                        <article key={g?.id} className="comm-list-item">
                                            <div className="comm-list-left">
                                                <div className="comm-avatar-circle">
                                                    {av ? <img src={av} alt="" /> : <Lock size={22} strokeWidth={2} />}
                                                </div>
                                                <div className="comm-list-info">
                                                    <h3 className="comm-list-title">{g?.name}</h3>
                                                    <p className="comm-list-desc">{desc}</p>
                                                    <div className="comm-list-meta">
                                                        {sinceLabel ? (
                                                            <>
                                                                <span className="meta-item">
                                                                    <Users size={14} strokeWidth={2} />
                                                                    Membre depuis le {sinceLabel}
                                                                </span>
                                                                <span className="meta-divider" aria-hidden>
                                                                    ·
                                                                </span>
                                                            </>
                                                        ) : null}
                                                        <span className="meta-item">Invitation uniquement</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="comm-list-actions">
                                                <button
                                                    type="button"
                                                    className="comm-list-cta is-member"
                                                    onClick={() => navigate(`/dashboard/group/${g.id}`)}
                                                >
                                                    Ouvrir
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })
                            )}
                        </div>
                    </section>
                </div>
            </div>
            {createModal}
        </>
    );
};

export default PrivateGroupsPage;

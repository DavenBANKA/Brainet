import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
    BellRing,
    MessageSquare,
    Users,
    UserPlus,
    Heart,
    MessageCircle,
    Share2,
    CheckCircle,
    Settings,
    MoreHorizontal,
    Trash2,
    Clock,
    ShieldCheck,
    Zap,
    Briefcase,
    X,
    ChevronLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrainetLoadCard } from '../components/RouteTransitionLoader';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import { useHubCompactLayout } from '../hooks/useHubCompactLayout';
import { useNavUnread } from '../context/NavUnreadContext';
import './NotificationsPage.css';

const ICON_STROKE = 2.25;
const ICON_SIZE = 22;

const FILTER_LABELS = {
    all: { title: "Fil d'alertes", desc: 'Toute votre activité récente' },
    messages: { title: 'Messages directs', desc: 'Conversations et mentions' },
    communities: { title: 'Communautés', desc: 'Groupes et invitations' },
    interactions: { title: 'Interactions', desc: 'J’aime, commentaires, partages' },
    network: { title: 'Mon réseau', desc: 'Abonnements et connexions' }
};

const NotificationsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const compact = useHubCompactLayout();
    const { clearSection } = useNavUnread();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [showOptions, setShowOptions] = useState(false);
    const [isMarkingAll, setIsMarkingAll] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [isPurgingAll, setIsPurgingAll] = useState(false);
    const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);
    const menuRef = useRef(null);

    const loadNotifications = useCallback(async () => {
        if (!user?.id) return;
        try {
            setLoading(true);
            const response = await axios.get(`/students/${user.id}/notifications`);
            setNotifications(response.data);
        } catch (error) {
            console.error('Erreur notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        loadNotifications();
    }, [loadNotifications]);

    // Effacer le badge alertes dès l'entrée dans les notifications
    useEffect(() => {
        clearSection('alerts');
    }, [clearSection]);

    useEffect(() => {
        const onDoc = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setShowOptions(false);
            }
        };
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
    }, []);

    const markAsRead = async (id) => {
        try {
            await axios.put(`/students/${user.id}/notifications/${id}/read`);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const markAllRead = async () => {
        try {
            setIsMarkingAll(true);
            await axios.put(`/students/${user.id}/notifications/read-all`);
            setTimeout(() => {
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                setIsMarkingAll(false);
            }, 400);
        } catch (error) {
            console.error('Error marking all read:', error);
            setIsMarkingAll(false);
        }
    };

    const deleteOne = async (id, e) => {
        e?.stopPropagation();
        try {
            setDeletingId(id);
            await axios.delete(`/students/${user.id}/notifications/${id}`);
            setNotifications((prev) => prev.filter((n) => n.id !== id));
        } catch (error) {
            console.error('Erreur suppression alerte:', error);
        } finally {
            setDeletingId(null);
        }
    };

    const deleteAll = async () => {
        try {
            setIsPurgingAll(true);
            await axios.delete(`/students/${user.id}/notifications/all`);
            setNotifications([]);
            setConfirmPurgeOpen(false);
            setShowOptions(false);
        } catch (error) {
            console.error('Erreur suppression totale:', error);
        } finally {
            setIsPurgingAll(false);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'like':
                return <Heart size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--like" fill="none" />;
            case 'comment':
                return <MessageCircle size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--comment" />;
            case 'repost':
                return <Share2 size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--repost" />;
            case 'follow':
                return <UserPlus size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--follow" />;
            case 'group_invitation':
                return <Users size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--community" />;
            case 'direct_message':
                return <MessageSquare size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--dm" />;
            case 'group_message':
            case 'community_message':
                return <Briefcase size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--group" />;
            default:
                return <BellRing size={ICON_SIZE} strokeWidth={ICON_STROKE} className="alerts-icon alerts-icon--default" />;
        }
    };

    const categoriseNotif = (n) => {
        if (filter === 'all') return true;
        if (filter === 'messages' && n.type === 'direct_message') return true;
        if (
            filter === 'communities' &&
            (n.type === 'group_invitation' || n.type === 'group_message' || n.type === 'community_message')
        )
            return true;
        if (filter === 'interactions' && (n.type === 'like' || n.type === 'comment' || n.type === 'repost')) return true;
        if (filter === 'network' && n.type === 'follow') return true;
        return false;
    };

    const filteredNotifs = notifications.filter(categoriseNotif);
    const unreadInFilter = filteredNotifs.filter((n) => !n.read).length;
    const hasAny = notifications.length > 0;

    if (loading) {
        return (
            <div
                className={`brainet-page-loading-shell alerts-loading-shell${compact ? ' alerts-loading-shell--compact' : ''}`}
            >
                <BrainetLoadCard message="Chargement de vos alertes…" title="Alertes" />
            </div>
        );
    }

    return (
        <div className={`alerts-hub-page${compact ? ' alerts-hub-page--compact' : ''}`}>
            {compact && (
                <header className="alerts-wa-top">
                    <button
                        type="button"
                        className="alerts-wa-back"
                        onClick={() => navigate('/dashboard')}
                        aria-label="Retour au tableau de bord"
                        title="Retour"
                    >
                        <ChevronLeft size={22} strokeWidth={2.25} />
                    </button>
                    <div className="alerts-wa-head-copy">
                        <h1 className="alerts-wa-title">Alertes</h1>
                        <p className="alerts-wa-sub">Signaux et activité sur votre compte Brainet</p>
                    </div>
                </header>
            )}
            <div className="alerts-hub-inner">
                <aside className="alerts-hub-aside">
                    <div className="alerts-hub-brand">
                        <div className="alerts-hub-logo" aria-hidden>
                            <BellRing size={28} strokeWidth={ICON_STROKE} />
                        </div>
                        <div>
                            <h1 className="alerts-hub-title">Alertes</h1>
                            <p className="alerts-hub-tagline">Centre de signaux Brainet</p>
                        </div>
                    </div>

                    <nav className="alerts-hub-nav" aria-label="Filtrer les alertes">
                        <button
                            type="button"
                            className={`alerts-nav-btn ${filter === 'all' ? 'is-active' : ''}`}
                            onClick={() => setFilter('all')}
                        >
                            <Zap size={18} />
                            <span>Toutes</span>
                        </button>
                        <button
                            type="button"
                            className={`alerts-nav-btn ${filter === 'messages' ? 'is-active' : ''}`}
                            onClick={() => setFilter('messages')}
                        >
                            <MessageSquare size={18} />
                            <span>Messages</span>
                        </button>
                        <button
                            type="button"
                            className={`alerts-nav-btn ${filter === 'communities' ? 'is-active' : ''}`}
                            onClick={() => setFilter('communities')}
                        >
                            <Users size={18} />
                            <span>Communautés</span>
                        </button>
                        <button
                            type="button"
                            className={`alerts-nav-btn ${filter === 'interactions' ? 'is-active' : ''}`}
                            onClick={() => setFilter('interactions')}
                        >
                            <Heart size={18} />
                            <span>Interactions</span>
                        </button>
                        <button
                            type="button"
                            className={`alerts-nav-btn ${filter === 'network' ? 'is-active' : ''}`}
                            onClick={() => setFilter('network')}
                        >
                            <UserPlus size={18} />
                            <span>Réseau</span>
                        </button>
                    </nav>

                    <div className="alerts-hub-privacy">
                        <div className="alerts-privacy-head">
                            <ShieldCheck size={18} />
                            <span>Confidentialité</span>
                        </div>
                        <p className="alerts-privacy-text">Vos alertes sont associées à votre compte et peuvent être effacées à tout moment.</p>
                        <button type="button" className="alerts-privacy-link" onClick={() => navigate('/dashboard/settings')}>
                            <Settings size={14} />
                            Paramètres
                        </button>
                    </div>
                </aside>

                <main className="alerts-hub-main">
                    <header className="alerts-hub-toolbar">
                        <div className="alerts-toolbar-text">
                            <h2 className="alerts-section-heading">{FILTER_LABELS[filter].title}</h2>
                            <p className="alerts-section-desc">{FILTER_LABELS[filter].desc}</p>
                            <p className="alerts-section-meta">
                                {filteredNotifs.length} alerte{filteredNotifs.length !== 1 ? 's' : ''}
                                {unreadInFilter > 0 ? ` · ${unreadInFilter} non lue${unreadInFilter > 1 ? 's' : ''}` : ''}
                            </p>
                        </div>
                        <div className="alerts-toolbar-actions" ref={menuRef}>
                            <button
                                type="button"
                                className={`alerts-btn alerts-btn--ghost ${isMarkingAll ? 'is-loading' : ''}`}
                                onClick={markAllRead}
                                disabled={isMarkingAll || filteredNotifs.length === 0 || filteredNotifs.every((n) => n.read)}
                            >
                                {isMarkingAll ? <span className="alerts-mini-spin" aria-hidden /> : <CheckCircle size={16} />}
                                Tout marquer lu
                            </button>
                            <button
                                type="button"
                                className={`alerts-btn alerts-btn--danger-outline ${isPurgingAll ? 'is-loading' : ''}`}
                                onClick={() => hasAny && setConfirmPurgeOpen(true)}
                                disabled={!hasAny || isPurgingAll}
                                title="Supprimer toutes les alertes"
                            >
                                {isPurgingAll ? <span className="alerts-mini-spin" aria-hidden /> : <Trash2 size={16} />}
                                Tout supprimer
                            </button>
                            <div className="alerts-menu-wrap">
                                <button
                                    type="button"
                                    className="alerts-icon-btn"
                                    aria-expanded={showOptions}
                                    aria-haspopup="true"
                                    onClick={() => setShowOptions((v) => !v)}
                                >
                                    <MoreHorizontal size={20} />
                                </button>
                                {showOptions && (
                                    <div className="alerts-dropdown" role="menu">
                                        <button type="button" className="alerts-dropdown-item" onClick={() => { loadNotifications(); setShowOptions(false); }}>
                                            Actualiser
                                        </button>
                                        <button
                                            type="button"
                                            className="alerts-dropdown-item alerts-dropdown-item--danger"
                                            disabled={!hasAny}
                                            onClick={() => {
                                                setShowOptions(false);
                                                setConfirmPurgeOpen(true);
                                            }}
                                        >
                                            Tout supprimer…
                                        </button>
                                        <button type="button" className="alerts-dropdown-item" onClick={() => { navigate('/dashboard/settings'); setShowOptions(false); }}>
                                            Préférences
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>

                    <div className="alerts-timeline-wrap">
                        <div className="alerts-timeline-rail" aria-hidden />
                        <ul className="alerts-stream">
                            {filteredNotifs.length > 0 ? (
                                filteredNotifs.map((n) => (
                                    <li key={n.id}>
                                        <article
                                            className={`alerts-card ${!n.read ? 'is-unread' : ''}`}
                                            onClick={() => !n.read && markAsRead(n.id)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    if (!n.read) markAsRead(n.id);
                                                }
                                            }}
                                            role="button"
                                            tabIndex={0}
                                        >
                                            <div className="alerts-card-node" aria-hidden>
                                                <span className="alerts-card-pulse" />
                                            </div>
                                            <div className="alerts-card-icon">{getIcon(n.type)}</div>
                                            <div className="alerts-card-body">
                                                <div className="alerts-card-top">
                                                    <h3 className="alerts-card-title">{n.title}</h3>
                                                    <time className="alerts-card-time" dateTime={n.created_at}>
                                                        <Clock size={12} aria-hidden />
                                                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: fr })}
                                                    </time>
                                                </div>
                                                <p className="alerts-card-msg">{n.message}</p>
                                                <div className="alerts-card-foot">
                                                    <button
                                                        type="button"
                                                        className="alerts-card-delete"
                                                        onClick={(e) => deleteOne(n.id, e)}
                                                        disabled={deletingId === n.id}
                                                        aria-label="Supprimer cette alerte"
                                                    >
                                                        {deletingId === n.id ? <span className="alerts-mini-spin" /> : <Trash2 size={15} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    </li>
                                ))
                            ) : (
                                <li className="alerts-empty">
                                    <div className="alerts-empty-visual" aria-hidden>
                                        <BellRing size={44} strokeWidth={1.75} />
                                    </div>
                                    <h3 className="alerts-empty-title">Aucune alerte</h3>
                                    <p className="alerts-empty-desc">
                                        {filter === 'all'
                                            ? 'Votre flux est calme. On vous prévient dès qu’il y a du nouveau.'
                                            : 'Rien dans cette catégorie pour le moment.'}
                                    </p>
                                </li>
                            )}
                        </ul>
                    </div>
                </main>
            </div>

            {confirmPurgeOpen && (
                <div className="alerts-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="alerts-purge-title">
                    <div className="alerts-modal">
                        <button type="button" className="alerts-modal-close" onClick={() => setConfirmPurgeOpen(false)} aria-label="Fermer">
                            <X size={20} />
                        </button>
                        <h2 id="alerts-purge-title" className="alerts-modal-title">
                            Supprimer toutes les alertes ?
                        </h2>
                        <p className="alerts-modal-text">Cette action est définitive. Toutes vos notifications seront effacées, y compris celles des autres filtres.</p>
                        <div className="alerts-modal-actions">
                            <button type="button" className="alerts-btn alerts-btn--ghost" onClick={() => setConfirmPurgeOpen(false)} disabled={isPurgingAll}>
                                Annuler
                            </button>
                            <button type="button" className="alerts-btn alerts-btn--danger" onClick={deleteAll} disabled={isPurgingAll}>
                                {isPurgingAll ? 'Suppression…' : 'Tout supprimer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationsPage;

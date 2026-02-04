import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Bell,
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
    Briefcase
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import './NotificationsPage.css';

import { useNavigate } from 'react-router-dom';

const NotificationsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [showOptions, setShowOptions] = useState(false);
    const [isMarkingAll, setIsMarkingAll] = useState(false);

    useEffect(() => {
        if (user?.id) {
            loadNotifications();
        }
    }, [user?.id]);

    const loadNotifications = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/students/${user.id}/notifications`);
            setNotifications(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Erreur notifications:', error);
            setLoading(false);
        }
    };

    const markAsRead = async (id) => {
        try {
            await axios.put(`/students/${user.id}/notifications/${id}/read`);
            setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const markAllRead = async () => {
        try {
            setIsMarkingAll(true);
            await axios.put(`/students/${user.id}/notifications/read-all`);
            // Dynamic update with a slight delay for visual feedback
            setTimeout(() => {
                setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                setIsMarkingAll(false);
            }, 600);
        } catch (error) {
            console.error('Error marking all read:', error);
            setIsMarkingAll(false);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'like': return <Heart size={20} className="notif-style-icon like" fill="#ef4444" />;
            case 'comment': return <MessageCircle size={20} className="notif-style-icon comment" />;
            case 'repost': return <Share2 size={20} className="notif-style-icon repost" />;
            case 'follow': return <UserPlus size={20} className="notif-style-icon follow" />;
            case 'group_invitation': return <Users size={20} className="notif-style-icon community" />;
            case 'direct_message': return <MessageSquare size={20} className="notif-style-icon dm" />;
            case 'group_message':
            case 'community_message': return <Briefcase size={20} className="notif-style-icon group" />;
            default: return <Bell size={20} className="notif-style-icon default" />;
        }
    };

    const categoriseNotif = (n) => {
        if (filter === 'all') return true;
        if (filter === 'messages' && n.type === 'direct_message') return true;
        if (filter === 'communities' && (n.type === 'group_invitation' || n.type === 'group_message' || n.type === 'community_message')) return true;
        if (filter === 'interactions' && (n.type === 'like' || n.type === 'comment' || n.type === 'repost')) return true;
        if (filter === 'network' && n.type === 'follow') return true;
        return false;
    };

    const filteredNotifs = notifications.filter(categoriseNotif);

    if (loading) return (
        <div className="notifications-loading">
            <div className="elite-spinner"></div>
            <p>SYNCHRONISATION DE VOTRE RÉSEAU...</p>
        </div>
    );

    return (
        <div className="notifications-page">
            <div className="notif-container">
                <aside className="notif-sidebar">
                    <div className="sidebar-header-elite">
                        <Bell size={24} className="header-icon" />
                        <h2>Notifications</h2>
                    </div>

                    <nav className="notif-nav-pro">
                        <button className={`nav-item-pro ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                            <Zap size={18} />
                            <span>Toutes les notifications</span>
                        </button>
                        <button className={`nav-item-pro ${filter === 'messages' ? 'active' : ''}`} onClick={() => setFilter('messages')}>
                            <MessageSquare size={18} />
                            <span>Messages Directs</span>
                        </button>
                        <button className={`nav-item-pro ${filter === 'communities' ? 'active' : ''}`} onClick={() => setFilter('communities')}>
                            <Users size={18} />
                            <span>Communautés</span>
                        </button>
                        <button className={`nav-item-pro ${filter === 'interactions' ? 'active' : ''}`} onClick={() => setFilter('interactions')}>
                            <Heart size={18} />
                            <span>Interactions</span>
                        </button>
                        <button className={`nav-item-pro ${filter === 'network' ? 'active' : ''}`} onClick={() => setFilter('network')}>
                            <UserPlus size={18} />
                            <span>Mon Réseau</span>
                        </button>
                    </nav>

                    <div className="notif-settings-card shadow-pro">
                        <div className="settings-header">
                            <ShieldCheck size={18} />
                            <strong>Confidentialité</strong>
                        </div>
                        <p>Vos alertes sont chiffrées et sécurisées par Brainet.</p>
                        <button className="settings-btn-lite" onClick={() => navigate('/dashboard/settings')}>
                            <Settings size={14} />
                            Paramètres d'alerte
                        </button>
                    </div>
                </aside>

                <main className="notif-content-area">
                    <header className="content-header-pro shadow-pro">
                        <div className="header-text">
                            <h3>{filter === 'all' ? 'Fil d\'actualité récent' : filter.charAt(0).toUpperCase() + filter.slice(1)}</h3>
                            <p>{filteredNotifs.length} notification{filteredNotifs.length > 1 ? 's' : ''}</p>
                        </div>
                        <div className="header-actions-pro">
                            <button
                                className={`mark-all-read-pro ${isMarkingAll ? 'loading' : ''}`}
                                onClick={markAllRead}
                                disabled={isMarkingAll || filteredNotifs.every(n => n.read)}
                            >
                                {isMarkingAll ? <div className="spinner-mini"></div> : <CheckCircle size={16} />}
                                {isMarkingAll ? 'Traitement...' : 'Tout marquer comme lu'}
                            </button>

                            <div className="relative-menu-container">
                                <button className="more-options-btn" onClick={() => setShowOptions(!showOptions)}>
                                    <MoreHorizontal size={20} />
                                </button>
                                {showOptions && (
                                    <div className="options-dropdown-elite shadow-pro">
                                        <div className="dropdown-item" onClick={loadNotifications}>
                                            Actualiser
                                        </div>
                                        <div className="dropdown-item" onClick={() => setNotifications(notifications.filter(n => !n.read))}>
                                            Supprimer les lues
                                        </div>
                                        <div className="dropdown-item" onClick={() => navigate('/dashboard/settings')}>
                                            Préférences
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </header>

                    <div className="notif-list-pro">
                        {filteredNotifs.length > 0 ? (
                            filteredNotifs.map(n => (
                                <div key={n.id} className={`notif-card-pro ${!n.read ? 'unread' : ''}`} onClick={() => !n.read && markAsRead(n.id)}>
                                    <div className="notif-visual">
                                        <div className="icon-wrapper-elite">
                                            {getIcon(n.type)}
                                        </div>
                                        {!n.read && <div className="unread-dot"></div>}
                                    </div>
                                    <div className="notif-body-pro">
                                        <div className="notif-header-pro">
                                            <span className="notif-title-pro">{n.title}</span>
                                            <span className="notif-time-pro">
                                                <Clock size={12} />
                                                {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: fr })}
                                            </span>
                                        </div>
                                        <p className="notif-message-pro">{n.message}</p>
                                        <div className="notif-footer-pro">
                                            <button className="action-btn-lite">Voir les détails</button>
                                            <button className="delete-btn-lite" onClick={(e) => {
                                                e.stopPropagation();
                                                // Functionality for deleting could be added here
                                            }}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-notif-state shadow-pro">
                                <div className="empty-icon-box-elite">
                                    <Bell size={48} />
                                </div>
                                <h4>Aucune notification</h4>
                                <p>Tout est à jour ! Vous serez alerté dès qu'il se passera quelque chose de nouveau.</p>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default NotificationsPage;

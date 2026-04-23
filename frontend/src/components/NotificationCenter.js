import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    Bell,
    ShieldCheck,
    Users,
    X,
    Heart,
    MessageCircle,
    Share2,
    UserPlus,
    CheckCircle
} from 'lucide-react';
import './NotificationCenter.css';
import { useNavUnread } from '../context/NavUnreadContext';
import { formatNavBadgeText } from '../utils/notificationBuckets';

const NotificationCenter = ({ user, variant = 'nav', mode = 'dropdown' }) => {
    const isIgNav = variant === 'ig';
    const navigate = useNavigate();
    const { buckets, refresh } = useNavUnread();
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [joinNotice, setJoinNotice] = useState(null);
    const joinNoticeTimerRef = useRef(null);

    const showJoinNotice = (message, tone = 'info') => {
        if (joinNoticeTimerRef.current) clearTimeout(joinNoticeTimerRef.current);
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
        return apiMsg || "Code d'accès invalide ou erreur système.";
    };

    useEffect(() => {
        if (user?.id) {
            loadNotifications();
        }
    }, [user?.id]);

    useEffect(() => {
        return () => {
            if (joinNoticeTimerRef.current) clearTimeout(joinNoticeTimerRef.current);
        };
    }, []);

    const loadNotifications = async () => {
        try {
            const response = await axios.get(`/students/${user.id}/notifications`);
            setNotifications(response.data);
            await refresh();
        } catch (error) {
            console.error('Erreur notifications center:', error);
        }
    };

    const handleJoinGroup = async (groupId, notificationId) => {
        const accessCode = window.prompt("Veuillez saisir le code d'accès de votre entreprise pour rejoindre ce cercle :");

        if (!accessCode) return;

        try {
            await axios.post(`/students/${user.id}/groups/${groupId}/join`, { accessCode });
            await axios.put(`/students/${user.id}/notifications/${notificationId}/read`);
            await loadNotifications();
            showJoinNotice("Félicitations ! Vous avez rejoint le cercle d'expertise.", 'success');
        } catch (error) {
            showJoinNotice(getJoinErrorMessage(error), 'error');
        }
    };

    const markAsRead = async (notificationId) => {
        try {
            await axios.put(`/students/${user.id}/notifications/${notificationId}/read`);
            await loadNotifications();
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await axios.put(`/students/${user.id}/notifications/read-all`);
            await loadNotifications();
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'like': return <Heart size={14} className="notif-type-icon like" fill="#ef4444" />;
            case 'comment': return <MessageCircle size={14} className="notif-type-icon comment" />;
            case 'repost': return <Share2 size={14} className="notif-type-icon repost" />;
            case 'follow': return <UserPlus size={14} className="notif-type-icon follow" />;
            case 'group_invitation': return <Users size={14} className="notif-type-icon group" />;
            default: return <Bell size={14} className="notif-type-icon default" />;
        }
    };

    const handleClick = () => {
        if (mode === 'page') {
            navigate('/dashboard/notifications');
        } else {
            const next = !showNotifications;
            setShowNotifications(next);
            if (next) loadNotifications();
        }
    };

    const alertBadgeText = formatNavBadgeText(buckets.alerts);

    if (!user?.id) {
        return null;
    }

    return (
        <div className={`notification-center-v2 ${variant}`}>
            <button
                type="button"
                className={`notif-trigger-pro ${isIgNav ? 'notif-trigger-ig' : ''} ${showNotifications ? 'active' : ''}`}
                onClick={handleClick}
                aria-label="Notifications"
            >
                {isIgNav ? (
                    <Bell size={22} strokeWidth={1.85} className="notif-bell-nav-ig" aria-hidden />
                ) : (
                    <Bell size={variant === 'feed' ? 18 : 22} />
                )}
                {alertBadgeText ? (
                    <span className="notif-badge-elite">{alertBadgeText}</span>
                ) : null}
            </button>

            {showNotifications && mode === 'dropdown' && (
                <div className="notif-dropdown-elite blur-background">
                    <div className="notif-header-elite">
                        <div className="header-title-stack">
                            <h4>Alertes Brainet</h4>
                            <span>{notifications.filter((n) => !n.read).length} non lues</span>
                        </div>
                        <div className="header-actions">
                            {notifications.filter((n) => !n.read).length > 0 && (
                                <button className="mark-all-btn" title="Tout marquer comme lu" onClick={handleMarkAllAsRead}>
                                    <CheckCircle size={16} />
                                </button>
                            )}
                            <button className="notif-close-btn" onClick={() => setShowNotifications(false)}>
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    <div className="notif-body-elite">
                        {joinNotice && (
                            <div className={`notif-join-notice notif-join-notice--${joinNotice.tone}`} role="status" aria-live="polite">
                                {joinNotice.message}
                            </div>
                        )}
                        {notifications.length === 0 ? (
                            <div className="notif-empty-elite">
                                <ShieldCheck size={28} className="shield-icon" />
                                <p>Système à jour</p>
                            </div>
                        ) : (
                            <div className="notif-list-scroll">
                                {notifications.map(n => (
                                    <div key={n.id} className={`notif-item-elite ${n.read ? 'read' : 'unread'}`} onClick={() => !n.read && markAsRead(n.id)}>
                                        <div className="notif-icon-box">
                                            {getIcon(n.type)}
                                        </div>
                                        <div className="notif-item-content">
                                            <div className="notif-title-row">
                                                <span className="notif-title">{n.title}</span>
                                                <span className="notif-time">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                            <p className="notif-msg">{n.message}</p>

                                            {!n.read && n.type === 'group_invitation' && (
                                                <button className="notif-join-btn" onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleJoinGroup(n.group_id, n.id);
                                                }}>
                                                    <Users size={12} /> Rejoindre le cercle
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationCenter;


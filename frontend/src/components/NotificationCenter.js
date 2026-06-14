import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
    Check,
    XCircle
} from 'lucide-react';
import './NotificationCenter.css';
import { useNavUnread } from '../context/NavUnreadContext';
import { formatNavBadgeText } from '../utils/notificationBuckets';

const NotificationCenter = ({ user, variant = 'nav', mode = 'dropdown' }) => {
    const isIgNav = variant === 'ig';
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
    const navigate = useNavigate();
    const { buckets, refresh } = useNavUnread();
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        if (user?.id) {
            loadNotifications();
        }
    }, [user?.id]);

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
            alert("Félicitations ! Vous avez rejoint le cercle d'expertise.");
        } catch (error) {
            alert(error.response?.data?.error || "Code d'accès invalide ou erreur système.");
        }
    };

    // Répondre à une invitation collab (accepter ou refuser)
    const [collabResponding, setCollabResponding] = useState(new Set());

    const handleCollabRespond = async (postId, notificationId, response) => {
        if (collabResponding.has(notificationId)) return;
        setCollabResponding(prev => new Set(prev).add(notificationId));
        try {
            await axios.post(`/social/posts/${postId}/collab/respond`, {
                userId:   user.id,
                userType: 'student',
                response,
            });
            await axios.put(`/students/${user.id}/notifications/${notificationId}/read`);
            await loadNotifications();
        } catch (error) {
            console.error('Collab respond error:', error);
        } finally {
            setCollabResponding(prev => {
                const next = new Set(prev);
                next.delete(notificationId);
                return next;
            });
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
            // Appel asynchrone sans attendre (fire and forget) pour la fluidité UI
            axios.put(`/students/${user.id}/notifications/read-all`).catch(e => {
                console.warn('Silent notification update error:', e.message);
            });
            
            // Mise à jour immédiate de l'UI locale
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            await refresh();
        } catch (error) {
            // On ne bloque pas l'utilisateur pour une erreur de marquage
            console.warn('Error in local markAllAsRead:', error);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'like': return <Heart size={14} className="notif-type-icon like" fill="#ef4444" />;
            case 'like_moment': return <Heart size={14} className="notif-type-icon like" fill="#fe2c55" />;
            case 'comment': return <MessageCircle size={14} className="notif-type-icon comment" />;
            case 'comment_moment': return <MessageCircle size={14} className="notif-type-icon comment" style={{ color: '#fe2c55' }} />;
            case 'repost': return <Share2 size={14} className="notif-type-icon repost" />;
            case 'follow': return <UserPlus size={14} className="notif-type-icon follow" />;
            case 'group_invitation': return <Users size={14} className="notif-type-icon group" />;
            case 'certification': return <span style={{ fontSize: 14 }}>🏆</span>;
            case 'collab_invite':
            case 'collab_accepted':
            case 'collab_refused':
            case 'collab_published': return <Users size={14} className="notif-type-icon collab" />;
            default: return <Bell size={14} className="notif-type-icon default" />;
        }
    };

    const handleClick = () => {
        if (mode === 'page') {
            navigate('/dashboard/notifications');
            handleMarkAllAsRead();
        } else {
            const next = !showNotifications;
            setShowNotifications(next);
            if (next) {
                loadNotifications();
                handleMarkAllAsRead();
            }
        }
    };

    const alertBadgeText = formatNavBadgeText(buckets.alerts);

    if (!user?.id) {
        return null;
    }

    const notificationContent = (
        <div className={`notif-body-elite ${isMobile ? 'notif-body-sheet' : ''}`}>
            {notifications.length === 0 ? (
                <div className="notif-empty-elite">
                    <ShieldCheck size={28} className="shield-icon" />
                    <p>Système à jour</p>
                </div>
            ) : (
                <div className="notif-list-scroll">
                    {notifications.map(n => (
        <div key={n.id} className={`notif-item-elite ${n.read ? 'read' : 'unread'} ${['certification','like_moment','comment_moment'].includes(n.type) && n.resource_id ? 'notif-item-clickable' : ''}`}
                            onClick={() => {
                                if (!n.read) markAsRead(n.id);
                                if (n.type === 'certification' && n.resource_id) {
                                    setShowNotifications(false);
                                    navigate(`/dashboard?postId=${n.resource_id}`);
                                }
                                if ((n.type === 'like_moment' || n.type === 'comment_moment') && n.resource_id) {
                                    setShowNotifications(false);
                                    navigate(`/dashboard/moments?momentId=${n.resource_id}`);
                                }
                            }}
                            style={['certification','like_moment','comment_moment'].includes(n.type) && n.resource_id ? { cursor: 'pointer' } : {}}
                        >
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

                                {!n.read && n.type === 'collab_invite' && n.resource_id && (
                                    <div className="notif-collab-actions">
                                        <button
                                            className="notif-collab-btn notif-collab-btn--accept"
                                            disabled={collabResponding.has(n.id)}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleCollabRespond(n.resource_id, n.id, 'accepted');
                                            }}
                                        >
                                            <Check size={12} />
                                            {collabResponding.has(n.id) ? '…' : 'Accepter'}
                                        </button>
                                        <button
                                            className="notif-collab-btn notif-collab-btn--refuse"
                                            disabled={collabResponding.has(n.id)}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleCollabRespond(n.resource_id, n.id, 'refused');
                                            }}
                                        >
                                            <XCircle size={12} />
                                            Refuser
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    const notificationPanel = showNotifications && mode === 'dropdown' ? (
        isMobile ? createPortal(
            <>
                <div className="sheet-backdrop-elite" onClick={() => setShowNotifications(false)} />
                <div className="bottom-sheet-elite notification-sheet-elite">
                    <div className="sheet-handle-elite" />
                    <div className="sheet-header-elite">
                        <h3>Alertes Brainet</h3>
                        <div className="header-actions">
                            <button className="close-sheet-btn-elite" onClick={() => setShowNotifications(false)}>
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                    <div className="sheet-content-elite">
                        <p className="sheet-section-label-elite">
                            {notifications.filter((n) => !n.read).length} non lues
                        </p>
                        {notificationContent}
                    </div>
                </div>
            </>,
            document.body
        ) : (
            <div className="notif-dropdown-elite blur-background">
                <div className="notif-header-elite">
                    <div className="header-title-stack">
                        <h4>Alertes Brainet</h4>
                        <span>{notifications.filter((n) => !n.read).length} non lues</span>
                    </div>
                    <div className="header-actions">
                        <button className="notif-close-btn" onClick={() => setShowNotifications(false)}>
                            <X size={16} />
                        </button>
                    </div>
                </div>
                {notificationContent}
            </div>
        )
    ) : null;

    return (
        <div className={`notification-center-v2 ${variant}`}>
            <button
                type="button"
                className={`notif-trigger-pro ${isIgNav ? 'notif-trigger-ig' : ''} ${showNotifications ? 'active' : ''}`}
                onClick={handleClick}
                aria-label="Notifications"
            >
                {isIgNav ? (
                    <Bell size={20} strokeWidth={1.85} className="notif-bell-nav-ig" aria-hidden />
                ) : (
                    <Bell size={variant === 'feed' ? 18 : 22} />
                )}
                {alertBadgeText ? (
                    <span className="notif-badge-elite">{alertBadgeText}</span>
                ) : null}
            </button>
            {notificationPanel}
        </div>
    );
};

export default NotificationCenter;


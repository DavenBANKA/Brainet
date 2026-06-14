import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavUnread } from '../context/NavUnreadContext';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, Trash2, Loader, AlertCircle, Check } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './NotificationsListPage.css';

/* ---- Label d'action selon le type ---- */
const actionLabel = (type, lang) => {
  const map = {
    like:      lang === 'en' ? 'liked'      : 'a aimé',
    comment:   lang === 'en' ? 'commented'  : 'a commenté',
    follow:    lang === 'en' ? 'followed you' : 'vous suit',
    repost:    lang === 'en' ? 'reposted'   : 'a partagé',
    message:   lang === 'en' ? 'sent a message' : 'vous a envoyé un message',
    system:    lang === 'en' ? 'system'     : 'système',
  };
  return map[type] || (lang === 'en' ? 'notified you' : 'vous a notifié');
};

/* ---- Initiales depuis un nom ---- */
const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

/* ---- Couleur de fond avatar selon type ---- */
const avatarBg = (type) => {
  const map = {
    like:    '#fef2f2',
    comment: '#eff6ff',
    follow:  '#f5f3ff',
    repost:  '#f0fdf4',
    message: '#fffbeb',
    system:  '#f0f9ff',
  };
  return map[type] || '#f8fafc';
};
const avatarColor = (type) => {
  const map = {
    like:    '#ef4444',
    comment: '#3b82f6',
    follow:  '#8b5cf6',
    repost:  '#10b981',
    message: '#f59e0b',
    system:  '#0ea5e9',
  };
  return map[type] || '#64748b';
};

const NotificationsListPage = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { clearSection } = useNavUnread();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 2800);
  };

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const { data } = await axios.get(`/students/${user.id}/notifications`);
      setNotifications(data || []);
    } catch (err) {
      console.error('Erreur chargement notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  // Effacer le badge alertes dès l'entrée dans les notifications
  useEffect(() => {
    clearSection('alerts');
  }, [clearSection]);

  const handleDelete = async (notifId) => {
    setDeletingId(notifId);
    try {
      await axios.delete(`/students/${user.id}/notifications/${notifId}`);
      setNotifications(prev => prev.filter(n => n.id !== notifId));
    } catch {
      showToast(language === 'en' ? 'Error deleting' : 'Erreur lors de la suppression', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    setConfirmAll(false);
    try {
      await axios.delete(`/students/${user.id}/notifications/all`);
      setNotifications([]);
      showToast(language === 'en' ? 'All notifications deleted' : 'Toutes les notifications supprimées');
    } catch {
      showToast(language === 'en' ? 'Error' : 'Erreur', 'error');
    } finally {
      setDeletingAll(false);
    }
  };

  const formatTime = (date) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: false, locale: language === 'fr' ? fr : undefined });
    } catch { return ''; }
  };

  return (
    <div className="nlist-page">
      {/* Header */}
      <header className="nlist-header">
        <button className="nlist-back-btn" onClick={() => navigate(-1)}>
          <ChevronLeft size={22} />
        </button>
        <h1 className="nlist-title">{t('info_notifications')}</h1>
        {notifications.length > 0 ? (
          <button className="nlist-delete-all-btn" onClick={() => setConfirmAll(true)} disabled={deletingAll}>
            {deletingAll ? <Loader size={16} className="nlist-spinner" /> : <Trash2 size={16} />}
          </button>
        ) : <div style={{ width: 36 }} />}
      </header>

      <div className="nlist-body">
        {loading ? (
          <div className="nlist-loading">
            <Loader size={24} className="nlist-spinner" />
          </div>
        ) : notifications.length === 0 ? (
          /* ---- EMPTY STATE — image notif ---- */
          <div className="nlist-empty">
            <div className="nlist-empty-bell-wrap">
              <img
                src={`${process.env.PUBLIC_URL || ''}/notif.png`}
                alt="Aucune notification"
                className="nlist-empty-img"
              />
            </div>
            <h2 className="nlist-empty-title">
              {language === 'en' ? 'Nothing to display here!' : 'Rien à afficher ici !'}
            </h2>
            <p className="nlist-empty-sub">
              {language === 'en'
                ? "We'll notify you once we have new notifications."
                : 'Nous vous notifierons dès que vous aurez de nouvelles alertes.'}
            </p>
          </div>
        ) : (
          <ul className="nlist-list">
            {notifications.map(notif => {
              const senderName = notif.sender_name || notif.title || 'Brainet';
              const senderAvatar = notif.sender_avatar || null;
              const action = actionLabel(notif.type, language);
              const content = notif.message || '';
              const isUnread = !notif.is_read;

              return (
                <li key={notif.id} className={`nlist-item ${isUnread ? 'nlist-item--unread' : ''}`}>
                  {/* Avatar */}
                  <div
                    className="nlist-avatar"
                    style={{ background: avatarBg(notif.type), color: avatarColor(notif.type) }}
                  >
                    {senderAvatar ? (
                      <img src={getAvatarUrl(senderAvatar)} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <span>{getInitials(senderName)}</span>
                    )}
                  </div>

                  {/* Contenu */}
                  <div className="nlist-item-content">
                    <p className="nlist-item-text">
                      <span className="nlist-item-name">{senderName}</span>
                      {' '}
                      <span className="nlist-item-action">{action}</span>
                      {content ? (
                        <> <span className="nlist-item-target">{content}</span></>
                      ) : null}
                    </p>
                    <span className="nlist-item-time">{formatTime(notif.created_at)}</span>
                  </div>

                  {/* Supprimer */}
                  <button
                    className="nlist-item-delete"
                    onClick={() => handleDelete(notif.id)}
                    disabled={deletingId === notif.id}
                  >
                    {deletingId === notif.id
                      ? <Loader size={13} className="nlist-spinner" />
                      : <Trash2 size={13} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Confirmation */}
      {confirmAll && (
        <div className="nlist-confirm-overlay" onClick={() => setConfirmAll(false)}>
          <div className="nlist-confirm-sheet" onClick={e => e.stopPropagation()}>
            <p className="nlist-confirm-title">{t('notif_confirm_title')}</p>
            <p className="nlist-confirm-sub">{t('notif_confirm_text')}</p>
            <div className="nlist-confirm-actions">
              <button className="nlist-confirm-cancel" onClick={() => setConfirmAll(false)}>{t('notif_cancel')}</button>
              <button className="nlist-confirm-ok" onClick={handleDeleteAll}>{t('notif_delete_confirm')}</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className={`nlist-toast ${toast.type === 'error' ? 'nlist-toast--error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default NotificationsListPage;

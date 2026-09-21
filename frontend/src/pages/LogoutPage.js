import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { auth } from '../firebase/firebaseConfig';
import { getAvatarUrl } from '../utils/imageUtils';
import {
  ChevronLeft,
  LogOut,
  ShieldCheck,
  Bell,
  Smartphone,
  Lock,
  AlertCircle
} from 'lucide-react';
import './LogoutPage.css';

const LogoutPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  const isEn = language === 'en';

  // Utiliser Firebase en temps réel — pas le cache localStorage
  const firebaseUser = auth.currentUser;
  const displayEmail = firebaseUser?.email || '';
  const displayName = firebaseUser?.displayName ||
    [user?.firstName || user?.first_name, user?.lastName || user?.last_name]
      .filter(Boolean).join(' ') ||
    displayEmail.split('@')[0] ||
    '?';

  // Avatar uploadé sur Brainet en priorité, puis photo Google en fallback
  const rawAvatar = user?.avatar_url || firebaseUser?.photoURL || null;
  const avatarSrc = rawAvatar ? getAvatarUrl(rawAvatar) : null;

  const initials = displayName?.[0]?.toUpperCase() || '?';

  const handleLogout = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setLoading(true);
    await logout();
    navigate('/login');
  };

  const items = [
    {
      icon: ShieldCheck,
      color: '#16a34a',
      title: isEn ? 'Your data stays safe' : 'Vos données restent sécurisées',
      desc: isEn
        ? 'Your personal information and posts are preserved. You can log back in at any time.'
        : 'Vos informations personnelles et publications sont conservées. Vous pouvez vous reconnecter à tout moment.'
    },
    {
      icon: Bell,
      color: '#f59e0b',
      title: isEn ? 'Notifications paused' : 'Notifications en pause',
      desc: isEn
        ? 'You will stop receiving push notifications on this device until you log back in.'
        : "Vous ne recevrez plus de notifications push sur cet appareil jusqu'à votre prochaine connexion."
    },
    {
      icon: Smartphone,
      color: '#0ea5e9',
      title: isEn ? 'This device only' : 'Cet appareil uniquement',
      desc: isEn
        ? 'Logging out only affects this device. Your other sessions remain active.'
        : 'La déconnexion ne concerne que cet appareil. Vos autres sessions restent actives.'
    },
    {
      icon: Lock,
      color: '#8b5cf6',
      title: isEn ? 'Session closed' : 'Session fermée',
      desc: isEn
        ? 'Your session token will be invalidated immediately for security.'
        : 'Votre jeton de session sera invalidé immédiatement pour votre sécurité.'
    }
  ];

  return (
    <div className="logout-page">
      <header className="logout-header">
        <button className="logout-back-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ChevronLeft size={22} />
        </button>
        <h1 className="logout-title">{isEn ? 'Log out' : 'Déconnexion'}</h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="logout-body">
        {/* Carte utilisateur — données Firebase temps réel */}
        <div className="logout-user-card">
          <div className="logout-user-avatar">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt=""
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="logout-user-info">
            <p className="logout-user-name">{displayName}</p>
            <p className="logout-user-email">{displayEmail}</p>
          </div>
        </div>

        {/* Informations */}
        <div className="logout-items">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="logout-item">
                <div className="logout-item-icon" style={{ background: `${item.color}15`, color: item.color }}>
                  <Icon size={20} strokeWidth={2} />
                </div>
                <div className="logout-item-text">
                  <p className="logout-item-title">{item.title}</p>
                  <p className="logout-item-desc">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {confirming && (
          <div className="logout-confirm-banner">
            <AlertCircle size={16} />
            <span>
              {isEn ? 'Click again to confirm logout.' : 'Cliquez à nouveau pour confirmer la déconnexion.'}
            </span>
          </div>
        )}

        <button
          className={`logout-btn ${confirming ? 'logout-btn--confirm' : ''}`}
          onClick={handleLogout}
          disabled={loading}
        >
          {loading ? <span className="logout-spinner" /> : <LogOut size={18} />}
          {loading
            ? (isEn ? 'Logging out…' : 'Déconnexion…')
            : confirming
              ? (isEn ? 'Confirm logout' : 'Confirmer la déconnexion')
              : (isEn ? 'Log out' : 'Se déconnecter')}
        </button>

        {confirming && (
          <button className="logout-cancel-btn" onClick={() => setConfirming(false)}>
            {isEn ? 'Cancel' : 'Annuler'}
          </button>
        )}
      </div>
    </div>
  );
};

export default LogoutPage;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase/firebaseConfig';
import {
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth';
import {
  ChevronLeft,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
  AlertCircle,
  Loader,
  KeyRound
} from 'lucide-react';
import './SecurityPage.css';

import { useLanguage } from '../context/LanguageContext';

const SecurityPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Utiliser l'email Firebase en temps réel (pas le cache)
  const currentEmail = auth.currentUser?.email || user?.email || '';

  const isGoogleUser = user?.auth_provider === 'google' ||
    auth.currentUser?.providerData?.some(p => p.providerId === 'google.com');
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3200);
  };

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleShow = (key) => {
    setShow(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      showToast('Veuillez remplir tous les champs', 'error');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      showToast('Les mots de passe ne correspondent pas', 'error');
      return;
    }
    if (form.newPassword.length < 6) {
      showToast('Le mot de passe doit faire au moins 6 caractères', 'error');
      return;
    }
    if (form.newPassword === form.currentPassword) {
      showToast('Le nouveau mot de passe doit être différent', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const credential = EmailAuthProvider.credential(currentEmail, form.currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, form.newPassword);
      showToast('Mot de passe mis à jour avec succès');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      console.error('Password update error:', err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        showToast('Mot de passe actuel incorrect', 'error');
      } else if (err.code === 'auth/too-many-requests') {
        showToast('Trop de tentatives. Réessayez plus tard.', 'error');
      } else {
        showToast('Erreur lors de la mise à jour', 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };


  const passwordStrength = (pwd) => {
    if (!pwd) return null;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: 'Faible', color: '#ef4444', width: '25%' };
    if (score === 2) return { label: 'Moyen', color: '#f59e0b', width: '50%' };
    if (score === 3) return { label: 'Bon', color: '#3b82f6', width: '75%' };
    return { label: 'Fort', color: '#10b981', width: '100%' };
  };

  const strength = passwordStrength(form.newPassword);

  return (
    <div className="security-page">
      {/* Header */}
      <header className="security-header">
        <button className="security-back-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ChevronLeft size={22} />
        </button>
        <h1 className="security-title">{t('security_title')}</h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="security-body">

        {/* Statut de sécurité */}
        <div className="security-status-card">
          <ShieldCheck size={22} className="security-status-icon" />
          <div className="security-status-text">
            <span className="security-status-label">{t('security_secured')}</span>
            <span className="security-status-sub">{currentEmail}</span>
          </div>
        </div>

        {/* Changement de mot de passe */}
        {isGoogleUser ? (
          <div className="security-google-notice">
            <KeyRound size={20} />
            <div>
              <p className="security-google-title">{t('security_google_title')}</p>
              <p className="security-google-sub">{t('security_google_sub')}</p>
            </div>
          </div>
        ) : (
          <form className="security-form" onSubmit={handleSubmit} noValidate>
            <h2 className="security-section-title">{t('security_change_pwd')}</h2>

            {/* Mot de passe actuel */}
            <div className="security-field">
              <label className="security-label" htmlFor="currentPassword">{t('security_current_pwd')}</label>
              <div className="security-input-wrap">
                <Lock size={16} className="security-input-icon" />
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={show.current ? 'text' : 'password'}
                  className="security-input"
                  value={form.currentPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="security-eye-btn"
                  onClick={() => toggleShow('current')}
                  aria-label="Afficher/masquer"
                >
                  {show.current ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Nouveau mot de passe */}
            <div className="security-field">
              <label className="security-label" htmlFor="newPassword">{t('security_new_pwd')}</label>
              <div className="security-input-wrap">
                <Lock size={16} className="security-input-icon" />
                <input
                  id="newPassword"
                  name="newPassword"
                  type={show.new ? 'text' : 'password'}
                  className="security-input"
                  value={form.newPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="security-eye-btn"
                  onClick={() => toggleShow('new')}
                  aria-label="Afficher/masquer"
                >
                  {show.new ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Barre de force */}
              {strength && (
                <div className="security-strength">
                  <div className="security-strength-bar">
                    <div
                      className="security-strength-fill"
                      style={{ width: strength.width, background: strength.color }}
                    />
                  </div>
                  <span className="security-strength-label" style={{ color: strength.color }}>
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Confirmer */}
            <div className="security-field">
              <label className="security-label" htmlFor="confirmPassword">{t('security_confirm_pwd')}</label>
              <div className="security-input-wrap">
                <Lock size={16} className="security-input-icon" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={show.confirm ? 'text' : 'password'}
                  className="security-input"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="security-eye-btn"
                  onClick={() => toggleShow('confirm')}
                  aria-label="Afficher/masquer"
                >
                  {show.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Match indicator */}
              {form.confirmPassword && (
                <p className={`security-match ${form.newPassword === form.confirmPassword ? 'ok' : 'no'}`}>
                {form.newPassword === form.confirmPassword ? t('security_match') : t('security_no_match')}
              </p>
              )}
            </div>

            <button type="submit" className="security-save-btn" disabled={isSaving}>
              {isSaving ? (
                <><Loader size={18} className="security-spinner" /> {t('security_updating')}</>
              ) : (
                <><Check size={18} /> {t('security_update')}</>
              )}
            </button>
          </form>
        )}

        {/* Déconnexion supprimée */}

      </div>

      {/* Toast */}
      {toast.show && (
        <div className={`security-toast ${toast.type === 'error' ? 'security-toast--error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default SecurityPage;

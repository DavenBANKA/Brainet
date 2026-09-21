import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { auth } from '../firebase/firebaseConfig';
import { deleteUser, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import axios from 'axios';
import {
  ChevronLeft,
  Trash2,
  AlertTriangle,
  FileText,
  Users,
  MessageSquare,
  BookOpen,
  ShieldOff,
  Eye,
  EyeOff
} from 'lucide-react';
import './DeleteAccountPage.css';

const DeleteAccountPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [step, setStep] = useState(1); // 1: info, 2: confirm password, 3: final confirm
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isGoogleUser = auth.currentUser?.providerData?.some(p => p.providerId === 'google.com');

  const consequences = [
    {
      icon: FileText,
      color: '#ef4444',
      title: isEn ? 'All your posts deleted' : 'Tous vos posts supprimés',
      desc: isEn
        ? 'All your publications, comments and reposts will be permanently removed.'
        : 'Toutes vos publications, commentaires et reposts seront définitivement supprimés.'
    },
    {
      icon: Users,
      color: '#f59e0b',
      title: isEn ? 'Network lost' : 'Réseau perdu',
      desc: isEn
        ? 'Your followers and subscriptions will be deleted. You will no longer appear in searches.'
        : 'Vos abonnés et abonnements seront supprimés. Vous n\'apparaîtrez plus dans les recherches.'
    },
    {
      icon: MessageSquare,
      color: '#8b5cf6',
      title: isEn ? 'Messages deleted' : 'Messages supprimés',
      desc: isEn
        ? 'All your direct messages and conversations will be permanently erased.'
        : 'Tous vos messages directs et conversations seront définitivement effacés.'
    },
    {
      icon: BookOpen,
      color: '#0ea5e9',
      title: isEn ? 'Course progress lost' : 'Progression de cours perdue',
      desc: isEn
        ? 'Your course enrollments, progress and certificates will be deleted.'
        : 'Vos inscriptions aux cours, votre progression et vos certificats seront supprimés.'
    },
    {
      icon: ShieldOff,
      color: '#64748b',
      title: isEn ? 'Irreversible action' : 'Action irréversible',
      desc: isEn
        ? 'This deletion is permanent. It is impossible to recover your account or data afterwards.'
        : 'Cette suppression est définitive. Il est impossible de récupérer votre compte ou vos données ensuite.'
    }
  ];

  const handleNext = () => {
    if (isGoogleUser) {
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleReauth = async () => {
    if (!password.trim()) {
      setError(isEn ? 'Please enter your password.' : 'Veuillez entrer votre mot de passe.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
      await reauthenticateWithCredential(auth.currentUser, credential);
      setStep(3);
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError(isEn ? 'Incorrect password.' : 'Mot de passe incorrect.');
      } else {
        setError(isEn ? 'Authentication error.' : 'Erreur d\'authentification.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      const uid = user?.uid || user?.id;

      // 1. Supprimer les données backend
      await axios.delete(`/students/${uid}/account`);

      // 2. Supprimer le compte Firebase
      if (auth.currentUser) {
        await deleteUser(auth.currentUser);
      }

      // 3. Nettoyer le contexte et rediriger
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Erreur suppression compte:', err);
      setError(
        isEn
          ? 'An error occurred. Please try again.'
          : 'Une erreur est survenue. Veuillez réessayer.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="delete-page">
      <header className="delete-header">
        <button className="delete-back-btn" onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)}>
          <ChevronLeft size={22} />
        </button>
        <h1 className="delete-title">
          {isEn ? 'Delete account' : 'Supprimer le compte'}
        </h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="delete-body">

        {/* STEP 1 — Conséquences */}
        {step === 1 && (
          <>
            {/* Warning banner */}
            <div className="delete-warning-banner">
              <AlertTriangle size={20} />
              <div>
                <p className="delete-warning-title">
                  {isEn ? 'Warning — permanent action' : 'Attention — action permanente'}
                </p>
                <p className="delete-warning-sub">
                  {isEn
                    ? 'Deleting your account is irreversible. Read the consequences carefully.'
                    : 'La suppression de votre compte est irréversible. Lisez attentivement les conséquences.'}
                </p>
              </div>
            </div>

            {/* Conséquences */}
            <div className="delete-consequences">
              {consequences.map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="delete-consequence-item">
                    <div className="delete-consequence-icon" style={{ background: `${item.color}15`, color: item.color }}>
                      <Icon size={18} strokeWidth={2} />
                    </div>
                    <div className="delete-consequence-text">
                      <p className="delete-consequence-title">{item.title}</p>
                      <p className="delete-consequence-desc">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <button className="delete-next-btn" onClick={handleNext}>
              {isEn ? 'I understand, continue' : 'Je comprends, continuer'}
            </button>
          </>
        )}

        {/* STEP 2 — Confirmation mot de passe */}
        {step === 2 && (
          <>
            <div className="delete-step-info">
              <p className="delete-step-title">
                {isEn ? 'Confirm your identity' : 'Confirmez votre identité'}
              </p>
              <p className="delete-step-desc">
                {isEn
                  ? 'Enter your password to confirm the deletion of your account.'
                  : 'Entrez votre mot de passe pour confirmer la suppression de votre compte.'}
              </p>
            </div>

            <div className="delete-field">
              <label className="delete-label">
                {isEn ? 'Current password' : 'Mot de passe actuel'}
              </label>
              <div className="delete-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="delete-input"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="delete-eye-btn"
                  onClick={() => setShowPassword(v => !v)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {error && <p className="delete-error">{error}</p>}
            </div>

            <button className="delete-next-btn" onClick={handleReauth} disabled={loading}>
              {loading
                ? (isEn ? 'Verifying…' : 'Vérification…')
                : (isEn ? 'Confirm' : 'Confirmer')}
            </button>
          </>
        )}

        {/* STEP 3 — Confirmation finale */}
        {step === 3 && (
          <>
            <div className="delete-final-warning">
              <div className="delete-final-icon">
                <Trash2 size={32} strokeWidth={1.5} />
              </div>
              <p className="delete-final-title">
                {isEn ? 'Last confirmation' : 'Dernière confirmation'}
              </p>
              <p className="delete-final-desc">
                {isEn
                  ? `You are about to permanently delete the account "${user?.email}". This action cannot be undone.`
                  : `Vous êtes sur le point de supprimer définitivement le compte "${user?.email}". Cette action est irréversible.`}
              </p>
            </div>

            {error && <p className="delete-error delete-error--center">{error}</p>}

            <button
              className="delete-confirm-btn"
              onClick={handleDelete}
              disabled={loading}
            >
              {loading ? (
                <span className="delete-spinner" />
              ) : (
                <Trash2 size={18} />
              )}
              {loading
                ? (isEn ? 'Deleting…' : 'Suppression…')
                : (isEn ? 'Delete my account permanently' : 'Supprimer définitivement mon compte')}
            </button>

            <button className="delete-cancel-btn" onClick={() => setStep(1)} disabled={loading}>
              {isEn ? 'Cancel' : 'Annuler'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default DeleteAccountPage;

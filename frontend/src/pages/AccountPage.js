import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
  ChevronLeft,
  User,
  Mail,
  MapPin,
  FileText,
  Briefcase,
  Camera,
  Save,
  Check,
  AlertCircle,
  Loader
} from 'lucide-react';
import { auth } from '../firebase/firebaseConfig';
import { getAvatarUrl } from '../utils/imageUtils';
import './AccountPage.css';

import { useLanguage } from '../context/LanguageContext';

const AccountPage = () => {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    headline: '',
    bio: '',
    location: ''
  });

  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Initialiser le formulaire avec les données utilisateur
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || user.first_name || '',
        lastName: user.lastName || user.last_name || '',
        email: auth.currentUser?.email || user.email || '',
        headline: user.headline || '',
        bio: user.bio || '',
        location: user.location || ''
      });
    }
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Prévisualisation immédiate
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target.result);
    reader.readAsDataURL(file);

    setIsUploadingAvatar(true);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('userId', user.id || user.uid);
      formDataUpload.append('userType', 'student');
      formDataUpload.append('avatar', file);

      const res = await axios.post('/upload/avatar', formDataUpload);
      if (res.data?.url) {
        updateUser({ avatar_url: res.data.url });
        showToast('Photo de profil mise à jour');
      }
    } catch (err) {
      console.error('Erreur upload avatar:', err);
      showToast("Erreur lors de l'envoi de la photo", 'error');
      setAvatarPreview(null);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim()) {
      showToast('Le prénom est requis', 'error');
      return;
    }

    setIsSaving(true);
    try {
      await axios.put(`/students/${user.id || user.uid}/profile`, {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        headline: formData.headline.trim(),
        bio: formData.bio.trim(),
        location: formData.location.trim()
      });

      // Mettre à jour le contexte global → se propage partout
      updateUser({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        displayName: `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim(),
        headline: formData.headline.trim(),
        bio: formData.bio.trim(),
        location: formData.location.trim()
      });

      showToast('Profil mis à jour avec succès');
    } catch (err) {
      console.error('Erreur mise à jour profil:', err);
      showToast('Erreur lors de la mise à jour', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const avatarSrc = avatarPreview || getAvatarUrl(user?.avatar_url);
  const initials = `${formData.firstName?.[0] || ''}${formData.lastName?.[0] || ''}`.toUpperCase() || 'U';

  return (
    <div className="account-page">
      {/* Header */}
      <header className="account-header">
        <button className="account-back-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ChevronLeft size={22} />
        </button>
        <h1 className="account-title">{t('account_title')}</h1>
        <div style={{ width: 36 }} />
      </header>

      <div className="account-body">
        {/* Avatar */}
        <div className="account-avatar-section">
          <button
            className="account-avatar-btn"
            onClick={handleAvatarClick}
            aria-label="Changer la photo de profil"
            disabled={isUploadingAvatar}
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt="Avatar" className="account-avatar-img" />
            ) : (
              <div className="account-avatar-placeholder">{initials}</div>
            )}
            <div className="account-avatar-overlay">
              {isUploadingAvatar ? (
                <Loader size={18} className="account-avatar-spinner" />
              ) : (
                <Camera size={18} />
              )}
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            style={{ display: 'none' }}
          />
          <p className="account-avatar-hint">{t('account_photo_hint')}</p>
        </div>

        {/* Formulaire */}
        <form className="account-form" onSubmit={handleSave} noValidate>

          {/* Nom & Prénom */}
          <div className="account-form-row">
            <div className="account-field">
              <label className="account-label" htmlFor="firstName">
                <User size={13} /> {t('account_first_name')}
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                className="account-input"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="Votre prénom"
                autoComplete="given-name"
              />
            </div>
            <div className="account-field">
              <label className="account-label" htmlFor="lastName">
                <User size={13} /> {t('account_last_name')}
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                className="account-input"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Votre nom"
                autoComplete="family-name"
              />
            </div>
          </div>

          {/* Email (lecture seule) */}
          <div className="account-field">
            <label className="account-label" htmlFor="email">
              <Mail size={13} /> {t('account_email')}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="account-input account-input--readonly"
              value={formData.email}
              readOnly
              tabIndex={-1}
            />
          </div>

          {/* Titre / Headline */}
          <div className="account-field">
            <label className="account-label" htmlFor="headline">
              <Briefcase size={13} /> {t('account_headline')}
            </label>
            <input
              id="headline"
              name="headline"
              type="text"
              className="account-input"
              value={formData.headline}
              onChange={handleChange}
              placeholder="Ex : Étudiant en informatique"
              maxLength={100}
            />
          </div>

          {/* Localisation */}
          <div className="account-field">
            <label className="account-label" htmlFor="location">
              <MapPin size={13} /> {t('account_location')}
            </label>
            <input
              id="location"
              name="location"
              type="text"
              className="account-input"
              value={formData.location}
              onChange={handleChange}
              placeholder="Ex : Paris, France"
              maxLength={80}
            />
          </div>

          {/* Bio */}
          <div className="account-field">
            <label className="account-label" htmlFor="bio">
              <FileText size={13} /> {t('account_bio')}
            </label>
            <textarea
              id="bio"
              name="bio"
              className="account-input account-textarea"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Parlez de vous en quelques mots..."
              maxLength={300}
              rows={4}
            />
            <span className="account-char-count">{formData.bio.length}/300</span>
          </div>

          {/* Bouton sauvegarder */}
          <button
            type="submit"
            className="account-save-btn"
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader size={18} className="account-btn-spinner" />
                {t('account_saving')}
              </>
            ) : (
              <>
                <Save size={18} />
                {t('account_save')}
              </>
            )}
          </button>
        </form>
      </div>

      {/* Toast */}
      {toast.show && (
        <div className={`account-toast ${toast.type === 'error' ? 'account-toast--error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default AccountPage;

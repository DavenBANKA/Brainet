import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import axios from 'axios';
import {
  User,
  Mail,
  Lock,
  Globe,
  Moon,
  Save,
  LogOut,
  Shield,
  Palette,
  Camera,
  Info,
  Check,
  X,
  Settings as SettingsIcon
} from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './Settings.css';

const ICON = 18;
const STROKE = 2;

const DEFAULT_DISPLAY_PREFS = {
  language: 'fr',
  theme: 'light',
  timezone: 'Africa/Lome'
};

const applyThemeClass = (theme) => {
  const root = document.documentElement;
  if (theme === 'dark') root.classList.add('dark-theme');
  else root.classList.remove('dark-theme');
};

const Settings = () => {
  const { user, logout, updateUser } = useAuth();
  const { t, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState('profile');
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savingDisplay, setSavingDisplay] = useState(false);
  const [feedback, setFeedback] = useState({ show: false, message: '', type: 'success' });

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    headline: user?.headline || '',
    bio: user?.bio || '',
    location: user?.location || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [preferences, setPreferences] = useState(() => {
    const lsLang = typeof localStorage !== 'undefined' ? localStorage.getItem('language') : null;
    const lsTheme = typeof localStorage !== 'undefined' ? localStorage.getItem('theme') : null;
    const lsTz = typeof localStorage !== 'undefined' ? localStorage.getItem('timezone') : null;
    return {
      language: lsLang === 'en' || lsLang === 'fr' ? lsLang : DEFAULT_DISPLAY_PREFS.language,
      theme: lsTheme === 'dark' ? 'dark' : lsTheme === 'light' ? 'light' : DEFAULT_DISPLAY_PREFS.theme,
      timezone: lsTz || DEFAULT_DISPLAY_PREFS.timezone
    };
  });

  /** Applique un objet `settings` serveur / profil (langue + thème). */
  const applySettingsPayload = useCallback(
    (raw) => {
      if (!raw || typeof raw !== 'object') return;

      const lang =
        typeof raw.language === 'string' && raw.language ? raw.language : null;
      const theme = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : null;

      if (lang === 'en' || lang === 'fr') {
        setLanguage(lang);
      }

      if (lang || theme) {
        setPreferences((prev) => ({
          ...prev,
          ...(lang ? { language: lang } : {}),
          ...(theme ? { theme: theme } : {})
        }));
        if (lang) localStorage.setItem('language', lang);
        if (theme) {
          localStorage.setItem('theme', theme);
          applyThemeClass(theme);
        }
      }
    },
    [setLanguage]
  );

  const userSettingsKey = useMemo(() => {
    if (!user?.settings || typeof user.settings !== 'object') return null;
    try {
      return JSON.stringify(user.settings);
    } catch {
      return null;
    }
  }, [user?.settings]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'notifications') {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('tab');
          return next;
        },
        { replace: true }
      );
      setActiveTab('preferences');
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (activeTab === 'notifications') setActiveTab('preferences');
  }, [activeTab]);

  useEffect(() => {
    if (!avatarLightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setAvatarLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [avatarLightboxOpen]);

  /* Profil Auth : dès que `user.settings` est disponible (réponse GET étudiant), aligner l’UI */
  useEffect(() => {
    if (!user?.id || user.role === 'organization') return;
    if (!userSettingsKey) return;
    try {
      applySettingsPayload(JSON.parse(userSettingsKey));
    } catch {
      /* ignore */
    }
  }, [user?.id, user?.role, userSettingsKey, applySettingsPayload]);

  /* Source de vérité : rechargement depuis l’API */
  useEffect(() => {
    if (!user?.id || user.role === 'organization') return;
    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get(`/students/${user.id}`);
        if (cancelled) return;
        const ss = res.data?.settings;
        if (ss && typeof ss === 'object') applySettingsPayload(ss);
      } catch (error) {
        console.error('Failed to fetch user settings', error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.role, applySettingsPayload]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const showFeedback = (message, type = 'success') => {
    setFeedback({ show: true, message, type });
    setTimeout(() => setFeedback({ show: false, message: '', type: 'success' }), 3200);
  };

  const handlePreferenceChange = async (key, value) => {
    if (!user?.id || user.role === 'organization') return;
    const newPreferences = { ...preferences, [key]: value };
    setPreferences(newPreferences);
    if (key === 'theme') {
      applyThemeClass(value);
      localStorage.setItem('theme', value);
    }
    if (key === 'language') {
      setLanguage(value);
      localStorage.setItem('language', value);
    }

    const payload = {
      theme: newPreferences.theme,
      language: newPreferences.language
    };
    const mergedSettings = {
      ...(user.settings && typeof user.settings === 'object' ? user.settings : {}),
      ...payload
    };
    updateUser({ ...user, settings: mergedSettings });

    setSavingDisplay(true);
    try {
      await axios.put(`/students/${user.id}/settings`, { settings: payload });
      showFeedback(t('savedDisplay'));
    } catch (error) {
      console.error('Failed to save preferences', error?.response?.data || error.message);
      /* Ne pas annuler thème/langue : ils restent appliqués localement */
      showFeedback(t('syncDisplayFailed'), 'error');
    } finally {
      setSavingDisplay(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await axios.post('/social/profile/update', {
        userId: user.id,
        userType: 'student',
        first_name: formData.firstName,
        last_name: formData.lastName,
        headline: formData.headline,
        bio: formData.bio,
        location: formData.location
      });
      updateUser({
        ...user,
        firstName: formData.firstName,
        lastName: formData.lastName,
        first_name: formData.firstName,
        last_name: formData.lastName,
        displayName: `${formData.firstName} ${formData.lastName || ''}`.trim(),
        headline: formData.headline,
        bio: formData.bio,
        location: formData.location
      });
      showFeedback(t('profileSaved'));
    } catch (error) {
      console.error('Profile update failed', error);
      showFeedback(t('profileError'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const bodyFormData = new FormData();
    bodyFormData.append('userId', user.id);
    bodyFormData.append('userType', 'student');
    bodyFormData.append('avatar', file);
    try {
      const res = await axios.post('/upload/avatar', bodyFormData);
      const updatedUser = { ...user, avatar_url: res.data.url };
      updateUser(updatedUser);
      showFeedback(t('avatarOk'));
    } catch (error) {
      console.error('Avatar upload failed', error);
      showFeedback(t('avatarErr'), 'error');
    }
  };

  const menuItems = useMemo(
    () => [
      { id: 'profile', label: t('navProfile'), sub: t('navProfileSub'), Icon: User },
      { id: 'security', label: t('navSecurity'), sub: t('navSecuritySub'), Icon: Lock },
      { id: 'preferences', label: t('navDisplay'), sub: t('navDisplaySub'), Icon: Palette }
    ],
    [t]
  );

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="settings-page">
      <header className="settings-page-header">
        <div className="settings-page-lead">
          <div className="settings-page-icon" aria-hidden>
            <SettingsIcon size={28} strokeWidth={2.25} />
          </div>
          <div>
            <h1 className="settings-page-title">{t('pageTitle')}</h1>
            <p className="settings-page-subtitle">{t('pageSubtitle')}</p>
          </div>
        </div>
      </header>

      <div className="settings-layout">
        <aside className="settings-aside" aria-label={t('menuKicker')}>
          <nav className="settings-nav-card">
            <p className="settings-nav-kicker">{t('menuKicker')}</p>
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`settings-nav-item ${activeTab === item.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <item.Icon size={ICON} strokeWidth={STROKE} />
                <span className="settings-nav-text">
                  <span className="settings-nav-label">{item.label}</span>
                  <span className="settings-nav-sub">{item.sub}</span>
                </span>
              </button>
            ))}
          </nav>

          <div className="settings-aside-note">
            <Shield size={16} strokeWidth={2} aria-hidden />
            <p>{t('asideNote')}</p>
          </div>

          <button
            type="button"
            className="settings-logout"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={18} strokeWidth={2} />
            {t('logout')}
          </button>
        </aside>

        <main className="settings-main">
          <div className="settings-panel">
            {activeTab === 'profile' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">{t('sectionProfile')}</h2>
                  <p className="settings-section-desc">{t('sectionProfileDesc')}</p>
                </header>

                <div className="settings-avatar-row">
                  <div className="settings-avatar-wrap">
                    <button
                      type="button"
                      className="settings-avatar-lightbox-trigger"
                      onClick={() => setAvatarLightboxOpen(true)}
                      aria-label="Voir la photo en plein écran"
                    >
                      {user.avatar_url ? (
                        <img src={getAvatarUrl(user.avatar_url)} alt="" className="settings-avatar-img" />
                      ) : (
                        <div className="settings-avatar-placeholder">{getInitials(`${user.firstName} ${user.lastName || ''}`)}</div>
                      )}
                    </button>
                    <label htmlFor="settings-avatar-input" className="settings-avatar-edit">
                      <Camera size={14} strokeWidth={2} />
                    </label>
                    <input type="file" id="settings-avatar-input" hidden accept="image/*" onChange={handleAvatarChange} />
                  </div>
                  <div>
                    <p className="settings-avatar-title">{t('photo')}</p>
                    <p className="settings-avatar-hint">{t('photoHint')}</p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="settings-form">
                  <div className="settings-field-row">
                    <div className="settings-field">
                      <label htmlFor="fn">{t('firstName')}</label>
                      <input
                        id="fn"
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        className="settings-input"
                        autoComplete="given-name"
                      />
                    </div>
                    <div className="settings-field">
                      <label htmlFor="ln">{t('lastName')}</label>
                      <input
                        id="ln"
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        className="settings-input"
                        autoComplete="family-name"
                      />
                    </div>
                  </div>

                  <div className="settings-field">
                    <label htmlFor="em">{t('email')}</label>
                    <div className="settings-input-icon">
                      <Mail size={16} strokeWidth={2} aria-hidden />
                      <input
                        id="em"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="settings-input"
                        disabled
                      />
                    </div>
                  </div>

                  <div className="settings-field">
                    <label htmlFor="hl">{t('headline')}</label>
                    <input
                      id="hl"
                      type="text"
                      name="headline"
                      value={formData.headline}
                      onChange={handleInputChange}
                      placeholder={t('headlinePh')}
                      className="settings-input"
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="loc">{t('location')}</label>
                    <input
                      id="loc"
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder={t('locationPh')}
                      className="settings-input"
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="bio">{t('bio')}</label>
                    <textarea
                      id="bio"
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      placeholder={t('bioPh')}
                      className="settings-textarea"
                      rows={4}
                    />
                  </div>

                  {feedback.show && activeTab === 'profile' && (
                    <div className={`settings-toast settings-toast--${feedback.type}`} role="status">
                      {feedback.type === 'success' ? <Check size={14} /> : <X size={14} />}
                      {feedback.message}
                    </div>
                  )}

                  <div className="settings-form-actions">
                    <button type="submit" className="settings-btn-primary" disabled={isSaving}>
                      <Save size={16} strokeWidth={2} />
                      {isSaving ? t('saving') : t('save')}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'security' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">{t('sectionSecurity')}</h2>
                  <p className="settings-section-desc">{t('sectionSecurityDesc')}</p>
                </header>

                <form
                  className="settings-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    showFeedback(t('pwdSoon'), 'error');
                  }}
                >
                  <div className="settings-field">
                    <label htmlFor="pw-cur">{t('currentPassword')}</label>
                    <input id="pw-cur" type="password" className="settings-input" autoComplete="current-password" placeholder="••••••••" />
                  </div>
                  <div className="settings-field">
                    <label htmlFor="pw-new">{t('newPassword')}</label>
                    <input id="pw-new" type="password" className="settings-input" autoComplete="new-password" placeholder="••••••••" />
                  </div>
                  <div className="settings-tip">
                    <Info size={14} strokeWidth={2} />
                    <span>{t('pwdTip')}</span>
                  </div>
                  <div className="settings-form-actions">
                    <button type="submit" className="settings-btn-secondary">
                      {t('updatePassword')}
                    </button>
                  </div>
                </form>

                <div className="settings-danger">
                  <h3 className="settings-danger-title">{t('sessionTitle')}</h3>
                  <p className="settings-danger-text">{t('sessionText')}</p>
                  <button type="button" className="settings-btn-danger-outline" onClick={() => { logout(); navigate('/login'); }}>
                    {t('logoutBtn')}
                  </button>
                </div>
              </section>
            )}

            {activeTab === 'preferences' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">{t('sectionDisplay')}</h2>
                  <p className="settings-section-desc">{t('sectionDisplayDesc')}</p>
                </header>

                {feedback.show && (
                  <div className={`settings-toast settings-toast--${feedback.type}`} role="status">
                    {feedback.type === 'success' ? <Check size={14} /> : <X size={14} />}
                    {feedback.message}
                  </div>
                )}

                <div className="settings-prefs" aria-busy={savingDisplay}>
                  <div className="settings-field">
                    <label htmlFor="lang" className="settings-inline-label">
                      <Globe size={16} strokeWidth={2} /> {t('language')}
                    </label>
                    <select
                      id="lang"
                      value={preferences.language}
                      onChange={(e) => handlePreferenceChange('language', e.target.value)}
                      className="settings-select"
                      disabled={savingDisplay}
                    >
                      <option value="fr">{t('langFr')}</option>
                      <option value="en">{t('langEn')}</option>
                    </select>
                  </div>

                  <div className="settings-field">
                    <p className="settings-inline-label">
                      <Moon size={16} strokeWidth={2} /> {t('theme')}
                    </p>
                    <div className="settings-theme-chips">
                      <button
                        type="button"
                        className={`settings-chip ${preferences.theme === 'light' ? 'is-active' : ''}`}
                        onClick={() => handlePreferenceChange('theme', 'light')}
                        disabled={savingDisplay}
                      >
                        {t('themeLight')}
                      </button>
                      <button
                        type="button"
                        className={`settings-chip ${preferences.theme === 'dark' ? 'is-active' : ''}`}
                        onClick={() => handlePreferenceChange('theme', 'dark')}
                        disabled={savingDisplay}
                      >
                        {t('themeDark')}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {avatarLightboxOpen &&
        user &&
        createPortal(
          <div
            className="settings-avatar-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Photo de profil"
            onClick={() => setAvatarLightboxOpen(false)}
          >
            {user.avatar_url ? (
              <img
                src={getAvatarUrl(user.avatar_url)}
                alt=""
                className="settings-avatar-lightbox-img"
                draggable={false}
              />
            ) : (
              <div className="settings-avatar-lightbox-placeholder" aria-hidden>
                {getInitials(`${user.firstName} ${user.lastName || ''}`)}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export default Settings;

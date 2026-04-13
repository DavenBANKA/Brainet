import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
  User,
  Mail,
  Lock,
  Bell,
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

/** Valeurs par défaut alignées sur `add_settings_column.sql` (backend) */
const DEFAULT_NOTIFICATION_PREFS = {
  emailNotifications: true,
  courseReminders: true,
  weeklyProgress: false,
  newCourses: true
};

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
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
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

  const [notifications, setNotifications] = useState({ ...DEFAULT_NOTIFICATION_PREFS });

  const [preferences, setPreferences] = useState(() => {
    const lsLang = typeof localStorage !== 'undefined' ? localStorage.getItem('language') : null;
    const lsTheme = typeof localStorage !== 'undefined' ? localStorage.getItem('theme') : null;
    const lsTz = typeof localStorage !== 'undefined' ? localStorage.getItem('timezone') : null;
    return {
      language: lsLang || DEFAULT_DISPLAY_PREFS.language,
      theme: lsTheme === 'dark' ? 'dark' : lsTheme === 'light' ? 'light' : DEFAULT_DISPLAY_PREFS.theme,
      timezone: lsTz || DEFAULT_DISPLAY_PREFS.timezone
    };
  });

  /** Applique un objet `settings` serveur / profil (notifications + langue + thème). */
  const applySettingsPayload = useCallback((raw) => {
    if (!raw || typeof raw !== 'object') return;

    if (raw.notifications && typeof raw.notifications === 'object') {
      setNotifications({
        ...DEFAULT_NOTIFICATION_PREFS,
        ...raw.notifications
      });
    }

    const lang =
      typeof raw.language === 'string' && raw.language ? raw.language : null;
    const theme = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : null;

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
  }, []);

  const userSettingsKey = useMemo(() => {
    if (!user?.settings || typeof user.settings !== 'object') return null;
    try {
      return JSON.stringify(user.settings);
    } catch {
      return null;
    }
  }, [user?.settings]);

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

  const handleNotificationChange = async (key) => {
    const previous = { ...notifications };
    setSavingKey(key);
    const newNotifications = {
      ...notifications,
      [key]: !notifications[key]
    };
    setNotifications(newNotifications);
    try {
      await axios.put(`/students/${user.id}/settings`, {
        settings: {
          notifications: newNotifications,
          theme: preferences.theme,
          language: preferences.language
        }
      });
      showFeedback('Préférence enregistrée');
    } catch (error) {
      console.error('Failed to save notifications', error);
      setNotifications(previous);
      showFeedback('Erreur lors de la mise à jour', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const showFeedback = (message, type = 'success') => {
    setFeedback({ show: true, message, type });
    setTimeout(() => setFeedback({ show: false, message: '', type: 'success' }), 3200);
  };

  const handlePreferenceChange = async (key, value) => {
    if (!user?.id || user.role === 'organization') return;
    const snapshot = { ...preferences };
    const newPreferences = { ...preferences, [key]: value };
    setPreferences(newPreferences);
    if (key === 'theme') {
      applyThemeClass(value);
      localStorage.setItem('theme', value);
    }
    if (key === 'language') {
      localStorage.setItem('language', value);
    }
    setSavingDisplay(true);
    try {
      const payload = {
        notifications,
        theme: newPreferences.theme,
        language: newPreferences.language
      };
      await axios.put(`/students/${user.id}/settings`, { settings: payload });
      updateUser({
        ...user,
        settings: {
          ...(user.settings && typeof user.settings === 'object' ? user.settings : {}),
          ...payload
        }
      });
      showFeedback('Affichage enregistré');
    } catch (error) {
      console.error('Failed to save preferences', error);
      setPreferences(snapshot);
      if (key === 'theme') {
        applyThemeClass(snapshot.theme);
        localStorage.setItem('theme', snapshot.theme);
      }
      if (key === 'language') localStorage.setItem('language', snapshot.language);
      showFeedback("Impossible d'enregistrer les préférences d'affichage.", 'error');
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
      showFeedback('Profil enregistré');
    } catch (error) {
      console.error('Profile update failed', error);
      showFeedback('Erreur lors de la mise à jour', 'error');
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
      showFeedback('Photo de profil mise à jour');
    } catch (error) {
      console.error('Avatar upload failed', error);
      showFeedback('Impossible de mettre à jour la photo', 'error');
    }
  };

  const menuItems = [
    { id: 'profile', label: 'Profil', sub: 'Identité et coordonnées', Icon: User },
    { id: 'security', label: 'Sécurité', sub: 'Mot de passe et session', Icon: Lock },
    { id: 'notifications', label: 'Notifications', sub: 'E-mails et rappels', Icon: Bell },
    { id: 'preferences', label: 'Affichage', sub: 'Langue et thème', Icon: Palette }
  ];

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
            <h1 className="settings-page-title">Configuration</h1>
            <p className="settings-page-subtitle">
              Compte, confidentialité et préférences d&apos;affichage — alignés sur votre usage Brainet.
            </p>
          </div>
        </div>
      </header>

      <div className="settings-layout">
        <aside className="settings-aside" aria-label="Sections">
          <nav className="settings-nav-card">
            <p className="settings-nav-kicker">Menu</p>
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
            <p>
              Vos réglages sont enregistrés sur votre compte. Le mot de passe ne peut être modifié ici que si votre
              organisation l&apos;autorise.
            </p>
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
            Se déconnecter
          </button>
        </aside>

        <main className="settings-main">
          <div className="settings-panel">
            {activeTab === 'profile' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">Profil</h2>
                  <p className="settings-section-desc">Informations visibles sur votre profil et dans le réseau.</p>
                </header>

                <div className="settings-avatar-row">
                  <div className="settings-avatar-wrap">
                    {user.avatar_url ? (
                      <img src={getAvatarUrl(user.avatar_url)} alt="" className="settings-avatar-img" />
                    ) : (
                      <div className="settings-avatar-placeholder">{getInitials(`${user.firstName} ${user.lastName || ''}`)}</div>
                    )}
                    <label htmlFor="settings-avatar-input" className="settings-avatar-edit">
                      <Camera size={14} strokeWidth={2} />
                    </label>
                    <input type="file" id="settings-avatar-input" hidden accept="image/*" onChange={handleAvatarChange} />
                  </div>
                  <div>
                    <p className="settings-avatar-title">Photo</p>
                    <p className="settings-avatar-hint">JPG ou PNG, idéalement carré, moins de 5 Mo.</p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="settings-form">
                  <div className="settings-field-row">
                    <div className="settings-field">
                      <label htmlFor="fn">Prénom</label>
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
                      <label htmlFor="ln">Nom</label>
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
                    <label htmlFor="em">E-mail</label>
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
                    <label htmlFor="hl">Titre professionnel</label>
                    <input
                      id="hl"
                      type="text"
                      name="headline"
                      value={formData.headline}
                      onChange={handleInputChange}
                      placeholder="Ex. Formateur · Data & IA"
                      className="settings-input"
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="loc">Localisation</label>
                    <input
                      id="loc"
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="Ville, pays"
                      className="settings-input"
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="bio">Bio</label>
                    <textarea
                      id="bio"
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      placeholder="Quelques lignes sur votre parcours ou vos centres d’intérêt."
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
                      {isSaving ? 'Enregistrement…' : 'Enregistrer'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'security' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">Sécurité</h2>
                  <p className="settings-section-desc">Mot de passe et session sur cet appareil.</p>
                </header>

                <form
                  className="settings-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    showFeedback('La modification du mot de passe sera disponible prochainement.', 'error');
                  }}
                >
                  <div className="settings-field">
                    <label htmlFor="pw-cur">Mot de passe actuel</label>
                    <input id="pw-cur" type="password" className="settings-input" autoComplete="current-password" placeholder="••••••••" />
                  </div>
                  <div className="settings-field">
                    <label htmlFor="pw-new">Nouveau mot de passe</label>
                    <input id="pw-new" type="password" className="settings-input" autoComplete="new-password" placeholder="••••••••" />
                  </div>
                  <div className="settings-tip">
                    <Info size={14} strokeWidth={2} />
                    <span>Utilisez au moins 12 caractères, avec lettres, chiffres et symboles.</span>
                  </div>
                  <div className="settings-form-actions">
                    <button type="submit" className="settings-btn-secondary">
                      Mettre à jour le mot de passe
                    </button>
                  </div>
                </form>

                <div className="settings-danger">
                  <h3 className="settings-danger-title">Session</h3>
                  <p className="settings-danger-text">Se déconnecter met fin à la session sur cet appareil.</p>
                  <button type="button" className="settings-btn-danger-outline" onClick={() => { logout(); navigate('/login'); }}>
                    Déconnexion
                  </button>
                </div>
              </section>
            )}

            {activeTab === 'notifications' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">Notifications</h2>
                  <p className="settings-section-desc">Choisissez les messages que nous vous envoyons.</p>
                </header>

                {feedback.show && (
                  <div className={`settings-toast settings-toast--${feedback.type}`} role="status">
                    {feedback.type === 'success' ? <Check size={14} /> : <X size={14} />}
                    {feedback.message}
                  </div>
                )}

                <ul className="settings-toggle-list">
                  {[
                    { id: 'emailNotifications', label: 'Résumé par e-mail', sub: 'Activité et rappels hebdomadaires' },
                    { id: 'courseReminders', label: 'Rappels de cours', sub: 'Sessions et échéances' },
                    { id: 'weeklyProgress', label: 'Synthèse de progression', sub: 'Vue consolidée de votre activité' },
                    { id: 'newCourses', label: 'Nouveautés pédagogiques', sub: 'Parcours et contenus suggérés' }
                  ].map((opt) => (
                    <li key={opt.id} className="settings-toggle-item">
                      <div>
                        <p className="settings-toggle-label">{opt.label}</p>
                        <p className="settings-toggle-sub">{opt.sub}</p>
                      </div>
                      <label className="settings-switch">
                        <input
                          type="checkbox"
                          checked={notifications[opt.id]}
                          disabled={savingKey === opt.id}
                          onChange={() => handleNotificationChange(opt.id)}
                        />
                        <span className="settings-switch-slider" />
                      </label>
                      {savingKey === opt.id && <span className="settings-sync" />}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeTab === 'preferences' && (
              <section className="settings-section">
                <header className="settings-section-head">
                  <h2 className="settings-section-title">Affichage</h2>
                  <p className="settings-section-desc">Langue et thème de l&apos;interface.</p>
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
                      <Globe size={16} strokeWidth={2} /> Langue
                    </label>
                    <select
                      id="lang"
                      value={preferences.language}
                      onChange={(e) => handlePreferenceChange('language', e.target.value)}
                      className="settings-select"
                      disabled={savingDisplay}
                    >
                      <option value="fr">Français</option>
                      <option value="en">English (bientôt)</option>
                    </select>
                  </div>

                  <div className="settings-field">
                    <p className="settings-inline-label">
                      <Moon size={16} strokeWidth={2} /> Thème
                    </p>
                    <div className="settings-theme-chips">
                      <button
                        type="button"
                        className={`settings-chip ${preferences.theme === 'light' ? 'is-active' : ''}`}
                        onClick={() => handlePreferenceChange('theme', 'light')}
                        disabled={savingDisplay}
                      >
                        Clair
                      </button>
                      <button
                        type="button"
                        className={`settings-chip ${preferences.theme === 'dark' ? 'is-active' : ''}`}
                        onClick={() => handlePreferenceChange('theme', 'dark')}
                        disabled={savingDisplay}
                      >
                        Sombre
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Settings;

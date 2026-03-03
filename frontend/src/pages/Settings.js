import React, { useState, useEffect } from 'react';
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
  ChevronRight,
  Zap,
  Info,
  Check,
  X,
  Sparkles
} from 'lucide-react';
import { resolveMediaUrl } from '../utils/mediaUrl';
import './Settings.css';

const Settings = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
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

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    courseReminders: true,
    weeklyProgress: false,
    newCourses: true
  });

  const [preferences, setPreferences] = useState({
    language: localStorage.getItem('language') || 'fr',
    theme: localStorage.getItem('theme') || 'light',
    timezone: localStorage.getItem('timezone') || 'Africa/Lome'
  });

  useEffect(() => {
    const fetchSettings = async () => {
      if (!user?.id) return;
      try {
        const res = await axios.get(`/students/${user.id}`);
        const serverSettings = res.data.settings;
        if (serverSettings) {
          if (serverSettings.notifications) setNotifications(serverSettings.notifications);
          if (serverSettings.theme) {
            setPreferences(prev => ({ ...prev, theme: serverSettings.theme, language: serverSettings.language || 'fr' }));
            // Apply theme
            const root = document.documentElement;
            if (serverSettings.theme === 'dark') root.classList.add('dark-theme');
            else root.classList.remove('dark-theme');
          }
        }
      } catch (error) {
        console.error("Failed to fetch user settings", error);
      }
    };
    fetchSettings();
  }, [user?.id]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleNotificationChange = async (key) => {
    setSavingKey(key);
    const newNotifications = {
      ...notifications,
      [key]: !notifications[key]
    };

    // Optimistic update
    setNotifications(newNotifications);

    // Save to server
    try {
      await axios.put(`/students/${user.id}/settings`, {
        settings: {
          notifications: newNotifications,
          theme: preferences.theme,
          language: preferences.language
        }
      });

      showFeedback("Préférence mise à jour avec succès");
    } catch (error) {
      console.error("Failed to save notifications", error);
      // Rollback on error
      setNotifications(notifications);
      showFeedback("Erreur lors de la mise à jour", 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const showFeedback = (message, type = 'success') => {
    setFeedback({ show: true, message, type });
    setTimeout(() => setFeedback({ show: false, message: '', type: 'success' }), 3000);
  };

  const handlePreferenceChange = async (key, value) => {
    const newPreferences = {
      ...preferences,
      [key]: value
    };
    setPreferences(newPreferences);
    // localStorage.setItem(key, value); // Optional: keep as fallback or cache

    if (key === 'theme') {
      const root = document.documentElement;
      if (value === 'dark') root.classList.add('dark-theme');
      else root.classList.remove('dark-theme');
    }

    try {
      await axios.put(`/students/${user.id}/settings`, {
        settings: {
          notifications: notifications,
          theme: newPreferences.theme,
          language: newPreferences.language
        }
      });
    } catch (error) {
      console.error("Failed to save preferences", error);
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

      // Update global context
      updateUser({
        ...user,
        firstName: formData.firstName,
        lastName: formData.lastName,
        headline: formData.headline,
        bio: formData.bio,
        location: formData.location
      });

      showFeedback("Profil mis à jour avec succès !");
    } catch (error) {
      console.error("Profile update failed", error);
      showFeedback("Erreur lors de la mise à jour", "error");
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
      // Removed manual reload to keep state
      alert("Photo de profil mise à jour !");
    } catch (error) {
      console.error('Avatar upload failed', error);
      alert('Erreur lors de la mise é  jour de la photo');
    }
  };

  const menuItems = [
    { id: 'profile', label: 'Profil Public', icon: <User size={18} />, desc: 'Identité et visibilité' },
    { id: 'security', label: 'Sécurité', icon: <Lock size={18} />, desc: 'Accès et authentification' },
    { id: 'notifications', label: 'Abonnements', icon: <Bell size={18} />, desc: 'Alertes et communications' },
    { id: 'preferences', label: 'Interface', icon: <Palette size={18} />, desc: 'Design et localisation' }
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <div className="settings-elite-container fadeIn">
      {/* 1. CINEMATIC HERO HEADER */}
      <header className="settings-hero">
        <div className="settings-hero-bg"></div>
        <div className="settings-hero-stack">
          <div className="elite-badge-row">
            <Sparkles size={14} fill="currentColor" />
            <span>CENTRE DE CONFIGURATION EXÉCUTIF</span>
          </div>
          <h1>Paramètres du Compte</h1>
          <p>Gérez votre identité numérique et optimisez votre environnement d'apprentissage Brainet.</p>
        </div>
      </header>

      <div className="settings-main-grid">
        {/* 2. NAVIGATION SIDEBAR */}
        <aside className="settings-nav-pane">
          <div className="nav-card-elite shadow-pro">
            {menuItems.map(item => (
              <button
                key={item.id}
                className={`nav-button-elite ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <div className="nav-icon-box">{item.icon}</div>
                <div className="nav-meta-box">
                  <strong>{item.label}</strong>
                  <span>{item.desc}</span>
                </div>
                <ChevronRight size={14} className="nav-arrow" />
              </button>
            ))}

            <div className="nav-divider-elite"></div>

            <button className="nav-logout-btn" onClick={() => { logout(); navigate('/login'); }}>
              <LogOut size={18} />
              <span>Déconnexion complète</span>
            </button>
          </div>

          <div className="support-card-elite">
            <div className="support-header">
              <Shield size={18} color="var(--accent-primary)" />
              <h4>Confidentialité</h4>
            </div>
            <p>Vos données sont protégées par le protocole de chiffrement Brainet-Core.</p>
          </div>
        </aside>

        {/* 3. CONTENT PANE */}
        <main className="settings-content-pane">
          {activeTab === 'profile' && (
            <div className="settings-form-block fadeIn">
              <div className="block-header-elite">
                <h2>IDENTITé APPRENANT</h2>
                <p>Informations partagées avec vos cercles d'expertise et votre organisation.</p>
              </div>

              <div className="avatar-engine-row">
                <div className="avatar-nexus-box">
                  {user.avatar_url ? (
                    <img src={resolveMediaUrl(user.avatar_url)} alt="Avatar" className="pro-avatar-img" />
                  ) : (
                    <div className="pro-avatar-placeholder">
                      {getInitials(user.firstName + ' ' + (user.lastName || ''))}
                    </div>
                  )}
                  <label htmlFor="nexus-avatar-input" className="avatar-edit-trigger">
                    <Camera size={16} />
                  </label>
                  <input type="file" id="nexus-avatar-input" hidden accept="image/*" onChange={handleAvatarChange} />
                </div>
                <div className="avatar-context-box">
                  <h3>Photo de profil elite</h3>
                  <p>Utilisez une photo professionnelle pour renforcer votre crédibilité dans le réseau Global Network.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="form-pro-stack">
                <div className="form-row-pro">
                  <div className="form-group-pro">
                    <label>Prénom</label>
                    <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} className="pro-input" />
                  </div>
                  <div className="form-group-pro">
                    <label>Nom</label>
                    <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} className="pro-input" />
                  </div>
                </div>

                <div className="form-group-pro">
                  <label>Adresse e-mail (Professionnel)</label>
                  <div className="input-with-icon-pro">
                    <Mail size={18} className="icon-input-pro" />
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="pro-input has-icon" disabled />
                  </div>
                </div>

                <div className="form-group-pro">
                  <label>Titre (Headline)</label>
                  <input type="text" name="headline" value={formData.headline} onChange={handleInputChange} placeholder="Ex: PassionnÉ© par l'IA..." className="pro-input" />
                </div>

                <div className="form-group-pro">
                  <label>Localisation</label>
                  <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="Ville, Pays" className="pro-input" />
                </div>

                <div className="form-group-pro">
                  <label>Ma Bio</label>
                  <textarea name="bio" value={formData.bio} onChange={handleInputChange} placeholder="DÉ©crivez votre parcours..." className="pro-input elite-textarea-settings" style={{ height: '120px', paddingTop: '15px' }} />
                </div>

                <div className="form-footer-pro">
                  {feedback.show && activeTab === 'profile' && (
                    <div className={`settings-feedback-toast ${feedback.type}`} style={{ marginBottom: '15px' }}>
                      {feedback.type === 'success' ? <Check size={14} /> : <X size={14} />}
                      {feedback.message}
                    </div>
                  )}
                  <button type="submit" className="pro-save-btn" disabled={isSaving}>
                    {isSaving ? 'Synchronisation...' : <><Save size={18} /> Enregistrer les modifications</>}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="settings-form-block fadeIn">
              <div className="block-header-elite">
                <h2>SéCURITé & ACCêS</h2>
                <p>Maintenez l'intégrité de vos accès académiques.</p>
              </div>

              <form onSubmit={(e) => e.preventDefault()} className="form-pro-stack">
                <div className="form-group-pro">
                  <label>Mot de passe actuel</label>
                  <input type="password" placeholder="••••••••••••" className="pro-input" />
                </div>

                <div className="form-group-pro">
                  <label>Nouveau mot de passe</label>
                  <input type="password" placeholder="••••••••••••" className="pro-input" />
                </div>

                <div className="security-tip">
                  <Info size={14} />
                  <p>Un mot de passe fort contient au moins 12 caractères mixant symboles et chiffres.</p>
                </div>

                <div className="form-footer-pro">
                  <button type="submit" className="pro-save-btn">Mettre é  jour la clé d'accès</button>
                </div>
              </form>

              <div className="danger-zone-elite">
                <div className="danger-header">
                  <Shield size={20} />
                  <h3>Contré´le de Session</h3>
                </div>
                <p>Déconnectez-vous de tous les terminaux actifs pour sécuriser vos données.</p>
                <button className="pro-btn-danger" onClick={logout}>REINITIALISER TOUTES LES SESSIONS</button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="settings-form-block fadeIn">
              <div className="block-header-elite">
                <h2>PRéFéRENCES DE COMMUNICATION</h2>
                <p>Ajustez la fréquence et le canal de vos alertes de formation.</p>
              </div>

              <div className="toggles-grid-pro">
                {feedback.show && (
                  <div className={`settings-feedback-toast ${feedback.type}`}>
                    {feedback.type === 'success' ? <Check size={14} /> : <X size={14} />}
                    {feedback.message}
                  </div>
                )}
                {[
                  { id: 'emailNotifications', label: 'Rapports Hebdomadaires', sub: "Résumé d'activité par e-mail" },
                  { id: 'courseReminders', label: 'Rappels de Session', sub: "Alertes d'étude quotidiennes" },
                  { id: 'weeklyProgress', label: 'Analyse d\'Expertise', sub: "Calcul hebdomadaire de votre rang" },
                  { id: 'newCourses', label: 'Tendances IA', sub: "Suggestions de parcours générés" }
                ].map(opt => (
                  <div className={`toggle-row-pro ${savingKey === opt.id ? 'is-syncing' : ''}`} key={opt.id}>
                    <div className="toggle-info">
                      <strong>{opt.label}</strong>
                      <span>{opt.sub}</span>
                    </div>
                    <div className="toggle-interactive">
                      {savingKey === opt.id && <div className="spinner-mini-pro"></div>}
                      <label className="elite-switch">
                        <input
                          type="checkbox"
                          checked={notifications[opt.id]}
                          disabled={savingKey === opt.id}
                          onChange={() => handleNotificationChange(opt.id)}
                        />
                        <span className="elite-slider"></span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="settings-form-block fadeIn">
              <div className="block-header-elite">
                <h2>ENVIRONNEMENT VISUEL</h2>
                <p>Personnalisez le moteur de rendu de votre interface Brainet.</p>
              </div>

              <div className="selection-stack-pro">
                <div className="select-group-pro">
                  <label><Globe size={18} /> Langue du Terminal</label>
                  <select
                    value={preferences.language}
                    onChange={(e) => handlePreferenceChange('language', e.target.value)}
                    className="pro-select"
                  >
                    <option value="fr">Français</option>
                    <option value="en">English (Coming soon)</option>
                  </select>
                </div>

                <div className="select-group-pro">
                  <label><Moon size={18} /> Architecture Visuelle</label>
                  <div className="theme-options-pro">
                    <button
                      className={`theme-chip-btn ${preferences.theme === 'light' ? 'active' : ''}`}
                      onClick={() => handlePreferenceChange('theme', 'light')}
                    >
                      SYSTEME CLAIR
                    </button>
                    <button
                      className={`theme-chip-btn ${preferences.theme === 'dark' ? 'active' : ''}`}
                      onClick={() => handlePreferenceChange('theme', 'dark')}
                    >
                      OBSIDIAN (DARK)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Settings;


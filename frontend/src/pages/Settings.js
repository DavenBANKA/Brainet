import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Mail,
  Lock,
  Bell,
  Globe,
  Moon,
  Save,
  LogOut
} from 'lucide-react';
import './Settings.css';

const Settings = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState({
    firstName: user?.first_name || '',
    lastName: user?.last_name || '',
    email: user?.email || '',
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
    timezone: localStorage.getItem('timezone') || 'Europe/Paris'
  });

  // Charger les préférences au démarrage
  useEffect(() => {
    const savedNotifications = localStorage.getItem('notifications');
    if (savedNotifications) {
      setNotifications(JSON.parse(savedNotifications));
    }
  }, []);

  // Appliquer le thème au document
  useEffect(() => {
    const applyTheme = (theme) => {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark-theme');
      } else if (theme === 'light') {
        document.documentElement.classList.remove('dark-theme');
      } else if (theme === 'auto') {
        // Détecter la préférence système
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) {
          document.documentElement.classList.add('dark-theme');
        } else {
          document.documentElement.classList.remove('dark-theme');
        }
      }
    };

    applyTheme(preferences.theme);
  }, [preferences.theme]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleNotificationChange = (key) => {
    const newNotifications = {
      ...notifications,
      [key]: !notifications[key]
    };
    setNotifications(newNotifications);
    localStorage.setItem('notifications', JSON.stringify(newNotifications));
  };

  const handlePreferenceChange = (key, value) => {
    const newPreferences = {
      ...preferences,
      [key]: value
    };
    setPreferences(newPreferences);
    localStorage.setItem(key, value);
    
    // Afficher un message de confirmation
    if (key === 'theme') {
      setTimeout(() => {
        alert('Thème appliqué avec succès !');
      }, 100);
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    console.log('Saving profile:', formData);
    alert('Profil mis à jour avec succès !');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (formData.newPassword !== formData.confirmPassword) {
      alert('Les mots de passe ne correspondent pas');
      return;
    }
    console.log('Changing password');
    alert('Mot de passe modifié avec succès !');
    setFormData({
      ...formData,
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
  };

  const handleLogout = () => {
    if (window.confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
      logout();
    }
  };

  return (
    <div className="settings">
      <div className="page-header">
        <h1>Paramètres</h1>
        <p>Gérez votre compte et vos préférences</p>
      </div>

      <div className="settings-layout">
        {/* Sidebar */}
        <div className="settings-sidebar">
          <button
            className={`settings-tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={20} />
            Profil
          </button>
          <button
            className={`settings-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <Lock size={20} />
            Sécurité
          </button>
          <button
            className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <Bell size={20} />
            Notifications
          </button>
          <button
            className={`settings-tab ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <Globe size={20} />
            Préférences
          </button>
        </div>

        {/* Content */}
        <div className="settings-content">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="settings-section">
              <h2>Informations du profil</h2>
              <p className="section-description">
                Mettez à jour vos informations personnelles
              </p>

              <form onSubmit={handleSaveProfile}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Prénom</label>
                    <div className="input-with-icon">
                      <User size={18} />
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        placeholder="Votre prénom"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Nom</label>
                    <div className="input-with-icon">
                      <User size={18} />
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        placeholder="Votre nom"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <div className="input-with-icon">
                    <Mail size={18} />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="votre@email.com"
                    />
                  </div>
                </div>

                <button type="submit" className="btn-save">
                  <Save size={18} />
                  Enregistrer les modifications
                </button>
              </form>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="settings-section">
              <h2>Sécurité</h2>
              <p className="section-description">
                Modifiez votre mot de passe pour sécuriser votre compte
              </p>

              <form onSubmit={handleChangePassword}>
                <div className="form-group">
                  <label>Mot de passe actuel</label>
                  <div className="input-with-icon">
                    <Lock size={18} />
                    <input
                      type="password"
                      name="currentPassword"
                      value={formData.currentPassword}
                      onChange={handleInputChange}
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Nouveau mot de passe</label>
                  <div className="input-with-icon">
                    <Lock size={18} />
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Confirmer le mot de passe</label>
                  <div className="input-with-icon">
                    <Lock size={18} />
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <button type="submit" className="btn-save">
                  <Save size={18} />
                  Changer le mot de passe
                </button>
              </form>

              <div className="danger-zone">
                <h3>Zone de danger</h3>
                <p>Actions irréversibles sur votre compte</p>
                <button className="btn-danger" onClick={handleLogout}>
                  <LogOut size={18} />
                  Se déconnecter
                </button>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="settings-section">
              <h2>Notifications</h2>
              <p className="section-description">
                Gérez vos préférences de notifications
              </p>

              <div className="notification-options">
                <div className="notification-item">
                  <div>
                    <h4>Notifications par email</h4>
                    <p>Recevez des emails pour les mises à jour importantes</p>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.emailNotifications}
                      onChange={() => handleNotificationChange('emailNotifications')}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div>
                    <h4>Rappels de cours</h4>
                    <p>Recevez des rappels pour vos modules quotidiens</p>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.courseReminders}
                      onChange={() => handleNotificationChange('courseReminders')}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div>
                    <h4>Rapport hebdomadaire</h4>
                    <p>Recevez un résumé de votre progression chaque semaine</p>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.weeklyProgress}
                      onChange={() => handleNotificationChange('weeklyProgress')}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="notification-item">
                  <div>
                    <h4>Nouveaux cours</h4>
                    <p>Soyez informé des nouvelles formations disponibles</p>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.newCourses}
                      onChange={() => handleNotificationChange('newCourses')}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="settings-section">
              <h2>Préférences</h2>
              <p className="section-description">
                Personnalisez votre expérience d'apprentissage
              </p>

              <div className="preference-group">
                <label>
                  <Globe size={20} />
                  Langue
                </label>
                <select
                  value={preferences.language}
                  onChange={(e) => handlePreferenceChange('language', e.target.value)}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>
              </div>

              <div className="preference-group">
                <label>
                  <Moon size={20} />
                  Thème
                </label>
                <select
                  value={preferences.theme}
                  onChange={(e) => handlePreferenceChange('theme', e.target.value)}
                >
                  <option value="light">Clair</option>
                  <option value="dark">Sombre</option>
                  <option value="auto">Automatique</option>
                </select>
              </div>

              <div className="preference-group">
                <label>
                  <Globe size={20} />
                  Fuseau horaire
                </label>
                <select
                  value={preferences.timezone}
                  onChange={(e) => handlePreferenceChange('timezone', e.target.value)}
                >
                  <option value="Europe/Paris">Europe/Paris (GMT+1)</option>
                  <option value="America/New_York">America/New York (GMT-5)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;

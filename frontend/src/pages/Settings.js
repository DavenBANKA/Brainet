import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import axios from 'axios';
import { auth } from '../firebase/firebaseConfig';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import {
  User,
  Mail,
  Lock,
  Save,
  LogOut,
  Shield,
  Camera,
  Info,
  Check,
  X,
  Settings as SettingsIcon,
  ChevronRight,
  Network,
  Bookmark,
  Calendar,
  MessageSquare,
  ChevronLeft,
  UserCircle,
  Briefcase,
  MapPin,
  ShieldCheck,
  Smartphone,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import './Settings.css';

const ICON = 20;
const STROKE = 2;

const Settings = () => {
  const { user, logout, updateUser } = useAuth();
  const { t, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Détection Desktop
  const isDesktop = typeof window !== 'undefined' && window.innerWidth > 1024;

  // Navigation interne : 'menu' (liste principale) ou un ID de section
  const [currentView, setCurrentView] = useState(isDesktop ? 'account' : 'menu');
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ show: false, message: '', type: 'success' });

  // Mise à jour de la vue par défaut si on change de taille d'écran
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024 && currentView === 'menu') {
        setCurrentView('account');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [currentView]);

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

  // Suppression de compte (Apple 5.1.1(v) + IPDCP) — re-auth requise.
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const isGoogleUser =
    auth?.currentUser?.providerData?.some?.((p) => p.providerId === 'google.com') &&
    !auth?.currentUser?.providerData?.some?.((p) => p.providerId === 'password');

  const handleDeleteAccount = async () => {
    setDeleteError('');
    if (!deleteConfirmation) {
      setDeleteError(isGoogleUser ? 'Tapez SUPPRIMER pour confirmer' : 'Mot de passe requis');
      return;
    }
    setIsDeleting(true);
    try {
      await axios.delete('/auth/account', {
        data: { confirmation: deleteConfirmation }
      });
      // Tout est effacé côté serveur — on déconnecte et on rentre à l'accueil.
      await logout();
      navigate('/', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Erreur lors de la suppression du compte';
      setDeleteError(msg);
      setIsDeleting(false);
    }
  };

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const togglePasswordVisibility = (key) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      showFeedback('Veuillez remplir tous les champs', 'error');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      showFeedback('Les mots de passe ne correspondent pas', 'error');
      return;
    }

    if (formData.newPassword.length < 6) {
      showFeedback('Le mot de passe doit faire au moins 6 caractères', 'error');
      return;
    }

    setIsSaving(true);
    try {
      // 1. Tenter via Firebase si c'est un étudiant connecté par Firebase
      if (user?.role === 'student' && auth.currentUser) {
        try {
          // Re-authentification requise par Firebase pour changer le mot de passe
          const credential = EmailAuthProvider.credential(user.email, formData.currentPassword);
          await reauthenticateWithCredential(auth.currentUser, credential);
          await updatePassword(auth.currentUser, formData.newPassword);
          
          showFeedback('Mot de passe mis à jour avec succès');
          setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' });
          return;
        } catch (firebaseError) {
          if (firebaseError.code === 'auth/wrong-password') {
            showFeedback('Mot de passe actuel incorrect', 'error');
            return;
          }
          // Si erreur de re-authentification, on tente peut-être le backend ou on s'arrête
          console.error('Firebase password update error:', firebaseError);
        }
      }

      // 2. Fallback ou pour les Organisations : Appel API Backend
      await axios.post('/auth/change-password', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });

      showFeedback('Mot de passe mis à jour avec succès');
      setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Password update error:', error);
      const msg = error.response?.data?.error || 'Erreur lors de la mise à jour du mot de passe';
      showFeedback(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setCurrentView(tab);
  }, [searchParams]);

  const showFeedback = (message, type = 'success') => {
    setFeedback({ show: true, message, type });
    setTimeout(() => setFeedback({ show: false, message: '', type: 'success' }), 3200);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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
        displayName: `${formData.firstName} ${formData.lastName || ''}`.trim(),
        headline: formData.headline,
        bio: formData.bio,
        location: formData.location
      });
      showFeedback(t('profileSaved') || 'Profil mis à jour');
    } catch (error) {
      showFeedback(t('profileError') || 'Erreur lors de la mise à jour', 'error');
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
      updateUser({ ...user, avatar_url: res.data.url });
      showFeedback(t('avatarOk') || 'Photo mise à jour');
    } catch (error) {
      showFeedback(t('avatarErr') || 'Erreur lors de l\'envoi', 'error');
    }
  };

  const menuSections = [
    {
      title: 'Mon Compte',
      items: [
        { id: 'account', label: 'Informations personnelles', sub: 'Gérer votre profil et vos données', icon: UserCircle, color: '#3b82f6' },
        { id: 'security', label: 'Sécurité', sub: 'Mot de passe et accès', icon: Lock, color: '#ef4444' }
      ]
    },
    {
      title: 'Navigation & Services',
      items: [
        { id: 'constellation', label: 'Constellation', sub: 'Performances et réseau', icon: Network, color: '#0ea5e9', action: () => navigate('/dashboard/constellation') },
        { id: 'favorites', label: 'Favoris', sub: 'Contenus enregistrés', icon: Bookmark, color: '#f59e0b', action: () => navigate('/dashboard/favorites') },
        { id: 'calendar', label: 'Planning', sub: 'Emploi du temps', icon: Calendar, color: '#10b981', action: () => navigate('/dashboard/calendar') }
      ]
    },
    {
      title: 'Assistance',
      items: [
        { id: 'feedback', label: 'Feedback', sub: 'Envoyer un avis', icon: MessageSquare, color: '#6366f1', action: () => navigate('/dashboard/feedback') },
        { id: 'help', label: 'Centre d\'aide', sub: 'Questions et support', icon: Info, color: '#64748b', action: () => navigate('/dashboard/help') }
      ]
    }
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const renderLogoutBtn = () => (
    <button className="settings-menu-logout" onClick={() => { logout(); navigate('/login'); }}>
      <LogOut size={18} strokeWidth={STROKE} />
      <span>Déconnexion</span>
    </button>
  );

  const renderMenuView = () => (
    <div className={`settings-menu-view ${isDesktop ? 'desktop-sidebar' : ''}`}>
      {menuSections.map((section, sIdx) => (
        <div key={sIdx} className="settings-menu-section">
          <h3 className="settings-menu-section-title">{section.title}</h3>
          <div className="settings-menu-list">
            {section.items.map((item) => (
              <button
                key={item.id}
                className={`settings-menu-item ${currentView === item.id ? 'active' : ''}`}
                onClick={() => item.action ? item.action() : setCurrentView(item.id)}
              >
                <div className="settings-menu-item-icon" style={{ backgroundColor: `${item.color}15`, color: item.color }}>
                  <item.icon size={ICON} strokeWidth={STROKE} />
                </div>
                <div className="settings-menu-item-text">
                  <span className="settings-menu-item-label">{item.label}</span>
                  {!isDesktop && <span className="settings-menu-item-sub">{item.sub}</span>}
                </div>
                {!isDesktop && <ChevronRight size={18} className="settings-menu-item-arrow" />}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="settings-sidebar-footer">
        {renderLogoutBtn()}
      </div>
    </div>
  );

  return (
    <div className={`settings-page-v2 ${isDesktop ? 'settings-desktop-layout' : ''}`}>
      {!isDesktop && (
        <header className="settings-header-v2">
          {currentView !== 'menu' && (
            <button className="settings-back-btn" onClick={() => setCurrentView('menu')}>
              <ChevronLeft size={24} />
            </button>
          )}
          <h1 className="settings-title-v2">
            {currentView === 'menu' ? 'Paramètres' : 
             currentView === 'account' ? 'Compte' : 'Sécurité'}
          </h1>
        </header>
      )}

      <div className="settings-content-v2">
        {isDesktop ? (
          <>
            <div className="settings-sidebar-container">
              <div className="settings-sidebar-header">
                <SettingsIcon size={24} />
                <h2>Paramètres</h2>
              </div>
              {renderMenuView()}
            </div>
            <div className="settings-main-panel">
              {currentView === 'account' && (
                <div className="settings-panel-v2">
                  <div className="settings-section-header-desktop">
                    <h2>Informations personnelles</h2>
                    <p>Gérez votre profil et vos informations de contact</p>
                  </div>
                  <div className="settings-avatar-section">
                    <div className="settings-avatar-container">
                      {user.avatar_url ? (
                        <img src={getAvatarUrl(user.avatar_url)} alt="Profil" className="settings-avatar-img-v2" />
                      ) : (
                        <div className="settings-avatar-placeholder-v2">{getInitials(`${user.firstName} ${user.lastName || ''}`)}</div>
                      )}
                      <label htmlFor="avatar-upload" className="settings-avatar-badge">
                        <Camera size={18} />
                      </label>
                      <input type="file" id="avatar-upload" hidden accept="image/*" onChange={handleAvatarChange} />
                    </div>
                    <div className="settings-user-info-text">
                      <h2 className="settings-user-name">{user.firstName} {user.lastName}</h2>
                      <p className="settings-avatar-hint-v2">Appuyez sur l'icône pour modifier votre photo</p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile} className="settings-form-v2">
                    <div className="settings-form-card">
                      <div className="settings-form-row">
                        <div className="settings-input-group">
                          <label>Prénom</label>
                          <div className="input-container-pro">
                            <div className="input-icon-pro"><User size={18} /></div>
                            <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} placeholder="Votre prénom" />
                          </div>
                        </div>
                        <div className="settings-input-group">
                          <label>Nom</label>
                          <div className="input-container-pro">
                            <div className="input-icon-pro"><User size={18} /></div>
                            <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} placeholder="Votre nom" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="settings-form-card">
                      <div className="settings-input-group">
                        <label>Titre professionnel</label>
                        <div className="input-container-pro">
                          <div className="input-icon-pro"><Briefcase size={18} /></div>
                          <input type="text" name="headline" value={formData.headline} onChange={handleInputChange} placeholder="Ex: Designer UI/UX @Brainet" />
                        </div>
                      </div>
                      <div className="settings-input-group">
                        <label>Bio</label>
                        <div className="input-container-pro">
                          <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={3} placeholder="Dites-en un peu plus sur vous..." />
                        </div>
                      </div>
                      <div className="settings-input-group">
                        <label>Localisation</label>
                        <div className="input-container-pro">
                          <div className="input-icon-pro"><MapPin size={18} /></div>
                          <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="Ville, Pays" />
                        </div>
                      </div>
                    </div>

                    <div className="settings-form-card">
                      <div className="settings-input-group">
                        <label>Email de contact</label>
                        <div className="input-container-pro" style={{ opacity: 0.7 }}>
                          <div className="input-icon-pro"><Mail size={18} /></div>
                          <input type="email" value={formData.email} disabled />
                        </div>
                      </div>
                    </div>

                    <div className="settings-actions-desktop">
                      <button type="submit" className="settings-submit-btn" disabled={isSaving}>
                        <Save size={20} />
                        <span>{isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {currentView === 'security' && (
                <div className="settings-panel-v2">
                  <div className="settings-section-header-desktop">
                    <h2>Sécurité et accès</h2>
                    <p>Protégez votre compte et gérez vos accès</p>
                  </div>
                  
                  <div className="settings-security-status-desktop">
                    <div className="settings-avatar-container" style={{ width: '48px', height: '48px', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                      <ShieldCheck size={24} strokeWidth={2.5} />
                    </div>
                    <div className="settings-security-text">
                      <h3 style={{ margin: 0, fontSize: '1rem' }}>Votre compte est sécurisé</h3>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>Dernière vérification aujourd'hui</p>
                    </div>
                  </div>

                  <div className="settings-form-v2">
                    <div className="settings-info-card">
                      <p>Nous vous recommandons de changer votre mot de passe régulièrement pour maintenir un niveau de sécurité optimal.</p>
                    </div>

                    <form className="settings-form-card" onSubmit={handlePasswordUpdate}>
                      <div className="settings-input-group">
                        <label>Mot de passe actuel</label>
                        <div className="input-container-pro">
                          <div className="input-icon-pro"><Lock size={18} /></div>
                          <input 
                            type={showPasswords.current ? "text" : "password"} 
                            name="currentPassword"
                            value={formData.currentPassword}
                            onChange={handleInputChange}
                            placeholder="••••••••" 
                          />
                          <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('current')}>
                            {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      <div className="settings-form-row">
                        <div className="settings-input-group">
                          <label>Nouveau mot de passe</label>
                          <div className="input-container-pro">
                            <div className="input-icon-pro"><Lock size={18} /></div>
                            <input 
                              type={showPasswords.new ? "text" : "password"} 
                              name="newPassword"
                              value={formData.newPassword}
                              onChange={handleInputChange}
                              placeholder="••••••••" 
                            />
                            <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('new')}>
                              {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>

                        <div className="settings-input-group">
                          <label>Confirmer le mot de passe</label>
                          <div className="input-container-pro">
                            <div className="input-icon-pro"><Lock size={18} /></div>
                            <input 
                              type={showPasswords.confirm ? "text" : "password"} 
                              name="confirmPassword"
                              value={formData.confirmPassword}
                              onChange={handleInputChange}
                              placeholder="••••••••" 
                            />
                            <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('confirm')}>
                              {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="settings-actions-desktop">
                        <button type="submit" className="settings-submit-btn" disabled={isSaving}>
                          {isSaving ? (
                            <div className="btn-loader"></div>
                          ) : (
                            <>
                              <Shield size={20} />
                              <span>Mettre à jour le mot de passe</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>

                    <div className="settings-form-card" style={{ marginTop: '24px' }}>
                      <h3 className="settings-menu-section-title" style={{ margin: '0 0 16px 0' }}>Sessions actives</h3>
                      <div className="settings-info-card" style={{ background: 'rgba(0,0,0,0.02)', borderLeft: 'none', padding: '16px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
                          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                            <Smartphone size={22} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.95rem', fontWeight: '750', color: 'var(--text-primary)' }}>Cet appareil</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Connecté · Actif maintenant</div>
                          </div>
                          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></div>
                        </div>
                      </div>
                    </div>

                    <div className="settings-form-card" style={{ marginTop: '24px', borderColor: '#fecaca', background: '#fef2f2' }}>
                      <h3 className="settings-menu-section-title" style={{ margin: '0 0 8px 0', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertTriangle size={18} />
                        <span>Zone de danger</span>
                      </h3>
                      <p style={{ margin: '0 0 16px 0', fontSize: '0.875rem', color: '#7f1d1d', lineHeight: 1.5 }}>
                        La suppression de votre compte est définitive et irréversible. Vos posts, commentaires, messages, communautés et toutes vos données seront effacés immédiatement.
                      </p>
                      <button
                        type="button"
                        onClick={() => { setDeleteConfirmation(''); setDeleteError(''); setDeleteModalOpen(true); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', borderRadius: '10px', border: '1px solid #b91c1c', background: '#fff', color: '#b91c1c', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        <Trash2 size={18} />
                        <span>Supprimer définitivement mon compte</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {currentView === 'menu' && renderMenuView()}

            {currentView === 'account' && (
              <div className="settings-panel-v2">
                <div className="settings-avatar-section">
                  <div className="settings-avatar-container">
                    {user.avatar_url ? (
                      <img src={getAvatarUrl(user.avatar_url)} alt="Profil" className="settings-avatar-img-v2" />
                    ) : (
                      <div className="settings-avatar-placeholder-v2">{getInitials(`${user.firstName} ${user.lastName || ''}`)}</div>
                    )}
                    <label htmlFor="avatar-upload" className="settings-avatar-badge">
                      <Camera size={18} />
                    </label>
                    <input type="file" id="avatar-upload" hidden accept="image/*" onChange={handleAvatarChange} />
                  </div>
                  <h2 className="settings-user-name">{user.firstName} {user.lastName}</h2>
                  <p className="settings-avatar-hint-v2">Appuyez sur l'icône pour modifier</p>
                </div>

                <form onSubmit={handleSaveProfile} className="settings-form-v2">
                  <div className="settings-form-card">
                    <div className="settings-input-group">
                      <label>Prénom</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><User size={18} /></div>
                        <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} placeholder="Votre prénom" />
                      </div>
                    </div>
                    <div className="settings-input-group">
                      <label>Nom</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><User size={18} /></div>
                        <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} placeholder="Votre nom" />
                      </div>
                    </div>
                  </div>

                  <div className="settings-form-card">
                    <div className="settings-input-group">
                      <label>Titre professionnel</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><Briefcase size={18} /></div>
                        <input type="text" name="headline" value={formData.headline} onChange={handleInputChange} placeholder="Ex: Designer UI/UX @Brainet" />
                      </div>
                    </div>
                    <div className="settings-input-group">
                      <label>Bio</label>
                      <div className="input-container-pro">
                        <textarea name="bio" value={formData.bio} onChange={handleInputChange} rows={3} placeholder="Dites-en un peu plus sur vous..." />
                      </div>
                    </div>
                    <div className="settings-input-group">
                      <label>Localisation</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><MapPin size={18} /></div>
                        <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="Ville, Pays" />
                      </div>
                    </div>
                  </div>

                  <div className="settings-form-card">
                    <div className="settings-input-group">
                      <label>Email de contact</label>
                      <div className="input-container-pro" style={{ opacity: 0.7 }}>
                        <div className="input-icon-pro"><Mail size={18} /></div>
                        <input type="email" value={formData.email} disabled />
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="settings-submit-btn" disabled={isSaving}>
                    <Save size={20} />
                    <span>{isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
                  </button>
                </form>
                {renderLogoutBtn()}
              </div>
            )}

            {currentView === 'security' && (
              <div className="settings-panel-v2">
                <div className="settings-avatar-section">
                  <div className="settings-avatar-container" style={{ width: '64px', height: '64px', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                    <ShieldCheck size={32} strokeWidth={2.5} />
                  </div>
                  <h2 className="settings-user-name">Sécurité du compte</h2>
                  <p className="settings-avatar-hint-v2" style={{ color: '#10b981' }}>Votre compte est protégé</p>
                </div>

                <div className="settings-form-v2">
                  <div className="settings-info-card">
                    <p>Nous vous recommandons de changer votre mot de passe régulièrement pour maintenir un niveau de sécurité optimal.</p>
                  </div>

                <form className="settings-form-card" onSubmit={handlePasswordUpdate}>
                    <div className="settings-input-group">
                      <label>Mot de passe actuel</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><Lock size={18} /></div>
                        <input 
                          type={showPasswords.current ? "text" : "password"} 
                          name="currentPassword"
                          value={formData.currentPassword}
                          onChange={handleInputChange}
                          placeholder="••••••••" 
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('current')}>
                          {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="settings-input-group">
                      <label>Nouveau mot de passe</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><Lock size={18} /></div>
                        <input 
                          type={showPasswords.new ? "text" : "password"} 
                          name="newPassword"
                          value={formData.newPassword}
                          onChange={handleInputChange}
                          placeholder="••••••••" 
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('new')}>
                          {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="settings-input-group">
                      <label>Confirmer le mot de passe</label>
                      <div className="input-container-pro">
                        <div className="input-icon-pro"><Lock size={18} /></div>
                        <input 
                          type={showPasswords.confirm ? "text" : "password"} 
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          placeholder="••••••••" 
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => togglePasswordVisibility('confirm')}>
                          {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <button type="submit" className="settings-submit-btn" disabled={isSaving}>
                      {isSaving ? (
                        <div className="btn-loader"></div>
                      ) : (
                        <>
                          <Shield size={20} />
                          <span>Mettre à jour le mot de passe</span>
                        </>
                      )}
                    </button>
                  </form>

                  <div className="settings-form-card" style={{ marginTop: '20px' }}>
                    <h3 className="settings-menu-section-title" style={{ margin: '0 0 16px 0' }}>Sessions actives</h3>
                    <div className="settings-info-card" style={{ background: 'rgba(0,0,0,0.02)', borderLeft: 'none', padding: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                          <Smartphone size={20} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>Cet appareil</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Connecté · Actif maintenant</div>
                        </div>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="settings-form-card" style={{ marginTop: '20px', borderColor: '#fecaca', background: '#fef2f2' }}>
                    <h3 className="settings-menu-section-title" style={{ margin: '0 0 8px 0', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertTriangle size={18} />
                      <span>Zone de danger</span>
                    </h3>
                    <p style={{ margin: '0 0 14px 0', fontSize: '0.85rem', color: '#7f1d1d', lineHeight: 1.5 }}>
                      La suppression de votre compte est définitive et irréversible. Vos posts, commentaires, messages, communautés et toutes vos données seront effacés immédiatement.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setDeleteConfirmation(''); setDeleteError(''); setDeleteModalOpen(true); }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '10px', border: '1px solid #b91c1c', background: '#fff', color: '#b91c1c', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', width: '100%', justifyContent: 'center' }}
                    >
                      <Trash2 size={18} />
                      <span>Supprimer mon compte</span>
                    </button>
                  </div>
                </div>
                {renderLogoutBtn()}
              </div>
            )}
          </>
        )}
      </div>

      <div className="settings-footer-spacer" />

      {feedback.show && (
        <div className={`settings-feedback-toast ${feedback.type}`}>
          {feedback.message}
        </div>
      )}

      {deleteModalOpen && createPortal(
        <div
          onClick={() => !isDeleting && setDeleteModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: '16px', maxWidth: '440px', width: '100%', padding: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fef2f2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={22} />
              </div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#111827' }}>Supprimer définitivement votre compte ?</h2>
            </div>

            <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#374151', lineHeight: 1.5 }}>
              Cette action est <strong>irréversible</strong>. Seront effacés immédiatement :
            </p>
            <ul style={{ margin: '0 0 16px 18px', padding: 0, fontSize: '0.85rem', color: '#4b5563', lineHeight: 1.7 }}>
              <li>Votre profil, photo et informations personnelles</li>
              <li>Vos posts, commentaires et likes</li>
              <li>Vos conversations et messages privés</li>
              <li>Vos inscriptions, certificats et progressions de cours</li>
              <li>Vos abonnements et communautés rejointes</li>
            </ul>

            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
              {isGoogleUser ? 'Tapez SUPPRIMER pour confirmer' : 'Tapez votre mot de passe pour confirmer'}
            </label>
            <input
              type={isGoogleUser ? 'text' : 'password'}
              value={deleteConfirmation}
              onChange={(e) => { setDeleteConfirmation(e.target.value); setDeleteError(''); }}
              placeholder={isGoogleUser ? 'SUPPRIMER' : '••••••••'}
              disabled={isDeleting}
              autoFocus
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: `1px solid ${deleteError ? '#b91c1c' : '#d1d5db'}`, fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
            />
            {deleteError && (
              <p style={{ margin: '8px 0 0 0', fontSize: '0.8rem', color: '#b91c1c' }}>{deleteError}</p>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
                style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #d1d5db', background: '#fff', color: '#374151', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting || !deleteConfirmation}
                style={{ padding: '10px 18px', borderRadius: '10px', border: 'none', background: '#b91c1c', color: '#fff', fontSize: '0.9rem', fontWeight: 600, cursor: (isDeleting || !deleteConfirmation) ? 'not-allowed' : 'pointer', opacity: (isDeleting || !deleteConfirmation) ? 0.6 : 1 }}
              >
                {isDeleting ? 'Suppression…' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Settings;

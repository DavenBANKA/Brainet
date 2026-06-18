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
  Wrench,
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
  EyeOff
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
  const [currentView, setCurrentView] = useState(isDesktop ? 'constellation' : 'menu');
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ show: false, message: '', type: 'success' });

  // Mise à jour de la vue par défaut si on change de taille d'écran
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024 && currentView === 'menu') {
        setCurrentView('constellation');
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
            {currentView === 'menu' ? 'Outils' : 'Détails'}
          </h1>
        </header>
      )}

      <div className="settings-content-v2">
        {isDesktop ? (
          <>
            <div className="settings-sidebar-container">
              <div className="settings-sidebar-header">
                <Wrench size={24} />
                <h2>Outils</h2>
              </div>
              {renderMenuView()}
            </div>
            <div className="settings-main-panel">
              {/* Contenu vide ou par défaut car les sections de compte ont été supprimées */}
            </div>
          </>
        ) : (
          <>
            {currentView === 'menu' && renderMenuView()}

            {/* Suppression des vues account et security mobiles */}
          </>
        )}
      </div>

      <div className="settings-footer-spacer" />

      {feedback.show && (
        <div className={`settings-feedback-toast ${feedback.type}`}>
          {feedback.message}
        </div>
      )}
    </div>
  );
};

export default Settings;

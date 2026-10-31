import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Key,
  Lock,
  LogOut,
  Mail,
  Moon,
  Phone,
  Search,
  Shield,
  ShieldAlert,
  Smartphone,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserX,
  Users
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface SettingsScreenProps {
  id: number
}

export function SettingsScreen({ id }: SettingsScreenProps) {
  const navigate = useNavigate()
  const goToScreen = (targetId: number) => navigate(`/screen/${targetId}`)

  // State management for interactions
  const [togglePrivate, setTogglePrivate] = useState(false)
  const [toggleNotifs, setToggleNotifs] = useState({ likes: true, comments: true, follows: true, messages: true, email: false })
  const [themePreference, setThemePreference] = useState<'dark' | 'light' | 'system'>('dark')
  const [selectedLang, setSelectedLang] = useState('fr')
  const [selectedOffer, setSelectedOffer] = useState<'month' | 'quarter' | 'year'>('month')
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wave' | 'orange' | 'mtn'>('wave')
  const [copiedCode, setCopiedCode] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [rating, setRating] = useState(5)

  const triggerSaveNotice = () => {
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2000)
  }

  return (
    <div className="settings-container-root">
      {/* Top Header */}
      <div className="settings-top-bar">
        <button className="settings-nav-back" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <div className="settings-top-title">
          <span className="settings-screen-tag">W-{String(id).padStart(3, '0')}</span>
          <h2>
            {id === 97 && 'Paramètres'}
            {id === 98 && 'Informations personnelles'}
            {id === 99 && 'Sécurité & Connexion'}
            {id === 100 && 'Notifications'}
            {id === 101 && 'Confidentialité'}
            {id === 102 && 'Comptes bloqués'}
            {id === 103 && 'Apparence'}
            {id === 104 && 'Langue'}
            {id === 105 && 'Favoris enregistrés'}
            {id === 106 && 'Favoris · Vidéos & Reels'}
            {id === 107 && 'Détail d’un favori'}
            {id === 108 && 'Programme de Parrainage'}
            {id === 109 && 'Filleuls & Inscriptions'}
            {id === 110 && 'Remises de parrainage (10 %)'}
            {id === 111 && 'Badge Brainet Officiel'}
            {id === 112 && 'Choisir une formule de Badge'}
            {id === 113 && 'Remise de 10 % appliquée'}
            {id === 114 && 'Paiement sécurisé'}
            {id === 115 && 'Confirmation de souscription'}
            {id === 116 && 'Gérer l’abonnement Badge'}
            {id === 117 && 'Centre d’aide & FAQ'}
            {id === 118 && 'Donner un avis / Feedback'}
            {id === 119 && 'Contacter l’assistance'}
            {id === 120 && 'À propos de Brainet'}
            {id === 121 && 'Conditions d’utilisation (CGU)'}
            {id === 122 && 'Politique de confidentialité'}
            {id === 123 && 'Déconnexion'}
            {id === 124 && 'Suppression du compte'}
            {id === 125 && 'Confirmation définitive'}
          </h2>
        </div>
      </div>

      {/* Main Body */}
      <div className="settings-main-body">
        {/* W-097: Menu Principal Paramètres */}
        {id === 97 && (
          <div className="settings-index-screen">
            <div className="settings-group">
              <span className="settings-group-header">Compte & Sécurité</span>
              <button className="settings-menu-item" onClick={() => goToScreen(98)}>
                <User size={18} />
                <span>Informations personnelles</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(99)}>
                <Lock size={18} />
                <span>Sécurité et mot de passe</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(100)}>
                <Bell size={18} />
                <span>Notifications</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(101)}>
                <Shield size={18} />
                <span>Confidentialité</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(102)}>
                <UserX size={18} />
                <span>Comptes bloqués</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="settings-group">
              <span className="settings-group-header">Préférences</span>
              <button className="settings-menu-item" onClick={() => goToScreen(103)}>
                <Moon size={18} />
                <span>Apparence</span>
                <span className="settings-item-value">Sombre</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(104)}>
                <Globe size={18} />
                <span>Langue</span>
                <span className="settings-item-value">Français</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(105)}>
                <Bookmark size={18} />
                <span>Favoris enregistrés</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="settings-group">
              <span className="settings-group-header">Badge & Parrainage</span>
              <button className="settings-menu-item badge-highlight" onClick={() => goToScreen(111)}>
                <BadgeCheck size={18} />
                <span>Badge Brainet</span>
                <span className="badge-pill">2 500 FCFA/mois</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(108)}>
                <Users size={18} />
                <span>Parrainage & Remises 10 %</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="settings-group">
              <span className="settings-group-header">Aide & Légal</span>
              <button className="settings-menu-item" onClick={() => goToScreen(117)}>
                <HelpCircle size={18} />
                <span>Centre d’aide</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(120)}>
                <BadgeCheck size={18} />
                <span>À propos de Brainet</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(121)}>
                <span>Conditions Générales (CGU)</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item" onClick={() => goToScreen(122)}>
                <span>Politique de confidentialité</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="settings-group">
              <span className="settings-group-header">Session & Zone sensible</span>
              <button className="settings-menu-item danger-item" onClick={() => goToScreen(123)}>
                <LogOut size={18} />
                <span>Se déconnecter</span>
                <ChevronRight size={16} />
              </button>
              <button className="settings-menu-item danger-item" onClick={() => goToScreen(124)}>
                <Trash2 size={18} />
                <span>Supprimer mon compte Brainet</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* W-098: Informations personnelles */}
        {id === 98 && (
          <form className="settings-form" onSubmit={(e) => { e.preventDefault(); triggerSaveNotice(); }}>
            <div className="settings-input-group">
              <label>Nom complet</label>
              <input type="text" defaultValue="Camille Laurent" className="settings-input" />
            </div>
            <div className="settings-input-group">
              <label>Adresse e-mail</label>
              <input type="email" defaultValue="camille.laurent@brainet.africa" className="settings-input" />
            </div>
            <div className="settings-input-group">
              <label>Numéro de téléphone</label>
              <input type="tel" defaultValue="+221 77 123 45 67" className="settings-input" />
            </div>
            <div className="settings-input-group">
              <label>Date de naissance</label>
              <input type="date" defaultValue="1996-05-14" className="settings-input" />
            </div>
            <div className="settings-input-group">
              <label>Genre</label>
              <select className="settings-select" defaultValue="female">
                <option value="female">Femme</option>
                <option value="male">Homme</option>
                <option value="other">Autre / Non spécifié</option>
              </select>
            </div>
            {savedNotice && <div className="settings-alert-success"><Check size={16} /> Informations mises à jour !</div>}
            <button type="submit" className="settings-btn-primary">Enregistrer les modifications</button>
          </form>
        )}

        {/* W-099: Sécurité & Mot de passe */}
        {id === 99 && (
          <div className="settings-security-screen">
            <form className="settings-form" onSubmit={(e) => { e.preventDefault(); triggerSaveNotice(); }}>
              <h3>Changer de mot de passe</h3>
              <div className="settings-input-group">
                <label>Mot de passe actuel</label>
                <div className="password-wrapper">
                  <input type={showPassword ? 'text' : 'password'} className="settings-input" placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                </div>
              </div>
              <div className="settings-input-group">
                <label>Nouveau mot de passe</label>
                <input type="password" placeholder="8 caractères minimum" className="settings-input" />
              </div>
              <div className="settings-input-group">
                <label>Confirmer le nouveau mot de passe</label>
                <input type="password" placeholder="Confirmer" className="settings-input" />
              </div>
              <button type="submit" className="settings-btn-primary">Mettre à jour le mot de passe</button>
            </form>

            <div className="settings-sub-section">
              <h3>Authentification à deux facteurs (2FA)</h3>
              <div className="settings-switch-row">
                <div>
                  <strong>Sécurisation par SMS ou Code Authenticator</strong>
                  <p>Exige un code de validation à chaque nouvelle connexion.</p>
                </div>
                <button className="settings-toggle-btn active"><span className="toggle-dot" /></button>
              </div>
            </div>

            <div className="settings-sub-section">
              <h3>Sessions actives (2 appareils)</h3>
              <div className="session-item">
                <Smartphone size={18} />
                <div>
                  <strong>Windows PC · Navigateur Chrome</strong>
                  <small>Dakar, Sénégal · Session actuelle</small>
                </div>
                <span className="session-active-tag">Actif</span>
              </div>
              <div className="session-item">
                <Smartphone size={18} />
                <div>
                  <strong>iPhone 14 Pro · Application Brainet</strong>
                  <small>Dakar, Sénégal · Dernière activité il y a 2h</small>
                </div>
                <button className="session-disconnect-btn">Déconnecter</button>
              </div>
            </div>
          </div>
        )}

        {/* W-100: Notifications */}
        {id === 100 && (
          <div className="settings-toggles-list">
            <span className="settings-group-header">Interactions sur Brainet</span>
            <div className="settings-switch-row">
              <div>
                <strong>J’aime et réactions</strong>
                <p>Lorsqu’une personne aime l’un de vos posts ou Combinés</p>
              </div>
              <button className={`settings-toggle-btn ${toggleNotifs.likes ? 'active' : ''}`} onClick={() => setToggleNotifs({ ...toggleNotifs, likes: !toggleNotifs.likes })}>
                <span className="toggle-dot" />
              </button>
            </div>

            <div className="settings-switch-row">
              <div>
                <strong>Commentaires et réponses</strong>
                <p>Quand une personne commente votre publication</p>
              </div>
              <button className={`settings-toggle-btn ${toggleNotifs.comments ? 'active' : ''}`} onClick={() => setToggleNotifs({ ...toggleNotifs, comments: !toggleNotifs.comments })}>
                <span className="toggle-dot" />
              </button>
            </div>

            <div className="settings-switch-row">
              <div>
                <strong>Nouveaux abonnés</strong>
                <p>Notification immédiate à chaque nouvel abonnement</p>
              </div>
              <button className={`settings-toggle-btn ${toggleNotifs.follows ? 'active' : ''}`} onClick={() => setToggleNotifs({ ...toggleNotifs, follows: !toggleNotifs.follows })}>
                <span className="toggle-dot" />
              </button>
            </div>

            <div className="settings-switch-row">
              <div>
                <strong>Messages privés et espaces</strong>
                <p>Alerte sonore et visuelle lors de la réception d’un message</p>
              </div>
              <button className={`settings-toggle-btn ${toggleNotifs.messages ? 'active' : ''}`} onClick={() => setToggleNotifs({ ...toggleNotifs, messages: !toggleNotifs.messages })}>
                <span className="toggle-dot" />
              </button>
            </div>

            <span className="settings-group-header">Communications Brainet</span>
            <div className="settings-switch-row">
              <div>
                <strong>Récapitulatif par e-mail</strong>
                <p>Recevoir les moments forts de la semaine par e-mail</p>
              </div>
              <button className={`settings-toggle-btn ${toggleNotifs.email ? 'active' : ''}`} onClick={() => setToggleNotifs({ ...toggleNotifs, email: !toggleNotifs.email })}>
                <span className="toggle-dot" />
              </button>
            </div>
          </div>
        )}

        {/* W-101: Confidentialité */}
        {id === 101 && (
          <div className="settings-toggles-list">
            <div className="settings-switch-row highlight-box">
              <div>
                <strong>Compte privé</strong>
                <p>Seules les personnes que vous approuvez peuvent voir vos publications, vos Combinés et votre liste d’abonnés.</p>
              </div>
              <button className={`settings-toggle-btn ${togglePrivate ? 'active' : ''}`} onClick={() => setTogglePrivate(!togglePrivate)}>
                <span className="toggle-dot" />
              </button>
            </div>

            <span className="settings-group-header">Interactions autorisées</span>
            <div className="settings-menu-item">
              <span>Qui peut vous mentionner</span>
              <span className="settings-item-value">Tout le monde</span>
              <ChevronRight size={16} />
            </div>
            <div className="settings-menu-item">
              <span>Qui peut vous envoyer des messages</span>
              <span className="settings-item-value">Personnes que vous suivez</span>
              <ChevronRight size={16} />
            </div>
            <div className="settings-menu-item">
              <span>Statut en ligne</span>
              <span className="settings-item-value">Activé</span>
              <ChevronRight size={16} />
            </div>
          </div>
        )}

        {/* W-102: Comptes bloqués */}
        {id === 102 && (
          <div className="settings-blocked-screen">
            <p className="settings-desc-text">
              Les personnes bloquées ne peuvent pas voir votre profil, vos contenus ni vous envoyer de messages privés.
            </p>
            <div className="blocked-users-list">
              {[
                { id: '1', name: 'Malik Touré', handle: '@malik.t', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80' },
                { id: '2', name: 'Jean Dupont', handle: '@jean.dupont', avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=150&q=80' }
              ].map(u => (
                <div key={u.id} className="blocked-user-row">
                  <img src={u.avatar} alt={u.name} className="blocked-user-avatar" />
                  <div className="blocked-user-meta">
                    <strong>{u.name}</strong>
                    <span>{u.handle}</span>
                  </div>
                  <button className="unblock-btn" onClick={() => alert(`${u.name} débloqué`)}>Débloquer</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* W-103: Apparence */}
        {id === 103 && (
          <div className="settings-theme-selector">
            <div
              className={`theme-card ${themePreference === 'dark' ? 'active' : ''}`}
              onClick={() => setThemePreference('dark')}
            >
              <div className="theme-preview dark-preview">
                <Moon size={24} />
              </div>
              <div className="theme-meta">
                <strong>Mode Sombre (recommandé)</strong>
                <p>Interface noire absolue et contrastée, idéale pour Brainet</p>
              </div>
              {themePreference === 'dark' && <Check size={18} className="theme-check" />}
            </div>

            <div
              className={`theme-card ${themePreference === 'light' ? 'active' : ''}`}
              onClick={() => setThemePreference('light')}
            >
              <div className="theme-preview light-preview">
                <Sun size={24} />
              </div>
              <div className="theme-meta">
                <strong>Mode Clair</strong>
                <p>Interface blanche épurée avec accents noirs</p>
              </div>
              {themePreference === 'light' && <Check size={18} className="theme-check" />}
            </div>

            <div
              className={`theme-card ${themePreference === 'system' ? 'active' : ''}`}
              onClick={() => setThemePreference('system')}
            >
              <div className="theme-preview system-preview">
                <Smartphone size={24} />
              </div>
              <div className="theme-meta">
                <strong>Automatique (Système)</strong>
                <p>S’adapte automatiquement aux réglages de votre appareil</p>
              </div>
              {themePreference === 'system' && <Check size={18} className="theme-check" />}
            </div>
          </div>
        )}

        {/* W-104: Langue */}
        {id === 104 && (
          <div className="settings-lang-list">
            {[
              { code: 'fr', label: 'Français', native: 'Français (Afrique & International)' },
              { code: 'en', label: 'English', native: 'English (US & Global)' },
              { code: 'es', label: 'Español', native: 'Español' },
              { code: 'pt', label: 'Português', native: 'Português' },
              { code: 'ar', label: 'العربية', native: 'العربية' }
            ].map(l => (
              <button
                key={l.code}
                className={`lang-item-row ${selectedLang === l.code ? 'active' : ''}`}
                onClick={() => setSelectedLang(l.code)}
              >
                <div>
                  <strong>{l.label}</strong>
                  <small>{l.native}</small>
                </div>
                {selectedLang === l.code && <Check size={18} />}
              </button>
            ))}
          </div>
        )}

        {/* W-105: Favoris & W-106: Favoris Vidéos & W-107: Détail Favori */}
        {(id === 105 || id === 106 || id === 107) && (
          <div className="settings-saved-screen">
            {id === 107 ? (
              <div className="saved-detail-card">
                <img src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80" alt="Favori" className="saved-detail-img" />
                <div className="saved-detail-meta">
                  <div className="saved-author">
                    <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" alt="Auteur" />
                    <div>
                      <strong>Léa Martin</strong>
                      <small>Enregistré le 24 octobre 2024</small>
                    </div>
                  </div>
                  <p>« Voyage à travers les motifs traditionnels revisités. Premier volet d’une série combinée. »</p>
                  <div className="saved-actions">
                    <button className="saved-remove-btn" onClick={() => { alert('Retiré des favoris'); goToScreen(105); }}>
                      <Trash2 size={16} /> Retirer des favoris
                    </button>
                    <button className="saved-view-btn" onClick={() => goToScreen(17)}>
                      Voir la publication
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="saved-filter-bar">
                  <button className={`saved-filter-pill ${id === 105 ? 'active' : ''}`} onClick={() => goToScreen(105)}>Toutes les collections (24)</button>
                  <button className={`saved-filter-pill ${id === 106 ? 'active' : ''}`} onClick={() => goToScreen(106)}>Reels & Vidéos (12)</button>
                  <button className="saved-filter-pill">Combinés (8)</button>
                </div>
                <div className="saved-grid">
                  {[
                    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80',
                    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
                    'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80',
                    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80'
                  ].map((imgUrl, i) => (
                    <div key={i} className="saved-grid-item" onClick={() => goToScreen(107)}>
                      <img src={imgUrl} alt="Favori" />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* W-108: Parrainage & W-109: Filleuls & W-110: Remises */}
        {(id === 108 || id === 109 || id === 110) && (
          <div className="settings-referral-screen">
            <div className="referral-hero-card">
              <Users size={32} className="referral-icon" />
              <h3>Invitez vos amis et gagnez 10 %</h3>
              <p>Chaque ami qui s’inscrit avec votre code bénéficie de 10 % sur son Badge Brainet, et vous recevez 10 % de réduction sur votre prochain renouvellement.</p>

              <div className="referral-code-box">
                <span className="referral-code-text">BRAINET-CAMILLE-2024</span>
                <button
                  className="referral-copy-btn"
                  onClick={() => {
                    navigator.clipboard.writeText('BRAINET-CAMILLE-2024')
                    setCopiedCode(true)
                    setTimeout(() => setCopiedCode(false), 2000)
                  }}
                >
                  <Copy size={16} /> {copiedCode ? 'Copié !' : 'Copier le code'}
                </button>
              </div>
            </div>

            <div className="referral-tabs">
              <button className={`referral-tab ${id === 108 ? 'active' : ''}`} onClick={() => goToScreen(108)}>Partager</button>
              <button className={`referral-tab ${id === 109 ? 'active' : ''}`} onClick={() => goToScreen(109)}>Filleuls (6)</button>
              <button className={`referral-tab ${id === 110 ? 'active' : ''}`} onClick={() => goToScreen(110)}>Remises cumulées</button>
            </div>

            {id === 109 && (
              <div className="referral-friends-list">
                {[
                  { name: 'Kofi Mensah', date: 'Inscrit le 22 oct 2024', status: 'Validé', discount: '10 % acquis' },
                  { name: 'Ama Lawson', date: 'Inscrite le 20 oct 2024', status: 'Validé', discount: '10 % acquis' },
                  { name: 'Seydou Keïta', date: 'Inscrit le 18 oct 2024', status: 'En attente', discount: 'Badge en cours' },
                  { name: 'Léa Martin', date: 'Inscrite le 15 oct 2024', status: 'Validé', discount: '10 % acquis' }
                ].map((f, i) => (
                  <div key={i} className="referral-friend-row">
                    <div>
                      <strong>{f.name}</strong>
                      <small>{f.date}</small>
                    </div>
                    <div className="referral-status-col">
                      <span className={`status-pill ${f.status === 'Validé' ? 'success' : 'pending'}`}>{f.status}</span>
                      <small>{f.discount}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {id === 110 && (
              <div className="referral-discounts-view">
                <div className="discount-summary-card">
                  <span>Remise totale disponible</span>
                  <strong>10 % (Non cumulable)</strong>
                  <p>Applicable immédiatement sur votre abonnement Badge Brainet.</p>
                  <button className="apply-discount-btn" onClick={() => goToScreen(113)}>
                    Appliquer la remise sur mon abonnement <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* W-111 à W-116: Badge Brainet, Offres, Remise, Paiement, Résultat, Gestion */}
        {id >= 111 && id <= 116 && (
          <div className="settings-badge-flow">
            {id === 111 && (
              <div className="badge-presentation-card">
                <div className="badge-official-circle">
                  <BadgeCheck size={48} className="badge-blue-icon" />
                </div>
                <h2>Badge Officiel Brainet</h2>
                <p className="badge-subtitle">Affirmez votre authenticité et débloquez la pleine puissance de Brainet</p>

                <div className="badge-benefits-list">
                  <div className="benefit-item">
                    <Check size={18} className="benefit-check" />
                    <div>
                      <strong>Coche bleue d’authenticité</strong>
                      <p>Affichée à côté de votre nom sur vos publications, commentaires et messages.</p>
                    </div>
                  </div>
                  <div className="benefit-item">
                    <Check size={18} className="benefit-check" />
                    <div>
                      <strong>Visibilité accrue</strong>
                      <p>Mise en avant prioritaire de vos publications et de vos formats Combinés.</p>
                    </div>
                  </div>
                  <div className="benefit-item">
                    <Check size={18} className="benefit-check" />
                    <div>
                      <strong>Protection renforcée</strong>
                      <p>Surveillance active contre l’usurpation d’identité et support prioritaire 24/7.</p>
                    </div>
                  </div>
                </div>

                <div className="badge-price-box">
                  <span className="price-val">2 500 FCFA</span>
                  <span className="price-period">/ mois</span>
                </div>

                <button className="badge-subscribe-btn" onClick={() => goToScreen(112)}>
                  Choisir une offre
                </button>
              </div>
            )}

            {id === 112 && (
              <div className="badge-offers-screen">
                <h3>Choisissez votre fréquence de facturation</h3>
                <div className="offers-grid">
                  <div
                    className={`offer-plan-card ${selectedOffer === 'month' ? 'active' : ''}`}
                    onClick={() => setSelectedOffer('month')}
                  >
                    <span className="plan-name">Mensuel</span>
                    <strong className="plan-price">2 500 FCFA</strong>
                    <small>Facturé chaque mois</small>
                    {selectedOffer === 'month' && <Check size={16} className="plan-check" />}
                  </div>

                  <div
                    className={`offer-plan-card ${selectedOffer === 'quarter' ? 'active' : ''}`}
                    onClick={() => setSelectedOffer('quarter')}
                  >
                    <span className="plan-badge">Économisez 7 %</span>
                    <span className="plan-name">Trimestriel</span>
                    <strong className="plan-price">7 000 FCFA</strong>
                    <small>Facturé tous les 3 mois</small>
                    {selectedOffer === 'quarter' && <Check size={16} className="plan-check" />}
                  </div>

                  <div
                    className={`offer-plan-card ${selectedOffer === 'year' ? 'active' : ''}`}
                    onClick={() => setSelectedOffer('year')}
                  >
                    <span className="plan-badge hot">Meilleure offre (-17 %)</span>
                    <span className="plan-name">Annuel</span>
                    <strong className="plan-price">25 000 FCFA</strong>
                    <small>Facturé une fois par an</small>
                    {selectedOffer === 'year' && <Check size={16} className="plan-check" />}
                  </div>
                </div>

                <div className="offer-action-row">
                  <button className="apply-coupon-btn" onClick={() => goToScreen(113)}>
                    J’ai une remise de parrainage (-10 %)
                  </button>
                  <button className="settings-btn-primary" onClick={() => goToScreen(114)}>
                    Continuer vers le paiement
                  </button>
                </div>
              </div>
            )}

            {id === 113 && (
              <div className="badge-discount-screen">
                <div className="discount-card-box">
                  <Check size={32} className="discount-icon-check" />
                  <h3>Remise de 10 % appliquée avec succès !</h3>
                  <p>Grâce à votre parrainage, votre premier mois bénéficie de 10 % de réduction immédiate.</p>

                  <div className="discount-breakdown">
                    <div className="breakdown-row">
                      <span>Prix standard :</span>
                      <del>2 500 FCFA</del>
                    </div>
                    <div className="breakdown-row discount">
                      <span>Remise parrainage (10 %) :</span>
                      <span>-250 FCFA</span>
                    </div>
                    <div className="breakdown-divider" />
                    <div className="breakdown-row total">
                      <strong>Total à payer :</strong>
                      <strong>2 250 FCFA</strong>
                    </div>
                  </div>

                  <button className="settings-btn-primary" onClick={() => goToScreen(114)}>
                    Passer au paiement (2 250 FCFA)
                  </button>
                </div>
              </div>
            )}

            {id === 114 && (
              <div className="badge-payment-screen">
                <h3>Moyen de paiement sécurisé</h3>
                <div className="payment-options">
                  <div className={`payment-card ${paymentMethod === 'wave' ? 'active' : ''}`} onClick={() => setPaymentMethod('wave')}>
                    <Smartphone size={20} />
                    <strong>Wave Sénégal / UEMOA</strong>
                    {paymentMethod === 'wave' && <Check size={16} />}
                  </div>
                  <div className={`payment-card ${paymentMethod === 'orange' ? 'active' : ''}`} onClick={() => setPaymentMethod('orange')}>
                    <Smartphone size={20} />
                    <strong>Orange Money</strong>
                    {paymentMethod === 'orange' && <Check size={16} />}
                  </div>
                  <div className={`payment-card ${paymentMethod === 'mtn' ? 'active' : ''}`} onClick={() => setPaymentMethod('mtn')}>
                    <Smartphone size={20} />
                    <strong>MTN MoMo</strong>
                    {paymentMethod === 'mtn' && <Check size={16} />}
                  </div>
                  <div className={`payment-card ${paymentMethod === 'card' ? 'active' : ''}`} onClick={() => setPaymentMethod('card')}>
                    <CreditCard size={20} />
                    <strong>Carte bancaire (Visa / Mastercard)</strong>
                    {paymentMethod === 'card' && <Check size={16} />}
                  </div>
                </div>

                <div className="payment-summary">
                  <span>Montant débité :</span>
                  <strong>2 250 FCFA</strong>
                </div>

                <button className="settings-btn-primary" onClick={() => goToScreen(115)}>
                  Confirmer et payer en toute sécurité
                </button>
              </div>
            )}

            {id === 115 && (
              <div className="badge-success-screen">
                <div className="payment-success-card">
                  <BadgeCheck size={56} className="badge-gold-icon" />
                  <h2>Paiement validé avec succès !</h2>
                  <p>Votre abonnement au Badge Brainet est désormais actif sur votre compte.</p>

                  <div className="receipt-box">
                    <div className="receipt-row">
                      <span>Réf. transaction :</span>
                      <code>BRN-PAY-202410-8842</code>
                    </div>
                    <div className="receipt-row">
                      <span>Montant réglé :</span>
                      <strong>2 250 FCFA</strong>
                    </div>
                    <div className="receipt-row">
                      <span>Prochain renouvellement :</span>
                      <span>28 novembre 2024</span>
                    </div>
                  </div>

                  <div className="success-actions">
                    <button className="settings-btn-primary" onClick={() => goToScreen(88)}>
                      Voir mon profil avec le badge
                    </button>
                    <button className="settings-btn-secondary" onClick={() => goToScreen(116)}>
                      Gérer mon abonnement
                    </button>
                  </div>
                </div>
              </div>
            )}

            {id === 116 && (
              <div className="badge-manage-screen">
                <div className="subscription-card">
                  <div className="sub-header">
                    <div>
                      <span className="sub-status active">Abonnement Actif</span>
                      <h3>Badge Brainet Officiel (Mensuel)</h3>
                    </div>
                    <BadgeCheck size={28} className="badge-blue-icon" />
                  </div>

                  <div className="sub-details">
                    <p>Renouvellement automatique le <strong>28 novembre 2024</strong> (2 500 FCFA/mois).</p>
                    <p>Moyen de paiement par défaut : <strong>Wave (+221 77 123 45 67)</strong>.</p>
                  </div>

                  <div className="sub-actions">
                    <button className="invoice-btn" onClick={() => alert('Téléchargement du reçu PDF')}>
                      <Download size={16} /> Télécharger la facture
                    </button>
                    <button className="cancel-sub-btn" onClick={() => alert('Abonnement résilié à la fin de la période en cours')}>
                      Résilier l’abonnement
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* W-117 à W-122: Assistance, FAQ, Feedback, À propos, CGU, Données */}
        {id >= 117 && id <= 122 && (
          <div className="settings-legal-screen">
            {id === 117 && (
              <div className="faq-search-screen">
                <div className="faq-search-box">
                  <Search size={18} />
                  <input type="text" placeholder="Comment pouvons-nous vous aider aujourd’hui ?" />
                </div>
                <div className="faq-categories-grid">
                  <div className="faq-cat-card" onClick={() => goToScreen(119)}>
                    <strong>Premiers pas</strong>
                    <p>Création de compte, profil, premiers pas sur Brainet</p>
                  </div>
                  <div className="faq-cat-card" onClick={() => goToScreen(111)}>
                    <strong>Badge & Monétisation</strong>
                    <p>Obtention du badge vérifié, parrainage et remises</p>
                  </div>
                  <div className="faq-cat-card" onClick={() => goToScreen(99)}>
                    <strong>Sécurité & Compte</strong>
                    <p>Mot de passe, 2FA, sessions et confidentialité</p>
                  </div>
                  <div className="faq-cat-card" onClick={() => goToScreen(118)}>
                    <strong>Signaler un problème</strong>
                    <p>Bug, comportement inapproprié ou amélioration</p>
                  </div>
                </div>
              </div>
            )}

            {id === 118 && (
              <form className="settings-form" onSubmit={(e) => { e.preventDefault(); triggerSaveNotice(); }}>
                <h3>Donnez votre avis sur Brainet</h3>
                <p className="settings-desc-text">Votre retour direct guide nos futures mises à jour.</p>
                <div className="star-rating-row">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button type="button" key={s} onClick={() => setRating(s)} className={`star-btn ${s <= rating ? 'active' : ''}`}>
                      <Star size={24} fill={s <= rating ? '#fbbf24' : 'none'} color={s <= rating ? '#fbbf24' : '#666'} />
                    </button>
                  ))}
                </div>
                <div className="settings-input-group">
                  <label>Votre message ou suggestion</label>
                  <textarea rows={4} className="settings-textarea" placeholder="Dites-nous ce que vous appréciez et ce que nous pouvons améliorer..." required />
                </div>
                {savedNotice && <div className="settings-alert-success"><Check size={16} /> Merci pour votre précieux retour !</div>}
                <button type="submit" className="settings-btn-primary">Envoyer mon feedback</button>
              </form>
            )}

            {id === 119 && (
              <form className="settings-form" onSubmit={(e) => { e.preventDefault(); triggerSaveNotice(); }}>
                <h3>Contacter le support client Brainet</h3>
                <div className="settings-input-group">
                  <label>Objet de votre demande</label>
                  <input type="text" placeholder="Ex: Problème d’activation du badge" className="settings-input" required />
                </div>
                <div className="settings-input-group">
                  <label>Description détaillée</label>
                  <textarea rows={4} className="settings-textarea" placeholder="Expliquez en détail votre situation..." required />
                </div>
                <div className="settings-input-group">
                  <label>Pièce jointe (capture d’écran facultative)</label>
                  <div className="attachment-dropzone">
                    <Upload size={18} />
                    <span>Cliquez pour joindre un fichier (JPG, PNG)</span>
                  </div>
                </div>
                {savedNotice && <div className="settings-alert-success"><Check size={16} /> Ticket créé ! Notre équipe vous répondra sous 24h.</div>}
                <button type="submit" className="settings-btn-primary">Envoyer la demande d’assistance</button>
              </form>
            )}

            {id === 120 && (
              <div className="about-screen">
                <div className="about-brand-hero">
                  <h2>Brainet</h2>
                  <span className="version-tag">Version 1.4.0 (Build 2024.10)</span>
                  <p>Le réseau social panafricain d’expression créative, de conversations riches et du format Combiné.</p>
                </div>
                <div className="about-info-rows">
                  <div className="about-row">
                    <span>Créé avec fierté à :</span>
                    <strong>Dakar & Abidjan</strong>
                  </div>
                  <div className="about-row">
                    <span>Site officiel :</span>
                    <a href="https://brainet.me" target="_blank" rel="noreferrer">brainet.me</a>
                  </div>
                  <div className="about-row">
                    <span>Licence logicielle :</span>
                    <span>Tous droits réservés © 2024 Brainet Inc.</span>
                  </div>
                </div>
              </div>
            )}

            {id === 121 && (
              <div className="legal-doc-view">
                <h3>Conditions Générales d’Utilisation (CGU)</h3>
                <p className="legal-date">Dernière mise à jour : 1er octobre 2024</p>
                <div className="legal-content">
                  <h4>1. Objet et acceptation</h4>
                  <p>Les présentes conditions régissent l’utilisation de la plateforme Brainet Web et Mobile. En créant un compte, vous acceptez l’ensemble de ces dispositions sans réserve.</p>
                  <h4>2. Contenus et format Combiné</h4>
                  <p>L’utilisateur est seul responsable des contenus qu’il publie. Les formats Combinés respectent la charte communautaire et les droits de propriété intellectuelle.</p>
                  <h4>3. Badge et abonnements</h4>
                  <p>Le Badge Brainet est un service à valeur ajoutée payable d’avance par les moyens de paiement locaux et cartes bancaires agréées.</p>
                </div>
                <button className="download-legal-btn" onClick={() => alert('Téléchargement des CGU en PDF')}>
                  <Download size={16} /> Télécharger les CGU (PDF)
                </button>
              </div>
            )}

            {id === 122 && (
              <div className="legal-doc-view">
                <h3>Politique de Confidentialité & RGPD</h3>
                <p className="legal-date">Dernière mise à jour : 1er octobre 2024</p>
                <div className="legal-content">
                  <h4>1. Données collectées</h4>
                  <p>Brainet collecte votre nom, identifiant, adresse e-mail et métadonnées de connexion nécessaires au fonctionnement du service et à la sécurité de vos échanges.</p>
                  <h4>2. Protection et cryptage</h4>
                  <p>Vos messages privés et informations bancaires sont traités via des connexions chiffrées de bout en bout et des partenaires certifiés PCI-DSS.</p>
                  <h4>3. Vos droits</h4>
                  <p>Vous disposez d’un droit d’accès, de rectification et d’effacement complet de vos données sur simple demande.</p>
                </div>
                <button className="download-legal-btn" onClick={() => alert('Téléchargement de la Politique de Confidentialité')}>
                  <Download size={16} /> Télécharger la charte de confidentialité (PDF)
                </button>
              </div>
            )}
          </div>
        )}

        {/* W-123 à W-125: Déconnexion, Suppression, Confirmation finale */}
        {id >= 123 && id <= 125 && (
          <div className="settings-danger-flow">
            {id === 123 && (
              <div className="confirm-modal-box">
                <LogOut size={48} className="danger-icon" />
                <h3>Se déconnecter de Brainet ?</h3>
                <p>Vous pourrez vous reconnecter à tout moment avec votre identifiant ou adresse e-mail. Vos brouillons locaux seront préservés.</p>
                <div className="confirm-buttons-row">
                  <button className="settings-btn-secondary" onClick={() => navigate(-1)}>
                    Annuler
                  </button>
                  <button className="settings-btn-danger" onClick={() => navigate('/login')}>
                    Oui, se déconnecter
                  </button>
                </div>
              </div>
            )}

            {id === 124 && (
              <div className="confirm-modal-box">
                <AlertTriangle size={48} className="warning-icon" />
                <h3>Supprimer définitivement votre compte ?</h3>
                <div className="warning-bullets">
                  <p>• Votre profil public, vos abonnés et abonnements seront supprimés.</p>
                  <p>• Vos publications, Reels et Combinés seront irrémédiablement effacés.</p>
                  <p>• Tout abonnement Badge actif sera annulé sans remboursement possible.</p>
                  <p>• Vous disposerez d’un délai de rétractation de 14 jours avant purge finale.</p>
                </div>
                <div className="confirm-buttons-row">
                  <button className="settings-btn-secondary" onClick={() => navigate(-1)}>
                    Annuler
                  </button>
                  <button className="settings-btn-danger" onClick={() => goToScreen(125)}>
                    Continuer la suppression
                  </button>
                </div>
              </div>
            )}

            {id === 125 && (
              <div className="confirm-modal-box">
                <Trash2 size={48} className="danger-icon" />
                <h3>Dernière confirmation</h3>
                <p>Pour confirmer la suppression définitive de votre compte, veuillez saisir votre mot de passe et taper <strong>SUPPRIMER</strong> ci-dessous.</p>

                <div className="settings-input-group">
                  <label>Votre mot de passe</label>
                  <input type="password" placeholder="Mot de passe" className="settings-input" />
                </div>

                <div className="settings-input-group">
                  <label>Tapez le mot « SUPPRIMER »</label>
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="SUPPRIMER"
                    className="settings-input"
                  />
                </div>

                <div className="confirm-buttons-row">
                  <button className="settings-btn-secondary" onClick={() => navigate(-1)}>
                    Annuler
                  </button>
                  <button
                    className="settings-btn-danger"
                    disabled={deleteConfirmText !== 'SUPPRIMER'}
                    onClick={() => {
                      alert('Votre compte a été programmé pour suppression.')
                      navigate('/welcome')
                    }}
                  >
                    Supprimer définitivement mon compte
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Screen Navigation Bar */}
      <div className="settings-bottom-nav">
        <button
          className="settings-bottom-prev"
          onClick={() => goToScreen(Math.max(1, id - 1))}
        >
          <ArrowLeft size={16} /> Écran W-{String(Math.max(1, id - 1)).padStart(3, '0')}
        </button>
        <span className="settings-bottom-indicator">Écran {id} sur 125</span>
        <button
          className="settings-bottom-next"
          onClick={() => goToScreen(Math.min(125, id + 1))}
        >
          Écran W-{String(Math.min(125, id + 1)).padStart(3, '0')} <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

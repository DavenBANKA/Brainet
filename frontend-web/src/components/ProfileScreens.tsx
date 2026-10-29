import { useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Bookmark,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Film,
  Grid,
  Heart,
  Layers,
  Link as LinkIcon,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  QrCode,
  Search,
  Settings,
  Share2,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface ProfileScreenProps {
  id: number
}

const profilePosts = [
  { id: 1, type: 'post', img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80', likes: 342, comments: 28 },
  { id: 2, type: 'reel', img: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80', likes: 1200, comments: 84 },
  { id: 3, type: 'combined', img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80', likes: 890, comments: 45 },
  { id: 4, type: 'post', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80', likes: 215, comments: 19 },
  { id: 5, type: 'reel', img: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80', likes: 654, comments: 32 },
  { id: 6, type: 'post', img: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80', likes: 430, comments: 51 },
  { id: 7, type: 'combined', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80', likes: 780, comments: 62 },
  { id: 8, type: 'post', img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80', likes: 920, comments: 74 },
  { id: 9, type: 'reel', img: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=600&q=80', likes: 1450, comments: 110 },
]

const dummyFollowers = [
  { id: '1', name: 'Léa Martin', handle: '@lea.martin', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', verified: true, mutual: 'Suivi(e) par Kofi et 3 autres', following: true },
  { id: '2', name: 'Kofi Mensah', handle: '@kofi.m', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', verified: true, mutual: 'Suivi(e) par Ama', following: false },
  { id: '3', name: 'Ama Lawson', handle: '@ama.lawson', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80', verified: false, mutual: 'Nouveau sur Brainet', following: true },
  { id: '4', name: 'Alioune Diop', handle: '@alioune.d', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', verified: false, mutual: 'Suivi(e) par Léa', following: false },
  { id: '5', name: 'Sora Tanaka', handle: '@sora.t', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', verified: true, mutual: 'Suivi(e) par 12 personnes', following: true },
]

const dummyNotifications = [
  { id: '1', user: 'Léa Martin', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', action: 'a aimé votre publication', target: '« Nouvelle exploration typographique »', time: 'Il y a 10 min', unread: true, preview: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80' },
  { id: '2', user: 'Kofi Mensah', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', action: 'a commencé à vous suivre', target: '', time: 'Il y a 45 min', unread: true },
  { id: '3', user: 'Ama Lawson', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80', action: 'a commenté votre Combiné', target: '« Bravo pour cette transition fluide ! »', time: 'Il y a 2 h', unread: false, preview: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=100&q=80' },
  { id: '4', user: 'Brainet Officiel', avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80', action: 'Votre remise de parrainage de 10 % est prête', target: 'Valable sur le badge Brainet', time: 'Hier à 16:30', unread: false },
]

export function ProfileScreen({ id }: ProfileScreenProps) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'posts' | 'reels' | 'combined' | 'saved'>('posts')
  const [followingOther, setFollowingOther] = useState(false)
  const [followerSearch, setFollowerSearch] = useState('')
  const [editName, setEditName] = useState('Camille Laurent')
  const [editBio, setEditBio] = useState('Designer & créatrice d’expériences interactives · Passionnée par les récits visuels et le format Combiné.')
  const [editWebsite, setEditWebsite] = useState('https://brainet.me/camille')
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  // Navigation shortcuts
  const goToScreen = (targetId: number) => navigate(`/screen/${targetId}`)

  // Render sub-screens
  return (
    <div className="profile-container-root">
      {/* Top Breadcrumb Navigation */}
      <div className="profile-top-bar">
        <button className="profile-nav-back" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <div className="profile-top-title">
          <span className="profile-screen-tag">W-{String(id).padStart(3, '0')}</span>
          <h2>
            {id === 88 && 'Mon profil'}
            {id === 89 && 'Profil d’un membre'}
            {id === 90 && 'Contenus du profil'}
            {id === 91 && 'Abonnés (4 820)'}
            {id === 92 && 'Abonnements (382)'}
            {id === 93 && 'Modifier le profil'}
            {id === 94 && 'Options du profil'}
            {id === 95 && 'Raccourcis Paramètres'}
            {id === 96 && 'Activité & Notifications'}
          </h2>
        </div>
        <div className="profile-top-actions">
          {id === 88 && (
            <>
              <button className="profile-icon-btn" onClick={() => goToScreen(96)} title="Notifications">
                <Bell size={20} />
              </button>
              <button className="profile-icon-btn" onClick={() => goToScreen(95)} title="Paramètres">
                <Settings size={20} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area based on screen id */}
      <div className="profile-main-body">
        {/* W-088: Mon profil & W-089: Profil d'un membre */}
        {(id === 88 || id === 89) && (
          <div className="profile-view-wrap">
            {/* Banner Cover */}
            <div className="profile-cover-banner">
              <img
                src={id === 88 
                  ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'
                  : 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80'}
                alt="Bannière de profil"
                className="profile-cover-img"
              />
              {id === 88 && (
                <button className="profile-cover-edit-btn" onClick={() => goToScreen(93)}>
                  <Camera size={16} /> Modifier la bannière
                </button>
              )}
            </div>

            {/* Profile Info Header */}
            <div className="profile-header-card">
              <div className="profile-avatar-row">
                <div className="profile-avatar-holder">
                  <img
                    src={id === 88
                      ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'
                      : 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80'}
                    alt="Photo de profil"
                    className="profile-avatar-img"
                  />
                  {id === 88 && (
                    <button className="profile-avatar-badge-edit" onClick={() => goToScreen(93)}>
                      <Camera size={14} />
                    </button>
                  )}
                </div>

                <div className="profile-primary-actions">
                  {id === 88 ? (
                    <>
                      <button className="profile-btn-primary" onClick={() => goToScreen(93)}>
                        Modifier le profil
                      </button>
                      <button className="profile-btn-secondary" onClick={() => goToScreen(94)}>
                        <Share2 size={16} /> Partager
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className={followingOther ? 'profile-btn-following' : 'profile-btn-follow'}
                        onClick={() => setFollowingOther(!followingOther)}
                      >
                        {followingOther ? <><UserCheck size={16} /> Abonné(e)</> : <><UserPlus size={16} /> S’abonner</>}
                      </button>
                      <button className="profile-btn-message" onClick={() => goToScreen(40)}>
                        <MessageCircle size={16} /> Message
                      </button>
                      <button className="profile-btn-icon-more" onClick={() => goToScreen(94)}>
                        <MoreHorizontal size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Bio Details */}
              <div className="profile-details-col">
                <div className="profile-name-line">
                  <h1>{id === 88 ? 'Camille Laurent' : 'Ama Lawson'}</h1>
                  <BadgeCheck size={20} className="profile-verified-badge" />
                  <span className="profile-badge-pill">Badge Brainet</span>
                </div>
                <div className="profile-handle-line">
                  <span>{id === 88 ? '@camille.laurent' : '@ama.lawson'}</span>
                  {id === 89 && <span className="profile-relation-pill">Vous suit</span>}
                </div>

                <p className="profile-bio-text">
                  {id === 88
                    ? 'Designer & créatrice d’expériences interactives · Passionnée par les récits visuels et le format Combiné.'
                    : 'Photographe documentaire & exploratrice visuelle. Raconter les histoires invisibles d’Afrique de l’Ouest.'}
                </p>

                <div className="profile-meta-chips">
                  <div className="profile-meta-chip">
                    <MapPin size={14} />
                    <span>{id === 88 ? 'Dakar, Sénégal' : 'Abidjan, Côte d’Ivoire'}</span>
                  </div>
                  <a
                    href={id === 88 ? 'https://brainet.me/camille' : 'https://amalawson.studio'}
                    target="_blank"
                    rel="noreferrer"
                    className="profile-meta-chip profile-link-chip"
                  >
                    <LinkIcon size={14} />
                    <span>{id === 88 ? 'brainet.me/camille' : 'amalawson.studio'}</span>
                    <ExternalLink size={12} />
                  </a>
                  <div className="profile-meta-chip">
                    <Calendar size={14} />
                    <span>Inscrit(e) en mars 2024</span>
                  </div>
                </div>

                {/* Counters */}
                <div className="profile-counters-row">
                  <button className="profile-counter-btn" onClick={() => goToScreen(90)}>
                    <strong>128</strong>
                    <span>Publications</span>
                  </button>
                  <button className="profile-counter-btn" onClick={() => goToScreen(91)}>
                    <strong>4,8 k</strong>
                    <span>Abonnés</span>
                  </button>
                  <button className="profile-counter-btn" onClick={() => goToScreen(92)}>
                    <strong>382</strong>
                    <span>Abonnements</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Profile Grid Tabs */}
            <div className="profile-tabs-bar">
              <button
                className={`profile-tab-item ${activeTab === 'posts' ? 'active' : ''}`}
                onClick={() => setActiveTab('posts')}
              >
                <Grid size={18} />
                <span>Publications</span>
              </button>
              <button
                className={`profile-tab-item ${activeTab === 'reels' ? 'active' : ''}`}
                onClick={() => setActiveTab('reels')}
              >
                <Film size={18} />
                <span>Reels</span>
              </button>
              <button
                className={`profile-tab-item ${activeTab === 'combined' ? 'active' : ''}`}
                onClick={() => setActiveTab('combined')}
              >
                <Layers size={18} />
                <span>Combinés</span>
              </button>
              {id === 88 && (
                <button
                  className={`profile-tab-item ${activeTab === 'saved' ? 'active' : ''}`}
                  onClick={() => goToScreen(105)}
                >
                  <Bookmark size={18} />
                  <span>Enregistrés</span>
                </button>
              )}
            </div>

            {/* Content 3-Column Grid */}
            <div className="profile-media-grid">
              {profilePosts
                .filter(post => activeTab === 'posts' || (activeTab === 'reels' && post.type === 'reel') || (activeTab === 'combined' && post.type === 'combined'))
                .map((item) => (
                  <div key={item.id} className="profile-media-card" onClick={() => goToScreen(17)}>
                    <img src={item.img} alt="Post" />
                    {item.type === 'reel' && <span className="profile-media-badge"><Film size={14} /></span>}
                    {item.type === 'combined' && <span className="profile-media-badge"><Layers size={14} /></span>}
                    <div className="profile-media-overlay">
                      <div className="profile-overlay-stat">
                        <Heart size={16} fill="white" />
                        <span>{item.likes}</span>
                      </div>
                      <div className="profile-overlay-stat">
                        <MessageCircle size={16} fill="white" />
                        <span>{item.comments}</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* W-090: Contenus du profil filtrés */}
        {id === 90 && (
          <div className="profile-contents-screen">
            <div className="profile-filter-pills">
              <button className="profile-filter-pill active">Tous les contenus (128)</button>
              <button className="profile-filter-pill">Photos (84)</button>
              <button className="profile-filter-pill">Reels (28)</button>
              <button className="profile-filter-pill">Combinés (16)</button>
              <button className="profile-filter-pill">Identifié(e) (12)</button>
            </div>

            <div className="profile-media-grid">
              {profilePosts.map((item) => (
                <div key={item.id} className="profile-media-card" onClick={() => goToScreen(16)}>
                  <img src={item.img} alt="Publication" />
                  <div className="profile-media-overlay">
                    <div className="profile-overlay-stat">
                      <Heart size={16} fill="white" />
                      <span>{item.likes}</span>
                    </div>
                    <div className="profile-overlay-stat">
                      <MessageCircle size={16} fill="white" />
                      <span>{item.comments}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* W-091: Abonnés & W-092: Abonnements */}
        {(id === 91 || id === 92) && (
          <div className="profile-network-screen">
            <div className="profile-search-holder">
              <Search size={18} className="profile-search-icon" />
              <input
                type="text"
                placeholder={id === 91 ? 'Rechercher parmi les 4 820 abonnés...' : 'Rechercher parmi les 382 abonnements...'}
                value={followerSearch}
                onChange={(e) => setFollowerSearch(e.target.value)}
                className="profile-search-input"
              />
            </div>

            <div className="profile-network-list">
              {dummyFollowers
                .filter(u => u.name.toLowerCase().includes(followerSearch.toLowerCase()) || u.handle.toLowerCase().includes(followerSearch.toLowerCase()))
                .map((user) => (
                  <div key={user.id} className="profile-user-row">
                    <img src={user.avatar} alt={user.name} className="profile-user-avatar" />
                    <div className="profile-user-info">
                      <div className="profile-user-name">
                        <strong>{user.name}</strong>
                        {user.verified && <BadgeCheck size={14} className="profile-verified-badge" />}
                      </div>
                      <span className="profile-user-handle">{user.handle}</span>
                      <small className="profile-user-mutual">{user.mutual}</small>
                    </div>

                    <div className="profile-user-action">
                      {id === 91 ? (
                        <button className="profile-remove-btn" onClick={() => alert(`${user.name} retiré(e)`)}>
                          <UserMinus size={14} /> Retirer
                        </button>
                      ) : (
                        <button className="profile-following-tag-btn">
                          <Check size={14} /> Abonné(e)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* W-093: Modifier le profil */}
        {id === 93 && (
          <div className="profile-edit-screen">
            <div className="profile-edit-photos-banner">
              <div className="profile-edit-banner-preview">
                <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80" alt="Bannière" />
                <button className="profile-change-banner-btn">
                  <Camera size={16} /> Changer la bannière
                </button>
              </div>
              <div className="profile-edit-avatar-preview">
                <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80" alt="Avatar" />
                <button className="profile-change-avatar-btn">
                  <Camera size={14} /> Changer la photo
                </button>
              </div>
            </div>

            <form
              className="profile-edit-form"
              onSubmit={(e) => {
                e.preventDefault()
                setSavedSuccess(true)
                setTimeout(() => setSavedSuccess(false), 2000)
              }}
            >
              <div className="profile-form-group">
                <label>Nom complet</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="profile-input"
                  required
                />
              </div>

              <div className="profile-form-group">
                <label>Nom d’utilisateur (pseudo unique)</label>
                <div className="profile-input-prefix-box">
                  <span className="profile-prefix">@</span>
                  <input
                    type="text"
                    defaultValue="camille.laurent"
                    className="profile-input"
                    required
                  />
                </div>
              </div>

              <div className="profile-form-group">
                <div className="profile-label-row">
                  <label>Biographie</label>
                  <span className="profile-char-count">{editBio.length}/150</span>
                </div>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={150}
                  rows={3}
                  className="profile-textarea"
                />
              </div>

              <div className="profile-form-group">
                <label>Lien externe (site ou portfolio)</label>
                <input
                  type="url"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="profile-input"
                />
              </div>

              <div className="profile-form-group">
                <label>Localisation</label>
                <input
                  type="text"
                  defaultValue="Dakar, Sénégal"
                  className="profile-input"
                />
              </div>

              {savedSuccess && (
                <div className="profile-save-alert">
                  <Check size={18} /> Profil mis à jour avec succès !
                </div>
              )}

              <div className="profile-form-actions">
                <button type="button" className="profile-btn-cancel" onClick={() => goToScreen(88)}>
                  Annuler
                </button>
                <button type="submit" className="profile-btn-save">
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        )}

        {/* W-094: Menu contextuel du profil */}
        {id === 94 && (
          <div className="profile-sheet-screen">
            <div className="profile-sheet-card">
              <div className="profile-sheet-handle" />
              <h3 className="profile-sheet-title">Actions du profil</h3>

              <div className="profile-sheet-options">
                <button
                  className="profile-sheet-item"
                  onClick={() => {
                    navigator.clipboard.writeText('https://brainet.me/camille')
                    setCopiedLink(true)
                    setTimeout(() => setCopiedLink(false), 2000)
                  }}
                >
                  <Copy size={18} />
                  <span>{copiedLink ? 'Lien copié dans le presse-papier !' : 'Copier le lien du profil'}</span>
                  <ChevronRight size={16} />
                </button>

                <button className="profile-sheet-item" onClick={() => alert('Code QR généré')}>
                  <QrCode size={18} />
                  <span>Code QR Brainet</span>
                  <ChevronRight size={16} />
                </button>

                <button className="profile-sheet-item" onClick={() => goToScreen(95)}>
                  <Settings size={18} />
                  <span>Paramètres et confidentialité</span>
                  <ChevronRight size={16} />
                </button>

                <div className="profile-sheet-divider" />

                <button className="profile-sheet-item danger" onClick={() => goToScreen(102)}>
                  <UserMinus size={18} />
                  <span>Bloquer ce profil</span>
                  <ChevronRight size={16} />
                </button>

                <button className="profile-sheet-item danger" onClick={() => goToScreen(24)}>
                  <ShieldAlert size={18} />
                  <span>Signaler ce compte</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* W-095: Accès aux paramètres */}
        {id === 95 && (
          <div className="profile-shortcuts-screen">
            <div className="profile-shortcuts-grid">
              <button className="profile-shortcut-card" onClick={() => goToScreen(97)}>
                <Settings size={24} />
                <div>
                  <strong>Paramètres généraux</strong>
                  <p>Compte, sécurité et préférences</p>
                </div>
                <ChevronRight size={18} />
              </button>

              <button className="profile-shortcut-card" onClick={() => goToScreen(101)}>
                <ShieldAlert size={24} />
                <div>
                  <strong>Confidentialité</strong>
                  <p>Visibilité, mentions et autorisations</p>
                </div>
                <ChevronRight size={18} />
              </button>

              <button className="profile-shortcut-card highlight" onClick={() => goToScreen(111)}>
                <BadgeCheck size={24} />
                <div>
                  <strong>Badge Brainet Officiel</strong>
                  <p>Abonnement, vérification et 10 % de parrainage</p>
                </div>
                <ChevronRight size={18} />
              </button>

              <button className="profile-shortcut-card" onClick={() => goToScreen(105)}>
                <Bookmark size={24} />
                <div>
                  <strong>Éléments enregistrés</strong>
                  <p>Vos publications et Reels sauvegardés</p>
                </div>
                <ChevronRight size={18} />
              </button>

              <button className="profile-shortcut-card" onClick={() => goToScreen(108)}>
                <Users size={24} />
                <div>
                  <strong>Programme de parrainage</strong>
                  <p>Partagez votre lien et cumulez vos réductions</p>
                </div>
                <ChevronRight size={18} />
              </button>

              <button className="profile-shortcut-card danger" onClick={() => goToScreen(123)}>
                <UserMinus size={24} />
                <div>
                  <strong>Déconnexion</strong>
                  <p>Fermer la session sur cet appareil</p>
                </div>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* W-096: Activité et notifications */}
        {id === 96 && (
          <div className="profile-activity-screen">
            <div className="profile-activity-tabs">
              <button className="profile-activity-tab active">Toutes (4)</button>
              <button className="profile-activity-tab">Mentions</button>
              <button className="profile-activity-tab">Abonnés</button>
              <button className="profile-activity-tab">Badge & Offres</button>
            </div>

            <div className="profile-notifications-group">
              <span className="profile-group-title">Aujourd’hui</span>
              {dummyNotifications.slice(0, 2).map((item) => (
                <div key={item.id} className={`profile-notif-row ${item.unread ? 'unread' : ''}`}>
                  <img src={item.avatar} alt={item.user} className="profile-notif-avatar" />
                  <div className="profile-notif-content">
                    <p>
                      <strong>{item.user}</strong> {item.action} <em>{item.target}</em>
                    </p>
                    <small>{item.time}</small>
                  </div>
                  {item.preview && <img src={item.preview} alt="Aperçu" className="profile-notif-preview" />}
                </div>
              ))}
            </div>

            <div className="profile-notifications-group">
              <span className="profile-group-title">Cette semaine</span>
              {dummyNotifications.slice(2).map((item) => (
                <div key={item.id} className="profile-notif-row">
                  <img src={item.avatar} alt={item.user} className="profile-notif-avatar" />
                  <div className="profile-notif-content">
                    <p>
                      <strong>{item.user}</strong> {item.action} <em>{item.target}</em>
                    </p>
                    <small>{item.time}</small>
                  </div>
                  {item.preview && <img src={item.preview} alt="Aperçu" className="profile-notif-preview" />}
                </div>
              ))}
            </div>

            <div className="profile-notif-footer">
              <button className="profile-mark-read-btn">
                <Check size={16} /> Tout marquer comme lu
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Screen Navigation Bar */}
      <div className="profile-bottom-nav">
        <button
          className="profile-bottom-prev"
          onClick={() => goToScreen(Math.max(1, id - 1))}
        >
          <ArrowLeft size={16} /> Écran W-{String(Math.max(1, id - 1)).padStart(3, '0')}
        </button>
        <span className="profile-bottom-indicator">Écran {id} sur 125</span>
        <button
          className="profile-bottom-next"
          onClick={() => goToScreen(Math.min(125, id + 1))}
        >
          Écran W-{String(Math.min(125, id + 1)).padStart(3, '0')} <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

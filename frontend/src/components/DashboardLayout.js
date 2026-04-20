import React, { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Bell,
  Calendar,
  LifeBuoy,
  ShieldCheck,
  Bookmark,
  User,
  Network,
  MessageSquare,
  Settings,
  LogOut,
  LogIn,
  LayoutDashboard,
  Globe,
  Users,
  X,
  Menu,
  Search,
  Zap,
  ChevronRight,
  ChevronDown,
  FileText,
  Plus,
  MessageCircle,
  Gem,
  Lock
} from 'lucide-react';
import axios from 'axios';
import './DashboardLayout.css';
import NotificationCenter from './NotificationCenter';
import RouteTransitionLoader from './RouteTransitionLoader';
import AppInstallModal from './AppInstallModal';
import { getAvatarUrl } from '../utils/imageUtils';
import { NavUnreadProvider, useNavUnread } from '../context/NavUnreadContext';
import NavBadge from './NavBadge';

/** Panneau « + » : liste complète, regroupée par sections. */
const MOBILE_SHEET_SECTIONS = [
  {
    title: 'Fil & recherche',
    items: [
      { path: '/dashboard', icon: LayoutDashboard, label: 'Fil & tableau', end: true, badgeKey: null },
      { path: '/dashboard/search', icon: Search, label: 'Recherche', badgeKey: null }
    ]
  },
  {
    title: 'Réseau & contenu',
    items: [
      { path: '/dashboard/messages', icon: MessageSquare, label: 'Messages', badgeKey: 'messages' },
      { path: '/dashboard/notifications', icon: Bell, label: 'Notifications', badgeKey: 'alerts' },
      { path: '/dashboard/constellation', icon: Network, label: 'Constellation', badgeKey: null },
      { path: '/dashboard/communities', icon: Globe, label: 'Communautés', badgeKey: 'communities' },
      { path: '/dashboard/private-groups', icon: Lock, label: 'Groupes privés', badgeKey: null },
      { path: '/dashboard/favorites', icon: Bookmark, label: 'Favoris', badgeKey: null }
    ]
  },
  {
    title: 'Organisation',
    items: [{ path: '/dashboard/calendar', icon: Calendar, label: 'Planning', badgeKey: null }]
  },
  {
    title: 'Compte',
    items: [
      { path: '/dashboard/profile', icon: User, label: 'Mon profil', badgeKey: null },
      { path: '/dashboard/settings', icon: Settings, label: 'Paramètres', badgeKey: null }
    ]
  }
];

const DashboardLayoutInner = () => {
  const { user, logout } = useAuth();
  const { buckets } = useNavUnread();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [compactNav, setCompactNav] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  const [showMobilePagesSheet, setShowMobilePagesSheet] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState({ courses: [], groups: [], students: [], posts: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchPopup, setShowSearchPopup] = useState(false);
  const [popularUsers, setPopularUsers] = useState([]);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [showAppInstallModal, setShowAppInstallModal] = useState(false);

  // Debounced search logic (réservé aux comptes connectés)
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchValue.length < 2) {
        setSearchResults({ courses: [], groups: [], students: [], posts: [] });
        setShowSearchPopup(false);
        return;
      }
      if (!user?.id) {
        setIsSearching(false);
        setShowSearchPopup(false);
        return;
      }
      setIsSearching(true);
      try {
        const response = await axios.get(`/students/${user.id}/search?q=${searchValue}`);
        setSearchResults(response.data);
        setShowSearchPopup(true);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchValue, user?.id]);

  // Load popular users on mount
  useEffect(() => {
    const loadPopularUsers = async () => {
      try {
        const response = await axios.get(`/students/popular`);
        setPopularUsers(response.data.slice(0, 6)); // Top 6 users
      } catch (error) {
        console.error('Error loading popular users:', error);
      }
    };
    loadPopularUsers();
  }, []);

  // Close popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.nav-search-container')) {
        setShowSearchPopup(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      setCompactNav(window.innerWidth <= 768);
      if (!mobile) {
        setSidebarOpen(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!showMobilePagesSheet) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowMobilePagesSheet(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showMobilePagesSheet]);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Tableau', badgeKey: null },
    { path: '/dashboard/search', icon: Search, label: 'Recherche', badgeKey: null },
    { path: '/dashboard/constellation', icon: Network, label: 'Constellation', badgeKey: null },
    { path: '/dashboard/communities', icon: Globe, label: 'Communautés', badgeKey: 'communities' },
    { path: '/dashboard/settings', icon: Settings, label: 'Configuration', badgeKey: null }
  ];

  /** Accueil, Recherche, Communautés (icône Gem), Messages, Profil (avatar). */
  const bottomMenuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Accueil', badgeKey: null, end: true },
    { path: '/dashboard/search', icon: Search, label: 'Recherche', badgeKey: null },
    /** Gem → page dédiée groupes privés (distincte de Communautés) */
    { path: '/dashboard/private-groups', icon: Gem, label: 'Groupes privés', badgeKey: 'communities' },
    { path: '/dashboard/messages', icon: MessageCircle, label: 'Messages', badgeKey: 'messages' },
    { path: '/dashboard/profile', label: 'Profil', badgeKey: 'alerts', kind: 'profile', end: true }
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const handleSearchResultClick = (type, id) => {
    setShowSearchPopup(false);
    if (type === 'group') {
      navigate(`/dashboard/group/${id}`);
    } else if (type === 'student') {
      navigate(`/dashboard/profile?user=${encodeURIComponent(id)}`);
    } else if (type === 'post') {
      navigate(`/dashboard/social?post=${encodeURIComponent(id)}`);
    }
  };

  const location = useLocation();
  const [hubViewportCompact, setHubViewportCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1024px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1024px)');
    const onChange = () => setHubViewportCompact(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isHubHubRoute =
    location.pathname === '/dashboard/communities' || location.pathname === '/dashboard/private-groups';

  /** Messagerie et fiche groupe : toujours plein écran. Hub, alertes : plein écran sur viewport étroit (≤1024px). */
  const isDashboardFullscreen =
    location.pathname === '/dashboard/messages' ||
    /^\/dashboard\/group\/[^/]+$/.test(location.pathname) ||
    (isHubHubRoute && hubViewportCompact) ||
    (location.pathname === '/dashboard/notifications' && hubViewportCompact);
  const [showRouteTransition, setShowRouteTransition] = useState(false);
  const isFirstLocationEffect = useRef(true);

  useEffect(() => {
    if (isFirstLocationEffect.current) {
      isFirstLocationEffect.current = false;
      return;
    }
    setShowRouteTransition(true);
    const t = window.setTimeout(() => setShowRouteTransition(false), 560);
    return () => window.clearTimeout(t);
  }, [location.pathname]);

  useEffect(() => {
    setShowMobilePagesSheet(false);
  }, [location.pathname]);

  useEffect(() => {
    setBrandMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!brandMenuOpen) return undefined;
    const onDoc = (e) => {
      if (e.target.closest('.nav-brand-wrap')) return;
      setBrandMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [brandMenuOpen]);

  useEffect(() => {
    if (!brandMenuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setBrandMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [brandMenuOpen]);

  const userName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`
    : (user?.first_name ? `${user.first_name} ${user.last_name || ''}` : (user?.name || 'Utilisateur'));

  return (
    <div className={`dashboard-layout top-nav-layout ${isDashboardFullscreen ? 'messaging-fullscreen' : ''}`}>

      {/* MOBILE SIDEBAR OVERLAY */}
      {isMobile && (
        <>
          <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar}></div>
          <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
              {!user ? (
                <div className="sidebar-guest-stack">
                  <strong className="sidebar-guest-title">Brainet</strong>
                  <p className="sidebar-guest-hint">Connectez-vous pour accéder à tout le réseau.</p>
                  <div className="sidebar-guest-btns">
                    <button type="button" className="sidebar-guest-btn sidebar-guest-btn--primary" onClick={() => { navigate('/login?redirect=/dashboard'); closeSidebar(); }}>
                      Connexion
                    </button>
                    <button type="button" className="sidebar-guest-btn" onClick={() => { navigate('/register?redirect=/dashboard'); closeSidebar(); }}>
                      Inscription
                    </button>
                  </div>
                </div>
              ) : (
                <div className="sidebar-id-stack">
                  <div className={`sidebar-avatar ${user?.avatar_url ? 'has-img' : ''}`}>
                    {user?.avatar_url ? (
                      <img src={getAvatarUrl(user.avatar_url)} alt="Moi" />
                    ) : (
                      getInitials(userName)
                    )}
                  </div>
                  <div className="sidebar-user-info">
                    <strong>{userName}</strong>
                    <span onClick={() => { navigate('/dashboard/profile'); closeSidebar(); }} style={{ cursor: 'pointer', color: 'var(--accent-primary)', fontSize: '0.75rem', fontWeight: '700' }}>Voir mon profil</span>
                  </div>
                </div>
              )}
              <button className="btn-close-sidebar" onClick={closeSidebar}><X size={24} /></button>
            </div>
            <nav className="sidebar-nav">
              <div className="sidebar-section-label">SERVICES ÉLITE</div>
              <NavLink to="/dashboard/profile" className="sidebar-nav-item" onClick={closeSidebar}>
                <User size={20} />
                <span>Mon Profil</span>
              </NavLink>
              <NavLink to="/dashboard/favorites" className="sidebar-nav-item" onClick={closeSidebar}>
                <Bookmark size={20} />
                <span>Favoris</span>
              </NavLink>
              <NavLink to="/dashboard/calendar" className="sidebar-nav-item" onClick={closeSidebar}>
                <Calendar size={20} />
                <span>Planning</span>
              </NavLink>
              <NavLink to="/dashboard/messages" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <MessageSquare size={20} />
                  <NavBadge count={buckets.messages} className="nav-unread-badge--sidebar" />
                </span>
                <span>Mes Messages</span>
              </NavLink>
              <NavLink to="/dashboard/notifications" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <Bell size={20} />
                  <NavBadge count={buckets.alerts} className="nav-unread-badge--sidebar" />
                </span>
                <span>Mes Alertes</span>
              </NavLink>

              <div className="sidebar-section-label">COMMUNAUTÉS</div>
              <NavLink to="/dashboard/communities" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <Globe size={20} />
                  <NavBadge count={buckets.communities} className="nav-unread-badge--sidebar" />
                </span>
                <span>Réseau Global</span>
              </NavLink>

              <div className="sidebar-section-label">ANALYTIQUE</div>
              <NavLink to="/dashboard/constellation" className="sidebar-nav-item" onClick={closeSidebar}>
                <Network size={20} strokeWidth={2} />
                <span>Performances</span>
              </NavLink>

              <div className="sidebar-section-label">ASSISTANCE</div>
              <NavLink to="/dashboard/feedback" className="sidebar-nav-item" onClick={closeSidebar}>
                <MessageSquare size={20} />
                <span>Feedback</span>
              </NavLink>
              <NavLink to="/dashboard/help" className="sidebar-nav-item" onClick={closeSidebar}>
                <LifeBuoy size={20} />
                <span>Aide Ceritox</span>
              </NavLink>
              <NavLink to="/dashboard/settings" className="sidebar-nav-item" onClick={closeSidebar}>
                <Settings size={20} />
                <span>Paramètres</span>
              </NavLink>

              {(user?.role === 'organization' || user?.role === 'super_admin' || user?.is_super_admin) && (
                <>
                  <div className="sidebar-section-label">ADMINISTRATION</div>
                  <NavLink to="/dashboard/admin" className="sidebar-nav-item admin-link" onClick={closeSidebar}>
                    <ShieldCheck size={20} />
                    <span>Espace Institution</span>
                  </NavLink>
                </>
              )}

              {user && (
                <>
                  <div className="sidebar-divider"></div>
                  <button className="sidebar-nav-item logout" onClick={handleLogout}>
                    <LogOut size={20} />
                    <span>Déconnexion</span>
                  </button>
                </>
              )}
            </nav>
          </aside>
        </>
      )}

      {/* ELITE TOP NAVIGATION */}
      {!isDashboardFullscreen && (
        <header className={`fb-top-nav ${isMobile && compactNav ? 'fb-top-nav--ig' : ''}`}>
          {isMobile && compactNav ? (
            <>
              <div className="nav-container-elite nav-container-ig">
                <div className="nav-ig-slice nav-ig-slice--left">
                  <button
                    type="button"
                    className="nav-ig-plus-btn"
                    aria-expanded={showMobilePagesSheet}
                    aria-haspopup="dialog"
                    aria-label="Menu et raccourcis"
                    onClick={() => setShowMobilePagesSheet(true)}
                  >
                    <Plus size={24} strokeWidth={2} aria-hidden />
                  </button>
                </div>
                <div className="nav-ig-slice nav-ig-slice--center">
                  <div className={`nav-brand-wrap nav-brand-wrap--ig ${brandMenuOpen ? 'nav-brand-wrap--open' : ''}`}>
                    <button
                      type="button"
                      className="nav-ig-wordmark nav-ig-wordmark--brand-text"
                      aria-expanded={brandMenuOpen}
                      aria-haspopup="menu"
                      aria-label="Menu principal"
                      id="nav-brand-menu-button-ig"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBrandMenuOpen((o) => !o);
                      }}
                    >
                      <span className="nav-ig-wordmark-brand" translate="no">
                        Brainet
                      </span>
                      <ChevronDown size={13} strokeWidth={2.25} className="nav-brand-chevron" aria-hidden />
                    </button>
                    {brandMenuOpen && (
                      <div
                        className="nav-brand-dropdown nav-brand-dropdown--ig"
                        role="menu"
                        aria-labelledby="nav-brand-menu-button-ig"
                      >
                        <p className="nav-brand-dropdown-eyebrow">Raccourcis</p>
                        <button
                          type="button"
                          className="nav-brand-dropdown-item"
                          role="menuitem"
                          onClick={() => {
                            navigate('/dashboard/badges');
                            setBrandMenuOpen(false);
                          }}
                        >
                          <span className="nav-brand-dropdown-item__title">S&apos;abonner à Premium</span>
                          <span className="nav-brand-dropdown-item__hint">Badges et avantages du compte</span>
                        </button>
                        <button
                          type="button"
                          className="nav-brand-dropdown-item"
                          role="menuitem"
                          onClick={() => {
                            setShowAppInstallModal(true);
                            setBrandMenuOpen(false);
                          }}
                        >
                          <span className="nav-brand-dropdown-item__title">Installer l&apos;application</span>
                          <span className="nav-brand-dropdown-item__hint">Accès rapide depuis l&apos;écran d&apos;accueil</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="nav-ig-slice nav-ig-slice--right">
                  <NotificationCenter user={user} variant="ig" />
                </div>
              </div>
              {showMobilePagesSheet && (
                <>
                  <div
                    className="mobile-ig-sheet-backdrop"
                    role="presentation"
                    aria-hidden
                    onClick={() => setShowMobilePagesSheet(false)}
                  />
                  <div className="mobile-ig-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-ig-sheet-title">
                    <div className="mobile-ig-sheet-handle" aria-hidden />
                    <div className="mobile-ig-sheet-head">
                      <div className="mobile-ig-sheet-head-text">
                        <h2 id="mobile-ig-sheet-title">Navigation</h2>
                        <p className="mobile-ig-sheet-sub">Parcourir l’application</p>
                      </div>
                      <button
                        type="button"
                        className="mobile-ig-sheet-close"
                        aria-label="Fermer"
                        onClick={() => setShowMobilePagesSheet(false)}
                      >
                        <X size={18} strokeWidth={2.25} />
                      </button>
                    </div>
                    <nav className="mobile-ig-sheet-nav" aria-label="Navigation application">
                      {MOBILE_SHEET_SECTIONS.map((section) => (
                        <div key={section.title} className="mobile-ig-sheet-section">
                          <p className="mobile-ig-sheet-section-label">{section.title}</p>
                          <div className="mobile-ig-sheet-section-list">
                            {section.items.map((item) => (
                              <NavLink
                                key={`${section.title}-${item.path}`}
                                to={item.path}
                                end={item.end === true}
                                className={({ isActive }) =>
                                  `mobile-ig-sheet-link ${isActive ? 'active' : ''}`
                                }
                                onClick={() => setShowMobilePagesSheet(false)}
                              >
                                <span className="mobile-ig-sheet-link-icon">
                                  <item.icon size={18} strokeWidth={2} />
                                </span>
                                <span className="mobile-ig-sheet-link-label">{item.label}</span>
                                {item.badgeKey ? (
                                  <NavBadge
                                    count={buckets[item.badgeKey]}
                                    className="nav-unread-badge--ig-sheet"
                                  />
                                ) : null}
                                <ChevronRight
                                  size={16}
                                  strokeWidth={2}
                                  className="mobile-ig-sheet-chevron"
                                  aria-hidden
                                />
                              </NavLink>
                            ))}
                          </div>
                        </div>
                      ))}
                    </nav>
                    <div className="mobile-ig-sheet-footer">
                      {user ? (
                        <button
                          type="button"
                          className="mobile-ig-sheet-logout"
                          onClick={() => {
                            setShowMobilePagesSheet(false);
                            handleLogout();
                          }}
                        >
                          <LogOut size={18} strokeWidth={2} aria-hidden />
                          <span>Déconnexion</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="mobile-ig-sheet-logout"
                          onClick={() => {
                            setShowMobilePagesSheet(false);
                            navigate('/login?redirect=/dashboard');
                          }}
                        >
                          <LogIn size={18} strokeWidth={2} aria-hidden />
                          <span>Connexion</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
          <div className="nav-container-elite">
            <div className="nav-left">
              {isMobile && !compactNav && (
                <button className="mobile-menu-trigger" onClick={toggleSidebar}>
                  <Menu size={24} />
                </button>
              )}
              <div className="nav-brand-wrap nav-brand-wrap--static">
                <NavLink
                  to="/dashboard"
                  end
                  className={({ isActive }) =>
                    `nav-logo nav-logo--static${isActive ? ' nav-logo--active' : ''}`
                  }
                  aria-label="Accueil"
                >
                  <img
                    src={`${process.env.PUBLIC_URL || ''}/logo.png`}
                    alt=""
                    className="nav-logo-img"
                    decoding="async"
                  />
                </NavLink>
              </div>
              <div className="nav-search-container">
                <div className="nav-search-elite">
                  <Search size={18} className="search-icon-nav" />
                  <input
                    type="text"
                    placeholder={isMobile ? "Rechercher..." : "Rechercher des communautés, membres..."}
                    className="nav-search-input"
                    value={searchValue}
                    onFocus={() => setShowSearchPopup(true)}
                    onChange={(e) => setSearchValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchValue.trim().length > 0) {
                        navigate(`/dashboard/search?q=${encodeURIComponent(searchValue.trim())}`);
                        setShowSearchPopup(false);
                      }
                    }}
                  />
                </div>
                {showSearchPopup && (
                  <div className="search-results-popup shadow-pro">
                    {searchValue.length < 2 ? (
                      <div className="search-suggestions">
                        <div className="search-popup-header">
                          <span>Membres suggérés</span>
                          {popularUsers.length > 0 && <span style={{ opacity: 0.6 }}>{popularUsers.length} membres</span>}
                        </div>
                        <div className="suggestions-list-users">
                          {popularUsers.length > 0 ? (
                            popularUsers.map(user => (
                              <div 
                                key={user.id} 
                                className="suggestion-user-item" 
                                onClick={() => { 
                                  handleSearchResultClick('student', user.uid || user.id); 
                                }}
                              >
                                <div className="suggestion-user-avatar">
                                  {user.avatar_url ? (
                                    <img src={user.avatar_url} alt={user.name} />
                                  ) : (
                                    <div className="avatar-placeholder">{getInitials(user.name)}</div>
                                  )}
                                </div>
                                <div className="suggestion-user-info">
                                  <div className="suggestion-user-name">{user.name}</div>
                                  {user.headline && <div className="suggestion-user-headline">{user.headline}</div>}
                                </div>
                                <ChevronRight size={16} className="item-arrow" style={{ marginLeft: 'auto' }} />
                              </div>
                            ))
                          ) : (
                            <div className="suggestions-list">
                              {['AI', 'Web Dev', 'Marketing', 'Strategy'].map(sug => (
                                <div key={sug} className="suggestion-pill" onClick={() => { setSearchValue(sug); navigate(`/dashboard/communities?q=${sug}`); setShowSearchPopup(false); }}>
                                  <Zap size={12} /><span>{sug}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : isSearching ? (
                      <div className="search-loading-state">
                        <div className="search-loading-spinner"></div>
                        <p>Recherche en cours...</p>
                      </div>
                    ) : (
                      <div className="search-results-content">
                        {searchResults.posts?.length > 0 && (
                          <div className="search-section">
                            <div className="section-label">
                              <FileText size={14} />
                              <span>Publications</span>
                              <span className="result-count-badge">{searchResults.posts.length}</span>
                            </div>
                            {searchResults.posts.map((post) => (
                              <div
                                key={post.id}
                                className="search-item"
                                onClick={() => handleSearchResultClick('post', post.id)}
                              >
                                <div className="item-icon-box purple"><FileText size={16} /></div>
                                <div className="item-title nav-search-post-snippet">{post.snippet || (post.content || '').slice(0, 90)}</div>
                                <ChevronRight size={14} className="item-arrow" />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* GROUPS SECTION */}
                        {searchResults.groups?.length > 0 && (
                          <div className="search-section">
                            <div className="section-label">
                              <Globe size={14} /> 
                              <span>Communautés</span>
                              <span className="result-count-badge">{searchResults.groups.length}</span>
                            </div>
                            {searchResults.groups.map(group => (
                              <div
                                key={group.id}
                                className="search-item"
                                onClick={() => handleSearchResultClick('group', group.id)}
                              >
                                <div className="item-icon-box purple"><Globe size={16} /></div>
                                <div className="item-title">{group.name}</div>
                                <ChevronRight size={14} className="item-arrow" />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* STUDENTS SECTION */}
                        {searchResults.students?.length > 0 && (
                          <div className="search-section">
                            <div className="section-label">
                              <User size={14} /> 
                              <span>Membres</span>
                              <span className="result-count-badge">{searchResults.students.length}</span>
                            </div>
                            {searchResults.students.map(student => (
                              <div
                                key={student.id}
                                className="search-item search-item-user"
                                onClick={() => handleSearchResultClick('student', student.uid || student.id)}
                              >
                                <div className="search-user-avatar">
                                  {student.avatar_url ? (
                                    <img src={student.avatar_url} alt={student.name} />
                                  ) : (
                                    <div className="search-avatar-placeholder">{getInitials(student.name)}</div>
                                  )}
                                </div>
                                <div className="search-user-info">
                                  <div className="item-title">{student.name}</div>
                                  {student.headline && <div className="search-user-headline">{student.headline}</div>}
                                </div>
                                <ChevronRight size={14} className="item-arrow" />
                              </div>
                            ))}
                          </div>
                        )}

                        {(!searchResults.groups?.length && !searchResults.students?.length && !searchResults.posts?.length) && !isSearching && (
                          <div className="search-no-results">
                            <Search size={32} className="no-results-icon" />
                            <p>Aucun résultat.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {!isMobile && (
              <nav className="nav-center">
                {menuItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `nav-link-elite ${isActive ? 'active' : ''}`}
                    end={item.path === '/dashboard'}
                  >
                    <div className="nav-icon-wrapper nav-icon-wrapper--badged">
                      <item.icon size={22} strokeWidth={2} />
                      {item.badgeKey ? (
                        <NavBadge
                          count={buckets[item.badgeKey]}
                          className="nav-unread-badge--desktop"
                        />
                      ) : null}
                    </div>
                    <span className="nav-label">{item.label}</span>
                    <div className="active-indicator"></div>
                  </NavLink>
                ))}
              </nav>
            )}

            <div className="nav-right">
              {isMobile ? (
                <>
                  <NotificationCenter user={user} variant="nav" />
                  {user ? (
                    <button type="button" className="nav-icon-btn-elite" onClick={handleLogout}>
                      <LogOut size={20} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="nav-icon-btn-elite"
                      onClick={() => navigate('/login?redirect=/dashboard')}
                      title="Connexion"
                    >
                      <LogIn size={20} />
                    </button>
                  )}
                </>
              ) : user ? (
                <>
                  <div className="nav-profile-trigger" onClick={() => navigate('/dashboard/profile')}>
                    <div className={`nav-avatar-mini ${user?.avatar_url ? 'no-bg' : ''}`}>
                      {user?.avatar_url ? (
                        <img src={getAvatarUrl(user.avatar_url)} alt="Moi" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      ) : (
                        getInitials(userName)
                      )}
                    </div>
                    <div className="nav-profile-meta">
                      <span className="me-text">Moi</span>
                      <ChevronRight size={12} className="meta-arrow" />
                    </div>
                  </div>
                  <div className="v-divider"></div>
                  <NotificationCenter user={user} variant="nav" />
                  <div className="v-divider"></div>
                  <button type="button" className="nav-logout-minimal" onClick={handleLogout} title="Déconnexion">
                    <LogOut size={20} />
                  </button>
                </>
              ) : (
                <div className="nav-right-guest">
                  <button type="button" className="nav-guest-link" onClick={() => navigate('/login?redirect=/dashboard')}>
                    Connexion
                  </button>
                  <button
                    type="button"
                    className="nav-guest-link nav-guest-link--primary"
                    onClick={() => navigate('/register?redirect=/dashboard')}
                  >
                    Inscription
                  </button>
                </div>
              )}
            </div>
          </div>
          )}
        </header>
      )}

      {/* MOBILE BOTTOM NAVIGATION */}
      {
        isMobile && (
          <nav className="mobile-bottom-nav" role="navigation" aria-label="Navigation principale">
            {bottomMenuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end === true}
                className={({ isActive }) =>
                  `mobile-nav-item ${isActive ? 'active' : ''} ${item.kind === 'profile' ? 'mobile-nav-item--profile' : ''}`
                }
                aria-label={item.label}
                title={item.label}
              >
                {({ isActive }) => (
                  <span className="mobile-nav-icon-wrap">
                    {item.kind === 'profile' ? (
                      <>
                        <span
                          className={`mobile-nav-profile-avatar ${isActive ? 'mobile-nav-profile-avatar--active' : ''}`}
                        >
                          {user?.avatar_url ? (
                            <img src={getAvatarUrl(user.avatar_url)} alt="" />
                          ) : (
                            getInitials(userName)
                          )}
                        </span>
                        {item.badgeKey ? (
                          <NavBadge
                            count={buckets[item.badgeKey]}
                            className="nav-unread-badge--bottom nav-unread-badge--profile-tab"
                          />
                        ) : null}
                      </>
                    ) : (
                      <>
                        <item.icon
                          size={23}
                          strokeWidth={isActive ? 2.35 : 1.9}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        />
                        {item.badgeKey ? (
                          <NavBadge count={buckets[item.badgeKey]} className="nav-unread-badge--bottom" />
                        ) : null}
                      </>
                    )}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        )
      }

      <div className={`dashboard-main ${isDashboardFullscreen ? 'no-margin' : ''}`}>
        <main
          className={`page-content ${isDashboardFullscreen ? 'no-padding' : ''}`}
          aria-busy={showRouteTransition}
        >
          {showRouteTransition && <RouteTransitionLoader />}
          <Outlet />
        </main>
      </div>

      <AppInstallModal isOpen={showAppInstallModal} onClose={() => setShowAppInstallModal(false)} />
    </div >
  );
};

const DashboardLayout = () => {
  const { user } = useAuth();
  return (
    <NavUnreadProvider userId={user?.id}>
      <DashboardLayoutInner />
    </NavUnreadProvider>
  );
};

export default DashboardLayout;


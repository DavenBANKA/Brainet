import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Globe,
  Users,
  X,
  Menu,
  Search,
  Zap,
  Sparkles,
  ChevronRight,
  ChevronDown,
  FileText,
  Plus,
  MessageCircle,
  Gem,
  Lock,
  Send,
  Mail,
  Mic
} from 'lucide-react';
import axios from 'axios';
import './DashboardLayout.css';
import NotificationCenter from './NotificationCenter';
import RouteTransitionLoader from './RouteTransitionLoader';
import AppInstallModal from './AppInstallModal';

import { getAvatarUrl } from '../utils/imageUtils';
import { NavUnreadProvider, useNavUnread } from '../context/NavUnreadContext';
import NavBadge from './NavBadge';
import { useLanguage } from '../context/LanguageContext';

/** Logo Brainet servant d'icône d'accueil — Ultra Pro UI/UX (Le "B" de Brainet du SplashScreen) */
const BrainetHomeIcon = ({ isActive }) => (
  <span 
    style={{ 
      fontFamily: "'Grand Hotel', 'Brush Script MT', 'Segoe Script', cursive",
      fontSize: isActive ? '31px' : '27px',
      color: isActive ? '#0c3366' : '#64748b',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      width: '100%',
      lineHeight: 0,
      transform: isActive ? 'translateY(-1px)' : 'none',
    }}
  >
    B
  </span>
);

/** Panneau « + » : liste complète, regroupée par sections. */
const MOBILE_SHEET_SECTIONS = [
  {
    title: 'Fil & recherche',
    items: [
      { path: '/dashboard', icon: BrainetHomeIcon, label: 'Fil & tableau', end: true, badgeKey: null },
      { path: '/dashboard/explore', icon: Sparkles, label: 'Explorer', badgeKey: null },
      { path: '/dashboard/search', icon: Search, label: 'Recherche', badgeKey: null }
    ]
  },
  {
    title: 'Réseau & contenu',
    items: [
      { path: '/dashboard/messages', icon: MessageSquare, label: 'Messages', badgeKey: 'messages' },
      { path: '/dashboard/notifications', icon: Bell, label: 'Notifications', badgeKey: 'alerts' },
      { path: '/dashboard/constellation', icon: Network, label: 'Groupes privés', badgeKey: null },
      { path: '/dashboard/communities', icon: Globe, label: 'Communautés', badgeKey: 'communities' },
      { path: '/dashboard/spaces', icon: Mic, label: 'Spaces', badgeKey: null },
      { path: '/dashboard/private-groups', icon: Lock, label: 'Groupes privés', badgeKey: null },
      { path: '/dashboard/favorites', icon: Bookmark, label: 'Favoris', badgeKey: null }
    ]
  },
  {
    title: 'Organisation',
    items: [{ path: '/dashboard/calendar', icon: Calendar, label: 'Planning', badgeKey: null }]
  },
  {
    title: 'Profil',
    items: [
      { path: '/dashboard/profile', icon: User, label: 'Mon profil', badgeKey: null },
      { path: '/dashboard/settings', icon: Settings, label: 'Outils', badgeKey: null }
    ]
  }
];

const DashboardLayoutInner = () => {
  const { user, logout } = useAuth();
  const { buckets } = useNavUnread();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [compactNav, setCompactNav] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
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

  const isProfilePage = location.pathname.startsWith('/dashboard/profile') || 
    location.pathname.startsWith('/dashboard/account') ||
    location.pathname.startsWith('/dashboard/security') ||
    location.pathname.startsWith('/dashboard/notifications-list') ||
    location.pathname.startsWith('/dashboard/appearance') ||
    location.pathname.startsWith('/dashboard/language') ||
    location.pathname.startsWith('/dashboard/logout') ||
    location.pathname.startsWith('/dashboard/delete-account') ||
    location.pathname.startsWith('/dashboard/following');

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
    { path: '/dashboard', icon: BrainetHomeIcon, label: t('nav_home'), badgeKey: null },
    { path: '/dashboard/search', icon: Search, label: t('nav_search'), badgeKey: null },
    { path: '/dashboard/private-groups', icon: Lock, label: t('nav_private_groups'), badgeKey: null },
    { path: '/dashboard/communities', icon: Globe, label: t('nav_communities'), badgeKey: 'communities' },
    { path: '/dashboard/settings', icon: Settings, label: t('nav_settings'), badgeKey: null }
  ];

  /** Accueil, Communautés (icône Gem), Profil (avatar). */
  const bottomMenuItems = [
    { path: '/dashboard', icon: BrainetHomeIcon, label: 'Accueil', badgeKey: null, end: true, imgSrc: '/home.png', imgSize: 28 },
    { path: '/dashboard/explore', icon: null, label: 'Explorer', badgeKey: null, imgSrc: '/exp.png', imgSize: 28 },
    { path: '/dashboard/private-groups', icon: Users, label: 'Groupes privés', badgeKey: 'communities', imgSrc: '/groupe.png', imgSize: 31 },
    { path: '/dashboard/notifications-list', icon: null, label: 'Notifications', badgeKey: 'alerts', imgSrc: '/notification.png', imgSize: 37 },
    { path: '/dashboard/settings', icon: null, label: 'Outils', badgeKey: null, imgSrc: '/outils.png', imgSize: 45 }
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
    location.pathname === '/dashboard/info' ||
    location.pathname === '/dashboard/create-post' ||
    location.pathname === '/dashboard/reels' ||
    location.pathname === '/dashboard/explore' ||
    location.pathname === '/dashboard/moments' ||
    location.pathname === '/dashboard/lives-list' ||
    location.pathname === '/dashboard/lives/create' ||
    location.pathname === '/dashboard/spaces' ||
    location.pathname === '/dashboard/spaces/create' ||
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

  const brandMenuSheet = (brandMenuOpen && isMobile && compactNav) ? createPortal(
    <>
      <div className="sheet-backdrop-elite" onClick={() => setBrandMenuOpen(false)} />
      <div className="bottom-sheet-elite brand-menu-sheet">
        <div className="sheet-handle-elite" />
        <div className="sheet-header-elite">
          <h3>Brainet</h3>
          <button className="close-sheet-btn-elite" onClick={() => setBrandMenuOpen(false)}><X size={20} /></button>
        </div>
        <div className="sheet-content-elite">
          <p className="sheet-section-label-elite">Raccourcis</p>
          <button
            type="button"
            className="sheet-item-elite"
            onClick={() => {
              navigate('/dashboard/badges');
              setBrandMenuOpen(false);
            }}
          >
            <div className="sheet-item-info-elite">
              <span className="sheet-item-title-elite">S&apos;abonner à Premium</span>
              <span className="sheet-item-hint-elite">Badges et avantages Premium</span>
            </div>
            <ChevronRight size={18} className="sheet-item-arrow-elite" />
          </button>
          <button
            type="button"
            className="sheet-item-elite"
            onClick={() => {
              setShowAppInstallModal(true);
              setBrandMenuOpen(false);
            }}
          >
            <div className="sheet-item-info-elite">
              <span className="sheet-item-title-elite">Installer l&apos;application</span>
              <span className="sheet-item-hint-elite">Raccourci depuis l&apos;écran d&apos;accueil</span>
            </div>
            <ChevronRight size={18} className="sheet-item-arrow-elite" />
          </button>
        </div>
      </div>
    </>,
    document.body
  ) : null;

  return (
    <div className={`dashboard-layout top-nav-layout ${isDashboardFullscreen ? 'messaging-fullscreen' : ''} ${isProfilePage ? 'is-profile-page' : ''}`}>
      {brandMenuSheet}
      {/* MOBILE SIDEBAR OVERLAY */}
      {isMobile && !isDashboardFullscreen && !isProfilePage && (
        <>
          <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar}></div>
          <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
              {!user ? (
                <div className="sidebar-guest-stack">
                  <strong className="sidebar-guest-title">Brainet</strong>
                  <p className="sidebar-guest-hint">Connectez-vous pour rejoindre tout le réseau.</p>
                  <div className="sidebar-guest-btns">
                    <button type="button" className="sidebar-guest-btn sidebar-guest-btn--primary" onClick={() => { navigate('/login?redirect=/dashboard'); closeSidebar(); }}>
                      {t('nav_login')}
                    </button>
                    <button type="button" className="sidebar-guest-btn" onClick={() => { navigate('/register?redirect=/dashboard'); closeSidebar(); }}>
                      {t('nav_register')}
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
                    <span onClick={() => { navigate('/dashboard/profile'); closeSidebar(); }} style={{ cursor: 'pointer', color: 'var(--accent-primary)', fontSize: '0.75rem', fontWeight: '700' }}>{t('nav_see_profile')}</span>
                  </div>
                </div>
              )}
              <button className="btn-close-sidebar" onClick={closeSidebar}><X size={24} /></button>
            </div>
            <nav className="sidebar-nav">
              <div className="sidebar-section-label">{t('sidebar_elite')}</div>
              <NavLink to="/dashboard/profile" className="sidebar-nav-item" onClick={closeSidebar}>
                <User size={20} />
                <span>{t('nav_profile')}</span>
              </NavLink>
              <NavLink to="/dashboard/favorites" className="sidebar-nav-item" onClick={closeSidebar}>
                <Bookmark size={20} />
                <span>{t('nav_favorites')}</span>
              </NavLink>
              <NavLink to="/dashboard/calendar" className="sidebar-nav-item" onClick={closeSidebar}>
                <Calendar size={20} />
                <span>{t('nav_calendar')}</span>
              </NavLink>
              <NavLink to="/dashboard/messages" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <MessageSquare size={20} />
                  <NavBadge count={buckets.messages} className="nav-unread-badge--sidebar" />
                </span>
                <span>{t('nav_messages')}</span>
              </NavLink>
              <NavLink to="/dashboard/notifications" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <Bell size={20} />
                  <NavBadge count={buckets.alerts} className="nav-unread-badge--sidebar" />
                </span>
                <span>{t('nav_notifications')}</span>
              </NavLink>

              <div className="sidebar-section-label">{t('sidebar_communities')}</div>
              <NavLink to="/dashboard/communities" className="sidebar-nav-item" onClick={closeSidebar}>
                <span className="sidebar-nav-icon-wrap">
                  <Globe size={20} />
                  <NavBadge count={buckets.communities} className="nav-unread-badge--sidebar" />
                </span>
                <span>{t('sidebar_global_network')}</span>
              </NavLink>

              <div className="sidebar-section-label">{t('sidebar_analytics')}</div>
              <NavLink to="/dashboard/constellation" className="sidebar-nav-item" onClick={closeSidebar}>
                <Network size={20} strokeWidth={2} />
                <span>{t('sidebar_performances')}</span>
              </NavLink>

              <div className="sidebar-section-label">{t('sidebar_support')}</div>
              <NavLink to="/dashboard/feedback" className="sidebar-nav-item" onClick={closeSidebar}>
                <MessageSquare size={20} />
                <span>{t('nav_feedback')}</span>
              </NavLink>
              <NavLink to="/dashboard/help" className="sidebar-nav-item" onClick={closeSidebar}>
                <LifeBuoy size={20} />
                <span>{t('nav_help')}</span>
              </NavLink>
              <NavLink to="/dashboard/settings" className="sidebar-nav-item" onClick={closeSidebar}>
                <Settings size={20} />
                <span>{t('nav_settings')}</span>
              </NavLink>

              {(user?.role === 'organization' || user?.role === 'super_admin' || user?.is_super_admin) && (
                <>
                  <div className="sidebar-section-label">{t('sidebar_admin')}</div>
                  <NavLink to="/dashboard/admin" className="sidebar-nav-item admin-link" onClick={closeSidebar}>
                    <ShieldCheck size={20} />
                    <span>{t('nav_admin')}</span>
                  </NavLink>
                </>
              )}

              {user && (
                <>
                  <div className="sidebar-divider"></div>
                  <button className="sidebar-nav-item logout" onClick={handleLogout}>
                    <LogOut size={20} />
                    <span>{t('nav_logout')}</span>
                  </button>
                </>
              )}
            </nav>
          </aside>
        </>
      )}

      {/* ELITE TOP NAVIGATION */}
      {!isDashboardFullscreen && !isProfilePage && (
        <header className={`fb-top-nav ${isMobile && compactNav ? 'fb-top-nav--ig' : ''}`}>
          {isMobile && compactNav ? (
            <>
              <div className="nav-container-elite nav-container-ig band-top-nav-container">
                <div className="band-nav-far-left">
                  <button
                    type="button"
                    className="band-nav-icon-btn band-nav-plus-btn"
                    aria-label="Créer une publication"
                    onClick={() => navigate('/dashboard/create-post')}
                  >
                    <Plus size={22} strokeWidth={2.2} />
                  </button>
                </div>
                <div className="band-nav-left" onClick={() => navigate('/dashboard')}>
                  <span className="band-logo-text band-logo-text--cursive">Brainet</span>
                </div>
                <div className="band-nav-right">
                  <button
                    type="button"
                    className="band-nav-icon-btn"
                    aria-label="Recherche"
                    onClick={() => navigate('/dashboard/search')}
                    style={{ marginRight: '-8px' }}
                  >
                    <img
                      src={`${process.env.PUBLIC_URL || ''}/search.png`}
                      alt="Recherche"
                      style={{ width: 38, height: 38, objectFit: 'contain' }}
                    />
                  </button>
                  <button
                    type="button"
                    className="band-nav-icon-btn"
                    aria-label="Messages"
                    onClick={() => navigate('/dashboard/messages')}
                  >
                    <div className="band-icon-badge-wrapper">
                      <img
                          src={`${process.env.PUBLIC_URL || ''}/mess.png`}
                          alt="Messages"
                          style={{ width: 38, height: 38, objectFit: 'contain' }}
                        />
                      {buckets.messages > 0 && (
                        <span className="band-badge-dot">{buckets.messages}</span>
                      )}
                    </div>
                  </button>
                  <div
                    className="band-profile-avatar"
                    style={{ width: '23px', height: '23px' }}
                    onClick={() => navigate('/dashboard/profile')}
                  >
                    {user?.avatar_url ? (
                      <img src={getAvatarUrl(user.avatar_url)} alt="Profil" />
                    ) : (
                      <div className="band-avatar-fallback">{getInitials(userName)}</div>
                    )}
                  </div>
                </div>
              </div>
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
                    src={`${process.env.PUBLIC_URL || ''}/blo.png`}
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
                    placeholder={isMobile ? t('search_placeholder_short') : t('search_placeholder')}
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
                          {popularUsers.length > 0 && <span style={{ opacity: 0.6 }}>{popularUsers.length} {t('dashboard_members')}</span>}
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
                        <p>{t('search_loading')}</p>
                      </div>
                    ) : (
                      <div className="search-results-content">
                        {searchResults.posts?.length > 0 && (
                          <div className="search-section">
                            <div className="section-label">
                              <FileText size={14} />
                              <span>{t('search_publications')}</span>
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
                              <span>{t('nav_communities')}</span>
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
                              <span>{t('search_members')}</span>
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
                            <p>{t('search_no_results')}</p>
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
                    {({ isActive }) => (
                      <>
                        <div className="nav-icon-wrapper nav-icon-wrapper--badged">
                          <item.icon 
                            size={22} 
                            strokeWidth={2} 
                            {...(item.icon === BrainetHomeIcon ? { isActive } : {})}
                          />
                          {item.badgeKey ? (
                            <NavBadge
                              count={buckets[item.badgeKey]}
                              className="nav-unread-badge--desktop"
                            />
                          ) : null}
                        </div>
                        <span className="nav-label">{item.label}</span>
                        <div className="active-indicator"></div>
                      </>
                    )}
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
                    <div className={`nav-avatar-mini ${user?.avatar_url ? 'no-bg' : ''}`} style={{ width: '20px', height: '20px' }}>
                      {user?.avatar_url ? (
                        <img src={getAvatarUrl(user.avatar_url)} alt="Moi" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      ) : (
                        getInitials(userName)
                      )}
                    </div>
                    <div className="nav-profile-meta">
                      <span className="me-text">{t('dashboard_me')}</span>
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
                    {t('nav_login')}
                  </button>
                  <button
                    type="button"
                    className="nav-guest-link nav-guest-link--primary"
                    onClick={() => navigate('/register?redirect=/dashboard')}
                  >
                    {t('nav_register')}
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
        isMobile && !isDashboardFullscreen && (
          <nav className="mobile-bottom-nav" role="navigation" aria-label="Navigation principale">
            {bottomMenuItems.map((item) => {
              if (item.disabled) {
                return (
                  <span
                    key={item.label}
                    className="mobile-nav-item"
                    aria-label={item.label}
                    title={item.label}
                    style={{ opacity: 0.5, cursor: 'default' }}
                  >
                    <span className="mobile-nav-icon-wrap">
                      <img src={item.imgSrc} alt={item.label} className="mobile-nav-png-icon" aria-hidden />
                    </span>
                  </span>
                );
              }
              return (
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
                        {item.imgSrc ? (
                          <img
                            src={item.imgSrc}
                            alt={item.label}
                            className="mobile-nav-png-icon"
                            style={item.imgSize ? { width: item.imgSize, height: item.imgSize } : undefined}
                            aria-hidden
                          />
                        ) : (
                          <item.icon
                            size={23}
                            {...(item.icon === BrainetHomeIcon ? { isActive } : {})}
                            strokeWidth={isActive ? 2.35 : 1.9}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          />
                        )}
                        {item.badgeKey ? (
                          <NavBadge count={buckets[item.badgeKey]} className="nav-unread-badge--bottom" />
                        ) : null}
                      </>
                    )}
                  </span>
                )}
              </NavLink>
              );
            })}
          </nav>
        )
      }

      <div className={`dashboard-main ${isDashboardFullscreen ? 'no-margin' : (isProfilePage ? 'no-header-offset' : '')}`}>
        <main
          className={`page-content ${(isDashboardFullscreen || isProfilePage) ? 'no-padding' : ''}`}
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


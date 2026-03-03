import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Bell,
  Trophy,
  Calendar,
  LifeBuoy,
  ShieldCheck,
  Bookmark,
  Sparkles,
  User,
  BarChart3,
  MessageCircle,
  Settings,
  LogOut,
  LayoutDashboard,
  BookOpen,
  Globe,
  ShoppingBag,
  Users,
  X,
  Menu,
  Search,
  Zap,
  ChevronRight
} from 'lucide-react';
import axios from 'axios';
import './DashboardLayout.css';
import NotificationCenter from './NotificationCenter';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [searchResults, setSearchResults] = useState({ courses: [], groups: [], students: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchPopup, setShowSearchPopup] = useState(false);
  const [popularUsers, setPopularUsers] = useState([]);

  // Debounced search logic
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchValue.length >= 2) {
        setIsSearching(true);
        try {
          const response = await axios.get(`/students/${user.id}/search?q=${searchValue}`);
          console.log('Search results:', response.data); // Debug
          setSearchResults(response.data);
          setShowSearchPopup(true);
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults({ courses: [], groups: [], students: [] });
        setShowSearchPopup(false);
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

  useEffect(() => {
    setSearchValue(searchParams.get('q') || '');
  }, [searchParams]);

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
      if (!mobile) {
        setSidebarOpen(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
    { path: '/dashboard', icon: LayoutDashboard, label: 'Tableau' },
    { path: '/dashboard/courses', icon: BookOpen, label: 'Mes Cours' },
    { path: '/dashboard/constellation', icon: Sparkles, label: 'Constellation' },
    { path: '/dashboard/communities', icon: Globe, label: 'Communautés' },
    { path: '/dashboard/rewards', icon: ShoppingBag, label: 'Boutique Élite' },
    { path: '/dashboard/settings', icon: Settings, label: 'Configuration' }
  ];

  const bottomMenuItems = [
    { path: '/dashboard', icon: Home, label: 'Tableau' },
    { path: '/dashboard/courses', icon: BookOpen, label: 'Mes' },
    { path: '/dashboard/communities', icon: Globe, label: 'Communautés' },
    { path: '/dashboard/private-groups', icon: Users, label: 'Groupe' },
    { path: '/dashboard/rewards', icon: ShoppingBag, label: 'Boutique' }
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const handleSearchResultClick = (type, id) => {
    setShowSearchPopup(false);
    if (type === 'course') {
      navigate(`/dashboard/courses?q=${searchValue}`);
    } else if (type === 'group') {
      navigate(`/dashboard/communities`);
    } else if (type === 'student') {
      navigate(`/dashboard/social?user=${id}`);
    }
  };

  const location = useLocation();
  const isMessaging = location.pathname === '/dashboard/messages';
  const isAIBrainet = location.pathname.startsWith('/dashboard/ai-brainet');

  const userName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`
    : (user?.first_name ? `${user.first_name} ${user.last_name || ''}` : (user?.name || 'Utilisateur'));

  return (
    <div className={`dashboard-layout top-nav-layout ${isMessaging ? 'messaging-fullscreen' : ''} ${isAIBrainet ? 'ai-fullscreen' : ''}`}>

      {/* MOBILE SIDEBAR OVERLAY */}
      {isMobile && (
        <>
          <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={closeSidebar}></div>
          <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
              <div className="sidebar-id-stack">
                <div className={`sidebar-avatar ${user?.avatar_url ? 'has-img' : ''}`}>
                  {user?.avatar_url ? (
                    <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:5000${user.avatar_url}`} alt="Moi" />
                  ) : (
                    getInitials(userName)
                  )}
                </div>
                <div className="sidebar-user-info">
                  <strong>{userName}</strong>
                  <span onClick={() => { navigate('/dashboard/social'); closeSidebar(); }} style={{ cursor: 'pointer', color: 'var(--accent-primary)', fontSize: '0.75rem', fontWeight: '700' }}>Voir mon profil</span>
                </div>
              </div>
              <button className="btn-close-sidebar" onClick={closeSidebar}><X size={24} /></button>
            </div>
            <nav className="sidebar-nav">
              <div className="sidebar-section-label">SERVICES ÉLITE</div>
              <NavLink to="/dashboard/ai-brainet" className="sidebar-nav-item" onClick={closeSidebar}>
                <Sparkles size={20} color="#8b5cf6" />
                <span>IA Brainet</span>
              </NavLink>
              <NavLink to="/dashboard/social" className="sidebar-nav-item" onClick={closeSidebar}>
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
                <MessageCircle size={20} />
                <span>Mes Messages</span>
              </NavLink>
              <NavLink to="/dashboard/notifications" className="sidebar-nav-item" onClick={closeSidebar}>
                <Bell size={20} />
                <span>Mes Alertes</span>
              </NavLink>

              <div className="sidebar-section-label">COMMUNAUTÉS</div>
              <NavLink to="/dashboard/communities" className="sidebar-nav-item" onClick={closeSidebar}>
                <Globe size={20} />
                <span>Réseau Global</span>
              </NavLink>
              <NavLink to="/dashboard/private-groups" className="sidebar-nav-item" onClick={closeSidebar}>
                <Users size={20} />
                <span>Groupes Privés</span>
              </NavLink>

              <div className="sidebar-section-label">ANALYTIQUE</div>
              <NavLink to="/dashboard/constellation" className="sidebar-nav-item" onClick={closeSidebar}>
                <BarChart3 size={20} />
                <span>Performances</span>
              </NavLink>
              <NavLink to="/dashboard/rewards" className="sidebar-nav-item" onClick={closeSidebar}>
                <Trophy size={20} />
                <span>Succès & Badges</span>
              </NavLink>

              <div className="sidebar-section-label">ASSISTANCE</div>
              <NavLink to="/dashboard/feedback" className="sidebar-nav-item" onClick={closeSidebar}>
                <MessageCircle size={20} />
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

              <div className="sidebar-divider"></div>
              <button className="sidebar-nav-item logout" onClick={handleLogout}>
                <LogOut size={20} />
                <span>Déconnexion</span>
              </button>
            </nav>
          </aside>
        </>
      )}

      {/* ELITE TOP NAVIGATION */}
      {!isMessaging && (
        <header className="fb-top-nav">
          <div className="nav-container-elite">
            <div className="nav-left">
              {isMobile && (
                <button className="mobile-menu-trigger" onClick={toggleSidebar}>
                  <Menu size={24} />
                </button>
              )}
              <div className="nav-logo" onClick={() => navigate('/')}>
                <img src="/logo.png" alt="Brainet" />
              </div>
              <div className="nav-search-container">
                <div className="nav-search-elite">
                  <Search size={18} className="search-icon-nav" />
                  <input
                    type="text"
                    placeholder={isMobile ? "Rechercher..." : "Rechercher des cours, communautés, membres..."}
                    className="nav-search-input"
                    value={searchValue}
                    onFocus={() => setShowSearchPopup(true)}
                    onChange={(e) => setSearchValue(e.target.value)}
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
                                  handleSearchResultClick('student', user.id); 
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
                                <div key={sug} className="suggestion-pill" onClick={() => { setSearchValue(sug); navigate(`/dashboard/courses?q=${sug}`); setShowSearchPopup(false); }}>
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
                        {/* COURSES SECTION */}
                        {searchResults.courses?.length > 0 && (
                          <div className="search-section">
                            <div className="section-label">
                              <BookOpen size={14} /> 
                              <span>Cours</span>
                              <span className="result-count-badge">{searchResults.courses.length}</span>
                            </div>
                            {searchResults.courses.map(course => (
                              <div
                                key={course.id}
                                className="search-item"
                                onClick={() => handleSearchResultClick('course', course.id)}
                              >
                                <div className="item-icon-box blue"><BookOpen size={16} /></div>
                                <div className="item-title">{course.title}</div>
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
                                onClick={() => handleSearchResultClick('student', student.id)}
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

                        {(!searchResults.courses?.length && !searchResults.groups?.length && !searchResults.students?.length) && !isSearching && (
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
                    <div className="nav-icon-wrapper"><item.icon size={22} /></div>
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
                  <button className="nav-icon-btn-elite" onClick={handleLogout}>
                    <LogOut size={20} />
                  </button>
                </>
              ) : (
                <>
                  <div className="nav-profile-trigger" onClick={() => navigate('/dashboard/social')}>
                    <div className={`nav-avatar-mini ${user?.avatar_url ? 'no-bg' : ''}`}>
                      {user?.avatar_url ? (
                        <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:5000${user.avatar_url}`} alt="Moi" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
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
                  <button className="nav-logout-minimal" onClick={handleLogout} title="Déconnexion">
                    <LogOut size={20} />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>
      )
      }

      {/* MOBILE BOTTOM NAVIGATION */}
      {
        isMobile && !isMessaging && !isAIBrainet && (
          <nav className="mobile-bottom-nav">
            {bottomMenuItems.map(item => (
              <NavLink key={item.path} to={item.path} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`} end={item.path === '/dashboard'}>
                <item.icon size={20} />
                <span className="mobile-nav-label">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        )
      }

      <div className={`dashboard-main ${(isMessaging || isAIBrainet) ? 'no-margin' : ''}`}>
        <main className={`page-content ${(isMessaging || isAIBrainet) ? 'no-padding' : ''}`}>
          <Outlet />
        </main>
      </div>
    </div >
  );
};

export default DashboardLayout;


import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  ChevronRight,
  Zap,
  Globe,
  Search,
  ShoppingBag,
  Sparkles,
  MessageCircle,
  Building2,
  Bookmark
} from 'lucide-react';
import axios from 'axios';
import './DashboardLayout.css';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [searchResults, setSearchResults] = useState({ courses: [], groups: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchPopup, setShowSearchPopup] = useState(false);

  // Debounced search logic
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchValue.length >= 2) {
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
      } else {
        setSearchResults({ courses: [], groups: [] });
        setShowSearchPopup(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchValue, user?.id]);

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



  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      if (!mobile) {
        setSidebarOpen(true);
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
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
    { path: '/dashboard/courses', icon: BookOpen, label: 'Mes Cours' },
    { path: '/dashboard/constellation', icon: Sparkles, label: 'Constellation' },
    { path: '/dashboard/communities', icon: Globe, label: 'Communautés' },
    { path: '/dashboard/rewards', icon: ShoppingBag, label: 'Boutique Élite' },
    { path: '/dashboard/settings', icon: Settings, label: 'Configuration' }
  ];

  // Add Organization link if applicable
  if (user?.role === 'organization' || user?.access_code || user?.org_name) {
    menuItems.push({
      path: '/dashboard/admin',
      icon: Building2,
      label: 'Espace Institution',
      special: true
    });
  }

  // Add Super Admin link if applicable
  if (user?.role === 'super_admin' || user?.is_super_admin) {
    menuItems.push({
      path: '/dashboard/admin',
      icon: Zap,
      label: 'Espace Admin',
      special: true
    });
  }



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
      {/* ELITE TOP NAVIGATION - LINKEDIN STYLE */}
      {!isMessaging && (
        <header className="fb-top-nav">
          <div className="nav-container-elite">
            <div className="nav-left">
              <div className="nav-logo" onClick={() => navigate('/')}>
                <img src="/logo.png" alt="Brainet" />
              </div>
              <div className="nav-search-container">
                <div className="nav-search-elite">
                  <Search size={18} className="search-icon-nav" />
                  <input
                    type="text"
                    placeholder="Rechercher des cours, communautés, membres..."
                    className="nav-search-input"
                    value={searchValue}
                    onFocus={() => setShowSearchPopup(true)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchValue(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchValue) {
                        setSearchParams({ q: searchValue });
                        setShowSearchPopup(false);
                        navigate(`/dashboard/courses?q=${searchValue}`);
                      }
                    }}
                  />
                  {isSearching && <div className="search-spinner-mini"></div>}
                  {searchValue && (
                    <button className="search-clear-btn" onClick={() => setSearchValue('')}>
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* SEARCH RESULTS POPUP */}
                {showSearchPopup && (
                  <div className="search-results-popup shadow-pro">
                    {searchValue.length < 2 ? (
                      /* INITIAL SUGGESTIONS */
                      <div className="search-suggestions">
                        <div className="search-popup-header">Suggestions populaires</div>
                        <div className="suggestions-list">
                          {['Intelligence Artificielle', 'Développement Web', 'Marketing Digital', 'Business Strategy', 'Communautés'].map(sug => (
                            <div key={sug} className="suggestion-pill" onClick={() => {
                              setSearchValue(sug);
                              // We don't set showSearchPopup to false immediately to let the debounced search trigger
                              // or we can manually trigger search and navigate
                              navigate(`/dashboard/courses?q=${sug}`);
                              setShowSearchPopup(false);
                            }}>
                              <Zap size={12} />
                              <span>{sug}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="search-popup-header">
                          <span>Résultats pour "{searchValue}"</span>
                        </div>

                        <div className="search-results-content">
                          {/* COURSES SECTION */}
                          {searchResults.courses?.length > 0 && (
                            <div className="search-section">
                              <div className="section-label"><BookOpen size={14} /> Cours</div>
                              {searchResults.courses.map(course => (
                                <div
                                  key={course.id}
                                  className="search-item"
                                  onClick={() => handleSearchResultClick('course', course.id)}
                                >
                                  <div className="item-icon-box blue"><BookOpen size={16} /></div>
                                  <div className="item-details">
                                    <div className="item-title">{course.title}</div>
                                    <div className="item-meta">{course.duration_days} jours • Formation Elite</div>
                                  </div>
                                  <ChevronRight size={14} className="item-arrow" />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* GROUPS SECTION */}
                          {searchResults.groups?.length > 0 && (
                            <div className="search-section">
                              <div className="section-label"><Globe size={14} /> Communautés</div>
                              {searchResults.groups.map(group => (
                                <div
                                  key={group.id}
                                  className="search-item"
                                  onClick={() => handleSearchResultClick('group', group.id)}
                                >
                                  <div className="item-icon-box purple"><Globe size={16} /></div>
                                  <div className="item-details">
                                    <div className="item-title">{group.name}</div>
                                    <div className="item-meta">{group.type === 'public' ? 'Communauté Publique' : 'Cercle Privé'}</div>
                                  </div>
                                  <ChevronRight size={14} className="item-arrow" />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* STUDENTS SECTION */}
                          {searchResults.students?.length > 0 && (
                            <div className="search-section">
                              <div className="section-label"><User size={14} /> Membres</div>
                              {searchResults.students.map(student => (
                                <div
                                  key={student.id}
                                  className="search-item"
                                  onClick={() => handleSearchResultClick('student', student.id)}
                                >
                                  <div className="item-icon-box green-soft"><User size={16} /></div>
                                  <div className="item-details">
                                    <div className="item-title">{student.name}</div>
                                    <div className="item-meta">Membre Brainet Elite</div>
                                  </div>
                                  <ChevronRight size={14} className="item-arrow" />
                                </div>
                              ))}
                            </div>
                          )}

                          {(!searchResults.courses?.length && !searchResults.groups?.length && !searchResults.students?.length) && !isSearching && (
                            <div className="search-no-results">
                              <Search size={32} className="no-results-icon" />
                              <p>Aucun résultat trouvé pour votre recherche.</p>
                              <span>Essayez avec d'autres mots-clés</span>
                            </div>
                          )}
                        </div>

                        <div className="search-popup-footer">
                          <span>Appuyez sur Entrée pour voir tous les résultats</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <nav className="nav-center">
              {menuItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `nav-link-elite ${isActive ? 'active' : ''} ${item.special ? 'special-admin-link' : ''}`}
                  end={item.path === '/dashboard'}
                >
                  <div className="nav-icon-wrapper">
                    <item.icon size={24} />
                  </div>
                  <span className="nav-label">{item.label}</span>
                  <div className="active-indicator"></div>
                </NavLink>
              ))}
            </nav>

            <div className="nav-right">

              <div className="nav-profile-trigger" onClick={() => navigate('/dashboard/social')}>
                <div className={`nav-avatar-mini ${user?.avatar_url ? 'no-bg' : ''}`}>
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url.startsWith('http') ? user.avatar_url : `http://localhost:5000${user.avatar_url}`}
                      alt="Moi"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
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
              <button className="nav-logout-minimal" onClick={handleLogout} title="Déconnexion">
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </header>
      )}

      <div className={`dashboard-main ${(isMessaging || isAIBrainet) ? 'no-margin' : ''}`}>
        <main className={`page-content ${(isMessaging || isAIBrainet) ? 'no-padding' : ''}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;


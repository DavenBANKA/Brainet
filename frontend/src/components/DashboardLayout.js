import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  Grid,
  Settings,
  LogOut,
  Menu,
  X,
  User
} from 'lucide-react';
import './DashboardLayout.css';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);

  // Détecter le redimensionnement et initialiser
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      // Sur desktop, toujours ouvert; sur mobile, garder l'état actuel
      if (!mobile) {
        setSidebarOpen(true);
      }
    };

    // Initialisation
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
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/dashboard/courses', icon: BookOpen, label: 'Mes Cours' },
    { path: '/dashboard/course-types', icon: Grid, label: 'Types de Cours' },
    { path: '/dashboard/settings', icon: Settings, label: 'Paramètres' }
  ];

  return (
    <div className="dashboard-layout">
      {/* Overlay pour mobile */}
      {isMobile && sidebarOpen && (
        <div className="sidebar-overlay active" onClick={closeSidebar}></div>
      )}

      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <img src="/logo.png" alt="Logo" style={{ width: '100%', height: 'auto', maxWidth: '720px', objectFit: 'contain' }} />
          </div>
          {isMobile && (
            <button className="sidebar-close" onClick={closeSidebar}>
              <X size={24} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
              end={item.path === '/dashboard'}
              onClick={closeSidebar}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="dashboard-main main-content">
        {/* Header */}
        <header className="dashboard-header header">
          {isMobile && (
            <button className="mobile-sidebar-toggle" onClick={toggleSidebar}>
              <Menu size={24} />
            </button>
          )}
          <div className="header-user">
            <User size={20} />
            <span>{user?.name || user?.firstName + ' ' + user?.lastName || 'Utilisateur'}</span>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;

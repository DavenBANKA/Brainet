import { useState, useEffect } from 'react';
import { Outlet, useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Building2, Bell, DollarSign, LogOut, Shield, Menu, X } from 'lucide-react';
import axios from 'axios';
import './Layout.css';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  // Charger le nombre de notifications
  useEffect(() => {
    loadNotificationCount();
    
    // Rafraîchir toutes les heures (3600000 ms = 1 heure)
    const interval = setInterval(loadNotificationCount, 3600000);
    return () => clearInterval(interval);
  }, []);

  const loadNotificationCount = async () => {
    try {
      const response = await axios.get('/admin/notifications');
      setNotificationCount(response.data.notifications.length);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="admin-logo">
            <img src="/logo.png" alt="Intelli" />
          </div>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>

        <div className="admin-info">
          <div className="admin-avatar">
            <Shield size={24} />
          </div>
          <div className="admin-details">
            <div className="admin-name">{admin?.name}</div>
            <div className="admin-role">Super Administrateur</div>
          </div>
        </div>

        <nav className="admin-nav">
          <NavLink 
            to="/" 
            end
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink 
            to="/organizations" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <Building2 size={20} />
            <span>Entreprises</span>
          </NavLink>

          <NavLink 
            to="/notifications" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <Bell size={20} />
            <span>Notifications</span>
            {notificationCount > 0 && (
              <span className="notification-badge">{notificationCount}</span>
            )}
          </NavLink>

          <NavLink 
            to="/revenue" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <DollarSign size={20} />
            <span>Revenus</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button className="menu-toggle" onClick={() => setSidebarOpen(true)}>
              <Menu size={24} />
            </button>

            <div className="admin-badge">
              <Shield size={16} />
              <span>Super Admin</span>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-notification-icon" onClick={() => navigate('/notifications')}>
              <Bell size={20} />
              {notificationCount > 0 && (
                <span className="notification-count">{notificationCount}</span>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
};

export default Layout;

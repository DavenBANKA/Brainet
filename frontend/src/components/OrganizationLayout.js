import { useState, useEffect } from 'react';
import { Outlet, useNavigate, NavLink } from 'react-router-dom';
import axios from 'axios';
import { LayoutDashboard, Users, Settings, LogOut, Building2, Menu, X, Bell } from 'lucide-react';
import './OrganizationLayout.css';

const OrganizationLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [latestNotification, setLatestNotification] = useState(null);
  const navigate = useNavigate();

  const organization = JSON.parse(localStorage.getItem('organization') || '{}');

  // Charger les notifications
  useEffect(() => {
    if (organization.id) {
      loadNotifications();
      
      // Rafraîchir toutes les heures
      const interval = setInterval(loadNotifications, 3600000);
      return () => clearInterval(interval);
    }
  }, [organization.id]);

  const loadNotifications = async () => {
    try {
      const response = await axios.get(`/organization/${organization.id}/notifications`);
      const newNotifications = response.data.notifications;
      
      setNotifications(newNotifications);
      setNotificationCount(response.data.unread);

      // Si une nouvelle notification non lue arrive, afficher le toast
      const unreadNotifs = newNotifications.filter(n => !n.read);
      if (unreadNotifs.length > 0) {
        const latest = unreadNotifs[0];
        // Vérifier si c'est une nouvelle notification (créée il y a moins de 10 secondes)
        const createdAt = new Date(latest.created_at);
        const now = new Date();
        const diffSeconds = (now - createdAt) / 1000;
        
        if (diffSeconds < 10) {
          setLatestNotification(latest);
          setShowToast(true);
          
          // Masquer le toast après 7 secondes
          setTimeout(() => {
            setShowToast(false);
          }, 7000);
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    }
  };

  const handleNotificationClick = async (notificationId) => {
    try {
      await axios.put(`/organization/${organization.id}/notifications/${notificationId}/read`);
      loadNotifications();
    } catch (error) {
      console.error('Erreur lors du marquage de la notification:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.put(`/organization/${organization.id}/notifications/read-all`);
      loadNotifications();
    } catch (error) {
      console.error('Erreur lors du marquage des notifications:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('org_token');
    localStorage.removeItem('organization');
    delete axios.defaults.headers.common['Authorization'];
    navigate('/organization/login');
  };

  return (
    <div className="org-layout">
      {/* Toast Notification */}
      {showToast && latestNotification && (
        <div className="notification-toast">
          <div className="toast-icon">
            <Bell size={20} />
          </div>
          <div className="toast-content">
            <div className="toast-title">{latestNotification.title}</div>
            <div className="toast-message">{latestNotification.message}</div>
          </div>
          <button className="toast-close" onClick={() => setShowToast(false)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Sidebar */}
      <aside className={`org-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="org-sidebar-header">
          <div className="org-logo">
            <img src="/logo.png" alt="Logo" />
          </div>
          <button 
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        <div className="org-info">
          <div className="org-icon-badge">
            <Building2 size={24} />
          </div>
          <div className="org-details">
            <div className="org-name">{organization.name}</div>
            <div className="org-email">{organization.email}</div>
          </div>
        </div>

        <nav className="org-nav">
          <NavLink 
            to="/organization/dashboard" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink 
            to="/organization/students" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <Users size={20} />
            <span>Étudiants</span>
          </NavLink>

          <NavLink 
            to="/organization/profile" 
            className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}
            onClick={() => setSidebarOpen(false)}
          >
            <Settings size={20} />
            <span>Profil</span>
          </NavLink>
        </nav>

        <div className="org-sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="org-main">
        <header className="org-topbar">
          <div className="topbar-left">
            <button 
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <div className="org-badge">
              <Building2 size={16} />
              <span>Espace Entreprise</span>
            </div>
          </div>

          <div className="topbar-right">
            <div className="notification-icon-wrapper">
              <button 
                className="notification-icon-btn"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell size={20} />
                {notificationCount > 0 && (
                  <span className="notification-badge-count">{notificationCount}</span>
                )}
              </button>

              {/* Popup des notifications */}
              {showNotifications && (
                <div className="notifications-popup">
                  <div className="notifications-header">
                    <h3>Notifications</h3>
                    {notificationCount > 0 && (
                      <button className="mark-all-read" onClick={handleMarkAllRead}>
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>

                  <div className="notifications-list">
                    {notifications.length === 0 ? (
                      <div className="no-notifications">
                        <Bell size={32} />
                        <p>Aucune notification</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif.id} 
                          className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                          onClick={() => handleNotificationClick(notif.id)}
                        >
                          <div className="notification-item-icon">
                            <Bell size={16} />
                          </div>
                          <div className="notification-item-content">
                            <div className="notification-item-title">{notif.title}</div>
                            <div className="notification-item-message">{notif.message}</div>
                            <div className="notification-item-date">
                              {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'long',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </div>
                          </div>
                          {!notif.read && <div className="notification-unread-dot"></div>}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="org-content">
          <Outlet />
        </main>
      </div>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Overlay pour fermer le popup de notifications */}
      {showNotifications && (
        <div 
          className="notifications-overlay"
          onClick={() => setShowNotifications(false)}
        />
      )}
    </div>
  );
};

export default OrganizationLayout;

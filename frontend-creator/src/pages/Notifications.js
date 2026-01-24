import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, Building2, Check, X } from 'lucide-react';
import './Dashboard.css';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const response = await axios.get('/admin/notifications');
      setNotifications(response.data.notifications);
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    }
  };

  const handleApprove = async (orgId, notificationId) => {
    setProcessing(orgId);
    try {
      const admin = JSON.parse(localStorage.getItem('admin'));
      await axios.put(`/admin/organizations/${orgId}/approve`, {
        adminId: admin.id
      });
      await axios.put(`/admin/notifications/${notificationId}/read`);
      await loadNotifications();
      alert('Entreprise approuvée avec succès !');
    } catch (error) {
      alert('Erreur lors de l\'approbation');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (orgId, notificationId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir rejeter cette entreprise ?')) {
      return;
    }
    setProcessing(orgId);
    try {
      await axios.put(`/admin/organizations/${orgId}/reject`);
      await axios.put(`/admin/notifications/${notificationId}/read`);
      await loadNotifications();
      alert('Entreprise rejetée');
    } catch (error) {
      alert('Erreur lors du rejet');
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Notifications</h1>
        <p>Demandes d'inscription en attente d'approbation</p>
      </div>

      {notifications.length > 0 ? (
        <div className="notifications-section">
          <div className="notifications-list">
            {notifications.map((notif) => (
              <div key={notif.id} className="notification-card">
                <div className="notification-header">
                  <div className="notification-icon">
                    <Building2 size={24} />
                  </div>
                  <div className="notification-info">
                    <h3>{notif.organizations?.name}</h3>
                    <p>{notif.organizations?.email}</p>
                    <span className="notification-date">
                      {new Date(notif.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                </div>

                <div className="notification-details">
                  {notif.organizations?.phone && (
                    <div className="detail-item">
                      <strong>Téléphone :</strong> {notif.organizations.phone}
                    </div>
                  )}
                  {notif.organizations?.address && (
                    <div className="detail-item">
                      <strong>Adresse :</strong> {notif.organizations.address}
                    </div>
                  )}
                  {notif.organizations?.siret && (
                    <div className="detail-item">
                      <strong>SIRET :</strong> {notif.organizations.siret}
                    </div>
                  )}
                </div>

                <div className="notification-actions">
                  <button
                    className="btn-approve"
                    onClick={() => handleApprove(notif.organization_id, notif.id)}
                    disabled={processing === notif.organization_id}
                  >
                    <Check size={20} />
                    {processing === notif.organization_id ? 'Traitement...' : 'Approuver'}
                  </button>
                  <button
                    className="btn-reject"
                    onClick={() => handleReject(notif.organization_id, notif.id)}
                    disabled={processing === notif.organization_id}
                  >
                    <X size={20} />
                    Rejeter
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="empty-notifications">
          <Bell size={48} />
          <h3>Aucune notification</h3>
          <p>Toutes les demandes ont été traitées</p>
        </div>
      )}
    </div>
  );
};

export default Notifications;

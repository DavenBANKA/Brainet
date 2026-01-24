import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Users, DollarSign, Bell, Check, X, TrendingUp, AlertCircle } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Timeout de 5 secondes pour les requêtes
      const timeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 5000)
      );
      
      const [statsRes, notifRes, revenueRes] = await Promise.race([
        Promise.all([
          axios.get('/admin/stats'),
          axios.get('/admin/notifications'),
          axios.get('/admin/revenue/monthly')
        ]),
        timeout
      ]);

      setStats(statsRes.data);
      setNotifications(notifRes.data.notifications);
      setRevenueData(revenueRes.data);
    } catch (error) {
      console.error('Erreur chargement:', error);
      
      // Données par défaut en cas d'erreur
      setStats({
        active_organizations: 0,
        pending_organizations: 0,
        total_students: 0
      });
      setNotifications([]);
      setRevenueData([]);
      
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
    
    // Rafraîchir les données toutes les heures (3600000 ms = 1 heure)
    const interval = setInterval(() => {
      loadData();
    }, 3600000);
    
    // Nettoyer l'intervalle quand le composant est démonté
    return () => clearInterval(interval);
  }, [loadData]);

  const handleApprove = async (orgId, notificationId) => {
    setProcessing(orgId);
    try {
      const admin = JSON.parse(localStorage.getItem('admin'));
      await axios.put(`/admin/organizations/${orgId}/approve`, {
        adminId: admin.id
      });

      await axios.put(`/admin/notifications/${notificationId}/read`);
      
      await loadData();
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
      
      await loadData();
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

  const monthlyRevenue = (stats?.active_organizations || 0) * 100;

  // Utiliser les données réelles du backend ou générer des données par défaut
  const chartData = revenueData.length > 0 ? revenueData : (() => {
    const months = [];
    const currentDate = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('fr-FR', { month: 'short' });
      const year = date.getFullYear();
      
      months.push({
        label: `${monthName} ${year}`,
        value: 0
      });
    }
    
    return months;
  })();

  // Formater les données pour l'affichage
  const formattedRevenueData = chartData.map(item => ({
    label: item.label || item.month,
    value: item.revenue || item.value || 0
  }));

  const maxRevenue = Math.max(...formattedRevenueData.map(d => d.value), 100);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard Super Admin</h1>
        <p>Vue d'ensemble de la plateforme Intelli</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card premium">
          <div className="stat-content">
            <div className="stat-label">Entreprises actives</div>
            <div className="stat-value">{stats?.active_organizations || 0}</div>
          </div>
        </div>

        <div className="stat-card premium">
          <div className="stat-content">
            <div className="stat-label">En attente d'approbation</div>
            <div className="stat-value">{stats?.pending_organizations || 0}</div>
          </div>
        </div>

        <div className="stat-card premium">
          <div className="stat-content">
            <div className="stat-label">Étudiants inscrits</div>
            <div className="stat-value">{stats?.total_students || 0}</div>
          </div>
        </div>

        <div className="stat-card premium">
          <div className="stat-content">
            <div className="stat-label">Revenus mensuels</div>
            <div className="stat-value">{monthlyRevenue}€</div>
          </div>
        </div>
      </div>

      {/* Charts Section - 2 columns */}
      <div className="charts-grid">
        {/* Monthly Revenue Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Revenus mensuels</h3>
            <p>6 derniers mois</p>
          </div>
          
          <div className="revenue-chart-compact">
            <div className="chart-bars-compact">
              {formattedRevenueData.map((data, index) => (
                <div key={index} className="chart-bar-container-compact">
                  <div className="chart-bar-wrapper-compact">
                    <div 
                      className="chart-bar-compact"
                      style={{ 
                        height: `${(data.value / maxRevenue) * 100}%`,
                        animationDelay: `${index * 0.1}s`
                      }}
                    >
                      <span className="bar-value-compact">{data.value}€</span>
                    </div>
                  </div>
                  <div className="chart-label-compact">{data.label.split(' ')[0]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Organizations Pie Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Répartition des étudiants</h3>
            <p>Par entreprise</p>
          </div>
          
          <div className="pie-chart-section">
            <div className="pie-chart-container">
              <svg viewBox="0 0 200 200" className="pie-chart">
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#1e3a5f"
                  strokeWidth="40"
                  strokeDasharray={`${(stats?.active_organizations || 0) * 10} ${500 - (stats?.active_organizations || 0) * 10}`}
                  transform="rotate(-90 100 100)"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#667eea"
                  strokeWidth="40"
                  strokeDasharray={`${(stats?.pending_organizations || 0) * 10} ${500 - (stats?.pending_organizations || 0) * 10}`}
                  strokeDashoffset={`-${(stats?.active_organizations || 0) * 10}`}
                  transform="rotate(-90 100 100)"
                />
                <text x="100" y="95" textAnchor="middle" fontSize="32" fontWeight="700" fill="#1e3a5f">
                  {stats?.total_students || 0}
                </text>
                <text x="100" y="115" textAnchor="middle" fontSize="14" fill="#666">
                  étudiants
                </text>
              </svg>
            </div>
            
            <div className="pie-legend">
              <div className="legend-item">
                <div className="legend-color" style={{ background: '#1e3a5f' }}></div>
                <div className="legend-text">
                  <span className="legend-label">Entreprises actives</span>
                  <span className="legend-value">{stats?.active_organizations || 0}</span>
                </div>
              </div>
              <div className="legend-item">
                <div className="legend-color" style={{ background: '#667eea' }}></div>
                <div className="legend-text">
                  <span className="legend-label">En attente</span>
                  <span className="legend-value">{stats?.pending_organizations || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Summary */}
      <div className="revenue-summary">
        <div className="revenue-card">
          <TrendingUp size={32} className="revenue-icon" />
          <div className="revenue-content">
            <h3>Calcul des revenus</h3>
            <div className="revenue-formula">
              <span className="formula-item">{stats?.active_organizations || 0} entreprises</span>
              <span className="formula-operator">×</span>
              <span className="formula-item">100€/mois</span>
              <span className="formula-operator">=</span>
              <span className="formula-result">{monthlyRevenue}€/mois</span>
            </div>
            <div className="revenue-annual">
              Revenus annuels estimés : <strong>{monthlyRevenue * 12}€</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Notifications */}
      {notifications.length > 0 && (
        <div className="notifications-section">
          <div className="section-header">
            <h2>
              <Bell size={24} />
              Demandes en attente ({notifications.length})
            </h2>
          </div>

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
      )}

      {notifications.length === 0 && (
        <div className="empty-notifications">
          <Bell size={48} />
          <h3>Aucune demande en attente</h3>
          <p>Toutes les demandes d'inscription ont été traitées</p>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

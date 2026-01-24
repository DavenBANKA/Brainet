import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { DollarSign, Calendar, Building2 } from 'lucide-react';
import './Dashboard.css';

const Revenue = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const statsRes = await axios.get('/admin/stats');
      setStats(statsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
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

  const currentMonthRevenue = (stats?.active_organizations || 0) * 100;
  const annualRevenue = currentMonthRevenue * 12;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Détails des revenus</h1>
        <p>Analyse détaillée des revenus de la plateforme</p>
      </div>

      <div className="revenue-details">
        <div className="revenue-table">
          <div className="revenue-row revenue-header">
            <div className="revenue-col-period">
              <Calendar size={16} />
              <span>Période</span>
            </div>
            <div className="revenue-col-orgs">
              <Building2 size={16} />
              <span>Entreprises actives</span>
            </div>
            <div className="revenue-col-price">
              <DollarSign size={16} />
              <span>Prix unitaire</span>
            </div>
            <div className="revenue-col-total">
              <DollarSign size={16} />
              <span>Revenus totaux</span>
            </div>
          </div>

          <div className="revenue-row">
            <div className="revenue-col-period">
              <span className="period-label">Ce mois</span>
            </div>
            <div className="revenue-col-orgs">
              <span className="org-count">{stats?.active_organizations || 0}</span>
            </div>
            <div className="revenue-col-price">
              <span className="price-value">100€</span>
            </div>
            <div className="revenue-col-total">
              <span className="revenue-amount">{currentMonthRevenue}€</span>
            </div>
          </div>

          <div className="revenue-row">
            <div className="revenue-col-period">
              <span className="period-label">Cette année (estimé)</span>
            </div>
            <div className="revenue-col-orgs">
              <span className="org-count">{stats?.active_organizations || 0}</span>
            </div>
            <div className="revenue-col-price">
              <span className="price-value">100€ × 12</span>
            </div>
            <div className="revenue-col-total">
              <span className="revenue-amount">{annualRevenue}€</span>
            </div>
          </div>

          <div className="revenue-row revenue-total">
            <div className="revenue-col-period">
              <span className="period-label">Total historique</span>
            </div>
            <div className="revenue-col-orgs">
              <span className="org-count">-</span>
            </div>
            <div className="revenue-col-price">
              <span className="price-value">-</span>
            </div>
            <div className="revenue-col-total">
              <span className="revenue-amount total">{stats?.total_revenue || 0}€</span>
            </div>
          </div>
        </div>

        <div className="revenue-info-box">
          <h3>💡 Informations</h3>
          <ul>
            <li>Chaque entreprise active paie <strong>100€ par mois</strong></li>
            <li>Les revenus sont calculés automatiquement en fonction du nombre d'entreprises actives</li>
            <li>Les estimations annuelles sont basées sur le nombre actuel d'entreprises</li>
            <li>Le total historique représente tous les paiements reçus depuis le début</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Revenue;

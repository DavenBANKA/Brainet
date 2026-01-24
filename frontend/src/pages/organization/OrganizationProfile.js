import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Mail, Phone, MapPin, FileText, Save, AlertCircle, Check } from 'lucide-react';
import './OrganizationDashboard.css';

const OrganizationProfile = () => {
  const [organization, setOrganization] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    siret: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadOrganization();
  }, []);

  const loadOrganization = async () => {
    try {
      const orgData = JSON.parse(localStorage.getItem('organization'));
      if (!orgData) {
        navigate('/organization/login');
        return;
      }

      const response = await axios.get(`/organization/${orgData.id}`);
      setOrganization(response.data);
      setFormData({
        name: response.data.name || '',
        phone: response.data.phone || '',
        address: response.data.address || '',
        siret: response.data.siret || ''
      });
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/organization/login');
      }
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    try {
      const response = await axios.put(`/organization/${organization.id}`, formData);
      
      // Mettre à jour le localStorage
      const updatedOrg = { ...organization, ...response.data.organization };
      localStorage.setItem('organization', JSON.stringify(updatedOrg));
      setOrganization(updatedOrg);
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="org-dashboard-loading">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  return (
    <div className="org-dashboard">
      <div className="org-header">
        <div className="org-header-content">
          <h1>Profil de l'entreprise</h1>
          <p>Gérez les informations de votre entreprise</p>
        </div>
      </div>

      <div className="profile-section">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-icon">
              <Building2 size={32} />
            </div>
            <div>
              <h2>Informations générales</h2>
              <p>Mettez à jour les informations de votre entreprise</p>
            </div>
          </div>

          {error && (
            <div className="alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert-success">
              <Check size={16} />
              <span>Profil mis à jour avec succès !</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="profile-form">
            <div className="form-field">
              <label htmlFor="name">
                <Building2 size={16} />
                Nom de l'entreprise
              </label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Ex: École ABC"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="email">
                <Mail size={16} />
                Email (non modifiable)
              </label>
              <input
                id="email"
                type="email"
                value={organization?.email || ''}
                disabled
                className="input-disabled"
              />
              <small>L'email ne peut pas être modifié</small>
            </div>

            <div className="form-field">
              <label htmlFor="phone">
                <Phone size={16} />
                Téléphone
              </label>
              <input
                id="phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+228 91596788"
              />
            </div>

            <div className="form-field">
              <label htmlFor="address">
                <MapPin size={16} />
                Adresse
              </label>
              <input
                id="address"
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="123 Rue de l'Éducation, Lomé"
              />
            </div>

            <div className="form-field">
              <label htmlFor="siret">
                <FileText size={16} />
                SIRET / Numéro d'entreprise
              </label>
              <input
                id="siret"
                type="text"
                name="siret"
                value={formData.siret}
                onChange={handleChange}
                placeholder="12345678901234"
              />
            </div>

            <button type="submit" className="btn-submit" disabled={saving}>
              <Save size={20} />
              {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </form>
        </div>

        <div className="profile-info-card">
          <h3>Informations du compte</h3>
          
          <div className="info-item">
            <div className="info-label">Statut du compte</div>
            <div className="info-value">
              <span className={`status-badge ${organization?.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                {organization?.status === 'active' ? 'Actif' : organization?.status}
              </span>
            </div>
          </div>

          <div className="info-item">
            <div className="info-label">Date de création</div>
            <div className="info-value">
              {new Date(organization?.created_at).toLocaleDateString('fr-FR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>

          <div className="info-item">
            <div className="info-label">Code d'accès actuel</div>
            <div className="info-value code-display-small">
              {organization?.access_code}
            </div>
          </div>

          <div className="pricing-box">
            <h4>Abonnement</h4>
            <div className="price">100€<span>/mois</span></div>
            <ul>
              <li>✓ Étudiants illimités</li>
              <li>✓ Toutes les fonctionnalités</li>
              <li>✓ Support inclus</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationProfile;

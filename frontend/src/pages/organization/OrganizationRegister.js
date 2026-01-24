import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, Building2, Mail, Lock, Phone, MapPin, FileText } from 'lucide-react';
import './OrganizationAuth.css';

const OrganizationRegister = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    siret: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setLoading(true);

    try {
      await axios.post('/organization/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        address: formData.address,
        siret: formData.siret
      });
      
      // Stocker temporairement le mot de passe pour la vérification automatique
      localStorage.setItem('temp_password', formData.password);
      
      // Rediriger vers la page d'attente avec les informations
      navigate('/organization/pending-approval', {
        state: {
          organizationName: formData.name,
          email: formData.email
        }
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'inscription');
      setLoading(false);
    }
  };

  return (
    <div className="org-auth-page">
      <div className="org-auth-container">
        <div className="org-auth-box">
          <div className="org-auth-logo" onClick={() => navigate('/')}>
            <img src="/logo.png" alt="Logo" />
          </div>

          <div className="org-auth-content">
            <div className="org-auth-header">
              <Building2 size={32} className="org-icon" />
              <h1>Inscription Entreprise</h1>
              <p>Rejoignez Intelli et offrez des formations à vos équipes</p>
            </div>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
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
                  Email professionnel
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="contact@entreprise.com"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="password">
                    <Lock size={16} />
                    Mot de passe
                  </label>
                  <input
                    id="password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Minimum 6 caractères"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="confirmPassword">
                    <Lock size={16} />
                    Confirmer
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Retapez le mot de passe"
                    required
                  />
                </div>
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

              <div className="pricing-info">
                <p>💰 Tarif : <strong>100€/mois</strong></p>
                <p>✓ Étudiants illimités</p>
                <p>✓ Toutes les fonctionnalités incluses</p>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Envoi en cours...' : 'Créer mon compte entreprise'}
              </button>
            </form>

            <div className="auth-footer">
              <span>Vous avez déjà un compte ?</span>
              <Link to="/organization/login">Se connecter</Link>
            </div>
          </div>
        </div>

        <div className="auth-back-link">
          <Link to="/">← Retour à l'accueil</Link>
        </div>
      </div>
    </div>
  );
};

export default OrganizationRegister;

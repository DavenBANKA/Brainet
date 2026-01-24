import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, Key, Building2, User } from 'lucide-react';
import './Auth.css';

const Register = () => {
  const [accountType, setAccountType] = useState('personal'); // 'personal' ou 'organization'
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    accessCode: '',
    organizationName: '',
    phone: '',
    address: '',
    siret: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAccountTypeChange = (type) => {
    setAccountType(type);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation des mots de passe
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
      if (accountType === 'personal') {
        // Inscription étudiant avec code d'accès
        if (!formData.accessCode) {
          setError('Veuillez entrer un code d\'accès');
          setLoading(false);
          return;
        }

        // Valider le code d'accès
        await axios.post('/auth/validate-code', {
          accessCode: formData.accessCode
        });

        // Créer le compte étudiant
        await register(
          formData.firstName,
          formData.lastName,
          formData.email,
          formData.password,
          formData.accessCode
        );
        
        navigate('/choose-course');
      } else {
        // Inscription entreprise
        if (!formData.organizationName) {
          setError('Veuillez entrer le nom de votre entreprise');
          setLoading(false);
          return;
        }

        await axios.post('/organization/register', {
          name: formData.organizationName,
          email: formData.email,
          password: formData.password,
          phone: formData.phone || null,
          address: formData.address || null,
          siret: formData.siret || null
        });

        // Rediriger vers la page d'attente
        navigate('/pending-approval', { 
          state: { 
            organizationName: formData.organizationName,
            email: formData.email 
          } 
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-box">
          <div className="auth-logo" onClick={() => navigate('/')}>
            <img src="/logo.png" alt="Logo" />
          </div>

          <div className="auth-content">
            <h1>Créer un compte</h1>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              {/* Choix du type de compte */}
              <div className="account-type-selector">
                <button
                  type="button"
                  className={`account-type-btn ${accountType === 'personal' ? 'active' : ''}`}
                  onClick={() => handleAccountTypeChange('personal')}
                >
                  <User size={20} />
                  <span>Personnel</span>
                </button>
                <button
                  type="button"
                  className={`account-type-btn ${accountType === 'organization' ? 'active' : ''}`}
                  onClick={() => handleAccountTypeChange('organization')}
                >
                  <Building2 size={20} />
                  <span>Entreprise</span>
                </button>
              </div>

              {/* Champs communs */}
              {accountType === 'personal' && (
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="firstName">Prénom</label>
                    <input
                      id="firstName"
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="Jean"
                      required
                      autoComplete="given-name"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="lastName">Nom</label>
                    <input
                      id="lastName"
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Dupont"
                      required
                      autoComplete="family-name"
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="nom@exemple.com"
                  required
                  autoComplete="email"
                />
              </div>

              {/* Champs spécifiques selon le type */}
              {accountType === 'personal' ? (
                <div className="form-field">
                  <label htmlFor="accessCode">
                    <Key size={16} />
                    Code d'accès entreprise
                  </label>
                  <input
                    id="accessCode"
                    type="text"
                    name="accessCode"
                    value={formData.accessCode}
                    onChange={handleChange}
                    placeholder="XXXX-XXXX-XXXX"
                    required
                    style={{ textTransform: 'uppercase' }}
                  />
                  <small className="field-hint">
                    Demandez ce code à votre entreprise
                  </small>
                </div>
              ) : (
                <>
                  <div className="form-field">
                    <label htmlFor="organizationName">
                      <Building2 size={16} />
                      Nom de l'entreprise
                    </label>
                    <input
                      id="organizationName"
                      type="text"
                      name="organizationName"
                      value={formData.organizationName}
                      onChange={handleChange}
                      placeholder="Nom de votre entreprise"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="phone">Téléphone (optionnel)</label>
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
                    <label htmlFor="address">Adresse (optionnel)</label>
                    <input
                      id="address"
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Adresse de l'entreprise"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="siret">SIRET (optionnel)</label>
                    <input
                      id="siret"
                      type="text"
                      name="siret"
                      value={formData.siret}
                      onChange={handleChange}
                      placeholder="Numéro SIRET"
                    />
                  </div>
                </>
              )}

              {/* Mots de passe */}
              <div className="form-field">
                <label htmlFor="password">Mot de passe</label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 6 caractères"
                  required
                  autoComplete="new-password"
                />
              </div>

              <div className="form-field">
                <label htmlFor="confirmPassword">Confirmer le mot de passe</label>
                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Retapez votre mot de passe"
                  required
                  autoComplete="new-password"
                />
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Création...' : 'Créer mon compte'}
              </button>
            </form>

            <div className="auth-footer">
              <span>Vous avez déjà un compte ?</span>
              <Link to="/login">Se connecter</Link>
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

export default Register;

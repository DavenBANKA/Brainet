import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, Building2, Mail, Lock, CheckCircle } from 'lucide-react';
import './OrganizationAuth.css';

const OrganizationLogin = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState(location.state?.message || '');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Effacer le message de succès après 5 secondes
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post('/organization/login', { email, password });
      
      const { token, organization } = response.data;
      
      // Sauvegarder le token et les infos
      localStorage.setItem('org_token', token);
      localStorage.setItem('organization', JSON.stringify(organization));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      navigate('/organization/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de connexion');
    } finally {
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
              <h1>Connexion Entreprise</h1>
              <p>Accédez à votre espace de gestion</p>
            </div>

            {successMessage && (
              <div className="alert-success">
                <CheckCircle size={16} />
                <span>{successMessage}</span>
              </div>
            )}

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label htmlFor="email">
                  <Mail size={16} />
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@entreprise.com"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-field">
                <label htmlFor="password">
                  <Lock size={16} />
                  Mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Entrez votre mot de passe"
                  required
                  autoComplete="current-password"
                />
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            <div className="auth-footer">
              <span>Pas encore de compte ?</span>
              <Link to="/organization/register">Créer un compte</Link>
            </div>

            <div className="auth-divider">
              <span>Vous êtes un étudiant ?</span>
            </div>

            <Link to="/login" className="btn-secondary">
              Connexion Étudiant
            </Link>
          </div>
        </div>

        <div className="auth-back-link">
          <Link to="/">← Retour à l'accueil</Link>
        </div>
      </div>
    </div>
  );
};

export default OrganizationLogin;

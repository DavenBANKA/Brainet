import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await login(email, password);
      
      if (response.userType === 'organization') {
        // Rediriger vers le dashboard organisation
        navigate('/organization/dashboard');
      } else if (response.userType === 'student') {
        // Rediriger vers le dashboard étudiant ou choix de cours
        if (response.has_active_course) {
          navigate('/dashboard');
        } else {
          navigate('/choose-course');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de connexion');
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
            <h1>Se connecter</h1>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-field">
                <label htmlFor="password">Mot de passe</label>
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
                {loading ? 'Connexion...' : 'Continuer'}
              </button>
            </form>

            <div className="auth-footer">
              <span>Pas de compte ?</span>
              <Link to="/register">Créer un compte</Link>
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

export default Login;

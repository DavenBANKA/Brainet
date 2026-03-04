import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import NeuronBackground from '../components/NeuronBackground';
import SEO from '../components/SEO';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      // La redirection est gérée par l'état d'auth qui change ou manuellement ici
      navigate('/dashboard');
    } catch (err) {
      // Traduction simple des erreurs Firebase communes
      let message = "Erreur de connexion";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        message = "Email ou mot de passe incorrect";
      } else if (err.code === 'auth/too-many-requests') {
        message = "Trop de tentatives. Veuillez réessayer plus tard.";
      } else {
        message = err.message;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page elite-bg-pure">
      <SEO 
        title="Connexion"
        description="Connectez-vous à Brainet, le réseau social professionnel africain dédié à l'apprentissage et à l'excellence. Accédez à vos cours, votre communauté et vos certifications."
        url="https://www.lebrainet.com/login"
      />
      <NeuronBackground opacity={0.15} />
      <div className="auth-container">
        <div className="auth-box-elite">
          <div className="auth-logo-center">
            <img src="/logo.png" alt="Brainet" />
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
                <div className="input-with-icon">
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@exemple.com"
                    required
                    autoComplete="email"
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="password">Mot de passe</label>
                <div className="input-with-icon">
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    autoComplete="current-password"
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Connexion...' : 'Continuer'}
              </button>
            </form>

            <div className="auth-divider">
              <span>ou</span>
            </div>

            <button
              className="btn-google"
              onClick={async () => {
                try {
                  setLoading(true);
                  await loginWithGoogle();
                  navigate('/dashboard');
                } catch (err) {
                  setError("Erreur lors de la connexion Google");
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" />
              <span>Se connecter avec Google</span>
            </button>

            <div className="auth-footer-elite">
              <span>Pas encore de compte ?</span>
              <Link to="/register" className="elite-link">Rejoindre l'élite</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

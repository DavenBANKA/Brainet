import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import NeuronBackground from '../components/NeuronBackground';
import { isIOSNativeShell } from '../utils/nativeShell';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  // Apple 4.8 : pas de Google Sign-In sans Sign in with Apple en équivalent.
  const hideGoogleLogin = isIOSNativeShell();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const afterLoginPath = (() => {
    const r = searchParams.get('redirect');
    if (r && r.startsWith('/') && !r.startsWith('//')) return r;
    return '/dashboard';
  })();

  const accountExistsHint = searchParams.get('message') === 'account_exists';

  useEffect(() => {
    const e = searchParams.get('email');
    if (e && e.includes('@')) {
      setEmail(decodeURIComponent(e.trim()));
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate(afterLoginPath);
    } catch (err) {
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

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      const result = await loginWithGoogle();
      
      if (result?.redirecting) {
        console.log('🔄 Redirection vers Google en cours...');
        return;
      }
      
      navigate(afterLoginPath);
    } catch (err) {
      const code = err?.code || '';
      let msg = 'Erreur lors de la connexion Google';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        msg = 'Connexion annulée';
      } else if (code === 'auth/popup-blocked') {
        msg = 'Popup bloquée. Veuillez autoriser les popups pour ce site.';
      } else if (code === 'auth/unauthorized-domain') {
        msg = 'Ce domaine n\'est pas autorisé pour la connexion Google.';
      } else if (err?.message) {
        msg = err.message;
      }
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page elite-bg-pure">
      <div className="auth-container">
        <div className="auth-box-elite">
          <div className="auth-logo-center">
            <img src="/blo.png" alt="Brainet" />
          </div>

          <div className="auth-content">
            <h1>Accéder à Brainet</h1>
            <p className="auth-subtitle">Connectez-vous à votre réseau professionnel</p>

            {accountExistsHint && (
              <div className="alert-error" style={{ background: 'rgba(12, 51, 102, 0.06)', borderColor: 'rgba(12, 51, 102, 0.15)', color: '#0c3366' }}>
                <span>Un compte existe déjà avec cet e-mail. Entrez votre mot de passe pour retrouver votre espace.</span>
              </div>
            )}

            {error && (
              <div className="alert-error">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label>Email</label>
                <div className="input-with-icon">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@exemple.com"
                    required
                    autoComplete="email"
                  />
                  <Mail size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-field">
                <label>Mot de passe</label>
                <div className="input-with-icon">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Connexion…' : 'Accéder au réseau'}
              </button>
            </form>

            {!hideGoogleLogin && (
              <>
                <div className="auth-divider">
                  <span>ou</span>
                </div>

                <button
                  className="btn-google"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" />
                  <span>Se connecter avec Google</span>
                </button>
              </>
            )}

            <div className="auth-footer-elite">
              <span>Pas encore de compte ?</span>
              <Link
                to={
                  afterLoginPath !== '/dashboard'
                    ? `/register?redirect=${encodeURIComponent(afterLoginPath)}`
                    : '/register'
                }
                className="elite-link"
              >
                Rejoindre Brainet
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

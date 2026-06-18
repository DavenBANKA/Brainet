import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, User, Mail, Lock, UserPlus } from 'lucide-react';
import SEO from '../components/SEO';
import { isIOSNativeShell } from '../utils/nativeShell';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  // Apple 4.8 : pas de Google Sign-In sans Sign in with Apple en équivalent.
  const hideGoogleLogin = isIOSNativeShell();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const afterRegisterPath = (() => {
    const r = searchParams.get('redirect');
    if (r && r.startsWith('/') && !r.startsWith('//')) return r;
    return '/onboarding';
  })();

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
      await register(
        formData.firstName,
        formData.lastName,
        formData.email,
        formData.password
      );
      navigate(afterRegisterPath);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        const q =
          afterRegisterPath !== '/dashboard'
            ? `?email=${encodeURIComponent(formData.email)}&message=account_exists&redirect=${encodeURIComponent(afterRegisterPath)}`
            : `?email=${encodeURIComponent(formData.email)}&message=account_exists`;
        navigate(`/login${q}`, { replace: true });
        return;
      }
      let message = "Erreur lors de l'inscription";
      if (err.code === 'auth/weak-password') {
        message = "Le mot de passe est trop faible";
      } else if (err.code === 'auth/invalid-email') {
        message = "Email invalide";
      } else {
        message = err.message || message;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page elite-bg-pure">
      <SEO 
        title="Inscription"
        description="Rejoignez Brainet, le réseau social professionnel pour les connexions et l'excellence."
        url="https://www.lebrainet.com/register"
      />
      <div className="auth-container">
        <div className="auth-box-elite">
          <div className="auth-logo-center">
            <img src="/blo.png" alt="Brainet" />
          </div>

          <div className="auth-content">
            <h1>Rejoindre Brainet</h1>
            <p className="auth-subtitle">Le réseau professionnel de référence pour l'excellence</p>

            <div className="account-type-choice-lite">
              <button className="type-btn active">Personnel</button>
              <button className="type-btn" onClick={() => navigate('/organization/register')}>Entreprise</button>
            </div>

            {error && (
              <div className="alert-error">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-row">
                <div className="form-field">
                  <label>Prénom</label>
                  <div className="input-without-icon">
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="Prénom"
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label>Nom</label>
                  <div className="input-without-icon">
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Nom"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label>Email</label>
                <div className="input-with-icon">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="nom@exemple.com"
                    required
                  />
                  <Mail size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-field">
                <label>Mot de passe</label>
                <div className="input-with-icon">
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-field">
                <label>Confirmer le mot de passe</label>
                <div className="input-with-icon">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Création…' : (
                  <>
                    <UserPlus size={18} />
                    <span>Créer mon espace Brainet</span>
                  </>
                )}
              </button>
            </form>

            {!hideGoogleLogin && (
              <>
                <div className="auth-divider">
                  <span>ou</span>
                </div>

                <button
                  className="btn-google"
                  onClick={async () => {
                    try {
                      setLoading(true);
                      const result = await loginWithGoogle();

                      if (result?.redirecting) {
                        console.log('🔄 Redirection vers Google en cours...');
                        return;
                      }

                      navigate(afterRegisterPath);
                    } catch (err) {
                      setError("Erreur lors de la connexion Google");
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" />
                  <span>Rejoindre avec Google</span>
                </button>
              </>
            )}

            <div className="auth-footer-elite">
              <span>Déjà membre ?</span>
              <Link
                to={
                  afterRegisterPath !== '/dashboard'
                    ? `/login?redirect=${encodeURIComponent(afterRegisterPath)}`
                    : '/login'
                }
                className="elite-link"
              >
                Accéder à Brainet
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;

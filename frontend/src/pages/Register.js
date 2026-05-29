import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, User, Mail, Lock, UserPlus } from 'lucide-react';
import NeuronBackground from '../components/NeuronBackground';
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
    return '/dashboard';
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
        description="Rejoignez Brainet, le réseau social professionnel africain pour l'apprentissage et l'excellence. Créez votre compte gratuitement et accédez à des formations IA, des certifications et une communauté d'apprenants."
        url="https://www.lebrainet.com/register"
      />
      <NeuronBackground opacity={0.15} />
      <div className="auth-container">
        <div className="auth-box-elite">
          <div className="auth-logo-center">
            <img src="/blo.png" alt="Brainet" />
          </div>

          <div className="auth-content">
            <h1>Créer un compte</h1>
            <p className="auth-subtitle">Rejoignez le réseau social professionnel de référence</p>

            <div className="account-type-choice-lite">
              <button className="type-btn active">Personnel</button>
              <button className="type-btn" onClick={() => navigate('/organization/register')}>Entreprise</button>
            </div>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="firstName">Prénom</label>
                  <div className="input-without-icon">
                    <input
                      id="firstName"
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
                  <label htmlFor="lastName">Nom</label>
                  <div className="input-without-icon">
                    <input
                      id="lastName"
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
                <label htmlFor="email">Email</label>
                <div className="input-with-icon">
                  <input
                    id="email"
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
                <label htmlFor="password">Mot de passe</label>
                <div className="input-with-icon">
                  <input
                    id="password"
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
                <label htmlFor="confirmPassword">Confirmer le mot de passe</label>
                <div className="input-with-icon">
                  <input
                    id="confirmPassword"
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
                {loading ? 'Création...' : (
                  <>
                    <UserPlus size={18} />
                    <span>Créer mon compte</span>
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

                      // Si c'est une redirection (mobile), ne pas naviguer tout de suite
                      if (result?.redirecting) {
                        console.log('🔄 Redirection vers Google en cours...');
                        // La page va se recharger après la redirection
                        return;
                      }

                      // Sinon (popup desktop), naviguer normalement
                      navigate(afterRegisterPath);
                    } catch (err) {
                      setError("Erreur lors de la connexion Google");
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" />
                  <span>S'inscrire avec Google</span>
                </button>
              </>
            )}

            <div className="auth-footer-elite">
              <span>Vous avez déjà un compte ?</span>
              <Link
                to={
                  afterRegisterPath !== '/dashboard'
                    ? `/login?redirect=${encodeURIComponent(afterRegisterPath)}`
                    : '/login'
                }
                className="elite-link"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </div>

        <div className="auth-back-link-center">
          <Link to="/">← Retour à l'accueil</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;

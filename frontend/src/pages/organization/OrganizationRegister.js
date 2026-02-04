import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { AlertCircle, Building2, Mail, Lock, Phone, MapPin, FileText, UserPlus, ArrowLeft } from 'lucide-react';
import NeuronBackground from '../../components/NeuronBackground';
import '../Auth.css'; // On utilise le CSS commun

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
  const { updateUser } = useAuth();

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

      const loginRes = await axios.post('/organization/login', {
        email: formData.email,
        password: formData.password
      });

      const { token, organization } = loginRes.data;
      localStorage.setItem('org_token', token);
      localStorage.setItem('organization', JSON.stringify(organization));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      updateUser(organization);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'inscription');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page elite-bg-pure">
      <NeuronBackground opacity={0.15} />
      <div className="auth-container">
        <div className="auth-box-elite">
          <div className="auth-logo-center">
            <img src="/logo.png" alt="Brainet" />
          </div>

          <div className="auth-content">
            <h1>Inscription Entreprise</h1>
            <p className="auth-subtitle">Offrez l'excellence académique à vos équipes</p>

            <div className="account-type-choice-lite">
              <button className="type-btn" onClick={() => navigate('/register')}>Étudiant</button>
              <button className="type-btn active">Entreprise</button>
            </div>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label htmlFor="name">Nom de l'entreprise</label>
                <div className="input-with-icon">
                  <input
                    id="name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ex: École de l'IA"
                    required
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="email">Email professionnel</label>
                <div className="input-with-icon">
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="contact@entreprise.com"
                    required
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <div className="form-row">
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
                  <label htmlFor="confirmPassword">Confirmer</label>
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
              </div>

              <div className="form-field">
                <label htmlFor="siret">SIRET / Numéro d'entreprise</label>
                <div className="input-with-icon">
                  <input
                    id="siret"
                    type="text"
                    name="siret"
                    value={formData.siret}
                    onChange={handleChange}
                    placeholder="14 chiffres"
                  />
                  <Lock size={16} className="input-icon" />
                </div>
              </div>

              <div className="pricing-info-elite">
                <span>🚀 Pack Entreprise : <strong>100€/mois</strong></span>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? 'Création...' : (
                  <>
                    <UserPlus size={18} />
                    <span>Créer le compte entreprise</span>
                  </>
                )}
              </button>
            </form>

            <div className="auth-footer-elite">
              <span>Déjà membre ?</span>
              <Link to="/login" className="elite-link">Se connecter</Link>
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

export default OrganizationRegister;


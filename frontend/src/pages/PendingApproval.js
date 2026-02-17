import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Clock, CheckCircle, ArrowLeft, Mail, Phone, Info } from 'lucide-react';
import './PendingApproval.css';

const PendingApproval = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { organizationName, email } = location.state || {};
  const [isApproved, setIsApproved] = useState(false);

  useEffect(() => {
    if (!organizationName || !email) {
      navigate('/organization/register');
      return;
    }

    const checkStatus = async () => {
      try {
        const response = await axios.get(`/organization/status/${encodeURIComponent(email)}`);
        if (response.data.status === 'active') {
          setIsApproved(true);
          const tempPassword = localStorage.getItem('temp_password');
          if (tempPassword) {
            try {
              const loginResponse = await axios.post('/organization/login', { email, password: tempPassword });
              if (loginResponse.data.token) {
                localStorage.setItem('org_token', loginResponse.data.token);
                localStorage.setItem('organization', JSON.stringify(loginResponse.data.organization));
                localStorage.removeItem('temp_password');
                axios.defaults.headers.common['Authorization'] = `Bearer ${loginResponse.data.token}`;
                setTimeout(() => navigate('/organization/dashboard'), 1000);
                return;
              }
            } catch (err) { console.error(err); }
          }
          localStorage.removeItem('temp_password');
          setTimeout(() => navigate('/organization/login', { state: { email } }), 1500);
        } else if (response.data.status === 'rejected') {
          navigate('/organization/register');
        }
      } catch (err) { console.error(err); }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, [organizationName, email, navigate]);

  if (!organizationName) return null;

  return (
    <div className="pending-approval-page">
      <div className="pending-approval-card">
        <div className="pending-logo">
          <img src="/logo.png" alt="Brainet" />
        </div>

        <div className="pending-icon">
          {isApproved ? <CheckCircle size={80} className="success-icon" /> : <Clock size={80} />}
        </div>

        <h1>{isApproved ? 'Accès validé !' : 'Vérification en cours'}</h1>

        <div className="pending-message">
          <p>Compte : <strong>{organizationName}</strong></p>
          <p>{isApproved
            ? 'Votre organisation a été approuvée par nos services.'
            : 'Nos équipes auditent actuellement votre demande d\'accès entreprise.'}
          </p>
        </div>

        <div className="pending-steps">
          <div className="step completed">
            <div className="step-icon"><CheckCircle size={20} /></div>
            <div className="step-content">
              <h3>Dossier complet</h3>
              <p>Formulaire reçu et validé</p>
            </div>
          </div>

          <div className={`step ${isApproved ? 'completed' : 'active'}`}>
            <div className="step-icon">{isApproved ? <CheckCircle size={20} /> : <Info size={20} />}</div>
            <div className="step-content">
              <h3>Audit de sécurité</h3>
              <p>Examen des informations fournies</p>
            </div>
          </div>

          <div className={`step ${isApproved ? 'active' : ''}`}>
            <div className="step-icon"><Clock size={20} /></div>
            <div className="step-content">
              <h3>Activation finale</h3>
              <p>Génération de vos clefs d'accès</p>
            </div>
          </div>
        </div>

        <div className="pending-info">
          <div className="info-box">
            <h3>Support Direct</h3>
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}><Mail size={14} /> support@lebrainet.com</p>
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Phone size={14} /> +228 91596788</p>
          </div>
          <div className="info-box">
            <h3>Prochaines étapes</h3>
            <p>Une fois approuvé, vous pourrez générer des codes d'accès illimités pour vos collaborateurs.</p>
          </div>
        </div>

        <button className="premium-button" style={{ marginTop: '3rem', background: 'transparent', border: '1px solid var(--glass-border)' }} onClick={() => navigate('/')}>
          <ArrowLeft size={18} />
          Retour é  l'accueil
        </button>
      </div>
    </div>
  );
};

export default PendingApproval;


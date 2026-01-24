import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Clock, CheckCircle, ArrowLeft } from 'lucide-react';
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

    // Vérifier le statut toutes les 3 secondes
    const checkStatus = async () => {
      try {
        // Vérifier le statut via la nouvelle route dédiée
        const response = await axios.get(`/organization/status/${encodeURIComponent(email)}`);

        if (response.data.status === 'active') {
          // Organisation approuvée !
          setIsApproved(true);
          
          // Essayer de se connecter automatiquement avec le mot de passe temporaire
          const tempPassword = localStorage.getItem('temp_password');
          
          if (tempPassword) {
            try {
              // Connexion automatique
              const loginResponse = await axios.post('/organization/login', {
                email,
                password: tempPassword
              });

              if (loginResponse.data.token) {
                // Sauvegarder le token et les infos
                localStorage.setItem('org_token', loginResponse.data.token);
                localStorage.setItem('organization', JSON.stringify(loginResponse.data.organization));
                localStorage.removeItem('temp_password');
                axios.defaults.headers.common['Authorization'] = `Bearer ${loginResponse.data.token}`;
                
                // Rediriger vers le dashboard après 1 seconde
                setTimeout(() => {
                  navigate('/organization/dashboard');
                }, 1000);
                return;
              }
            } catch (loginError) {
              console.error('Erreur de connexion automatique:', loginError);
            }
          }
          
          // Si pas de mot de passe temporaire ou échec de connexion, rediriger vers login
          localStorage.removeItem('temp_password');
          setTimeout(() => {
            navigate('/organization/login', {
              state: {
                message: 'Votre compte a été approuvé ! Veuillez vous connecter.',
                email: email
              }
            });
          }, 1500);
        } else if (response.data.status === 'rejected') {
          // Organisation rejetée
          alert('Votre demande a été rejetée. Veuillez contacter le support.');
          navigate('/organization/register');
        }
        // Sinon, continuer à attendre (status === 'pending')
      } catch (error) {
        console.error('Erreur lors de la vérification du statut:', error);
        // Continuer à attendre en cas d'erreur
      }
    };

    // Première vérification
    checkStatus();

    // Vérifier toutes les 3 secondes (plus rapide)
    const interval = setInterval(checkStatus, 3000);

    return () => clearInterval(interval);
  }, [organizationName, email, navigate]);

  if (!organizationName) {
    return null;
  }

  return (
    <div className="pending-approval-page">
      <div className="pending-approval-container">
        <div className="pending-approval-card">
          {/* Logo */}
          <div className="pending-logo">
            <img src="/logo.png" alt="Intelli Logo" />
          </div>

          {/* Icône d'attente ou de succès */}
          <div className="pending-icon">
            {isApproved ? <CheckCircle size={64} className="success-icon" /> : <Clock size={64} />}
          </div>

          {/* Message principal */}
          <h1>{isApproved ? 'Compte approuvé !' : 'Demande en cours de traitement'}</h1>
          
          <div className="pending-message">
            {isApproved ? (
              <>
                <p className="message-main">
                  Félicitations <strong>{organizationName}</strong> !
                </p>
                <p className="message-secondary">
                  Votre compte a été approuvé avec succès.
                </p>
                <p className="message-auto-redirect">
                  Redirection vers votre espace entreprise...
                </p>
              </>
            ) : (
              <>
                <p className="message-main">
                  Merci pour votre inscription, <strong>{organizationName}</strong> !
                </p>
                <p className="message-secondary">
                  Votre demande a été transmise au bureau exécutif d'Intelli et est actuellement en cours d'examen.
                </p>
                <p className="message-auto-redirect">
                  Cette page se mettra à jour automatiquement dès l'approbation de votre compte.
                </p>
              </>
            )}
          </div>

          {/* Étapes */}
          <div className="pending-steps">
            <div className="step completed">
              <div className="step-icon">
                <CheckCircle size={24} />
              </div>
              <div className="step-content">
                <h3>Inscription effectuée</h3>
                <p>Votre compte a été créé avec succès</p>
              </div>
            </div>

            <div className="step-line"></div>

            <div className={`step ${isApproved ? 'completed' : 'active'}`}>
              <div className="step-icon">
                {isApproved ? <CheckCircle size={24} /> : <Clock size={24} />}
              </div>
              <div className="step-content">
                <h3>Vérification en cours</h3>
                <p>Notre équipe examine votre demande</p>
              </div>
            </div>

            <div className="step-line"></div>

            <div className={`step ${isApproved ? 'active' : ''}`}>
              <div className="step-icon">
                <CheckCircle size={24} />
              </div>
              <div className="step-content">
                <h3>Redirection automatique</h3>
                <p>Accès à votre espace entreprise</p>
              </div>
            </div>
          </div>

          {/* Informations */}
          <div className="pending-info">
            <div className="info-box">
              <h3>Que se passe-t-il ensuite ?</h3>
              <ul>
                <li>Notre équipe vérifie les informations de votre entreprise</li>
                <li>Dès l'approbation, vous serez automatiquement redirigé</li>
                <li>Vous pourrez accéder immédiatement à votre espace entreprise</li>
                <li>Vous recevrez votre code d'accès pour vos employés</li>
              </ul>
            </div>

            <div className="info-box highlight">
              <h3>Besoin d'aide ?</h3>
              <p>
                Si vous avez des questions, contactez-nous :
              </p>
              <div className="contact-info">
                <p><strong>Email :</strong> lyondaven@gmail.com</p>
                <p><strong>Téléphone :</strong> +228 91596788</p>
              </div>
            </div>
          </div>

          {/* Bouton retour */}
          <button 
            className="btn-back-home"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={20} />
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
};

export default PendingApproval;

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, UserPlus } from 'lucide-react';
import './RequireAuth.css';

/**
 * Affiche le même cadre visuel que l’app mais invite à se connecter
 * (au lieu de rediriger silencieusement vers /login).
 */
const RequireAuth = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const redirect = `${location.pathname}${location.search || ''}`;

  if (loading) {
    return (
      <div className="require-auth-loading" aria-busy="true">
        <div className="require-auth-loading__dot" />
      </div>
    );
  }

  if (!user) {
    const loginTo = `/login?redirect=${encodeURIComponent(redirect)}`;
    const registerTo = `/register?redirect=${encodeURIComponent(redirect)}`;

    return (
      <div className="require-auth-page">
        <div className="require-auth-card">
          <h1 className="require-auth-title">Connexion requise</h1>
          <p className="require-auth-text">
            Connectez-vous pour accéder à cette page ou réaliser cette action. Vous utiliserez le même compte sur tous vos
            appareils.
          </p>
          <div className="require-auth-actions">
            <Link to={loginTo} className="require-auth-btn require-auth-btn--primary">
              <LogIn size={18} />
              Se connecter
            </Link>
            <Link to={registerTo} className="require-auth-btn require-auth-btn--secondary">
              <UserPlus size={18} />
              Créer un compte
            </Link>
          </div>
          <Link to="/dashboard" className="require-auth-back">
            ← Retour au fil
          </Link>
        </div>
      </div>
    );
  }

  return children;
};

export default RequireAuth;

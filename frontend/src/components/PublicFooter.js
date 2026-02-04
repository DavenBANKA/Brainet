import React from 'react';
import { Link } from 'react-router-dom';
import './PublicFooter.css';

const PublicFooter = () => {
  return (
    <footer className="footer-pro">
      <div className="footer-grid">
        <div className="footer-brand">
          <img src="/logo.png" alt="Brainet Logo" />
          <p>L'intelligence artificielle au service de l'excellence humaine. Brainet redéfinit les frontières de l'apprentissage.</p>
        </div>

        <div className="footer-nav">
          <div className="f-col">
            <h5>NAVIGATION</h5>
            <Link to="/" target="_blank" rel="noopener noreferrer">Accueil</Link>
            <Link to="/vision" target="_blank" rel="noopener noreferrer">Vision</Link>
            <Link to="/help-center" target="_blank" rel="noopener noreferrer">Aide</Link>
          </div>

          <div className="f-col">
            <h5>LÉGAL</h5>
            <Link to="/terms" target="_blank" rel="noopener noreferrer">Conditions générales</Link>
            <Link to="/privacy" target="_blank" rel="noopener noreferrer">Confidentialité</Link>
            <Link to="/accessibility" target="_blank" rel="noopener noreferrer">Accessibilité</Link>
          </div>

          <div className="f-col">
            <h5>ASSISTANCE</h5>
            <Link to="/customer-support" target="_blank" rel="noopener noreferrer">Assistance clientèle</Link>
            <Link to="/about" target="_blank" rel="noopener noreferrer">Infos</Link>
            <Link to="/ad-preferences" target="_blank" rel="noopener noreferrer">Préférences Pubs</Link>
          </div>

          <div className="f-col">
            <h5>SOLUTIONS</h5>
            <Link to="/solutions/entreprises" target="_blank" rel="noopener noreferrer">Solutions professionnelles</Link>
            <Link to="/advertising" target="_blank" rel="noopener noreferrer">Publicité</Link>
            <Link to="/download" target="_blank" rel="noopener noreferrer">Téléchargez l'application</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Brainet Corporation - Excellence institutionnelle</p>
      </div>
    </footer>
  );
};

export default PublicFooter;

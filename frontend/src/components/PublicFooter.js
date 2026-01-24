import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './PublicFooter.css';

const PublicFooter = () => {
  const navigate = useNavigate();

  return (
    <footer className="landing-footer">
      <div className="footer-content">
        <div className="footer-section">
          <div className="footer-logo">
            <img src="/logo.png" alt="Logo" style={{ height: '160px', width: 'auto', objectFit: 'contain' }} />
          </div>
        </div>
        <div className="footer-section">
          <h4>Produit</h4>
          <a href="/#features" onClick={(e) => { e.preventDefault(); navigate('/'); setTimeout(() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }), 100); }}>
            Fonctionnalités
          </a>
          <a href="/#how-it-works" onClick={(e) => { e.preventDefault(); navigate('/'); setTimeout(() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }), 100); }}>
            Comment ça marche
          </a>
        </div>
        <div className="footer-section">
          <h4>Solutions</h4>
          <Link to="/vision">Notre Vision</Link>
          <Link to="/mission">Notre Mission</Link>
          <Link to="/values">Nos Valeurs</Link>
          <Link to="/team">Notre Équipe</Link>
        </div>
        <div className="footer-section">
          <h4>Entreprise</h4>
          <Link to="/about">À propos</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/careers">Carrières</Link>
        </div>
        <div className="footer-section">
          <h4>Support</h4>
          <Link to="/help-center">Centre d'aide</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/status">Statut</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© 2026 Intelli. Tous droits réservés.</p>
        <div className="footer-links">
          <Link to="/privacy">Confidentialité</Link>
          <Link to="/terms">Conditions</Link>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;

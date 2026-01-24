import React from 'react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const Privacy = () => {
  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Politique de confidentialité</h1>
          <p>Dernière mise à jour : 19 Janvier 2026</p>
        </div>
      </div>

      <div className="info-content legal-content">
        <section className="info-section">
          <h2>1. Introduction</h2>
          <p>
            Chez Intelli, nous prenons très au sérieux la protection de vos données personnelles. 
            Cette politique de confidentialité explique comment nous collectons, utilisons et protégeons 
            vos informations lorsque vous utilisez notre plateforme.
          </p>
        </section>

        <section className="info-section">
          <h2>2. Données collectées</h2>
          <p>Nous collectons les informations suivantes :</p>
          <ul>
            <li><strong>Informations de compte :</strong> nom, prénom, email, mot de passe (crypté)</li>
            <li><strong>Données d'apprentissage :</strong> progression, résultats, certificats</li>
            <li><strong>Données techniques :</strong> adresse IP, type de navigateur, système d'exploitation</li>
            <li><strong>Cookies :</strong> pour améliorer votre expérience utilisateur</li>
          </ul>
        </section>

        <section className="info-section">
          <h2>3. Utilisation des données</h2>
          <p>Vos données sont utilisées pour :</p>
          <ul>
            <li>Fournir et améliorer nos services</li>
            <li>Personnaliser votre expérience d'apprentissage</li>
            <li>Générer vos certificats de réussite</li>
            <li>Communiquer avec vous sur votre progression</li>
            <li>Assurer la sécurité de la plateforme</li>
          </ul>
        </section>

        <section className="info-section">
          <h2>4. Protection des données</h2>
          <p>
            Nous mettons en œuvre des mesures de sécurité techniques et organisationnelles 
            pour protéger vos données contre tout accès non autorisé, perte ou altération.
          </p>
        </section>

        <section className="info-section">
          <h2>5. Vos droits</h2>
          <p>Vous avez le droit de :</p>
          <ul>
            <li>Accéder à vos données personnelles</li>
            <li>Rectifier vos informations</li>
            <li>Supprimer votre compte et vos données</li>
            <li>Exporter vos données</li>
            <li>Vous opposer au traitement de vos données</li>
          </ul>
        </section>

        <section className="info-section">
          <h2>6. Contact</h2>
          <p>
            Pour toute question concernant cette politique de confidentialité, 
            contactez-nous à : <a href="mailto:lyondaven@gmail.com">lyondaven@gmail.com</a>
          </p>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
};

export default Privacy;

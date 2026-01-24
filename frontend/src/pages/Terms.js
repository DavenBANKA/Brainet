import React from 'react';
import PublicNav from '../components/PublicNav';
import PublicFooter from '../components/PublicFooter';
import './InfoPages.css';

const Terms = () => {
  return (
    <div className="info-page">
      <PublicNav />
      
      <div className="info-hero">
        <div className="info-hero-content">
          <h1>Conditions d'utilisation</h1>
          <p>Dernière mise à jour : 19 Janvier 2026</p>
        </div>
      </div>

      <div className="info-content legal-content">
        <section className="info-section">
          <h2>1. Acceptation des conditions</h2>
          <p>
            En accédant et en utilisant la plateforme Intelli, vous acceptez d'être lié par 
            ces conditions d'utilisation. Si vous n'acceptez pas ces conditions, veuillez ne pas 
            utiliser notre service.
          </p>
        </section>

        <section className="info-section">
          <h2>2. Description du service</h2>
          <p>
            Intelli est une plateforme d'apprentissage en ligne qui utilise l'intelligence artificielle 
            pour générer des cours personnalisés. Nous proposons des formations de 30 jours avec modules 
            quotidiens, évaluations et certificats de réussite.
          </p>
        </section>

        <section className="info-section">
          <h2>3. Compte utilisateur</h2>
          <ul>
            <li>Vous devez créer un compte pour accéder aux services</li>
            <li>Vous êtes responsable de la confidentialité de vos identifiants</li>
            <li>Vous devez fournir des informations exactes et à jour</li>
            <li>Un compte par personne uniquement</li>
            <li>Vous devez avoir au moins 16 ans pour créer un compte</li>
          </ul>
        </section>

        <section className="info-section">
          <h2>4. Utilisation acceptable</h2>
          <p>Vous vous engagez à ne pas :</p>
          <ul>
            <li>Utiliser la plateforme à des fins illégales</li>
            <li>Partager votre compte avec d'autres personnes</li>
            <li>Tenter d'accéder aux systèmes de manière non autorisée</li>
            <li>Copier ou redistribuer le contenu des cours</li>
            <li>Perturber le fonctionnement de la plateforme</li>
          </ul>
        </section>

        <section className="info-section">
          <h2>5. Propriété intellectuelle</h2>
          <p>
            Tout le contenu de la plateforme (cours, design, code, logos) est la propriété 
            d'Intelli et est protégé par les lois sur la propriété intellectuelle.
          </p>
        </section>

        <section className="info-section">
          <h2>6. Certificats</h2>
          <p>
            Les certificats sont délivrés aux étudiants ayant obtenu une note finale d'au moins 60%. 
            Ils attestent de la réussite du cours mais ne constituent pas un diplôme officiel reconnu par l'État.
          </p>
        </section>

        <section className="info-section">
          <h2>7. Limitation de responsabilité</h2>
          <p>
            Intelli ne peut être tenu responsable des dommages directs ou indirects résultant 
            de l'utilisation ou de l'impossibilité d'utiliser la plateforme.
          </p>
        </section>

        <section className="info-section">
          <h2>8. Modifications</h2>
          <p>
            Nous nous réservons le droit de modifier ces conditions à tout moment. 
            Les modifications seront effectives dès leur publication sur la plateforme.
          </p>
        </section>

        <section className="info-section">
          <h2>9. Contact</h2>
          <p>
            Pour toute question concernant ces conditions, contactez-nous à : 
            <a href="mailto:lyondaven@gmail.com">lyondaven@gmail.com</a>
          </p>
        </section>
      </div>

      <PublicFooter />
    </div>
  );
};

export default Terms;

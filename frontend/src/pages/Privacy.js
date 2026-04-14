import React from 'react';
import { Shield } from 'lucide-react';
import SEO from '../components/SEO';
import PublicNav from '../components/PublicNav';
import PublicLegalStrip from '../components/PublicLegalStrip';
import './SolutionPages.css';

const Privacy = () => {
  return (
    <div className="info-page-pro">
      <SEO 
        title="Politique de Confidentialité"
        description="Politique de confidentialité Brainet : protection des données personnelles, sécurité RGPD, chiffrement AES-256. Vos informations sont protégées."
        url="https://www.lebrainet.com/privacy"
      />
      <PublicNav />
      {/* º LEGAL HERO */}
      <header className="info-hero-hq">
        <div className="hq-bg-mask">
          <div className="hq-gradient-mask" style={{ background: 'var(--bg-tertiary)' }}></div>
        </div>
        <div className="container-hq">
          <div className="badge-hq-elite">
            <Shield size={12} />
            <span>GOUVERNANCE DES DONNÉES</span>
          </div>
          <h1>Politique de <span>Confidentialité</span>.</h1>
          <p className="hq-lead">Dernière mise à jour : 19 Janvier 2026. L'intégrité de vos informations est la clé de voûte de notre architecture.</p>
        </div>
      </header>

      {/* œÅ" LEGAL CONTENT */}
      <section className="content-section-hq">
        <div className="container-hq">
          <div className="legal-matrix-hq">
            {/* Box 1 */}
            <div className="legal-card-pro">
              <h2>1. Principes de Souveraineté</h2>
              <p>Chez Brainet, nous considérons la donnée personnelle comme une extension de l'identité intellectuelle. Notre protocole Brainet-Guard garantit que vous restez l'unique souverain de vos informations lors de votre ascension académique.</p>
            </div>

            {/* Box 2 */}
            <div className="legal-card-pro">
              <h2>2. Nature de l'Audit (Données Collectées)</h2>
              <ul>
                <li><strong>Identité Digitale :</strong> Nom, structure de compte et vecteurs de contact cryptés.</li>
                <li><strong>Empreintes Cognitives :</strong> Données de progression, analyses de performance pour le recalibrage de l'IA.</li>
                <li><strong>Métriques de Session :</strong> Logs techniques sécurisés pour l'optimisation des flux.</li>
              </ul>
            </div>

            {/* Box 3 */}
            <div className="legal-card-pro">
              <h2>3. Protocoles de Sécurité</h2>
              <p>Toutes les données sont traitées via un pipeline de chiffrement AES-256. L'accès aux bases de données est restreint par une authentification multi-facteurs stricte au sein de nos infrastructures.</p>
            </div>

            {/* Box 4 */}
            <div className="legal-card-pro">
              <h2>4. Droits des Apprenants</h2>
              <p>Conformément aux standards RGPD et aux normes de gouvernance internationales, vous disposez d'un droit d'accès, de rectification et d'effacement total de votre profil sur simple validation d'identité.</p>
            </div>

            <div className="text-center-pro" style={{ marginTop: '4rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>Pour toute demande spécifique : <a href="mailto:contact@lebrainet.com" style={{ color: 'var(--accent-primary)', fontWeight: 800 }}>contact@lebrainet.com</a></p>
            </div>
          </div>
        </div>
      </section>

      <PublicLegalStrip />
    </div>
  );
};

export default Privacy;

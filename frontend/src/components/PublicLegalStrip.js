import React from 'react';
import { Link } from 'react-router-dom';
import './PublicLegalStrip.css';

const LINKS = [
  { to: '/vision', label: 'Vision' },
  { to: '/help-center', label: 'Aide' },
  { to: '/terms', label: 'Conditions' },
  { to: '/privacy', label: 'Confidentialité' },
  { to: '/accessibility', label: 'Accessibilité' },
  { to: '/customer-support', label: 'Assistance' },
  { to: '/about', label: 'Infos' },
  { to: '/ad-preferences', label: 'Préférences Pubs' },
  { to: '/advertising', label: 'Publicité' },
];

const PublicLegalStrip = () => (
  <div className="public-legal-strip" role="navigation" aria-label="Liens institutionnels">
    <div className="public-legal-strip__inner">
      {LINKS.map((item, i) => (
        <React.Fragment key={item.to}>
          {i > 0 && <span className="public-legal-strip__dot" aria-hidden />}
          <Link to={item.to} className="public-legal-strip__link">
            {item.label}
          </Link>
        </React.Fragment>
      ))}
    </div>
  </div>
);

export default PublicLegalStrip;

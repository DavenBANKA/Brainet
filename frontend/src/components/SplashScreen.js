import React from 'react';
import './SplashScreen.css';

/**
 * Écran de lancement façon Instagram : fond blanc plein, logo centré, sans animation.
 */
const SplashScreen = () => {
  return (
    <div className="splash-screen splash-screen--instagram">
      <div className="splash-content splash-content--instagram">
        <img
          src={`${process.env.PUBLIC_URL || ''}/blo.png`}
          alt=""
          className="splash-logo-instagram"
          decoding="async"
        />
      </div>
      <footer className="splash-from-strip" aria-hidden>
        <div className="splash-from-stack">
          <span className="splash-from-prefix">from</span>
          <img 
            src={`${process.env.PUBLIC_URL || ''}/images/logo3.png`} 
            alt="Brainet" 
            className="splash-from-logo" 
          />
        </div>
      </footer>
    </div>
  );
};

export default SplashScreen;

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
          src={`${process.env.PUBLIC_URL || ''}/logo.png`}
          alt=""
          className="splash-logo-instagram"
          decoding="async"
        />
      </div>
      <footer className="splash-from-strip" aria-hidden>
        <div className="splash-from-stack">
          <span className="splash-from-prefix">from</span>
          <span className="splash-from-brainet" translate="no">
            Brainet
          </span>
        </div>
      </footer>
    </div>
  );
};

export default SplashScreen;

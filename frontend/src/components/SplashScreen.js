import React, { useEffect } from 'react';
import './SplashScreen.css';

/**
 * Écran de lancement façon Instagram : fond blanc plein, logo centré, sans animation.
 * Au montage, on retire le splash HTML natif (visible même sans connexion).
 */
const SplashScreen = () => {
  useEffect(() => {
    // Retire le splash HTML statique dès que React a pris le relais
    if (window.__removeSplash) window.__removeSplash();
  }, []);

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
          <span className="splash-from-brainet" translate="no">
            Brainet
          </span>
        </div>
      </footer>
    </div>
  );
};

export default SplashScreen;

import React from 'react';
import RouteTransitionLoader, { BrainetLoadCard } from './RouteTransitionLoader';
import './SplashScreen.css';
import './RouteTransitionLoader.css';

/**
 * Écran d’attente auth initial : même langage visuel que le chargement in-app
 * (barre en haut + spinner), sans logo marketing — évite le double écran sur PWA mobile.
 */
const SplashScreen = () => {
    return (
        <div className="splash-app-boot" role="status" aria-live="polite" aria-label="Chargement de l’application">
            <RouteTransitionLoader />
            <div className="splash-app-boot__center">
                <BrainetLoadCard message="Chargement…" />
            </div>
        </div>
    );
};

export default SplashScreen;

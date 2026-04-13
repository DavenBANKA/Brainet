import React from 'react';
import './RouteTransitionLoader.css';

/**
 * Chargement inline sobre (pages Messages, groupes, notifications, etc.)
 */
export function BrainetLoadCard({ message = 'Chargement…', title }) {
    return (
        <div className="brainet-load-inline" role="status" aria-live="polite">
            <div className="brainet-load-spinner" aria-hidden />
            {title ? <p className="brainet-load-title">{title}</p> : null}
            <p className="brainet-load-msg">{message}</p>
        </div>
    );
}

/**
 * Barre fine en haut de l’écran lors d’un changement de route (style « app pro »).
 */
const RouteTransitionLoader = () => (
    <div
        className="route-tl-root"
        role="progressbar"
        aria-busy="true"
        aria-label="Chargement de la page"
    >
        <div className="route-tl-track" aria-hidden>
            <div className="route-tl-indeterminate" />
        </div>
    </div>
);

export default RouteTransitionLoader;

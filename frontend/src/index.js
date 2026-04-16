import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './publicPageSurface.css';
import './theme.css';
import './responsive.css';
import App from './App';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// PWA : en production, le service worker est requis pour l’installation (Chrome Android, critères installables).
// En développement, on le désactive pour limiter les soucis de cache avec hot reload.
if (process.env.NODE_ENV === 'production') {
  serviceWorkerRegistration.register();
} else {
  serviceWorkerRegistration.unregister();
}

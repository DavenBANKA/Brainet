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

// Register service worker for PWA functionality
// Désactivé pendant le développement pour éviter les problèmes de cache
// serviceWorkerRegistration.register();
serviceWorkerRegistration.unregister();

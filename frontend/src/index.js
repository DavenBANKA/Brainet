import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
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

<<<<<<< HEAD
serviceWorkerRegistration.register({
  onUpdate: (registration) => {
    if (registration && registration.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
});
=======
// Register service worker for PWA functionality
// Désactivé pendant le développement pour éviter les problèmes de cache
// serviceWorkerRegistration.register();
serviceWorkerRegistration.unregister();
>>>>>>> origin/main

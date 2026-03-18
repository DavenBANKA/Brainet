const { contextBridge, ipcRenderer } = require('electron');

// Exposer les APIs Electron nécessaires
contextBridge.exposeInMainWorld('electronAPI', {
  getVersion: () => ipcRenderer.invoke('app-version'),
  getName: () => ipcRenderer.invoke('app-name')
});

// Améliorer la compatibilité avec l'authentification Google
window.addEventListener('DOMContentLoaded', () => {
  // Permettre les popups pour l'authentification
  const originalOpen = window.open;
  window.open = function(url, name, specs) {
    // Laisser les popups d'auth s'ouvrir normalement
    if (url && (url.includes('accounts.google.com') || url.includes('oauth'))) {
      return originalOpen.call(this, url, name, specs);
    }
    return originalOpen.call(this, url, name, specs);
  };
});
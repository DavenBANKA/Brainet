const fs = require('fs');
const path = require('path');

console.log('🔧 Solution directe - Chargement direct du site web...\n');

function fixDirectWeb() {
  try {
    // Créer un main.js simplifié qui charge directement le site web
    const simpleMainJs = `const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const path = require('path');
const isDev = process.argv.includes('--dev');

// Configuration
const APP_URL = isDev ? 'http://localhost:3000' : 'https://www.lebrainet.com';

let mainWindow;

function createWindow() {
  // Créer la fenêtre principale
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    icon: path.join(__dirname, '../assets/icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: false, // Désactiver pour permettre l'auth Google
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'default',
    show: false,
    backgroundColor: '#ffffff'
  });

  // Charger directement le site web
  mainWindow.loadURL(APP_URL);

  // Afficher la fenêtre quand elle est prête
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Gérer la fermeture de la fenêtre
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Permettre l'ouverture de popups pour l'authentification Google
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Permettre les popups d'authentification Google
    if (url.includes('accounts.google.com') || url.includes('oauth') || url.includes('firebase')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 500,
          height: 600,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false
          }
        }
      };
    }
    
    // Autres liens s'ouvrent dans le navigateur externe
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Permettre la navigation vers les domaines d'authentification
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    const appDomain = new URL(APP_URL).hostname;
    
    // Permettre la navigation vers les domaines d'auth
    const allowedDomains = [
      appDomain,
      'localhost',
      'accounts.google.com',
      'firebase.google.com',
      'firebaseapp.com',
      'googleapis.com'
    ];
    
    const isAllowed = allowedDomains.some(domain => 
      parsedUrl.hostname === domain || parsedUrl.hostname.endsWith('.' + domain)
    );
    
    if (!isAllowed) {
      event.preventDefault();
      shell.openExternal(navigationUrl);
    }
  });

  // Gérer les erreurs de chargement
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    if (errorCode === -106) { // ERR_INTERNET_DISCONNECTED
      mainWindow.loadFile(path.join(__dirname, 'offline.html'));
    }
  });
}

// Menu de l'application
function createMenu() {
  const template = [
    {
      label: 'Fichier',
      submenu: [
        {
          label: 'Actualiser',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            if (mainWindow) {
              mainWindow.reload();
            }
          }
        },
        {
          label: 'Forcer l\\'actualisation',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.reloadIgnoringCache();
            }
          }
        },
        { type: 'separator' },
        {
          label: 'Quitter',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Édition',
      submenu: [
        { label: 'Annuler', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: 'Rétablir', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: 'Couper', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: 'Copier', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: 'Coller', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    },
    {
      label: 'Affichage',
      submenu: [
        { label: 'Plein écran', accelerator: 'F11', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'Zoom avant', accelerator: 'CmdOrCtrl+Plus', role: 'zoomin' },
        { label: 'Zoom arrière', accelerator: 'CmdOrCtrl+-', role: 'zoomout' },
        { label: 'Zoom par défaut', accelerator: 'CmdOrCtrl+0', role: 'resetzoom' }
      ]
    },
    {
      label: 'Aide',
      submenu: [
        {
          label: 'À propos de Brainet',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'À propos de Brainet',
              message: 'Brainet Desktop',
              detail: \`Version: \${app.getVersion()}\\nRéseau social professionnel pour l'apprentissage et l'excellence.\\n\\n© 2024 Brainet. Tous droits réservés.\`,
              buttons: ['OK']
            });
          }
        },
        {
          label: 'Ouvrir le site web',
          click: () => {
            shell.openExternal('https://www.lebrainet.com');
          }
        }
      ]
    }
  ];

  // Menu spécifique macOS
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { label: 'À propos de ' + app.getName(), role: 'about' },
        { type: 'separator' },
        { label: 'Services', role: 'services', submenu: [] },
        { type: 'separator' },
        { label: 'Masquer ' + app.getName(), accelerator: 'Command+H', role: 'hide' },
        { label: 'Masquer les autres', accelerator: 'Command+Shift+H', role: 'hideothers' },
        { label: 'Tout afficher', role: 'unhide' },
        { type: 'separator' },
        { label: 'Quitter', accelerator: 'Command+Q', click: () => app.quit() }
      ]
    });
  }

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Événements de l'application
app.whenReady().then(() => {
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle('app-version', () => {
  return app.getVersion();
});

ipcMain.handle('app-name', () => {
  return app.getName();
});`;

    // Sauvegarder le nouveau main.js
    fs.writeFileSync('src/main.js', simpleMainJs);
    console.log('✅ main.js simplifié créé');
    
    // Créer un preload.js minimal
    const simplePreloadJs = `const { contextBridge, ipcRenderer } = require('electron');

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
});`;

    fs.writeFileSync('src/preload.js', simplePreloadJs);
    console.log('✅ preload.js simplifié créé');
    
    // Supprimer la page d'auth qui cause des problèmes
    if (fs.existsSync('src/auth.html')) {
      fs.unlinkSync('src/auth.html');
      console.log('✅ Page d\'auth supprimée');
    }
    
    console.log('\n🎯 SOLUTION DIRECTE IMPLÉMENTÉE:');
    console.log('✅ Chargement direct du site web');
    console.log('✅ webSecurity désactivée pour permettre l\'auth Google');
    console.log('✅ Popups d\'authentification autorisées');
    console.log('✅ Navigation vers les domaines Google autorisée');
    console.log('✅ Plus de pages intermédiaires');
    
    console.log('\n🚀 ÉTAPES SUIVANTES:');
    console.log('1. npm run build-win');
    console.log('2. Installer la nouvelle version');
    console.log('3. L\'app chargera directement le site web');
    console.log('4. L\'authentification Google devrait fonctionner');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

fixDirectWeb();
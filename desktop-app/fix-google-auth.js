const fs = require('fs');
const path = require('path');

console.log('🔧 Correction de l\'authentification Google pour Electron...\n');

function fixGoogleAuth() {
  try {
    // Lire le fichier main.js
    const mainJsPath = 'src/main.js';
    let mainJs = fs.readFileSync(mainJsPath, 'utf8');
    
    console.log('📂 Lecture de main.js...');
    
    // Ajouter la gestion OAuth pour Electron
    const oauthCode = `
// Gestion OAuth pour Google
const { session } = require('electron');

// Configuration OAuth
const GOOGLE_OAUTH_URL = 'https://accounts.google.com/oauth/authorize';
const GOOGLE_CLIENT_ID = '660766549988-your-client-id.apps.googleusercontent.com'; // À configurer
const REDIRECT_URI = 'https://www.lebrainet.com/auth/callback';

// Fonction pour gérer l'authentification Google
function handleGoogleAuth() {
  const authUrl = \`\${GOOGLE_OAUTH_URL}?client_id=\${GOOGLE_CLIENT_ID}&redirect_uri=\${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=openid%20email%20profile\`;
  
  const authWindow = new BrowserWindow({
    width: 500,
    height: 600,
    show: true,
    modal: true,
    parent: mainWindow,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  
  authWindow.loadURL(authUrl);
  
  // Écouter les changements d'URL
  authWindow.webContents.on('will-redirect', (event, url) => {
    if (url.startsWith(REDIRECT_URI)) {
      const urlParams = new URL(url);
      const code = urlParams.searchParams.get('code');
      
      if (code) {
        // Envoyer le code à la fenêtre principale
        mainWindow.webContents.send('google-auth-success', code);
        authWindow.close();
      }
    }
  });
  
  authWindow.on('closed', () => {
    // Fenêtre fermée sans authentification
    mainWindow.webContents.send('google-auth-cancelled');
  });
}

// IPC handler pour l'authentification
ipcMain.handle('google-auth', () => {
  handleGoogleAuth();
});`;
    
    // Vérifier si le code OAuth n'est pas déjà présent
    if (!mainJs.includes('handleGoogleAuth')) {
      // Ajouter après les imports
      const importSection = mainJs.split('// Configuration')[0];
      const restOfFile = mainJs.split('// Configuration')[1];
      
      mainJs = importSection + oauthCode + '\n\n// Configuration' + restOfFile;
      
      console.log('✅ Code OAuth ajouté à main.js');
    } else {
      console.log('⚠️  Code OAuth déjà présent dans main.js');
    }
    
    // Modifier la gestion des liens externes pour inclure l'auth
    mainJs = mainJs.replace(
      /mainWindow\.webContents\.setWindowOpenHandler\(\({ url }\) => \{[\s\S]*?\}\);/,
      `mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Gérer les URLs d'authentification Google
    if (url.includes('accounts.google.com') || url.includes('oauth')) {
      handleGoogleAuth();
      return { action: 'deny' };
    }
    
    shell.openExternal(url);
    return { action: 'deny' };
  });`
    );
    
    // Sauvegarder le fichier modifié
    fs.writeFileSync(mainJsPath, mainJs);
    console.log('✅ main.js mis à jour avec la gestion OAuth');
    
    // Créer un script preload pour l'authentification
    const preloadAuthCode = `
const { contextBridge, ipcRenderer } = require('electron');

// Exposer les fonctions d'authentification
contextBridge.exposeInMainWorld('electronAuth', {
  // Déclencher l'authentification Google
  signInWithGoogle: () => {
    return ipcRenderer.invoke('google-auth');
  },
  
  // Écouter les événements d'authentification
  onAuthSuccess: (callback) => {
    ipcRenderer.on('google-auth-success', (event, code) => {
      callback(code);
    });
  },
  
  onAuthCancelled: (callback) => {
    ipcRenderer.on('google-auth-cancelled', () => {
      callback();
    });
  }
});

// Injecter un script dans la page web pour remplacer l'auth Google
window.addEventListener('DOMContentLoaded', () => {
  // Remplacer les boutons de connexion Google
  const script = document.createElement('script');
  script.textContent = \`
    // Override Google Sign-In for Electron
    if (window.electronAuth) {
      // Remplacer la fonction de connexion Google
      window.originalGoogleSignIn = window.googleSignIn || function() {};
      
      window.googleSignIn = function() {
        console.log('Connexion Google via Electron...');
        window.electronAuth.signInWithGoogle();
      };
      
      // Écouter les événements d'authentification
      window.electronAuth.onAuthSuccess((code) => {
        console.log('Code d\\'authentification reçu:', code);
        // Ici, vous pouvez traiter le code d'authentification
        // et l'envoyer à votre backend pour obtenir les tokens
      });
      
      window.electronAuth.onAuthCancelled(() => {
        console.log('Authentification annulée');
      });
    }
  \`;
  document.head.appendChild(script);
});`;
    
    // Mettre à jour le preload.js
    const preloadPath = 'src/preload.js';
    let preloadJs = fs.readFileSync(preloadPath, 'utf8');
    
    if (!preloadJs.includes('electronAuth')) {
      preloadJs += '\n\n' + preloadAuthCode;
      fs.writeFileSync(preloadPath, preloadJs);
      console.log('✅ preload.js mis à jour avec l\'authentification');
    }
    
    // Créer un guide de configuration
    const configGuide = `# Configuration OAuth Google pour Electron

## Problème résolu
L'authentification Google ne fonctionnait pas dans l'application Electron car :
1. Les domaines autorisés dans Google OAuth ne incluaient pas l'application desktop
2. L'authentification popup ne fonctionne pas dans Electron

## Solution implémentée
1. **Fenêtre d'authentification dédiée** : Une nouvelle fenêtre s'ouvre pour l'authentification Google
2. **Gestion des redirections** : Capture du code d'authentification après connexion
3. **Communication IPC** : Transmission sécurisée entre les fenêtres

## Configuration requise dans Google Cloud Console

1. Aller sur https://console.cloud.google.com/
2. Sélectionner le projet "brainet-de5f7"
3. Aller dans "APIs & Services" > "Credentials"
4. Modifier le client OAuth existant
5. Ajouter ces URIs de redirection autorisées :
   - https://www.lebrainet.com/auth/callback
   - https://www.lebrainet.com/auth/desktop/callback
   - http://localhost:3000/auth/callback (pour le dev)

## Test de l'authentification
1. Lancer l'application desktop
2. Cliquer sur "Se connecter avec Google"
3. Une nouvelle fenêtre s'ouvre avec Google OAuth
4. Après connexion, la fenêtre se ferme et l'utilisateur est connecté

## Fichiers modifiés
- src/main.js : Gestion OAuth et fenêtre d'authentification
- src/preload.js : Interface entre Electron et la page web

## Prochaines étapes
1. Configurer les URIs de redirection dans Google Cloud Console
2. Tester l'authentification
3. Rebuild l'application : npm run build-win
`;
    
    fs.writeFileSync('GOOGLE_AUTH_FIX.md', configGuide);
    console.log('✅ Guide de configuration créé : GOOGLE_AUTH_FIX.md');
    
    console.log('\n🎉 Correction de l\'authentification Google terminée !');
    console.log('\n📋 ÉTAPES SUIVANTES :');
    console.log('1. Configurer les URIs de redirection dans Google Cloud Console');
    console.log('2. Rebuild l\'application : npm run build-win');
    console.log('3. Tester l\'authentification Google');
    
    console.log('\n📖 Voir GOOGLE_AUTH_FIX.md pour les détails complets');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

fixGoogleAuth();
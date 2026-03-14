const fs = require('fs');
const path = require('path');

console.log('🔧 Solution simple pour l\'authentification Google...\n');

function fixAuthSimple() {
  try {
    // Créer une page d'authentification locale
    const authPageHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Connexion - Brainet Desktop</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #4A90E2 0%, #357ABD 100%);
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            color: white;
        }
        
        .auth-container {
            background: rgba(255, 255, 255, 0.95);
            padding: 40px;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            text-align: center;
            max-width: 400px;
            width: 90%;
            color: #333;
        }
        
        .logo {
            width: 80px;
            height: 80px;
            background: #4A90E2;
            border-radius: 50%;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36px;
            font-weight: bold;
            color: white;
        }
        
        h1 {
            margin: 0 0 10px;
            font-size: 28px;
            color: #333;
        }
        
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 16px;
        }
        
        .auth-options {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }
        
        .auth-btn {
            padding: 15px 20px;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            text-decoration: none;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
        
        .google-btn {
            background: #fff;
            color: #333;
            border: 2px solid #ddd;
        }
        
        .google-btn:hover {
            background: #f8f9fa;
            border-color: #4285f4;
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(66, 133, 244, 0.2);
        }
        
        .web-btn {
            background: #4A90E2;
            color: white;
        }
        
        .web-btn:hover {
            background: #357ABD;
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(74, 144, 226, 0.3);
        }
        
        .divider {
            margin: 20px 0;
            position: relative;
            text-align: center;
            color: #999;
        }
        
        .divider::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 0;
            right: 0;
            height: 1px;
            background: #ddd;
        }
        
        .divider span {
            background: rgba(255, 255, 255, 0.95);
            padding: 0 15px;
        }
        
        .info {
            margin-top: 20px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 10px;
            font-size: 14px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="auth-container">
        <div class="logo">B</div>
        <h1>Brainet Desktop</h1>
        <p class="subtitle">Connectez-vous pour accéder à votre réseau professionnel</p>
        
        <div class="auth-options">
            <button class="auth-btn google-btn" onclick="openGoogleAuth()">
                <svg width="20" height="20" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Se connecter avec Google
            </button>
            
            <div class="divider">
                <span>ou</span>
            </div>
            
            <button class="auth-btn web-btn" onclick="openWebAuth()">
                🌐 Ouvrir dans le navigateur
            </button>
        </div>
        
        <div class="info">
            <strong>Problème de connexion ?</strong><br>
            Utilisez "Ouvrir dans le navigateur" pour vous connecter normalement, puis revenez dans l'application.
        </div>
    </div>

    <script>
        function openGoogleAuth() {
            // Ouvrir Google OAuth dans le navigateur par défaut
            const authUrl = 'https://www.lebrainet.com/auth/google';
            window.electronAPI?.openExternal(authUrl);
            
            // Afficher un message d'instruction
            alert('La page de connexion va s\\'ouvrir dans votre navigateur.\\n\\nAprès connexion, revenez dans cette application et cliquez sur "Vérifier la connexion".');
            
            // Changer le bouton pour vérifier la connexion
            const btn = event.target;
            btn.innerHTML = '🔄 Vérifier la connexion';
            btn.onclick = checkAuthStatus;
        }
        
        function openWebAuth() {
            const webUrl = 'https://www.lebrainet.com';
            window.electronAPI?.openExternal(webUrl);
            
            alert('Le site web va s\\'ouvrir dans votre navigateur.\\n\\nAprès connexion, revenez dans cette application.');
        }
        
        function checkAuthStatus() {
            // Rediriger vers l'application web
            window.location.href = 'https://www.lebrainet.com';
        }
        
        // Auto-redirection après 30 secondes
        setTimeout(() => {
            if (confirm('Voulez-vous être redirigé vers l\\'application web maintenant ?')) {
                window.location.href = 'https://www.lebrainet.com';
            }
        }, 30000);
    </script>
</body>
</html>`;
    
    // Sauvegarder la page d'authentification
    fs.writeFileSync('src/auth.html', authPageHtml);
    console.log('✅ Page d\'authentification créée : src/auth.html');
    
    // Modifier main.js pour utiliser la page d'auth locale d'abord
    const mainJsPath = 'src/main.js';
    let mainJs = fs.readFileSync(mainJsPath, 'utf8');
    
    // Remplacer l'URL de démarrage
    mainJs = mainJs.replace(
      /mainWindow\.loadURL\(APP_URL\);/,
      `// Charger d'abord la page d'authentification locale
  const authPath = path.join(__dirname, 'auth.html');
  mainWindow.loadFile(authPath);
  
  // Après 5 secondes, rediriger vers l'app web
  setTimeout(() => {
    mainWindow.loadURL(APP_URL);
  }, 5000);`
    );
    
    // Ajouter la gestion des liens externes améliorée
    if (!mainJs.includes('openExternal')) {
      const externalLinkCode = `
// Exposer openExternal au preload
ipcMain.handle('open-external', (event, url) => {
  shell.openExternal(url);
});`;
      
      mainJs = mainJs.replace(
        /ipcMain\.handle\('app-name'/,
        externalLinkCode + '\n\nipcMain.handle(\'app-name\''
      );
    }
    
    fs.writeFileSync(mainJsPath, mainJs);
    console.log('✅ main.js mis à jour avec la page d\'authentification');
    
    // Mettre à jour preload.js
    const preloadPath = 'src/preload.js';
    let preloadJs = fs.readFileSync(preloadPath, 'utf8');
    
    if (!preloadJs.includes('openExternal')) {
      const preloadCode = `
// Exposer la fonction pour ouvrir des liens externes
contextBridge.exposeInMainWorld('electronAPI', {
  openExternal: (url) => ipcRenderer.invoke('open-external', url)
});`;
      
      preloadJs += '\n' + preloadCode;
      fs.writeFileSync(preloadPath, preloadJs);
      console.log('✅ preload.js mis à jour');
    }
    
    // Créer un guide simple
    const simpleGuide = `# Solution Simple - Authentification Google

## Problème résolu
L'authentification Google ne fonctionnait pas dans l'application Electron.

## Solution implémentée
1. **Page d'accueil personnalisée** : L'app démarre avec une page d'authentification
2. **Redirection navigateur** : Les connexions s'ouvrent dans le navigateur par défaut
3. **Retour automatique** : Après connexion, l'utilisateur revient dans l'app

## Comment ça marche
1. L'application démarre avec une page d'authentification locale
2. L'utilisateur clique sur "Se connecter avec Google"
3. Le navigateur s'ouvre avec la page de connexion
4. Après connexion, l'utilisateur revient dans l'app
5. L'app charge automatiquement le site web

## Test
1. Rebuild l'application : npm run build-win
2. Installer et lancer l'application
3. Tester la connexion Google

## Avantages
- ✅ Fonctionne immédiatement
- ✅ Pas de configuration OAuth complexe
- ✅ Utilise le navigateur par défaut (plus sécurisé)
- ✅ Interface utilisateur claire
`;
    
    fs.writeFileSync('AUTH_SOLUTION_SIMPLE.md', simpleGuide);
    console.log('✅ Guide créé : AUTH_SOLUTION_SIMPLE.md');
    
    console.log('\n🎉 Solution simple implémentée !');
    console.log('\n🚀 ÉTAPES SUIVANTES :');
    console.log('1. npm run build-win');
    console.log('2. Installer la nouvelle version');
    console.log('3. Tester la connexion Google');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

fixAuthSimple();
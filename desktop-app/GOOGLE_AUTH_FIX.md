# Configuration OAuth Google pour Electron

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

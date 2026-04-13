# 🔄 Guide de Redémarrage Simple

## ⚠️ Problème Actuel

L'erreur `404 Not Found` sur `/api/upload/audio` signifie que le serveur backend n'a pas chargé la nouvelle route.

## 🎯 Solution Rapide

### Étape 1: Arrêter le Backend
Dans le terminal où le backend tourne, appuyez sur:
```
Ctrl + C
```

### Étape 2: Redémarrer le Backend
```bash
cd backend
npm start
```

## 🔍 Alternative: Trouver et Tuer le Processus

Si vous ne trouvez pas le terminal du backend:

### Windows (PowerShell)
```powershell
# Trouver le processus Node sur le port 5000
netstat -ano | findstr :5000

# Tuer le processus (remplacer PID par le numéro trouvé)
taskkill /PID <PID> /F

# Redémarrer
cd backend
npm start
```

### Linux/Mac
```bash
# Trouver le processus
lsof -i :5000

# Tuer le processus
kill -9 <PID>

# Redémarrer
cd backend
npm start
```

## ✅ Vérification

Après le redémarrage, vous devriez voir dans les logs:
```
Server running on port 5000
```

Testez la messagerie:
1. Ouvrir une conversation
2. Maintenir le bouton microphone appuyé
3. Parler
4. Relâcher
5. Le vocal devrait s'uploader

## 📋 Checklist

- [ ] Backend arrêté (Ctrl+C)
- [ ] Backend redémarré (npm start)
- [ ] Logs affichent "Server running on port 5000"
- [ ] Test vocal dans la messagerie
- [ ] Pas d'erreur 404 dans la console

## 🐛 Si ça ne marche toujours pas

1. Vérifier que vous êtes dans le bon dossier:
   ```bash
   pwd  # Devrait afficher: .../Brainet/backend
   ```

2. Vérifier le fichier package.json:
   ```bash
   cat package.json | grep "start"
   ```

3. Vérifier les erreurs de syntaxe:
   ```bash
   node -c src/routes/uploadRoutes.js
   ```

4. Redémarrer complètement:
   ```bash
   # Tuer tous les processus Node
   taskkill /F /IM node.exe
   
   # Attendre 5 secondes
   
   # Redémarrer le backend
   cd backend
   npm start
   ```

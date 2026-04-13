# 🔄 Redémarrage du Backend Requis

## ⚠️ Important

Les nouvelles routes ont été ajoutées au backend:
- ✅ `POST /api/upload/audio` - Upload de vocaux audio

Pour que ces routes fonctionnent, vous devez **redémarrer le serveur backend**.

## 🚀 Comment Redémarrer

### Option 1: PM2 (Production)
```bash
cd backend
pm2 restart ecosystem.config.cjs
```

### Option 2: npm (Développement)
```bash
cd backend
# Arrêter le serveur actuel (Ctrl+C)
npm start
```

### Option 3: Redémarrage complet
```bash
cd backend
pm2 stop all
pm2 start ecosystem.config.cjs
```

## ✅ Vérification

Après le redémarrage, testez que la route fonctionne:

```bash
curl -X POST http://localhost:5000/api/upload/audio
```

Vous devriez recevoir une erreur 400 "Aucun fichier audio" (c'est normal, ça prouve que la route existe).

## 📝 Routes Disponibles

Après redémarrage, ces routes seront actives:

- `POST /api/upload/avatar` - Avatar utilisateur
- `POST /api/upload/cover` - Bannière utilisateur
- `POST /api/upload/media` - Images, vidéos, documents (posts)
- `POST /api/upload/audio` - **NOUVEAU** Vocaux audio (messagerie)
- `POST /api/upload/community-cover` - Bannière communauté
- `POST /api/upload/community-avatar` - Avatar communauté

## 🎯 Test de la Messagerie

Une fois le backend redémarré:

1. Ouvrir la messagerie
2. Maintenir appuyé sur le bouton microphone 🎤
3. Parler
4. Relâcher
5. Le vocal devrait s'uploader automatiquement

## 🐛 Dépannage

Si l'erreur 404 persiste:

1. Vérifier que le serveur est bien redémarré:
   ```bash
   pm2 logs backend
   ```

2. Vérifier les logs du serveur pour voir si la route est enregistrée:
   ```bash
   pm2 logs | grep "upload"
   ```

3. Tester manuellement la route:
   ```bash
   curl http://localhost:5000/api/upload/audio
   ```

4. Vérifier que le fichier uploadRoutes.js n'a pas d'erreurs de syntaxe:
   ```bash
   cd backend
   node -c src/routes/uploadRoutes.js
   ```

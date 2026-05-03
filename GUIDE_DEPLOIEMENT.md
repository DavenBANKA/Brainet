# Guide de Déploiement en Production

## 🚀 Déploiement Automatique

### Sur Windows (PowerShell)
```powershell
.\deploy-production.ps1
```

### Sur Linux/Mac (Bash)
```bash
chmod +x deploy-production.sh
./deploy-production.sh
```

## 📋 Ce que fait le script

1. **Pull GitHub** - Récupère les derniers changements
2. **Backend** - Installe les dépendances npm
3. **Backend** - Redémarre le serveur avec PM2
4. **Frontend** - Installe les dépendances npm
5. **Frontend** - Build pour production
6. **Statut** - Affiche l'état des services

## 🔧 Déploiement Manuel

Si tu préfères déployer manuellement :

### 1. Backend
```bash
cd backend
git pull origin main
npm install
pm2 restart Brainet-api
cd ..
```

### 2. Frontend
```bash
cd frontend
git pull origin main
npm install
npm run build
cd ..
```

## 📊 Commandes PM2 Utiles

```bash
# Voir le statut
pm2 status

# Voir les logs en temps réel
pm2 logs Brainet-api

# Redémarrer le backend
pm2 restart Brainet-api

# Redémarrer le worker
pm2 restart Brainet-worker

# Redémarrer tout
pm2 restart all

# Monitorer les processus
pm2 monit

# Arrêter tout
pm2 stop all

# Démarrer tout
pm2 start ecosystem.config.cjs --env production
```

## 🔍 Vérification après déploiement

1. **Backend** : Vérifier que l'API répond
   ```bash
   curl http://localhost:3000/health
   ```

2. **Frontend** : Vérifier que le build est à jour
   - Ouvrir le navigateur
   - Vider le cache (Ctrl+Shift+R)
   - Vérifier les nouvelles fonctionnalités

3. **Logs** : Vérifier qu'il n'y a pas d'erreurs
   ```bash
   pm2 logs Brainet-api --lines 50
   ```

## ⚠️ En cas de problème

### Le backend ne démarre pas
```bash
cd backend
pm2 logs Brainet-api --err
```

### Le frontend ne se met pas à jour
1. Vider le cache du navigateur (Ctrl+Shift+Delete)
2. Vérifier que le build s'est bien fait :
   ```bash
   cd frontend
   ls -la build/
   ```

### PM2 n'est pas installé
```bash
npm install -g pm2
```

## 📝 Notes

- Le frontend est servi depuis `backend/public` (copie du build)
- Le backend tourne sur le port 3000
- Les logs sont dans `backend/logs/`
- PM2 redémarre automatiquement en cas de crash

## 🔄 Rollback (retour en arrière)

Si le déploiement pose problème :

```bash
# Revenir au commit précédent
git log --oneline -5
git reset --hard <commit-hash>

# Redéployer
./deploy-production.sh
```

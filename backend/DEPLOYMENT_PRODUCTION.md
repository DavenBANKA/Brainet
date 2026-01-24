# 🚀 Guide de Déploiement en Production

Ce guide explique comment déployer le système de génération en arrière-plan qui fonctionne **indépendamment** du serveur de développement.

## 📋 Table des Matières

1. [Méthode 1 : PM2 (Recommandé)](#méthode-1--pm2-recommandé)
2. [Méthode 2 : Systemd (Linux)](#méthode-2--systemd-linux)
3. [Méthode 3 : Windows Service](#méthode-3--windows-service)
4. [Méthode 4 : Docker](#méthode-4--docker)
5. [Méthode 5 : Cron Job](#méthode-5--cron-job)
6. [Vérification et Monitoring](#vérification-et-monitoring)

---

## Méthode 1 : PM2 (Recommandé)

PM2 est la solution la plus simple et la plus robuste pour gérer les processus Node.js en production.

### Installation

```bash
# Installer PM2 globalement
npm install -g pm2

# Aller dans le dossier backend
cd backend
```

### Démarrage

```bash
# Démarrer tous les services (API + Worker)
pm2 start ecosystem.config.cjs --env production

# Ou démarrer uniquement le worker
pm2 start workers/backgroundWorker.js --name intelli-worker
```

### Commandes Utiles

```bash
# Voir le statut
pm2 status

# Voir les logs en temps réel
pm2 logs

# Voir les logs du worker uniquement
pm2 logs intelli-worker

# Redémarrer
pm2 restart all
pm2 restart intelli-worker

# Arrêter
pm2 stop all
pm2 stop intelli-worker

# Supprimer
pm2 delete all
pm2 delete intelli-worker

# Monitorer les performances
pm2 monit
```

### Démarrage Automatique au Boot

```bash
# Configurer PM2 pour démarrer au boot du serveur
pm2 startup

# Sauvegarder la configuration actuelle
pm2 save
```

### Avantages
✅ Redémarrage automatique en cas de crash  
✅ Gestion des logs  
✅ Monitoring intégré  
✅ Démarrage automatique au boot  
✅ Facile à utiliser  

---

## Méthode 2 : Systemd (Linux)

Pour les serveurs Linux, vous pouvez créer un service systemd.

### Créer le fichier service

```bash
sudo nano /etc/systemd/system/intelli-worker.service
```

### Contenu du fichier

```ini
[Unit]
Description=Intelli AI Background Worker
After=network.target

[Service]
Type=simple
User=votre_utilisateur
WorkingDirectory=/chemin/vers/backend
ExecStart=/usr/bin/node /chemin/vers/backend/workers/backgroundWorker.js
Restart=always
RestartSec=10
StandardOutput=append:/var/log/intelli-worker.log
StandardError=append:/var/log/intelli-worker-error.log
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

### Commandes

```bash
# Recharger systemd
sudo systemctl daemon-reload

# Démarrer le service
sudo systemctl start intelli-worker

# Activer au démarrage
sudo systemctl enable intelli-worker

# Voir le statut
sudo systemctl status intelli-worker

# Voir les logs
sudo journalctl -u intelli-worker -f

# Redémarrer
sudo systemctl restart intelli-worker

# Arrêter
sudo systemctl stop intelli-worker
```

---

## Méthode 3 : Windows Service

Pour Windows, utilisez `node-windows` pour créer un service Windows.

### Installation

```bash
npm install -g node-windows
```

### Créer le script d'installation

Créez `backend/install-windows-service.js` :

```javascript
const Service = require('node-windows').Service;
const path = require('path');

// Créer un service Windows
const svc = new Service({
  name: 'Intelli AI Worker',
  description: 'Background worker for Intelli AI platform',
  script: path.join(__dirname, 'workers', 'backgroundWorker.js'),
  nodeOptions: [
    '--harmony',
    '--max_old_space_size=4096'
  ],
  env: {
    name: 'NODE_ENV',
    value: 'production'
  }
});

// Écouter l'événement d'installation
svc.on('install', () => {
  console.log('✅ Service installé avec succès');
  svc.start();
});

// Installer le service
svc.install();
```

### Commandes

```bash
# Installer le service (en tant qu'administrateur)
node install-windows-service.js

# Gérer via Services Windows
services.msc

# Ou via PowerShell
Start-Service "Intelli AI Worker"
Stop-Service "Intelli AI Worker"
Restart-Service "Intelli AI Worker"
```

---

## Méthode 4 : Docker

Pour un déploiement containerisé.

### Créer `backend/Dockerfile.worker`

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci --only=production

# Copier le code source
COPY . .

# Exposer le port (si nécessaire)
# EXPOSE 3000

# Commande de démarrage
CMD ["node", "workers/backgroundWorker.js"]
```

### Créer `docker-compose.yml`

```yaml
version: '3.8'

services:
  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: always

  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    environment:
      - NODE_ENV=production
    restart: always
    depends_on:
      - api
```

### Commandes

```bash
# Construire et démarrer
docker-compose up -d

# Voir les logs
docker-compose logs -f worker

# Redémarrer
docker-compose restart worker

# Arrêter
docker-compose down
```

---

## Méthode 5 : Cron Job

Pour une exécution périodique simple (moins robuste).

### Créer un script wrapper

`backend/run-worker-once.sh` :

```bash
#!/bin/bash
cd /chemin/vers/backend
node workers/backgroundWorker.js >> /var/log/intelli-worker.log 2>&1
```

### Configurer le cron

```bash
# Éditer le crontab
crontab -e

# Ajouter cette ligne (exécution toutes les heures)
0 * * * * /chemin/vers/backend/run-worker-once.sh

# Ou toutes les 30 minutes
*/30 * * * * /chemin/vers/backend/run-worker-once.sh
```

⚠️ **Note** : Cette méthode n'est pas recommandée car le worker est conçu pour tourner en continu, pas par exécutions ponctuelles.

---

## Vérification et Monitoring

### Vérifier que le worker fonctionne

```bash
# Avec PM2
pm2 logs intelli-worker

# Avec systemd
sudo journalctl -u intelli-worker -f

# Vérifier les processus
ps aux | grep backgroundWorker
```

### Vérifier dans la base de données

```sql
-- Vérifier les cours générés aujourd'hui
SELECT * FROM daily_featured_courses 
WHERE featured_date = CURRENT_DATE;

-- Vérifier les modules récemment générés
SELECT course_id, day_number, title, created_at 
FROM daily_modules 
ORDER BY created_at DESC 
LIMIT 10;

-- Vérifier les progressions mises à jour
SELECT id, student_id, current_day, created_at 
FROM enrollments 
WHERE status = 'active';
```

### Logs

Les logs sont stockés dans :
- PM2 : `~/.pm2/logs/`
- Systemd : `/var/log/` ou `journalctl`
- Windows : Event Viewer
- Docker : `docker-compose logs`

---

## 🎯 Recommandations Production

### Configuration Optimale

1. **Utiliser PM2** pour la gestion des processus
2. **Configurer le démarrage automatique** au boot
3. **Monitorer les logs** régulièrement
4. **Configurer des alertes** en cas de crash
5. **Sauvegarder les logs** (rotation)

### Variables d'Environnement

Créez un fichier `.env.production` :

```env
NODE_ENV=production
PORT=3000
SUPABASE_URL=votre_url
SUPABASE_KEY=votre_key
GEMINI_API_KEY=votre_key
```

### Monitoring Avancé

Pour un monitoring professionnel, utilisez :
- **PM2 Plus** (monitoring cloud)
- **Prometheus + Grafana**
- **New Relic**
- **DataDog**

---

## 🔧 Dépannage

### Le worker ne démarre pas

```bash
# Vérifier les erreurs
pm2 logs intelli-worker --err

# Vérifier les dépendances
cd backend
npm install

# Vérifier les permissions
chmod +x workers/backgroundWorker.js
```

### Le worker crash régulièrement

```bash
# Augmenter la mémoire
pm2 start workers/backgroundWorker.js --max-memory-restart 1G

# Vérifier les logs d'erreur
pm2 logs intelli-worker --err --lines 100
```

### Les modules ne se génèrent pas

```bash
# Tester manuellement
cd backend
node workers/backgroundWorker.js

# Vérifier la connexion Supabase
node -e "import('./src/config/supabase.js').then(m => console.log('✅ Supabase OK'))"

# Vérifier l'API Gemini
node -e "import('./src/config/gemini.js').then(m => console.log('✅ Gemini OK'))"
```

---

## ✅ Checklist de Déploiement

- [ ] PM2 installé et configuré
- [ ] Worker démarré avec `pm2 start`
- [ ] Démarrage automatique configuré (`pm2 startup` + `pm2 save`)
- [ ] Logs vérifiés (`pm2 logs`)
- [ ] Base de données accessible
- [ ] API Gemini fonctionnelle
- [ ] Variables d'environnement configurées
- [ ] Monitoring en place
- [ ] Alertes configurées (optionnel)
- [ ] Documentation à jour

---

## 📞 Support

En cas de problème :
1. Vérifier les logs : `pm2 logs intelli-worker`
2. Vérifier le statut : `pm2 status`
3. Redémarrer : `pm2 restart intelli-worker`
4. Consulter la documentation PM2 : https://pm2.keymetrics.io/

---

**Dernière mise à jour** : Janvier 2026

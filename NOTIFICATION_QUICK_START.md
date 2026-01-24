# Guide de Démarrage Rapide - Système de Notifications

## 🚀 Installation en 3 étapes

### Étape 1 : Migration de la base de données

1. Ouvrir Supabase SQL Editor
2. Copier le contenu de `backend/migration_organization_notifications.sql`
3. Exécuter le script

### Étape 2 : Démarrer le worker de notifications

**Windows :**
```bash
cd backend
start-notification-worker.bat
```

**Linux/Mac :**
```bash
cd backend
chmod +x start-notification-worker.sh
./start-notification-worker.sh
```

### Étape 3 : Tester

```bash
cd backend
node test_notifications.js
```

## ✅ Vérification

1. **Backend** : Le worker affiche des logs toutes les heures
2. **Frontend** : L'icône cloche apparaît dans le topbar de l'espace entreprise
3. **Notifications** : Cliquer sur la cloche pour voir le popup

## 📅 Fonctionnement

Le système génère automatiquement des notifications :
- **4 jours** avant la fin du mois
- **3 jours** avant la fin du mois
- **2 jours** avant la fin du mois
- **1 jour** avant la fin du mois
- **Le dernier jour** du mois

## 🎨 Affichage

### Toast (Message temporaire)
- Apparaît automatiquement en haut à droite
- Reste visible **7 secondes**
- Uniquement pour les nouvelles notifications

### Popup
- Accessible via l'icône cloche
- Badge rouge avec le nombre de notifications non lues
- Liste complète de toutes les notifications
- Marquer comme lu individuellement ou toutes en même temps

## 🔧 Configuration

### Modifier la fréquence de vérification
Dans `workers/notificationWorker.js` :
```javascript
setInterval(generateRenewalNotifications, 60 * 60 * 1000); // 1 heure
```

### Modifier les jours de notification
Dans `workers/notificationWorker.js` :
```javascript
if ([4, 3, 2, 1, 0].includes(daysLeft)) {
  // Générer notification
}
```

### Modifier la durée du toast
Dans `OrganizationLayout.js` :
```javascript
setTimeout(() => {
  setShowToast(false);
}, 7000); // 7 secondes
```

## 🐛 Dépannage

### Le worker ne démarre pas
- Vérifier que Node.js est installé
- Vérifier que les dépendances sont installées : `npm install`
- Vérifier le fichier `.env` avec les credentials Supabase

### Les notifications n'apparaissent pas
- Vérifier que la migration SQL a été exécutée
- Vérifier que le worker tourne
- Vérifier les logs du worker pour les erreurs
- Vérifier dans Supabase que les notifications sont créées

### Le toast ne s'affiche pas
- Le toast s'affiche uniquement pour les notifications créées il y a moins de 10 secondes
- Rafraîchir la page après la création d'une nouvelle notification

## 📊 Production

Pour la production, utiliser PM2 :

```bash
# Installer PM2
npm install -g pm2

# Démarrer le worker
pm2 start workers/notificationWorker.js --name "notification-worker"

# Voir les logs
pm2 logs notification-worker

# Redémarrer au démarrage du serveur
pm2 startup
pm2 save
```

## 📝 Notes importantes

1. Le worker vérifie toutes les heures si des notifications doivent être créées
2. Une seule notification par jour et par organisation (pas de doublons)
3. Les notifications sont stockées dans la base de données
4. Le frontend rafraîchit automatiquement les notifications toutes les heures
5. Le toast disparaît après 7 secondes mais reste dans le popup

## 🎯 Prochaines étapes

1. Tester avec une vraie organisation
2. Vérifier que les notifications arrivent aux bons moments
3. Personnaliser les messages si nécessaire
4. Ajouter des emails de rappel (optionnel)
5. Configurer PM2 pour la production

## 📞 Support

Pour toute question, consulter :
- `backend/NOTIFICATION_SYSTEM.md` : Documentation complète
- `backend/test_notifications.js` : Script de test
- `backend/test_notifications.http` : Tests des routes API

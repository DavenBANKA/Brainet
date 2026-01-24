# Système de Notifications de Renouvellement

## Vue d'ensemble

Le système de notifications de renouvellement envoie automatiquement des rappels aux entreprises pour renouveler leur abonnement mensuel.

## Fonctionnalités

### 1. Notifications automatiques
- **4 jours avant la fin du mois** : "Votre abonnement expire dans 4 jours"
- **3 jours avant la fin du mois** : "Votre abonnement expire dans 3 jours"
- **2 jours avant la fin du mois** : "Votre abonnement expire dans 2 jours"
- **1 jour avant la fin du mois** : "Renouvellement requis demain"
- **Dernier jour du mois** : "Renouvellement requis aujourd'hui"

### 2. Affichage des notifications

#### Toast (Message temporaire)
- Apparaît automatiquement en haut à droite de l'écran
- Reste visible pendant **7 secondes**
- S'affiche uniquement pour les nouvelles notifications (créées il y a moins de 10 secondes)
- Animation d'entrée et de sortie fluide

#### Popup de notifications
- Accessible via l'icône cloche dans le topbar
- Badge rouge avec le nombre de notifications non lues
- Liste complète de toutes les notifications
- Possibilité de marquer comme lu individuellement ou toutes en même temps
- Les notifications non lues sont mises en évidence

## Installation

### 1. Exécuter la migration SQL

```bash
# Dans Supabase SQL Editor, exécuter :
backend/migration_organization_notifications.sql
```

### 2. Démarrer le worker de notifications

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

**Ou avec PM2 (recommandé pour la production) :**
```bash
pm2 start workers/notificationWorker.js --name "notification-worker"
```

## Architecture

### Backend

#### Tables
- `organization_notifications` : Stocke toutes les notifications des organisations
  - `id` : UUID unique
  - `organization_id` : Référence à l'organisation
  - `type` : Type de notification (renewal_reminder)
  - `title` : Titre de la notification
  - `message` : Message détaillé
  - `days_remaining` : Nombre de jours restants
  - `read` : Statut de lecture (true/false)
  - `created_at` : Date de création

#### Routes API
- `GET /api/organization/:orgId/notifications` : Récupérer toutes les notifications
- `PUT /api/organization/:orgId/notifications/:notificationId/read` : Marquer comme lu
- `PUT /api/organization/:orgId/notifications/read-all` : Tout marquer comme lu

#### Worker
- `workers/notificationWorker.js` : Génère automatiquement les notifications
- Vérifie toutes les heures si des notifications doivent être créées
- Évite les doublons (une seule notification par jour et par organisation)

### Frontend

#### Composants
- `OrganizationLayout.js` : Gère l'affichage des notifications
  - Icône cloche avec badge
  - Popup de notifications
  - Toast temporaire
  - Rafraîchissement automatique toutes les heures

#### Styles
- `OrganizationLayout.css` : Styles premium pour les notifications
  - Design sobre et élégant
  - Animations fluides
  - Responsive

## Configuration

### Fréquence de vérification
Par défaut, le worker vérifie toutes les heures. Pour modifier :

```javascript
// Dans workers/notificationWorker.js
setInterval(generateRenewalNotifications, 60 * 60 * 1000); // 1 heure
```

### Durée d'affichage du toast
Par défaut, 7 secondes. Pour modifier :

```javascript
// Dans OrganizationLayout.js
setTimeout(() => {
  setShowToast(false);
}, 7000); // 7 secondes
```

### Jours de notification
Par défaut : 4, 3, 2, 1, 0 jours avant la fin du mois. Pour modifier :

```javascript
// Dans workers/notificationWorker.js
if ([4, 3, 2, 1, 0].includes(daysLeft)) {
  // Générer notification
}
```

## Tests

### Tester manuellement
1. Créer une organisation de test
2. Exécuter le worker : `node workers/notificationWorker.js`
3. Vérifier dans Supabase que les notifications sont créées
4. Se connecter sur le frontend et vérifier l'affichage

### Forcer la création d'une notification
```sql
-- Dans Supabase SQL Editor
INSERT INTO organization_notifications (
  organization_id,
  type,
  title,
  message,
  days_remaining,
  read
) VALUES (
  'YOUR_ORG_ID',
  'renewal_reminder',
  'Test de notification',
  'Ceci est un test',
  2,
  false
);
```

## Production

### Avec PM2
```bash
# Démarrer le worker
pm2 start workers/notificationWorker.js --name "notification-worker"

# Voir les logs
pm2 logs notification-worker

# Redémarrer
pm2 restart notification-worker

# Arrêter
pm2 stop notification-worker
```

### Monitoring
- Les logs du worker affichent chaque génération de notification
- Vérifier régulièrement que le worker tourne
- Surveiller la table `organization_notifications` dans Supabase

## Améliorations futures

1. **Emails** : Envoyer aussi des emails de rappel
2. **SMS** : Notifications par SMS pour les cas urgents
3. **Personnalisation** : Permettre aux entreprises de configurer leurs préférences
4. **Historique** : Archiver les anciennes notifications
5. **Analytics** : Suivre le taux d'ouverture des notifications

## Support

Pour toute question ou problème, vérifier :
1. Le worker est bien démarré
2. La migration SQL a été exécutée
3. Les routes API fonctionnent
4. Les logs du worker pour les erreurs

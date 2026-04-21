# Configuration Google Services (Firebase)

## Étapes pour obtenir google-services.json

### 1. Accéder à Firebase Console
- Allez sur: https://console.firebase.google.com/
- Connectez-vous avec votre compte Google

### 2. Sélectionner votre projet
- Cliquez sur le projet "brainet-de5f7" (ou créez-le s'il n'existe pas)

### 3. Ajouter une application Android
1. Dans la page d'accueil du projet, cliquez sur l'icône Android
2. Remplissez les informations:
   - **Nom du package Android**: `com.brainet.app`
   - **Surnom de l'application**: Brainet
   - **Certificat de signature SHA-1**: (optionnel pour les notifications)

### 4. Télécharger google-services.json
1. Cliquez sur "Télécharger google-services.json"
2. Placez le fichier dans: `mobile-app/android/app/google-services.json`

### 5. Activer les services Firebase nécessaires

#### Cloud Messaging (Notifications Push)
1. Dans Firebase Console, allez dans "Cloud Messaging"
2. Activez l'API Cloud Messaging
3. Notez la clé du serveur (Server Key) pour le backend

#### Authentication (si nécessaire)
1. Allez dans "Authentication"
2. Activez les méthodes de connexion souhaitées (Email, Google, etc.)

### 6. Configuration Backend

Ajoutez la clé serveur Firebase dans votre backend `.env`:

```env
FIREBASE_SERVER_KEY=VOTRE_CLE_SERVEUR_ICI
```

## Obtenir le SHA-1 du keystore (optionnel mais recommandé)

Pour obtenir le SHA-1 de votre keystore de signature:

```bash
keytool -list -v -keystore mobile-app/android/app/keystore/brainet-release-key.keystore -alias brainet-key
```

Copiez l'empreinte SHA-1 et ajoutez-la dans Firebase Console:
1. Paramètres du projet > Vos applications
2. Cliquez sur votre app Android
3. Ajoutez l'empreinte SHA-1

## Vérification

Une fois le fichier en place, vérifiez que:
- ✅ Le fichier existe: `mobile-app/android/app/google-services.json`
- ✅ Le package name correspond: `com.brainet.app`
- ✅ Le fichier n'est PAS commité dans Git (déjà dans .gitignore)

## Fichier de référence

Un fichier exemple est disponible dans:
`mobile-app/android/app/google-services.json.example`

Copiez-le et remplacez les valeurs par celles de votre projet Firebase.

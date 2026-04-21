# Upload Key pour Google Play Store

## Qu'est-ce que l'Upload Key?

Google Play Store demande un certificat de signature pour vérifier l'authenticité de votre application. Il existe deux types de clés:

1. **Upload Key** (Clé de téléversement) - Utilisée pour signer les builds que vous uploadez
2. **App Signing Key** (Clé de signature d'app) - Gérée par Google pour signer les APK distribués

## ÉTAPE 1: Générer le Keystore

Si ce n'est pas déjà fait, exécutez:

```powershell
.\create-keystore-simple.ps1
```

Notez bien le mot de passe!

## ÉTAPE 2: Extraire le certificat pour Play Store

### Option A: Fichier PEM (Recommandé)

Exécutez cette commande pour extraire le certificat au format PEM:

```powershell
keytool -export -rfc -keystore android/app/keystore/brainet-release-key.keystore -alias brainet-key -file upload_certificate.pem
```

Quand demandé, entrez le mot de passe du keystore.

Le fichier `upload_certificate.pem` sera créé. C'est ce fichier que vous devez uploader sur Play Console.

### Option B: Fichier DER (Alternative)

```powershell
keytool -export -keystore android/app/keystore/brainet-release-key.keystore -alias brainet-key -file upload_certificate.der
```

## ÉTAPE 3: Uploader sur Play Console

1. Allez sur: https://play.google.com/console
2. Sélectionnez votre application
3. Allez dans **Configuration** > **Intégrité de l'application**
4. Section **Clé de téléversement d'application**
5. Cliquez sur **Télécharger une nouvelle clé de téléversement**
6. Uploadez le fichier `upload_certificate.pem`

## ÉTAPE 4: Obtenir les empreintes (SHA-1, SHA-256)

Pour Firebase ou d'autres services, vous aurez besoin des empreintes:

```powershell
keytool -list -v -keystore android/app/keystore/brainet-release-key.keystore -alias brainet-key
```

Notez les valeurs:
- **SHA-1**: Utilisé pour Firebase, Google Sign-In
- **SHA-256**: Utilisé pour certains services Google

## ÉTAPE 5: Ajouter les empreintes à Firebase

1. Allez sur: https://console.firebase.google.com/
2. Sélectionnez votre projet "brainet-de5f7"
3. Paramètres du projet > Vos applications
4. Cliquez sur votre app Android
5. Ajoutez les empreintes SHA-1 et SHA-256

## Vérification

Pour vérifier que tout est correct:

```powershell
# Vérifier le keystore
keytool -list -keystore android/app/keystore/brainet-release-key.keystore

# Vérifier le certificat PEM
openssl x509 -in upload_certificate.pem -text -noout
```

## ⚠️ SÉCURITÉ

- **NE JAMAIS** commiter le keystore dans Git
- **NE JAMAIS** partager le mot de passe publiquement
- **TOUJOURS** sauvegarder le keystore dans un endroit sûr
- **TOUJOURS** noter le mot de passe dans un gestionnaire de mots de passe

## Commandes rapides

### Créer le keystore
```powershell
.\create-keystore-simple.ps1
```

### Extraire le certificat PEM
```powershell
keytool -export -rfc -keystore android/app/keystore/brainet-release-key.keystore -alias brainet-key -file upload_certificate.pem
```

### Voir les infos du keystore
```powershell
keytool -list -v -keystore android/app/keystore/brainet-release-key.keystore -alias brainet-key
```

### Builder l'AAB signé
```powershell
.\build-production.ps1
```

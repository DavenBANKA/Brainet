# 📦 Guide Complet - Générer le fichier AAB pour le Play Store

## 🎯 Objectif

Créer le fichier `.aab` (Android App Bundle) nécessaire pour publier Brainet sur le Google Play Store.

---

## ⚠️ Problème Actuel

```
Failed to find Build Tools revision 30.0.3
Connection refused: connect (dl.google.com)
```

**Cause:** Le SDK Android n'est pas installé ou configuré correctement.

---

## ✅ Solution: Installer Android Studio

### Étape 1: Télécharger Android Studio

1. Allez sur: https://developer.android.com/studio
2. Téléchargez la dernière version
3. Installez Android Studio

### Étape 2: Configurer le SDK Android

1. Ouvrez Android Studio
2. Allez dans `File` → `Settings` (ou `Configure` → `Settings`)
3. Naviguez vers `Appearance & Behavior` → `System Settings` → `Android SDK`
4. Dans l'onglet `SDK Platforms`, cochez:
   - ✅ Android 14.0 (API 34)
   - ✅ Android 13.0 (API 33)
   - ✅ Android 12.0 (API 31)

5. Dans l'onglet `SDK Tools`, cochez:
   - ✅ Android SDK Build-Tools 34
   - ✅ Android SDK Build-Tools 33
   - ✅ Android SDK Platform-Tools
   - ✅ Android SDK Command-line Tools
   - ✅ Android Emulator
   - ✅ Google Play services

6. Cliquez sur `Apply` puis `OK`
7. Attendez que tous les composants soient téléchargés

### Étape 3: Configurer les Variables d'Environnement

#### Windows:

1. Ouvrez `Paramètres système avancés`
2. Cliquez sur `Variables d'environnement`
3. Ajoutez/modifiez ces variables:

```
ANDROID_HOME = C:\Users\VotreNom\AppData\Local\Android\Sdk
ANDROID_SDK_ROOT = C:\Users\VotreNom\AppData\Local\Android\Sdk
```

4. Ajoutez au `Path`:
```
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\tools
%ANDROID_HOME%\tools\bin
```

5. Redémarrez votre terminal/PowerShell

### Étape 4: Vérifier l'Installation

```powershell
# Vérifier Android SDK
adb --version

# Vérifier Java
java -version

# Vérifier Gradle
cd mobile-app/android
.\gradlew --version
```

---

## 🚀 Générer le AAB

### Méthode 1: Script PowerShell (Recommandé)

```powershell
cd mobile-app
.\build-aab.ps1
```

### Méthode 2: Commande Manuelle

```powershell
cd mobile-app/android

# Nettoyer
.\gradlew clean

# Générer le AAB
.\gradlew bundleRelease

# Le fichier sera dans:
# app/build/outputs/bundle/release/app-release.aab
```

### Méthode 3: Android Studio

1. Ouvrez Android Studio
2. `File` → `Open` → Sélectionnez `mobile-app/android`
3. Attendez la synchronisation Gradle
4. `Build` → `Generate Signed Bundle / APK`
5. Sélectionnez `Android App Bundle`
6. Choisissez votre keystore:
   - Path: `app/keystore/brainet-release-key.keystore`
   - Password: `Brainet2026!`
   - Alias: `brainet-key`
7. Cliquez sur `Next` puis `Finish`

---

## 📋 Checklist Avant de Générer

- [ ] Android Studio installé
- [ ] SDK Android installé (API 31+)
- [ ] Build Tools installés (30.0.3+)
- [ ] ANDROID_HOME configuré
- [ ] Java JDK installé (17 ou 23)
- [ ] JAVA_HOME configuré
- [ ] Keystore créé (`brainet-release-key.keystore`)
- [ ] `key.properties` configuré
- [ ] `google-services.json` présent (optionnel pour Firebase)

---

## 🐛 Dépannage

### Erreur: "Failed to find Build Tools"

**Solution:**
```powershell
# Ouvrir Android Studio SDK Manager
# Installer Build Tools 30.0.3 ou supérieur
```

### Erreur: "JAVA_HOME is set to an invalid directory"

**Solution:**
```powershell
# Vérifier Java
java -version

# Trouver le chemin Java
where.exe java

# Configurer JAVA_HOME
$env:JAVA_HOME = "C:\Program Files\Java\jdk-23"
```

### Erreur: "Connection refused"

**Solution:**
```powershell
# Mode offline (si SDK déjà installé)
.\gradlew bundleRelease --offline

# Ou vérifier votre connexion internet/proxy
```

### Erreur: "Unsupported class file major version 67"

**Solution:**
- Java 23 nécessite Gradle 8.10+
- Déjà corrigé dans `gradle-wrapper.properties`

---

## 📤 Publier sur le Play Store

### 1. Créer un Compte Développeur

1. Allez sur: https://play.google.com/console
2. Créez un compte (25$ unique)
3. Remplissez les informations

### 2. Créer une Nouvelle Application

1. Cliquez sur `Créer une application`
2. Remplissez:
   - Nom: `Brainet`
   - Langue par défaut: `Français`
   - Type: `Application`
   - Gratuit/Payant: `Gratuit`

### 3. Remplir les Informations

#### Fiche du Play Store
- Titre court: `Brainet`
- Description courte: (80 caractères max)
- Description complète: (4000 caractères max)
- Icône de l'application: 512x512 px
- Graphique de présentation: 1024x500 px
- Captures d'écran: Au moins 2 (téléphone)

#### Catégorisation
- Catégorie: `Éducation`
- Tags: `apprentissage`, `formation`, `social`

#### Coordonnées
- Email: `contact@brainet.com`
- Site web: `https://brainet.com`
- Politique de confidentialité: URL obligatoire

### 4. Uploader le AAB

1. Allez dans `Production` → `Versions`
2. Cliquez sur `Créer une version`
3. Uploadez `Brainet-release.aab`
4. Remplissez les notes de version
5. Cliquez sur `Enregistrer` puis `Vérifier la version`

### 5. Soumettre pour Révision

1. Vérifiez tous les avertissements
2. Cliquez sur `Lancer le déploiement en production`
3. Attendez la révision (1-7 jours)

---

## 📊 Informations du Build

### Version Actuelle
- **versionCode:** 1
- **versionName:** 1.0
- **Package:** com.brainet.app
- **Min SDK:** 22 (Android 5.1)
- **Target SDK:** 34 (Android 14)

### Keystore
- **Fichier:** `app/keystore/brainet-release-key.keystore`
- **Alias:** `brainet-key`
- **Validité:** 25 ans
- **⚠️ IMPORTANT:** Sauvegardez ce fichier! Sans lui, vous ne pourrez plus mettre à jour l'app!

---

## 🔐 Sécurité

### Fichiers à NE JAMAIS Commiter

- ❌ `*.keystore`
- ❌ `*.jks`
- ❌ `key.properties`
- ❌ `google-services.json`
- ❌ `.env`

Ces fichiers sont déjà dans `.gitignore`.

### Sauvegarde du Keystore

```powershell
# Copier le keystore dans un endroit sûr
Copy-Item "android\app\keystore\brainet-release-key.keystore" "C:\Backup\Brainet\"

# Ou sur un cloud privé (Google Drive, Dropbox, etc.)
```

---

## 📞 Support

### Ressources Utiles

- Documentation Android: https://developer.android.com/studio/publish/app-signing
- Play Console: https://play.google.com/console
- Capacitor: https://capacitorjs.com/docs/android

### En Cas de Problème

1. Vérifiez les logs: `.\gradlew bundleRelease --stacktrace`
2. Nettoyez le cache: `.\gradlew clean`
3. Supprimez `.gradle` et `build/` puis réessayez
4. Vérifiez que tous les outils sont installés

---

## ✅ Résumé

1. ✅ Installer Android Studio + SDK
2. ✅ Configurer ANDROID_HOME et JAVA_HOME
3. ✅ Vérifier le keystore
4. ✅ Exécuter `.\build-aab.ps1`
5. ✅ Uploader sur Play Console
6. ✅ Remplir les informations
7. ✅ Soumettre pour révision

**Temps estimé:** 2-3 heures (première fois)

---

**Créé le:** 24 avril 2026  
**Dernière mise à jour:** 24 avril 2026  
**Version:** 1.0

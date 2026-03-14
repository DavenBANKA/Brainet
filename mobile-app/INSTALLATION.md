# 📱 Installation et Configuration - Brainet Mobile

Guide complet pour configurer l'environnement de développement mobile.

## 🔧 Prérequis Système

### Obligatoires
- **Node.js 16+** : [Télécharger](https://nodejs.org/)
- **npm ou yarn** : Inclus avec Node.js
- **Git** : Pour le versioning

### Pour Android
- **Android Studio** : [Télécharger](https://developer.android.com/studio)
- **Java JDK 11+** : [Télécharger](https://adoptium.net/)
- **Android SDK** : Inclus avec Android Studio

### Pour iOS (macOS uniquement)
- **Xcode 14+** : App Store ou [Developer Portal](https://developer.apple.com/xcode/)
- **iOS SDK** : Inclus avec Xcode
- **Xcode Command Line Tools** : `xcode-select --install`

## 🚀 Installation Rapide

### 1. Configuration initiale
```bash
cd mobile-app
npm install
npm run verify
```

### 2. Configuration Android

#### Installer Android Studio
1. Télécharger et installer Android Studio
2. Ouvrir Android Studio
3. Aller dans **SDK Manager** (icône SDK)
4. Installer:
   - Android SDK Platform 33 (ou plus récent)
   - Android SDK Build-Tools 33.0.0+
   - Android SDK Platform-Tools
   - Android Emulator

#### Configurer les variables d'environnement
```bash
# Windows (PowerShell)
$env:ANDROID_HOME = "C:\Users\[USERNAME]\AppData\Local\Android\Sdk"
$env:PATH += ";$env:ANDROID_HOME\tools;$env:ANDROID_HOME\platform-tools"

# macOS/Linux (bash/zsh)
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools
```

#### Vérifier l'installation
```bash
adb --version
java --version
```

### 3. Configuration iOS (macOS uniquement)

#### Installer Xcode
1. Installer Xcode depuis l'App Store
2. Ouvrir Xcode et accepter les licences
3. Installer les Command Line Tools:
```bash
xcode-select --install
```

#### Vérifier l'installation
```bash
xcodebuild -version
```

### 4. Configuration des plateformes
```bash
# Ajouter les plateformes
npm run setup

# Ou manuellement
npm run add:android
npm run add:ios  # macOS uniquement
```

## 🎨 Génération des Ressources

### Icônes et Splash Screens
```bash
# Générer toutes les ressources visuelles
npm run create-icons
npm run create-splash
```

**Résultat:**
- ✅ Icônes Android (toutes densités)
- ✅ Icônes iOS (tous appareils)
- ✅ Splash screens adaptatifs
- ✅ Fichiers de configuration automatiques

## 📦 Build des Applications

### Build Complet (Recommandé)
```bash
npm run build-complete
```

**Ce script fait tout:**
1. ✅ Vérifie l'environnement
2. ✅ Installe les dépendances
3. ✅ Génère les ressources visuelles
4. ✅ Build l'application web
5. ✅ Configure les plateformes
6. ✅ Synchronise les fichiers
7. ✅ Build APK Android
8. ✅ Prépare le projet iOS

### Builds Individuels

#### Android APK
```bash
npm run build:android
```
**Résultat:** `android/app/build/outputs/apk/release/app-release.apk`

#### iOS IPA
```bash
npm run build:ios
```
**Résultat:** Projet Xcode prêt dans `ios/App/App.xcworkspace`

## 🧪 Tests et Développement

### Test sur Émulateur/Simulateur
```bash
# Android (émulateur requis)
npm run run:android

# iOS (simulateur requis - macOS)
npm run run:ios
```

### Test sur Appareil Physique

#### Android
1. Activer le **Mode Développeur** sur l'appareil
2. Activer le **Débogage USB**
3. Connecter via USB
4. Exécuter: `npm run run:android`

#### iOS
1. Connecter l'appareil via USB
2. Faire confiance à l'ordinateur
3. Ouvrir le projet dans Xcode
4. Sélectionner l'appareil et lancer

### Ouvrir les IDEs Natifs
```bash
# Android Studio
npm run open:android

# Xcode (macOS)
npm run open:ios
```

## 🔍 Vérification et Dépannage

### Vérifier l'Environnement
```bash
npm run verify
```

### Problèmes Courants

#### Android SDK non trouvé
```bash
# Vérifier ANDROID_HOME
echo $ANDROID_HOME  # macOS/Linux
echo $env:ANDROID_HOME  # Windows PowerShell

# Réinstaller si nécessaire
npm run add:android
```

#### Java non trouvé
```bash
# Vérifier Java
java --version

# Installer Java JDK 11+
# Windows: https://adoptium.net/
# macOS: brew install openjdk@11
# Linux: sudo apt install openjdk-11-jdk
```

#### Xcode non configuré (macOS)
```bash
# Vérifier Xcode
xcodebuild -version

# Installer Command Line Tools
xcode-select --install

# Accepter les licences
sudo xcodebuild -license accept
```

#### Capacitor non synchronisé
```bash
# Nettoyer et resynchroniser
npm run clean
npm run sync
```

## 📊 Structure du Projet

```
mobile-app/
├── android/                 # Projet Android natif
├── ios/                     # Projet iOS natif
├── dist/                    # Build web (source)
├── assets/                  # Ressources générées
├── scripts/                 # Scripts de build
├── capacitor.config.ts      # Configuration Capacitor
├── package.json            # Dépendances et scripts
└── README.md               # Documentation
```

## 🎯 Configuration Avancée

### Personnaliser l'App ID
```typescript
// capacitor.config.ts
const config: CapacitorConfig = {
  appId: 'com.votreentreprise.app',
  appName: 'Votre App'
};
```

### Changer l'URL Source
```typescript
// capacitor.config.ts
server: {
  url: 'https://votre-domaine.com'
}
```

### Ajouter des Plugins
```bash
npm install @capacitor/camera
npx cap sync
```

## 📱 Distribution

### Google Play Store
1. **Build Release:** `npm run build:android`
2. **Signer l'APK** (si nécessaire)
3. **Upload** sur Google Play Console
4. **Configurer** la fiche store
5. **Publier**

### Apple App Store
1. **Build iOS:** `npm run build:ios`
2. **Ouvrir Xcode:** `ios/App/App.xcworkspace`
3. **Configurer** signing & capabilities
4. **Archive** le projet
5. **Upload** via Xcode ou Transporter

## 🔐 Signature des Applications

### Android (Optionnel)
```bash
# Générer une clé de signature
keytool -genkey -v -keystore brainet-release-key.keystore -alias brainet-key -keyalg RSA -keysize 2048 -validity 10000

# Configurer dans android/app/build.gradle
```

### iOS (Requis)
- **Apple Developer Account** requis
- **Certificats** et **Provisioning Profiles**
- Configuration dans Xcode

## 📞 Support

### Ressources
- 📖 [Documentation Capacitor](https://capacitorjs.com/docs)
- 🤖 [Guide Android](https://developer.android.com/guide)
- 🍎 [Guide iOS](https://developer.apple.com/documentation/)

### Commandes Utiles
```bash
# Diagnostics Capacitor
npx cap doctor

# Nettoyer les builds
npm run clean

# Vérifier l'environnement
npm run verify

# Logs en temps réel
npx cap run android --livereload
npx cap run ios --livereload
```

---

✨ **Votre environnement mobile Brainet est prêt!**
# 📱 Brainet Mobile - Applications Natives

Applications mobiles natives pour Android et iOS avec Capacitor.

## 🚀 Build Rapide

```bash
cd mobile-app
npm install
npm run build-complete
```

Génère automatiquement:
- 📱 **APK Android** prêt pour distribution
- 🍎 **Projet iOS** pour Xcode (IPA)

## ✨ Fonctionnalités

- ✅ **Applications natives** - Performance optimale
- ✅ **Icônes adaptatives** - Toutes tailles générées automatiquement
- ✅ **Splash screens** - Écrans de démarrage professionnels
- ✅ **Push notifications** - Notifications natives
- ✅ **Stockage local** - Cache et données hors ligne
- ✅ **Haptic feedback** - Retour tactile
- ✅ **Status bar** - Intégration système
- ✅ **Keyboard handling** - Gestion clavier optimisée

## 📋 Scripts Disponibles

| Commande | Description |
|----------|-------------|
| `npm run build-complete` | Build complet APK + IPA |
| `npm run verify` | Vérifier l'environnement |
| `npm run setup` | Configuration initiale |
| `npm run create-icons` | Générer toutes les icônes |
| `npm run create-splash` | Générer splash screens |
| `npm run build:android` | Build APK Android |
| `npm run build:ios` | Build projet iOS |
| `npm run run:android` | Test sur Android |
| `npm run run:ios` | Test sur iOS |

## 📦 Prérequis

### Pour Android (APK)
- **Node.js 16+**
- **Android Studio** avec SDK
- **Java JDK 11+**

### Pour iOS (IPA)
- **macOS** uniquement
- **Xcode 14+**
- **iOS SDK**

## 🎯 Résultats

### Android
- **APK Release**: Prêt pour Google Play Store
- **APK Debug**: Pour tests et développement
- **Taille**: ~15-25 MB (optimisé)

### iOS
- **Projet Xcode**: Ouvrir avec Xcode
- **IPA**: Généré via Xcode (signature requise)
- **Taille**: ~20-30 MB (optimisé)

## 📱 Configuration

### App ID et Nom
```typescript
// capacitor.config.ts
appId: 'com.brainet.app',
appName: 'Brainet'
```

### URL de l'application
```typescript
// capacitor.config.ts
server: {
  url: 'https://www.lebrainet.com'
}
```

## 🎨 Personnalisation

### Icônes
Les icônes sont générées automatiquement à partir du logo Brainet:
- **Android**: Icônes adaptatives (toutes densités)
- **iOS**: Icônes pour tous les appareils
- **Design**: Logo "B" sur fond bleu dégradé

### Splash Screens
Écrans de démarrage adaptatifs:
- **Durée**: 2 secondes
- **Animation**: Fade out fluide
- **Design**: Logo centré sur fond Brainet

### Couleurs
- **Primaire**: #2563eb (Bleu Brainet)
- **Secondaire**: #1d4ed8 (Bleu foncé)
- **Background**: Dégradé bleu

## 🔧 Développement

### Test sur appareil
```bash
# Android
npm run run:android

# iOS
npm run run:ios
```

### Debug
```bash
# Ouvrir Android Studio
npm run open:android

# Ouvrir Xcode
npm run open:ios
```

### Synchronisation
```bash
# Sync toutes les plateformes
npm run sync

# Sync Android uniquement
npm run sync:android

# Sync iOS uniquement
npm run sync:ios
```

## 📊 Distribution

### Google Play Store (Android)
1. Build: `npm run build:android`
2. APK: `android/app/build/outputs/apk/release/app-release.apk`
3. Upload sur Google Play Console

### App Store (iOS)
1. Build: `npm run build:ios`
2. Ouvrir: `ios/App/App.xcworkspace` avec Xcode
3. Archive et upload via Xcode

## 🛠️ Dépannage

### Erreur Android SDK
```bash
# Configurer ANDROID_HOME
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools
```

### Erreur iOS (macOS uniquement)
```bash
# Installer Xcode Command Line Tools
xcode-select --install
```

### Vérifier l'environnement
```bash
npm run verify
```

## 📖 Documentation

- [Capacitor Docs](https://capacitorjs.com/docs)
- [Android Developer](https://developer.android.com)
- [iOS Developer](https://developer.apple.com)

---

🎉 **Applications mobiles Brainet prêtes pour production!**
# 🚀 Guide de Démarrage Rapide - Brainet Mobile

## Installation Express (5 minutes)

```bash
# 1. Aller dans le dossier mobile
cd mobile-app

# 2. Installer les dépendances
npm install

# 3. Tester l'environnement
npm test

# 4. Build complet APK + IPA
npm run build-complete
```

## Résultats

- 📱 **APK Android**: `android/app/build/outputs/apk/release/app-release.apk`
- 🍎 **Projet iOS**: `ios/App/App.xcworkspace` (ouvrir avec Xcode)

## Prérequis Minimum

- **Node.js 16+**
- **Android Studio** (pour APK)
- **Xcode** (pour IPA - macOS uniquement)

## Commandes Essentielles

| Commande | Action |
|----------|--------|
| `npm test` | Vérifier l'environnement |
| `npm run build-complete` | Build APK + IPA |
| `npm run verify` | Diagnostics complets |

## Dépannage Express

**Erreur Android SDK:**
```bash
# Installer Android Studio
# Configurer ANDROID_HOME dans les variables d'environnement
```

**Erreur Java:**
```bash
# Installer Java JDK 11+
java --version
```

**Build échoue:**
```bash
npm run clean
npm install
npm run build-complete
```

---
✨ **En 5 minutes, vos apps mobiles Brainet sont prêtes!**
# 🔧 Correction - Erreur gradlew.bat

## ❌ Erreur

```powershell
PS C:\Projet\Brainet\mobile-app> .\gradlew.bat installDebug
.\gradlew.bat : The term '.\gradlew.bat' is not recognized...
```

## ✅ Solution

Le fichier `gradlew.bat` est dans le dossier `android`, pas dans `mobile-app`.

### Méthode 1: Aller dans le bon dossier

```powershell
# Depuis mobile-app
cd android
.\gradlew.bat installDebug

# Ou en une ligne
cd android ; .\gradlew.bat installDebug
```

### Méthode 2: Utiliser le chemin complet

```powershell
# Depuis mobile-app
.\android\gradlew.bat installDebug
```

### Méthode 3: Utiliser le script PowerShell

```powershell
# Depuis mobile-app
.\build-aab.ps1
```

## 📋 Commandes Utiles

### Générer l'APK Debug (pour tester)
```powershell
cd android
.\gradlew.bat assembleDebug
# Fichier: android/app/build/outputs/apk/debug/app-debug.apk
```

### Générer l'APK Release (signé)
```powershell
cd android
.\gradlew.bat assembleRelease
# Fichier: android/app/build/outputs/apk/release/app-release.apk
```

### Générer le AAB (pour Play Store)
```powershell
cd android
.\gradlew.bat bundleRelease
# Fichier: android/app/build/outputs/bundle/release/app-release.aab
```

### Nettoyer le build
```powershell
cd android
.\gradlew.bat clean
```

### Installer sur un appareil connecté
```powershell
cd android
.\gradlew.bat installDebug
```

## 🎯 Structure des Dossiers

```
mobile-app/
├── android/              ← Le dossier Android
│   ├── gradlew          ← Script Gradle (Linux/Mac)
│   ├── gradlew.bat      ← Script Gradle (Windows) ✅
│   ├── build.gradle
│   └── app/
│       └── build.gradle
├── ios/
├── src/
└── build-aab.ps1        ← Script automatique
```

## 💡 Astuce

Pour ne plus avoir à changer de dossier, utilise toujours:

```powershell
# Depuis n'importe où dans le projet
cd C:\Projet\Brainet\mobile-app\android
.\gradlew.bat [commande]
```

Ou crée un alias PowerShell:
```powershell
# Ajouter dans ton profil PowerShell
function gradle { cd C:\Projet\Brainet\mobile-app\android ; .\gradlew.bat $args ; cd .. }

# Utilisation
gradle assembleDebug
gradle bundleRelease
```

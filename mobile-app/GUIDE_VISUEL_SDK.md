# 📱 Guide Visuel - Configuration SDK Android Studio

## 🎯 Objectif
Configurer le SDK Android pour pouvoir générer l'APK/AAB de Brainet.

---

## 📖 Étape par Étape avec Captures

### Étape 1: Ouvrir Android Studio

```
1. Lance Android Studio
2. Tu verras l'écran d'accueil
```

**Si tu as déjà un projet ouvert:**
- Menu `File` → `Settings` (Windows/Linux)
- Ou `Android Studio` → `Preferences` (Mac)

**Si tu es sur l'écran d'accueil:**
- Clique sur les 3 points verticaux (⋮) en haut à droite
- Clique sur `Settings`

---

### Étape 2: Trouver Android SDK

```
Dans la fenêtre Settings:

┌─────────────────────────────────────────┐
│ 🔍 Search                               │
│ ┌─────────────────────────────────────┐ │
│ │ SDK                                 │ │ ← Tape "SDK" ici
│ └─────────────────────────────────────┘ │
│                                         │
│ Appearance & Behavior                   │
│   └─ System Settings                    │
│       └─ Android SDK  ← Clique ici      │
│                                         │
└─────────────────────────────────────────┘
```

---

### Étape 3: SDK Platforms (Onglet 1)

```
┌─────────────────────────────────────────────────────────┐
│ Android SDK                                             │
├─────────────────────────────────────────────────────────┤
│ [SDK Platforms] [SDK Tools] [SDK Update Sites]         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Android SDK Location:                                   │
│ C:\Users\David\AppData\Local\Android\Sdk               │
│                                                         │
│ ☐ Show Package Details                                 │
│                                                         │
│ ┌─────────────────────────────────────────────────┐   │
│ │ Name                          API Level  Status │   │
│ ├─────────────────────────────────────────────────┤   │
│ │ ☑ Android 14.0 ("U...")       34        ✓      │ ← Coche
│ │ ☑ Android 13.0 ("Tiramisu")   33        ✓      │ ← Coche
│ │ ☐ Android 12L ("Sv2")         32               │   │
│ │ ☑ Android 12.0 ("S")          31        ✓      │ ← Coche
│ │ ☐ Android 11.0 ("R")          30               │   │
│ └─────────────────────────────────────────────────┘   │
│                                                         │
│                          [Apply] [Cancel] [OK]          │
└─────────────────────────────────────────────────────────┘
```

**À cocher:**
- ✅ Android 14.0 (API 34)
- ✅ Android 13.0 (API 33)
- ✅ Android 12.0 (API 31)

---

### Étape 4: SDK Tools (Onglet 2)

```
┌─────────────────────────────────────────────────────────┐
│ Android SDK                                             │
├─────────────────────────────────────────────────────────┤
│ [SDK Platforms] [SDK Tools] [SDK Update Sites]         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ ☑ Show Package Details  ← Coche cette case d'abord     │
│                                                         │
│ ┌─────────────────────────────────────────────────┐   │
│ │ Name                              Status        │   │
│ ├─────────────────────────────────────────────────┤   │
│ │ ☑ Android SDK Build-Tools 34                   │ ← Coche
│ │   ├─ ☑ 34.0.0                    ✓             │ ← Coche
│ │   └─ ☐ 34-rc4                                  │   │
│ │ ☑ Android SDK Build-Tools 33                   │ ← Coche
│ │   └─ ☑ 33.0.0                    ✓             │ ← Coche
│ │ ☑ Android SDK Build-Tools 30                   │ ← Coche
│ │   └─ ☑ 30.0.3                    ✓             │ ← Coche
│ │ ☑ Android SDK Platform-Tools     ✓             │ ← Coche
│ │ ☑ Android SDK Command-line Tools ✓             │ ← Coche
│ │ ☑ Android Emulator                ✓             │ ← Coche
│ │ ☑ Google Play services            ✓             │ ← Coche
│ └─────────────────────────────────────────────────┘   │
│                                                         │
│                          [Apply] [Cancel] [OK]          │
└─────────────────────────────────────────────────────────┘
```

**À cocher:**
- ✅ Android SDK Build-Tools 34.0.0
- ✅ Android SDK Build-Tools 33.0.0
- ✅ Android SDK Build-Tools 30.0.3
- ✅ Android SDK Platform-Tools
- ✅ Android SDK Command-line Tools (latest)
- ✅ Android Emulator
- ✅ Google Play services

---

### Étape 5: Télécharger les Composants

```
Après avoir cliqué sur [Apply]:

┌─────────────────────────────────────────────────────────┐
│ Confirm Change                                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ The following SDK components will be downloaded:       │
│                                                         │
│ • Android SDK Build-Tools 34.0.0 (56.2 MB)            │
│ • Android SDK Build-Tools 33.0.0 (54.8 MB)            │
│ • Android SDK Build-Tools 30.0.3 (52.1 MB)            │
│ • Android SDK Platform 34 (72.5 MB)                    │
│ • Android SDK Platform 33 (68.3 MB)                    │
│ • Android SDK Platform 31 (65.7 MB)                    │
│ • Android SDK Platform-Tools (12.4 MB)                 │
│ • Android SDK Command-line Tools (110.2 MB)            │
│                                                         │
│ Total download size: 492.2 MB                          │
│                                                         │
│                          [Cancel] [OK]                  │
└─────────────────────────────────────────────────────────┘
```

1. Clique sur `OK`
2. Attends le téléchargement (10-30 minutes selon ta connexion)

---

### Étape 6: Installation en Cours

```
┌─────────────────────────────────────────────────────────┐
│ SDK Quickfix Installation                               │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Downloading Android SDK Build-Tools 34.0.0...          │
│ ████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░ 45%        │
│                                                         │
│ 25.3 MB of 56.2 MB downloaded                          │
│                                                         │
│                          [Cancel] [Background]          │
└─────────────────────────────────────────────────────────┘
```

**Tu peux:**
- Attendre (recommandé)
- Cliquer sur `Background` pour continuer à travailler

---

### Étape 7: Installation Terminée

```
┌─────────────────────────────────────────────────────────┐
│ SDK Quickfix Installation                               │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ ✅ All SDK components installed successfully!          │
│                                                         │
│ Installed:                                              │
│ • Android SDK Build-Tools 34.0.0                       │
│ • Android SDK Build-Tools 33.0.0                       │
│ • Android SDK Build-Tools 30.0.3                       │
│ • Android SDK Platform 34                               │
│ • Android SDK Platform 33                               │
│ • Android SDK Platform 31                               │
│ • Android SDK Platform-Tools                            │
│ • Android SDK Command-line Tools                        │
│                                                         │
│                          [Finish]                       │
└─────────────────────────────────────────────────────────┘
```

Clique sur `Finish`

---

### Étape 8: Vérifier l'Installation

```
Retour dans Settings → Android SDK:

┌─────────────────────────────────────────────────────────┐
│ Android SDK                                             │
├─────────────────────────────────────────────────────────┤
│ [SDK Platforms] [SDK Tools]                            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ ┌─────────────────────────────────────────────────┐   │
│ │ Name                          Status            │   │
│ ├─────────────────────────────────────────────────┤   │
│ │ ☑ Android 14.0                ✓ Installed       │ ← OK
│ │ ☑ Android 13.0                ✓ Installed       │ ← OK
│ │ ☑ Android 12.0                ✓ Installed       │ ← OK
│ └─────────────────────────────────────────────────┘   │
│                                                         │
│                          [OK]                           │
└─────────────────────────────────────────────────────────┘
```

Tout doit avoir `✓ Installed` à côté.

---

## ✅ Vérification Finale

### Dans le Terminal

```powershell
# Vérifier que le SDK est accessible
adb --version

# Résultat attendu:
# Android Debug Bridge version 1.0.41
# Version 34.0.5-...
```

Si ça ne marche pas, redémarre ton terminal/PowerShell.

---

## 🎯 Prochaine Étape

Maintenant que le SDK est installé, tu peux générer le AAB:

```powershell
cd C:\Projet\Brainet\mobile-app\android
.\gradlew.bat bundleRelease
```

Ou utilise le script:

```powershell
cd C:\Projet\Brainet\mobile-app
.\build-aab.ps1
```

---

## 🐛 Problèmes Courants

### "SDK location not found"

**Solution:**
1. Ferme Android Studio
2. Ouvre-le à nouveau
3. Ouvre ton projet `mobile-app/android`
4. Android Studio va détecter et configurer automatiquement

### "Build Tools not found"

**Solution:**
1. Retourne dans Settings → Android SDK → SDK Tools
2. Coche `Show Package Details`
3. Vérifie que Build-Tools 30.0.3 est installé

### "ANDROID_HOME not set"

**Solution:**
```powershell
# Ajouter aux variables d'environnement Windows
$env:ANDROID_HOME = "C:\Users\David\AppData\Local\Android\Sdk"
$env:ANDROID_SDK_ROOT = "C:\Users\David\AppData\Local\Android\Sdk"
```

---

## 📞 Aide

Si tu es bloqué à une étape, dis-moi laquelle et je t'aide!

**Étapes:**
1. ✅ Ouvrir Settings
2. ✅ Trouver Android SDK
3. ✅ Cocher SDK Platforms
4. ✅ Cocher SDK Tools
5. ✅ Télécharger
6. ✅ Vérifier

---

**Créé le:** 24 avril 2026  
**Temps estimé:** 30-45 minutes  
**Difficulté:** Facile 🟢

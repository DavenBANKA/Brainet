# 🎯 Guide Visuel - Configurer le SDK dans Android Studio

## 📥 Étape 1: Ouvrir Android Studio

1. Lance **Android Studio**
2. Si c'est la première fois:
   - Clique sur **"More Actions"** ou **"Configure"**
   - Sinon, va dans le menu principal

---

## ⚙️ Étape 2: Accéder aux Settings

### Option A: Depuis l'écran d'accueil
```
More Actions → Settings
```

### Option B: Depuis un projet ouvert
```
File → Settings (Windows/Linux)
File → Preferences (Mac)
```

**Raccourci clavier:**
- Windows/Linux: `Ctrl + Alt + S`
- Mac: `Cmd + ,`

---

## 📦 Étape 3: Naviguer vers Android SDK

Dans la fenêtre Settings:

```
Appearance & Behavior
  └─ System Settings
      └─ Android SDK  ← Clique ici
```

**Chemin complet:**
```
Settings → Appearance & Behavior → System Settings → Android SDK
```

---

## 📱 Étape 4: Installer les SDK Platforms

### Dans l'onglet "SDK Platforms":

1. Coche ces versions:
   ```
   ☑ Android 14.0 ("UpsideDownCake")  - API Level 34
   ☑ Android 13.0 ("Tiramisu")        - API Level 33
   ☑ Android 12.0 ("S")               - API Level 31
   ☑ Android 11.0 ("R")               - API Level 30
   ```

2. En bas à droite, tu verras:
   ```
   X SDK Platforms will be downloaded
   ```

3. Clique sur **"Apply"**

---

## 🛠️ Étape 5: Installer les SDK Tools

### Dans l'onglet "SDK Tools":

1. Coche **"Show Package Details"** en bas à droite

2. Coche ces outils:

   **Android SDK Build-Tools:**
   ```
   ☑ 35.0.0  ← Important pour Brainet
   ☑ 34.0.0
   ☑ 33.0.0
   ```

   **Autres outils essentiels:**
   ```
   ☑ Android SDK Platform-Tools
   ☑ Android SDK Command-line Tools (latest)
   ☑ Android Emulator
   ☑ Android SDK Tools (Obsolete) - si disponible
   ```

   **Optionnel mais recommandé:**
   ```
   ☑ Google Play services
   ☑ Google USB Driver (Windows uniquement)
   ☑ Intel x86 Emulator Accelerator (HAXM installer)
   ```

3. Clique sur **"Apply"**

---

## ⏬ Étape 6: Téléchargement

1. Une fenêtre de confirmation s'ouvre:
   ```
   Confirm Change
   
   The following SDK components will be downloaded:
   - Android SDK Build-Tools 35
   - Android SDK Platform 34
   - ...
   
   Total size: XXX MB
   ```

2. Clique sur **"OK"**

3. Accepte les licences:
   ```
   ☑ Accept (pour chaque licence)
   ```

4. Clique sur **"Next"**

5. Attends le téléchargement (peut prendre 10-30 minutes)

---

## ✅ Étape 7: Vérification

### Dans Android Studio:

1. Retourne dans `Settings → Android SDK`
2. Vérifie que tout est installé:
   ```
   SDK Platforms:
   ✓ Android 14.0 (API 34)
   ✓ Android 13.0 (API 33)
   
   SDK Tools:
   ✓ Android SDK Build-Tools 35.0.0
   ✓ Android SDK Platform-Tools
   ✓ Android SDK Command-line Tools
   ```

### Chemin du SDK:

En haut de la fenêtre, tu verras:
```
Android SDK Location: C:\Users\VotreNom\AppData\Local\Android\Sdk
```

**Note ce chemin!** Tu en auras besoin pour les variables d'environnement.

---

## 🔧 Étape 8: Configurer les Variables d'Environnement

### Windows:

1. **Ouvrir les Variables d'Environnement:**
   - Appuie sur `Windows + R`
   - Tape: `sysdm.cpl`
   - Appuie sur `Entrée`
   - Va dans l'onglet **"Avancé"**
   - Clique sur **"Variables d'environnement"**

2. **Ajouter ANDROID_HOME:**
   - Dans "Variables système", clique sur **"Nouvelle"**
   - Nom: `ANDROID_HOME`
   - Valeur: `C:\Users\VotreNom\AppData\Local\Android\Sdk`
   - Clique sur **"OK"**

3. **Ajouter ANDROID_SDK_ROOT:**
   - Clique sur **"Nouvelle"** à nouveau
   - Nom: `ANDROID_SDK_ROOT`
   - Valeur: `C:\Users\VotreNom\AppData\Local\Android\Sdk`
   - Clique sur **"OK"**

4. **Modifier le Path:**
   - Sélectionne la variable **"Path"**
   - Clique sur **"Modifier"**
   - Clique sur **"Nouveau"** et ajoute:
     ```
     %ANDROID_HOME%\platform-tools
     %ANDROID_HOME%\tools
     %ANDROID_HOME%\tools\bin
     ```
   - Clique sur **"OK"** partout

5. **Redémarrer:**
   - Ferme tous les terminaux/PowerShell
   - Redémarre-les pour appliquer les changements

---

## 🧪 Étape 9: Tester l'Installation

Ouvre PowerShell et teste:

```powershell
# Test 1: ADB (Android Debug Bridge)
adb --version
# Résultat attendu: Android Debug Bridge version X.X.X

# Test 2: Android SDK
adb devices
# Résultat attendu: List of devices attached

# Test 3: Gradle
cd C:\Projet\Brainet\mobile-app\android
.\gradlew --version
# Résultat attendu: Gradle 8.10
```

---

## 🚀 Étape 10: Générer le AAB

Maintenant que tout est configuré:

```powershell
cd C:\Projet\Brainet\mobile-app
.\build-aab.ps1
```

**Résultat attendu:**
```
✅ AAB généré avec succès!
📦 Fichier: mobile-app\Brainet-release.aab
```

---

## 🐛 Problèmes Courants

### Problème 1: "SDK location not found"

**Solution:**
```
1. Ouvre Android Studio
2. File → Project Structure
3. SDK Location → Sélectionne le chemin du SDK
4. Apply → OK
```

### Problème 2: "Build Tools not found"

**Solution:**
```
1. Settings → Android SDK → SDK Tools
2. Coche "Show Package Details"
3. Installe Build-Tools 35.0.0
4. Apply
```

### Problème 3: "License not accepted"

**Solution:**
```powershell
# Dans le terminal
cd %ANDROID_HOME%\tools\bin
sdkmanager --licenses
# Tape 'y' pour accepter toutes les licences
```

### Problème 4: "ANDROID_HOME not set"

**Solution:**
```powershell
# Temporaire (pour la session actuelle)
$env:ANDROID_HOME = "C:\Users\VotreNom\AppData\Local\Android\Sdk"

# Permanent: Utilise les Variables d'Environnement (Étape 8)
```

---

## 📋 Checklist Complète

- [ ] Android Studio installé
- [ ] SDK Platforms installés (API 34, 33, 31)
- [ ] Build-Tools 35.0.0 installé
- [ ] Platform-Tools installé
- [ ] Command-line Tools installé
- [ ] ANDROID_HOME configuré
- [ ] ANDROID_SDK_ROOT configuré
- [ ] Path mis à jour
- [ ] Terminal redémarré
- [ ] `adb --version` fonctionne
- [ ] `.\gradlew --version` fonctionne
- [ ] Keystore créé
- [ ] `key.properties` configuré

---

## 🎯 Résumé Visuel

```
Android Studio
    ↓
Settings (Ctrl+Alt+S)
    ↓
Appearance & Behavior → System Settings → Android SDK
    ↓
SDK Platforms (onglet)
    ↓
☑ Android 14.0 (API 34)
☑ Android 13.0 (API 33)
    ↓
SDK Tools (onglet)
    ↓
☑ Build-Tools 35.0.0
☑ Platform-Tools
☑ Command-line Tools
    ↓
Apply → OK
    ↓
Attendre le téléchargement
    ↓
Variables d'Environnement
    ↓
ANDROID_HOME = C:\...\Android\Sdk
    ↓
Redémarrer le terminal
    ↓
Tester: adb --version
    ↓
Générer: .\build-aab.ps1
    ↓
✅ AAB créé!
```

---

## 📞 Besoin d'Aide?

Si tu es bloqué à une étape:

1. **Capture d'écran:** Prends une capture de l'erreur
2. **Logs:** Copie les messages d'erreur
3. **Vérifie:** Que toutes les étapes précédentes sont complètes

---

**Temps total estimé:** 45-60 minutes (première installation)

**Créé le:** 24 avril 2026  
**Version:** 1.0

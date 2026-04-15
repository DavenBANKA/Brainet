# 🎬 Installer FFmpeg sur Windows

## ❌ Problème Actuel

```
Erreur compression audio: Error: Cannot find ffmpeg
```

FFmpeg n'est pas installé sur ton système. C'est nécessaire pour:
- ✅ Compresser les vidéos
- ✅ Compresser les audios/vocaux
- ✅ Générer des miniatures vidéo

## 🚀 Installation FFmpeg (Méthode Simple)

### Option 1: Chocolatey (Recommandé)

**Étape 1: Installer Chocolatey**
```powershell
# Ouvrir PowerShell en Administrateur
# Clic droit sur PowerShell → Exécuter en tant qu'administrateur

Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
```

**Étape 2: Installer FFmpeg**
```powershell
choco install ffmpeg
```

**Étape 3: Vérifier**
```powershell
ffmpeg -version
```

### Option 2: Installation Manuelle

**Étape 1: Télécharger FFmpeg**
1. Aller sur: https://www.gyan.dev/ffmpeg/builds/
2. Télécharger: `ffmpeg-release-essentials.zip`
3. Extraire le ZIP

**Étape 2: Copier FFmpeg**
```
1. Créer le dossier: C:\ffmpeg
2. Copier le contenu extrait dans C:\ffmpeg
3. Tu devrais avoir: C:\ffmpeg\bin\ffmpeg.exe
```

**Étape 3: Ajouter au PATH**
```
1. Clic droit sur "Ce PC" → Propriétés
2. Paramètres système avancés
3. Variables d'environnement
4. Dans "Variables système", sélectionner "Path"
5. Cliquer "Modifier"
6. Cliquer "Nouveau"
7. Ajouter: C:\ffmpeg\bin
8. Cliquer OK partout
```

**Étape 4: Redémarrer PowerShell**
```powershell
# Fermer et rouvrir PowerShell
ffmpeg -version
```

### Option 3: Winget (Windows 11)

```powershell
winget install ffmpeg
```

## ✅ Vérification

Après installation, tape:
```powershell
ffmpeg -version
```

Tu devrais voir:
```
ffmpeg version 6.x.x
built with gcc ...
configuration: ...
```

## 🔄 Redémarrer le Backend

Une fois FFmpeg installé:

```bash
# Terminal backend
Ctrl + C

# Puis
cd C:\Projet\Brainet\backend
npm start
```

## 🎯 Test Vocal

Après redémarrage:
1. Ouvrir la messagerie
2. Maintenir le bouton microphone appuyé
3. Parler
4. Relâcher

**Logs attendus:**
```
Traitement audio: audio_xxxxx.webm
Audio original: 150KB
Compression audio démarrée: ...
Progression audio: 100%
Compression audio: 150KB → 15KB (90% réduit)
✅ Fichier uploadé vers R2: https://...
```

## 🐛 Si ça ne marche toujours pas

### Vérifier PATH
```powershell
$env:Path -split ';' | Select-String ffmpeg
```

Devrait afficher: `C:\ffmpeg\bin` ou similaire

### Vérifier emplacement FFmpeg
```powershell
where.exe ffmpeg
```

Devrait afficher: `C:\ffmpeg\bin\ffmpeg.exe`

### Redémarrer l'ordinateur
Parfois nécessaire pour que le PATH soit pris en compte.

## 📝 Résumé

**Problème:** FFmpeg manquant
**Solution:** Installer FFmpeg
**Méthode recommandée:** Chocolatey
**Temps:** 5 minutes

---

**Une fois FFmpeg installé, les vocaux fonctionneront! 🎤**

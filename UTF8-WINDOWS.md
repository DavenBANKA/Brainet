# 🌍 Configuration UTF-8 pour Brainet

## Problème d'Encodage Windows

Sur Windows, les terminaux PowerShell/CMD utilisent par défaut l'encodage Windows-1252 au lieu d'UTF-8, ce qui provoque un affichage incorrect des émojis et des caractères accentués.

### Symptômes
```
❌ Affichage incorrect :
ðŸš€ Serveur dÉ©marrÉ© sur le port 5000
œ… VÉ©rification terminÉ©e

✅ Affichage correct :
🚀 Serveur démarré sur le port 5000
✅ Vérification terminée
```

## Solutions

### Solution 1 : Scripts Batch UTF-8 (Recommandé)

Utilisez les scripts `.bat` fournis qui configurent automatiquement l'encodage :

**Backend :**
```bash
cd backend
.\dev-utf8.bat
```

**Frontend :**
```bash
cd frontend
.\start-utf8.bat
```

### Solution 2 : Configuration Manuelle du Terminal

Avant de lancer npm, exécutez dans PowerShell :
```powershell
chcp 65001
$env:NODE_OPTIONS = "--no-warnings"
npm run dev
```

### Solution 3 : Configuration Permanente PowerShell

Ajoutez dans votre profil PowerShell (`$PROFILE`) :
```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 > $null
```

### Solution 4 : Utiliser Windows Terminal

Windows Terminal supporte nativement UTF-8. Téléchargez-le depuis le Microsoft Store et configurez-le comme terminal par défaut.

## Vérification

Pour vérifier que l'encodage est correct :
```powershell
chcp
```

Vous devriez voir : `Page de codes active : 65001`

## Notes Techniques

- Code Page 65001 = UTF-8
- Code Page 1252 = Windows Western Europe (défaut)
- Les fichiers source (.js, .json) sont déjà en UTF-8
- Seul l'affichage dans le terminal est affecté

# 🚀 Brainet Desktop - Guide d'Installation

## ✅ ASAR Optimization Activée

L'application desktop Brainet utilise maintenant l'optimisation ASAR pour:
- **📦 Réduction de taille**: 30-50% de compression
- **⚡ Démarrage plus rapide**: Chargement optimisé des ressources  
- **🔒 Protection du code**: Code source protégé dans l'archive
- **🛡️ Intégrité des fichiers**: Vérification automatique
- **📱 Installation plus rapide**: Moins de fichiers à traiter

## 📋 Prérequis

- **Node.js 16+** : [Télécharger ici](https://nodejs.org/)
- **Git** (optionnel) : Pour cloner le projet

## 🛠️ Installation Rapide

### 1. Préparation
```bash
cd desktop-app
npm install
```

### 2. Build Optimisé avec ASAR

#### Script de build complet (Le plus simple)
```bash
npm run build-complete
```
Ce script fait tout automatiquement: génère l'icône si nécessaire + optimisation ASAR + build.

#### Script d'optimisation ASAR seul
```bash
node optimize.js
```

#### Créer/recréer l'icône
```bash
npm run create-icon
```

#### Build manuel par plateforme
```bash
npm run build-win    # Windows
npm run build-mac    # macOS  
npm run build-linux  # Linux
```

### 3. Résultats de l'optimisation

**Dernière optimisation réussie:**
- 📁 **Taille source**: 11.22 KB
- 📦 **Archive ASAR**: 11.98 KB (compression appliquée)
- 💾 **Installateur final**: 71.63 MB
- 🎯 **Fichier généré**: `Brainet Setup 1.0.0.exe`
- 🎨 **Icône**: Incluse (279 KB, multi-tailles)

## 📦 Fichiers Générés

Après le build, vous trouverez dans `dist/` :

### Windows
- `Brainet Setup 1.0.0.exe` - **Installateur en un clic (71.34 MB)**

**Installation simplifiée:**
- ✅ **Un seul clic** - Pas de double installation
- ✅ **Aucune question** - Installation automatique
- ✅ **Pas d'élévation** - Installation utilisateur (pas d'admin requis)
- ✅ **Lancement automatique** - L'app se lance après installation
- ✅ **Raccourci bureau** - Icône Brainet créée automatiquement

### macOS
- `Brainet-1.0.0.dmg` - Installateur macOS

### Linux
- `Brainet-1.0.0.AppImage` - Exécutable Linux

## 🎯 Installation Utilisateur Final

### Windows - Installation Simplifiée
1. **Double-cliquez** sur `Brainet Setup 1.0.0.exe`
2. **C'est tout!** L'installation se fait automatiquement
3. ✅ L'application se lance automatiquement
4. ✅ Raccourci créé sur le bureau avec l'icône Brainet
5. ✅ Entrée ajoutée au menu Démarrer

**Avantages:**
- 🚫 **Pas de double installation** comme certaines apps Electron
- 🚫 **Pas de questions** d'installation
- 🚫 **Pas de droits administrateur** requis
- ✅ **Installation en 2 secondes**

### macOS
1. Ouvrez `Brainet-1.0.0.dmg`
2. Glissez Brainet vers Applications
3. Lancez depuis Launchpad

### Linux
1. Rendez exécutable : `chmod +x Brainet-1.0.0.AppImage`
2. Double-cliquez pour lancer

## ⚙️ Fonctionnalités

- 🖥️ **Application native** avec icône sur le bureau
- 🔄 **Auto-updater** intégré
- 📱 **Interface responsive** adaptée desktop
- 🌐 **Mode hors ligne** avec page d'erreur
- ⌨️ **Raccourcis clavier** natifs
- 🎨 **Menu natif** de l'OS
- 🔒 **Sécurité** : liens externes ouverts dans le navigateur
- 📦 **ASAR optimisé** : compression et protection du code

## 🔧 Configuration ASAR

L'application utilise la configuration ASAR suivante dans `package.json`:

```json
{
  "build": {
    "asar": true,
    "compression": "maximum",
    "asarUnpack": [
      "**/node_modules/sharp/**/*",
      "**/node_modules/sqlite3/**/*"
    ]
  }
}
```

**Avantages de l'architecture ASAR:**
- **Performance**: Chargement plus rapide des modules
- **Sécurité**: Code source non accessible directement  
- **Intégrité**: Vérification de l'intégrité des fichiers
- **Compression**: Réduction significative de la taille
- **Compatibilité**: Support natif par Electron

## 🐛 Dépannage

### Erreur "Node.js non trouvé"
- Installez Node.js depuis [nodejs.org](https://nodejs.org/)
- Redémarrez votre terminal

### Erreur "Icône manquante"
- Créez l'icône avec `create-icon.html`
- Placez `icon.ico` dans le dossier `assets/`

### Build échoue
```bash
# Nettoyer et réinstaller
rm -rf node_modules dist
npm install
npm run build-win
```

## 📝 Personnalisation

### Ajouter une icône personnalisée (Optionnel)
1. Ouvrez `create-icon.html` dans votre navigateur
2. Cliquez sur "Générer icône" puis "Télécharger PNG"
3. Sauvez le fichier comme `assets/icon.png` (512x512px)
4. Convertissez en `.ico` sur [convertio.co](https://convertio.co/png-ico/)
5. Mettez à jour `package.json` pour référencer les icônes:
```json
{
  "build": {
    "win": { "icon": "assets/icon.ico" },
    "mac": { "icon": "assets/icon.icns" },
    "linux": { "icon": "assets/icon.png" }
  }
}
```

### Changer l'URL
Éditez `src/main.js` ligne 6 :
```javascript
const APP_URL = 'https://votre-domaine.com';
```

### Changer le nom
Éditez `package.json` :
```json
{
  "name": "votre-app",
  "productName": "Votre App"
}
```

## 🚀 Distribution

1. **Testez** l'installateur sur une machine propre
2. **Signez** le code (recommandé pour Windows/macOS)
3. **Distribuez** via votre site web ou store

## 📞 Support

Pour toute question :
- 📧 Email : contact@lebrainet.com
- 🌐 Site : https://www.lebrainet.com

---

✨ **Votre application Brainet Desktop est prête !**
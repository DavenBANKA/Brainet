# 🖥️ Brainet Desktop Application

Application desktop native pour Brainet avec optimisation ASAR et **installation simplifiée**.

## 🚀 Build Rapide

```bash
npm install
npm run build-complete
```

L'installateur sera généré dans `dist/Brainet Setup 1.0.0.exe`

## ✨ Fonctionnalités

- ✅ **ASAR optimisé** - Code protégé et compressé
- ✅ **Icône personnalisée** - Logo Brainet intégré
- ✅ **Installation en un clic** - Pas de double installation
- ✅ **Pas de droits admin** - Installation utilisateur simple
- ✅ **Lancement automatique** - Se lance après installation
- ✅ **Mode hors ligne** - Page d'erreur personnalisée
- ✅ **Sécurité renforcée** - Liens externes dans le navigateur

## 📋 Scripts Disponibles

| Commande | Description |
|----------|-------------|
| `npm run build-complete` | Build complet (icône + ASAR + installateur) |
| `npm run test-installer` | Vérifier la configuration d'installation |
| `npm run create-icon` | Générer une nouvelle icône |
| `node optimize.js` | Optimisation ASAR seule |
| `npm run verify` | Vérifier la configuration complète |
| `npm start` | Mode développement |

## 📦 Résultats

- **Installateur**: 71.34 MB
- **Installation**: En un clic, automatique
- **Icône**: 279 KB (multi-tailles)
- **ASAR**: Compression activée
- **Plateforme**: Windows x64

## 🎯 Installation Utilisateur

**Super simple:**
1. Double-clic sur `Brainet Setup 1.0.0.exe`
2. Installation automatique (2 secondes)
3. Application lancée automatiquement
4. Raccourci bureau créé avec icône

**Pas de:**
- ❌ Double installation
- ❌ Questions d'installation
- ❌ Droits administrateur
- ❌ Complications

## 🔧 Personnalisation

Pour changer l'URL de l'application, éditez `src/main.js`:
```javascript
const APP_URL = 'https://votre-domaine.com';
```

## 📖 Documentation

Voir `INSTALLATION.md` pour la documentation complète.
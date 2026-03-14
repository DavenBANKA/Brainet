const fs = require('fs');
const path = require('path');

// Script pour préparer le build de l'application Electron

console.log('🚀 Préparation du build Brainet Desktop...');

// Créer les dossiers nécessaires
const dirs = ['assets', 'dist', 'src'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Dossier créé: ${dir}`);
  }
});

// Instructions pour les icônes
console.log('\n📋 INSTRUCTIONS POUR FINALISER LE BUILD:');
console.log('');
console.log('1. ICÔNES REQUISES:');
console.log('   - Placez votre logo Brainet dans assets/icon.png (512x512px)');
console.log('   - Convertissez en .ico pour Windows: assets/icon.ico');
console.log('   - Convertissez en .icns pour macOS: assets/icon.icns');
console.log('');
console.log('2. INSTALLATION DES DÉPENDANCES:');
console.log('   npm install');
console.log('');
console.log('3. BUILD DE L\'APPLICATION:');
console.log('   npm run build-win    # Pour Windows (.exe + installateur)');
console.log('   npm run build-mac    # Pour macOS (.dmg)');
console.log('   npm run build-linux  # Pour Linux (.AppImage)');
console.log('');
console.log('4. FICHIERS GÉNÉRÉS:');
console.log('   - dist/Brainet Setup 1.0.0.exe (Installateur Windows)');
console.log('   - dist/Brainet-1.0.0.dmg (Installateur macOS)');
console.log('   - dist/Brainet-1.0.0.AppImage (Exécutable Linux)');
console.log('');
console.log('🎯 L\'installateur créera automatiquement:');
console.log('   - Raccourci sur le bureau');
console.log('   - Entrée dans le menu Démarrer');
console.log('   - Désinstalleur dans Programmes et fonctionnalités');

// Créer un fichier README pour les instructions
const readmeContent = `# Brainet Desktop App

## Installation et Build

### Prérequis
- Node.js 16+ 
- npm ou yarn

### Installation
\`\`\`bash
cd desktop-app
npm install
\`\`\`

### Développement
\`\`\`bash
npm run dev
\`\`\`

### Build Production
\`\`\`bash
# Windows
npm run build-win

# macOS  
npm run build-mac

# Linux
npm run build-linux

# Tous les OS
npm run build
\`\`\`

### Icônes
Placez vos icônes dans le dossier \`assets/\`:
- \`icon.png\` (512x512px) - Icône principale
- \`icon.ico\` (Windows)
- \`icon.icns\` (macOS)

### Sortie
Les installateurs seront générés dans \`dist/\`:
- \`Brainet Setup 1.0.0.exe\` (Windows)
- \`Brainet-1.0.0.dmg\` (macOS)
- \`Brainet-1.0.0.AppImage\` (Linux)

## Fonctionnalités

- ✅ Application native avec icône sur le bureau
- ✅ Installateur automatique
- ✅ Menu natif de l'OS
- ✅ Raccourcis clavier
- ✅ Gestion hors ligne
- ✅ Auto-updater
- ✅ Support multi-plateforme
`;

fs.writeFileSync('README.md', readmeContent);
console.log('✅ README.md créé');

console.log('\n🎉 Setup terminé! Suivez les instructions ci-dessus.');
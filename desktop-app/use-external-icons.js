const fs = require('fs');
const path = require('path');

console.log('🎨 Utilisation de vos icônes externes...\n');

async function useExternalIcons() {
  try {
    const externalIconsPath = '../icone';
    const assetsPath = 'assets';
    
    // Vérifier que le dossier externe existe
    if (!fs.existsSync(externalIconsPath)) {
      console.log('❌ Dossier icone non trouvé:', path.resolve(externalIconsPath));
      return;
    }
    
    // Lister tous les fichiers ICO
    const iconFiles = fs.readdirSync(externalIconsPath)
      .filter(file => file.toLowerCase().endsWith('.ico'))
      .sort();
    
    console.log('📂 Icônes trouvées:', iconFiles.length);
    iconFiles.forEach((file, index) => {
      const filePath = path.join(externalIconsPath, file);
      const stats = fs.statSync(filePath);
      console.log(`   ${index + 1}. ${file} (${Math.round(stats.size / 1024)} KB)`);
    });
    
    if (iconFiles.length === 0) {
      console.log('❌ Aucun fichier ICO trouvé dans le dossier icone');
      return;
    }
    
    // Analyser les tailles et choisir la meilleure
    console.log('\n🔍 Analyse des icônes...');
    
    let bestIcon = null;
    let bestSize = 0;
    
    for (const iconFile of iconFiles) {
      const iconPath = path.join(externalIconsPath, iconFile);
      const stats = fs.statSync(iconPath);
      
      // Préférer les icônes plus grandes (généralement de meilleure qualité)
      if (stats.size > bestSize) {
        bestIcon = iconFile;
        bestSize = stats.size;
      }
    }
    
    console.log(`✅ Meilleure icône sélectionnée: ${bestIcon} (${Math.round(bestSize / 1024)} KB)`);
    
    // Copier l'icône sélectionnée
    const sourcePath = path.join(externalIconsPath, bestIcon);
    const destPath = path.join(assetsPath, 'icon.ico');
    
    // Créer le dossier assets s'il n'existe pas
    if (!fs.existsSync(assetsPath)) {
      fs.mkdirSync(assetsPath, { recursive: true });
    }
    
    fs.copyFileSync(sourcePath, destPath);
    console.log('📋 Icône copiée vers:', destPath);
    
    // Copier aussi toutes les icônes pour avoir un backup
    console.log('\n📦 Sauvegarde de toutes les icônes...');
    const backupPath = path.join(assetsPath, 'icons-backup');
    if (!fs.existsSync(backupPath)) {
      fs.mkdirSync(backupPath, { recursive: true });
    }
    
    iconFiles.forEach((iconFile, index) => {
      const source = path.join(externalIconsPath, iconFile);
      const dest = path.join(backupPath, `icon-${index + 1}-${iconFile}`);
      fs.copyFileSync(source, dest);
    });
    
    console.log(`✅ ${iconFiles.length} icônes sauvegardées dans ${backupPath}`);
    
    // Mettre à jour la configuration
    console.log('\n⚙️  Mise à jour de la configuration...');
    
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Configurer pour utiliser l'icône externe
    packageJson.build.icon = 'assets/icon.ico';
    packageJson.build.win.icon = 'assets/icon.ico';
    packageJson.build.nsis.installerIcon = 'assets/icon.ico';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.ico';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.ico';
    
    // Ajouter les icônes de backup comme ressources extra
    if (!packageJson.build.extraResources) {
      packageJson.build.extraResources = [];
    }
    
    // Vérifier si la ressource n'existe pas déjà
    const hasIconsBackup = packageJson.build.extraResources.some(
      resource => resource.from && resource.from.includes('icons-backup')
    );
    
    if (!hasIconsBackup) {
      packageJson.build.extraResources.push({
        "from": "assets/icons-backup/",
        "to": "icons-backup/",
        "filter": ["**/*"]
      });
    }
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour');
    
    // Mettre à jour main.js pour utiliser la nouvelle icône
    const mainJsPath = 'src/main.js';
    if (fs.existsSync(mainJsPath)) {
      let mainJs = fs.readFileSync(mainJsPath, 'utf8');
      
      // Mettre à jour le chemin de l'icône
      mainJs = mainJs.replace(
        /icon:\s*path\.join\(__dirname,\s*['"][^'"]*['"]\)/g,
        "icon: path.join(__dirname, '../assets/icon.ico')"
      );
      
      fs.writeFileSync(mainJsPath, mainJs);
      console.log('✅ main.js mis à jour');
    }
    
    // Résumé final
    console.log('\n🎉 Configuration terminée!');
    console.log('📊 Icône principale:', `${bestIcon} (${Math.round(bestSize / 1024)} KB)`);
    console.log('📁 Emplacement:', destPath);
    console.log('💾 Backup:', `${iconFiles.length} icônes dans ${backupPath}`);
    
    console.log('\n🚀 Prêt pour le build!');
    console.log('   npm run build-win');
    console.log('   npm run build-complete');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

useExternalIcons();
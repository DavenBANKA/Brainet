const fs = require('fs');
const path = require('path');

console.log('🎯 Utilisation directe de vos icônes originales...\n');

async function useOriginalIcons() {
  try {
    const externalIconsPath = '../icone';
    const assetsPath = 'assets';
    
    if (!fs.existsSync(externalIconsPath)) {
      console.log('❌ Dossier icone non trouvé');
      return;
    }
    
    const iconFiles = fs.readdirSync(externalIconsPath)
      .filter(file => file.toLowerCase().endsWith('.ico'))
      .sort();
    
    console.log('📂 Icônes disponibles:', iconFiles.length);
    
    // Analyser les tailles pour trouver la plus grande
    const iconStats = iconFiles.map(file => {
      const filePath = path.join(externalIconsPath, file);
      const stats = fs.statSync(filePath);
      return {
        file,
        path: filePath,
        size: stats.size
      };
    });
    
    // Trier par taille (plus grande = meilleure)
    iconStats.sort((a, b) => b.size - a.size);
    
    console.log('📊 Vos icônes par taille:');
    iconStats.forEach((icon, index) => {
      console.log(`${index + 1}. ${icon.file} - ${Math.round(icon.size / 1024)} KB`);
    });
    
    // Essayer les 3 plus grandes icônes jusqu'à ce qu'une fonctionne
    const topIcons = iconStats.slice(0, 3);
    let successfulIcon = null;
    
    for (const iconInfo of topIcons) {
      console.log(`\n🔄 Test de ${iconInfo.file}...`);
      
      // Copier directement l'icône
      const destPath = path.join(assetsPath, 'icon.ico');
      fs.copyFileSync(iconInfo.path, destPath);
      
      console.log('✅ Icône copiée:', iconInfo.file);
      
      // Nettoyer le cache de build
      const distPath = 'dist';
      if (fs.existsSync(distPath)) {
        console.log('🧹 Nettoyage du cache de build...');
        fs.rmSync(distPath, { recursive: true, force: true });
      }
      
      // Tester le build
      console.log('🔨 Test du build...');
      
      try {
        const { execSync } = require('child_process');
        execSync('npm run build-win', { 
          stdio: 'pipe',
          cwd: process.cwd()
        });
        
        console.log('✅ Build réussi avec', iconInfo.file);
        successfulIcon = iconInfo;
        break;
        
      } catch (buildError) {
        console.log('❌ Build échoué avec', iconInfo.file);
        console.log('   Erreur:', buildError.message.split('\n')[0]);
        
        // Continuer avec l'icône suivante
        continue;
      }
    }
    
    if (!successfulIcon) {
      console.log('\n⚠️  Aucune icône n\'a fonctionné directement.');
      console.log('💡 Utilisation de la plus grande avec conversion minimale...');
      
      // Prendre la plus grande et juste la copier
      const largestIcon = iconStats[0];
      const destPath = path.join(assetsPath, 'icon.ico');
      fs.copyFileSync(largestIcon.path, destPath);
      
      console.log(`✅ Icône ${largestIcon.file} utilisée directement`);
      successfulIcon = largestIcon;
    }
    
    // Mettre à jour la configuration pour être sûr
    console.log('\n⚙️  Mise à jour de la configuration...');
    
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Utiliser uniquement le chemin vers votre icône
    packageJson.build.icon = 'assets/icon.ico';
    packageJson.build.win.icon = 'assets/icon.ico';
    packageJson.build.nsis.installerIcon = 'assets/icon.ico';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.ico';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.ico';
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour');
    
    // Copier TOUTES vos icônes dans assets pour que le build puisse les utiliser
    console.log('\n📦 Copie de toutes vos icônes dans assets...');
    
    iconFiles.forEach((iconFile, index) => {
      const source = path.join(externalIconsPath, iconFile);
      const dest = path.join(assetsPath, `original-${index + 1}-${iconFile}`);
      fs.copyFileSync(source, dest);
    });
    
    console.log(`✅ ${iconFiles.length} icônes originales copiées`);
    
    console.log('\n🎉 Configuration terminée!');
    console.log('📊 Icône utilisée:', successfulIcon.file);
    console.log('📁 Taille:', Math.round(successfulIcon.size / 1024), 'KB');
    console.log('\n🚀 Lancez maintenant: npm run build-win');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

useOriginalIcons();
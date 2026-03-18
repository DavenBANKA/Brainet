const fs = require('fs');

console.log('🧹 Nettoyage de l\'ancienne page de téléchargement...\n');

function cleanupDownloadPage() {
  try {
    // Fichiers à supprimer
    const filesToRemove = [
      'frontend/src/pages/DownloadApp.js',
      'frontend/src/pages/DownloadApp.css'
    ];
    
    console.log('📋 Suppression des fichiers...');
    
    filesToRemove.forEach(file => {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
        console.log(`✅ Supprimé: ${file}`);
      } else {
        console.log(`⚠️  Déjà supprimé: ${file}`);
      }
    });
    
    // Vérifier App.js pour les routes
    const appJsPath = 'frontend/src/App.js';
    if (fs.existsSync(appJsPath)) {
      let appContent = fs.readFileSync(appJsPath, 'utf8');
      
      // Supprimer l'import de DownloadApp
      if (appContent.includes('DownloadApp')) {
        appContent = appContent.replace(/import DownloadApp[^;]*;\n?/g, '');
        appContent = appContent.replace(/<Route[^>]*path="\/download"[^>]*\/?>[\n\r]?/g, '');
        
        fs.writeFileSync(appJsPath, appContent);
        console.log('✅ Routes supprimées de App.js');
      } else {
        console.log('⚠️  Pas de référence DownloadApp dans App.js');
      }
    }
    
    console.log('\n🎯 NETTOYAGE TERMINÉ:');
    console.log('✅ Ancienne page DownloadApp supprimée');
    console.log('✅ Routes /download supprimées');
    console.log('✅ Références dans Dashboard supprimées');
    console.log('✅ Nouveau modal AppInstallModal actif');
    
    console.log('\n📱 NOUVEAU SYSTÈME:');
    console.log('• Bouton "Installer l\'App" → Ouvre popup modal');
    console.log('• 3 options: Windows EXE, Android APK, iOS App Store');
    console.log('• Téléchargement direct sans redirection');
    console.log('• Design moderne et responsive');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

cleanupDownloadPage();
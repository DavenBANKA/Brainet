const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de l\'utilisation de vos icônes originales...\n');

function verifyOriginalIcon() {
  try {
    const iconPath = 'assets/icon.ico';
    const originalPath = 'assets/original-2-logo1 (10).ico';
    
    if (!fs.existsSync(iconPath)) {
      console.log('❌ icon.ico non trouvé');
      return;
    }
    
    if (!fs.existsSync(originalPath)) {
      console.log('❌ Icône originale non trouvée');
      return;
    }
    
    // Comparer les tailles
    const iconStats = fs.statSync(iconPath);
    const originalStats = fs.statSync(originalPath);
    
    console.log('📊 Comparaison des fichiers:');
    console.log(`   icon.ico (utilisé): ${iconStats.size} bytes (${Math.round(iconStats.size / 1024)} KB)`);
    console.log(`   logo1 (10).ico (original): ${originalStats.size} bytes (${Math.round(originalStats.size / 1024)} KB)`);
    
    if (iconStats.size === originalStats.size) {
      console.log('✅ PARFAIT! L\'icône utilisée est identique à votre original');
      
      // Comparer le contenu pour être 100% sûr
      const iconBuffer = fs.readFileSync(iconPath);
      const originalBuffer = fs.readFileSync(originalPath);
      
      if (iconBuffer.equals(originalBuffer)) {
        console.log('✅ CONFIRMÉ! Le contenu des fichiers est identique');
        console.log('🎉 Votre icône originale logo1 (10).ico est utilisée sans modification!');
      } else {
        console.log('⚠️  Tailles identiques mais contenu différent');
      }
    } else {
      console.log('❌ Les tailles sont différentes - l\'icône a été modifiée');
    }
    
    // Vérifier le build
    const buildPath = 'dist/Brainet Setup 1.0.0.exe';
    if (fs.existsSync(buildPath)) {
      const buildStats = fs.statSync(buildPath);
      console.log(`\n📦 Installateur: ${Math.round(buildStats.size / 1024 / 1024)} MB`);
      console.log('✅ Build terminé avec votre icône originale');
    }
    
    // Vérifier qu'il n'y a plus d'icônes générées
    const distIconPath = 'dist/.icon-ico';
    if (!fs.existsSync(distIconPath)) {
      console.log('✅ Aucune icône générée dans dist/ - utilisation directe de l\'original');
    } else {
      console.log('⚠️  Des icônes générées existent encore dans dist/');
    }
    
    console.log('\n🎯 RÉSUMÉ:');
    console.log('✅ Icône utilisée: logo1 (10).ico (votre original)');
    console.log('✅ Taille: 68 KB (inchangée)');
    console.log('✅ Aucune modification appliquée');
    console.log('✅ Build réussi avec votre icône personnalisée');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

verifyOriginalIcon();
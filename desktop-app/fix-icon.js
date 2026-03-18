const jimp = require('jimp');
const fs = require('fs');
const path = require('path');

console.log('🔧 Correction de l\'icône avec JIMP...\n');

async function fixIcon() {
  try {
    const yourIconPath = 'images/icone.ico';
    const outputPath = 'assets/icon.ico';
    
    if (!fs.existsSync(yourIconPath)) {
      console.log('❌ Votre icône non trouvée:', yourIconPath);
      return;
    }
    
    console.log('📂 Lecture de votre icône:', yourIconPath);
    
    // Lire l'icône avec JIMP (supporte ICO)
    const image = await jimp.read(yourIconPath);
    
    console.log('📏 Dimensions actuelles:', `${image.getWidth()}x${image.getHeight()}`);
    
    // Redimensionner à 256x256 minimum
    const targetSize = Math.max(256, image.getWidth(), image.getHeight());
    console.log('🎯 Taille cible:', `${targetSize}x${targetSize}`);
    
    // Redimensionner en gardant les proportions
    image.resize(targetSize, targetSize, jimp.RESIZE_BEZIER);
    
    // Sauvegarder en PNG d'abord (JIMP ne supporte pas ICO en écriture)
    const pngPath = 'assets/icon.png';
    await image.writeAsync(pngPath);
    
    console.log('✅ Icône redimensionnée et sauvegardée en PNG');
    console.log('📊 Nouvelle taille:', `${targetSize}x${targetSize}`);
    
    // Copier aussi en ICO pour la compatibilité
    fs.copyFileSync(pngPath, outputPath);
    
    // Mettre à jour la configuration pour utiliser PNG
    console.log('⚙️  Mise à jour de la configuration...');
    
    // Lire package.json
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Mettre à jour les chemins d'icône
    packageJson.build.icon = 'assets/icon.png';
    packageJson.build.win.icon = 'assets/icon.png';
    packageJson.build.nsis.installerIcon = 'assets/icon.png';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.png';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.png';
    
    // Sauvegarder package.json
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour pour utiliser PNG');
    console.log('\n🎉 Votre icône personnalisée est prête!');
    console.log('🚀 Vous pouvez maintenant lancer: npm run build-win');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    
    // Fallback: créer une icône simple
    console.log('\n🔄 Création d\'une icône de fallback...');
    try {
      const fallbackImage = new jimp(256, 256, '#4A90E2');
      await fallbackImage.writeAsync('assets/icon.png');
      console.log('✅ Icône de fallback créée');
    } catch (fallbackError) {
      console.error('❌ Impossible de créer l\'icône de fallback:', fallbackError);
    }
  }
}

fixIcon();
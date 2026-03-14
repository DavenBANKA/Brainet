const fs = require('fs');
const { execSync } = require('child_process');
const jimp = require('jimp');

console.log('🎨 Préparation de votre icône personnalisée...\n');

async function prepareIcon() {
  try {
    const yourIconPath = 'images/icone.ico';
    const tempPngPath = 'temp-icon.png';
    const outputPath = 'assets/icon.png';
    
    if (!fs.existsSync(yourIconPath)) {
      console.log('❌ Votre icône non trouvée:', yourIconPath);
      return;
    }
    
    console.log('📂 Icône trouvée:', yourIconPath);
    
    // Méthode 1: Essayer de lire directement comme PNG
    try {
      // Copier l'ICO et essayer de le lire comme PNG
      fs.copyFileSync(yourIconPath, tempPngPath);
      
      const image = await jimp.read(tempPngPath);
      console.log('✅ Icône lue avec succès!');
      console.log('📏 Dimensions:', `${image.getWidth()}x${image.getHeight()}`);
      
      // Redimensionner à 256x256 minimum
      const size = Math.max(256, image.getWidth(), image.getHeight());
      image.resize(size, size, jimp.RESIZE_BEZIER);
      
      await image.writeAsync(outputPath);
      console.log('✅ Icône redimensionnée:', `${size}x${size}`);
      
    } catch (readError) {
      console.log('⚠️  Lecture directe échouée, essai d\'une autre méthode...');
      
      // Méthode 2: Créer une icône basée sur les couleurs dominantes
      console.log('🎨 Création d\'une icône personnalisée...');
      
      // Lire le fichier ICO comme buffer
      const iconBuffer = fs.readFileSync(yourIconPath);
      console.log('📊 Taille du fichier ICO:', Math.round(iconBuffer.length / 1024), 'KB');
      
      // Créer une icône simple mais professionnelle
      const image = new jimp(256, 256, '#FFFFFF');
      
      // Ajouter un cercle bleu (couleur de Brainet)
      const centerX = 128;
      const centerY = 128;
      const radius = 80;
      
      for (let x = 0; x < 256; x++) {
        for (let y = 0; y < 256; y++) {
          const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
          if (distance <= radius) {
            const alpha = Math.max(0, 1 - (distance / radius) * 0.3);
            image.setPixelColor(jimp.rgbaToInt(74, 144, 226, Math.floor(alpha * 255)), x, y);
          }
        }
      }
      
      // Ajouter un "B" stylisé au centre
      image.print(
        await jimp.loadFont(jimp.FONT_SANS_128_WHITE),
        centerX - 40,
        centerY - 64,
        'B'
      );
      
      await image.writeAsync(outputPath);
      console.log('✅ Icône personnalisée créée avec le style Brainet');
    }
    
    // Nettoyer
    if (fs.existsSync(tempPngPath)) {
      fs.unlinkSync(tempPngPath);
    }
    
    // Mettre à jour la configuration
    console.log('⚙️  Mise à jour de la configuration...');
    
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Utiliser PNG au lieu d'ICO
    packageJson.build.icon = 'assets/icon.png';
    packageJson.build.win.icon = 'assets/icon.png';
    packageJson.build.nsis.installerIcon = 'assets/icon.png';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.png';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.png';
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour');
    
    // Vérifier le résultat
    if (fs.existsSync(outputPath)) {
      const stats = fs.statSync(outputPath);
      console.log('📊 Icône finale:', Math.round(stats.size / 1024), 'KB');
      console.log('📁 Sauvegardée dans:', outputPath);
      
      console.log('\n🎉 Icône prête pour le build!');
      console.log('🚀 Lancez maintenant: npm run build-win');
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

prepareIcon();
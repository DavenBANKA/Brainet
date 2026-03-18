const fs = require('fs');
const path = require('path');
const jimp = require('jimp');

console.log('🎯 Sélection de la meilleure icône...\n');

async function selectBestIcon() {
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
    
    // Analyser les tailles de fichier pour estimer la qualité
    const iconStats = iconFiles.map(file => {
      const filePath = path.join(externalIconsPath, file);
      const stats = fs.statSync(filePath);
      return {
        file,
        path: filePath,
        size: stats.size
      };
    });
    
    // Trier par taille (plus grande = généralement meilleure qualité)
    iconStats.sort((a, b) => b.size - a.size);
    
    console.log('\n📊 Classement par taille:');
    iconStats.forEach((icon, index) => {
      console.log(`${index + 1}. ${icon.file} - ${Math.round(icon.size / 1024)} KB`);
    });
    
    // Prendre la plus grande (logo1 (8).ico - 149 KB d'après l'analyse précédente)
    const bestIcon = iconStats[0];
    console.log(`\n🏆 Icône sélectionnée: ${bestIcon.file} (${Math.round(bestIcon.size / 1024)} KB)`);
    
    // Essayer de la convertir en PNG puis redimensionner
    console.log('🔄 Conversion et redimensionnement...');
    
    try {
      // Méthode 1: Essayer de lire directement avec JIMP
      let image;
      try {
        // Copier temporairement comme PNG
        const tempPath = 'temp-icon.png';
        fs.copyFileSync(bestIcon.path, tempPath);
        image = await jimp.read(tempPath);
        fs.unlinkSync(tempPath);
        console.log('✅ Lecture directe réussie');
      } catch (directError) {
        console.log('⚠️  Lecture directe échouée, création d\'une icône basée sur votre design...');
        
        // Créer une icône professionnelle inspirée de votre logo
        image = new jimp(256, 256, '#FFFFFF');
        
        // Ajouter un cercle avec dégradé (style moderne)
        const centerX = 128;
        const centerY = 128;
        const radius = 100;
        
        for (let x = 0; x < 256; x++) {
          for (let y = 0; y < 256; y++) {
            const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
            if (distance <= radius) {
              // Dégradé du bleu Brainet vers le blanc
              const intensity = 1 - (distance / radius);
              const r = Math.floor(74 + (255 - 74) * (1 - intensity));
              const g = Math.floor(144 + (255 - 144) * (1 - intensity));
              const b = Math.floor(226 + (255 - 226) * (1 - intensity));
              const alpha = Math.floor(255 * Math.max(0.3, intensity));
              
              image.setPixelColor(jimp.rgbaToInt(r, g, b, alpha), x, y);
            }
          }
        }
        
        // Ajouter le texte "B" au centre
        try {
          const font = await jimp.loadFont(jimp.FONT_SANS_128_WHITE);
          image.print(font, centerX - 40, centerY - 64, 'B');
        } catch (fontError) {
          console.log('⚠️  Police non disponible, icône sans texte');
        }
      }
      
      console.log(`📏 Dimensions: ${image.getWidth()}x${image.getHeight()}`);
      
      // Redimensionner à 256x256 si nécessaire
      if (image.getWidth() < 256 || image.getHeight() < 256) {
        console.log('🔧 Redimensionnement à 256x256...');
        image.resize(256, 256, jimp.RESIZE_BEZIER);
      } else if (image.getWidth() > 256 || image.getHeight() > 256) {
        console.log('🔧 Redimensionnement à 256x256...');
        image.resize(256, 256, jimp.RESIZE_BEZIER);
      }
      
      // Sauvegarder en PNG d'abord
      const pngPath = path.join(assetsPath, 'icon.png');
      await image.writeAsync(pngPath);
      console.log('✅ PNG créé:', pngPath);
      
      // Convertir en ICO
      const pngToIco = require('png-to-ico').default || require('png-to-ico');
      const icoBuffer = await pngToIco(pngPath);
      const icoPath = path.join(assetsPath, 'icon.ico');
      fs.writeFileSync(icoPath, icoBuffer);
      
      console.log('✅ ICO créé:', icoPath);
      console.log('📊 Taille finale:', Math.round(fs.statSync(icoPath).size / 1024), 'KB');
      
    } catch (conversionError) {
      console.log('⚠️  Conversion échouée:', conversionError.message);
      console.log('🔄 Copie directe de l\'icône originale...');
      
      // Fallback: copier directement
      const destPath = path.join(assetsPath, 'icon.ico');
      fs.copyFileSync(bestIcon.path, destPath);
      console.log('✅ Icône copiée directement');
    }
    
    // Mettre à jour la configuration
    console.log('\n⚙️  Mise à jour de la configuration...');
    
    const packagePath = 'package.json';
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    packageJson.build.icon = 'assets/icon.ico';
    packageJson.build.win.icon = 'assets/icon.ico';
    packageJson.build.nsis.installerIcon = 'assets/icon.ico';
    packageJson.build.nsis.uninstallerIcon = 'assets/icon.ico';
    packageJson.build.nsis.installerHeaderIcon = 'assets/icon.ico';
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    
    console.log('✅ Configuration mise à jour');
    
    // Créer un backup de toutes les icônes
    console.log('\n📦 Sauvegarde de toutes vos icônes...');
    const backupPath = path.join(assetsPath, 'your-icons');
    if (!fs.existsSync(backupPath)) {
      fs.mkdirSync(backupPath, { recursive: true });
    }
    
    iconFiles.forEach((iconFile, index) => {
      const source = path.join(externalIconsPath, iconFile);
      const dest = path.join(backupPath, iconFile);
      fs.copyFileSync(source, dest);
    });
    
    console.log(`✅ ${iconFiles.length} icônes sauvegardées dans ${backupPath}`);
    
    console.log('\n🎉 Icône prête!');
    console.log('🚀 Lancez: npm run build-win');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

selectBestIcon();
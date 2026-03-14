const fs = require('fs');
const path = require('path');
const icojs = require('icojs');

console.log('🔍 Analyse des dimensions de vos icônes...\n');

async function analyzeAndSelectIcon() {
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
    
    console.log('📂 Analyse de', iconFiles.length, 'icônes...\n');
    
    let bestIcon = null;
    let bestScore = 0;
    const iconAnalysis = [];
    
    for (const iconFile of iconFiles) {
      const iconPath = path.join(externalIconsPath, iconFile);
      const stats = fs.statSync(iconPath);
      
      try {
        const buffer = fs.readFileSync(iconPath);
        const images = await icojs.parse(buffer);
        
        // Trouver la plus grande dimension dans ce fichier ICO
        let maxWidth = 0;
        let maxHeight = 0;
        
        images.forEach(img => {
          if (img.width > maxWidth) maxWidth = img.width;
          if (img.height > maxHeight) maxHeight = img.height;
        });
        
        const minDimension = Math.min(maxWidth, maxHeight);
        const fileSize = stats.size;
        
        // Score basé sur la taille minimale (doit être >= 256) et la qualité
        let score = 0;
        if (minDimension >= 256) {
          score = minDimension + (fileSize / 1000); // Bonus pour la taille de fichier
        }
        
        const analysis = {
          file: iconFile,
          path: iconPath,
          maxWidth,
          maxHeight,
          minDimension,
          fileSize,
          score,
          suitable: minDimension >= 256
        };
        
        iconAnalysis.push(analysis);
        
        console.log(`📊 ${iconFile}:`);
        console.log(`   Dimensions: ${maxWidth}x${maxHeight}`);
        console.log(`   Taille: ${Math.round(fileSize / 1024)} KB`);
        console.log(`   Convient: ${analysis.suitable ? '✅' : '❌'} (min: ${minDimension}px)`);
        console.log(`   Score: ${Math.round(score)}\n`);
        
        if (score > bestScore) {
          bestIcon = analysis;
          bestScore = score;
        }
        
      } catch (parseError) {
        console.log(`⚠️  ${iconFile}: Erreur d'analyse -`, parseError.message);
      }
    }
    
    // Trier par score
    iconAnalysis.sort((a, b) => b.score - a.score);
    
    console.log('🏆 CLASSEMENT:');
    iconAnalysis.forEach((icon, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
      console.log(`${medal} ${icon.file} - ${icon.maxWidth}x${icon.maxHeight} (${icon.suitable ? 'OK' : 'TROP PETIT'})`);
    });
    
    if (!bestIcon || !bestIcon.suitable) {
      console.log('\n❌ Aucune icône ne convient (toutes < 256x256)');
      console.log('💡 Je vais utiliser la plus grande et la redimensionner...');
      
      // Prendre la plus grande même si elle est trop petite
      bestIcon = iconAnalysis.reduce((prev, current) => 
        current.minDimension > prev.minDimension ? current : prev
      );
      
      // Redimensionner avec JIMP
      const jimp = require('jimp');
      const buffer = fs.readFileSync(bestIcon.path);
      
      try {
        // Essayer de lire comme PNG d'abord
        const tempPngPath = 'temp-icon.png';
        fs.copyFileSync(bestIcon.path, tempPngPath);
        
        const image = await jimp.read(tempPngPath);
        image.resize(256, 256, jimp.RESIZE_BEZIER);
        
        const outputPath = path.join(assetsPath, 'icon.png');
        await image.writeAsync(outputPath);
        
        // Convertir en ICO
        const pngToIco = require('png-to-ico').default || require('png-to-ico');
        const icoBuffer = await pngToIco(outputPath);
        fs.writeFileSync(path.join(assetsPath, 'icon.ico'), icoBuffer);
        
        // Nettoyer
        fs.unlinkSync(tempPngPath);
        
        console.log(`✅ Icône redimensionnée: ${bestIcon.file} -> 256x256`);
        
      } catch (resizeError) {
        console.log('⚠️  Redimensionnement échoué, création d\'une icône de fallback...');
        
        // Créer une icône simple
        const jimp = require('jimp');
        const fallbackImage = new jimp(256, 256, '#4A90E2');
        await fallbackImage.writeAsync(path.join(assetsPath, 'icon.png'));
        
        const pngToIco = require('png-to-ico').default || require('png-to-ico');
        const icoBuffer = await pngToIco(path.join(assetsPath, 'icon.png'));
        fs.writeFileSync(path.join(assetsPath, 'icon.ico'), icoBuffer);
        
        console.log('✅ Icône de fallback créée');
      }
      
    } else {
      // Copier la meilleure icône
      const destPath = path.join(assetsPath, 'icon.ico');
      fs.copyFileSync(bestIcon.path, destPath);
      
      console.log(`\n🎉 Meilleure icône sélectionnée: ${bestIcon.file}`);
      console.log(`📏 Dimensions: ${bestIcon.maxWidth}x${bestIcon.maxHeight}`);
      console.log(`📊 Taille: ${Math.round(bestIcon.fileSize / 1024)} KB`);
      console.log(`📁 Copiée vers: ${destPath}`);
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
    console.log('\n🚀 Prêt pour le build: npm run build-win');
    
  } catch (error) {
    console.error('❌ Erreur:', error);
  }
}

analyzeAndSelectIcon();
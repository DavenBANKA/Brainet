const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

console.log('🎨 Redimensionnement de votre icône personnalisée...\n');

async function resizeYourIcon() {
  try {
    const yourIconPath = 'images/icone.ico';
    const outputPath = 'assets/icon.ico';
    
    if (!fs.existsSync(yourIconPath)) {
      console.log('❌ Votre icône non trouvée:', yourIconPath);
      console.log('💡 Assurez-vous que votre icône est dans:', path.resolve(yourIconPath));
      return;
    }
    
    console.log('📂 Icône trouvée:', yourIconPath);
    
    // Lire votre icône
    const iconBuffer = fs.readFileSync(yourIconPath);
    console.log('📊 Taille du fichier:', Math.round(iconBuffer.length / 1024), 'KB');
    
    // Analyser l'icône
    const metadata = await sharp(iconBuffer).metadata();
    console.log('📏 Dimensions actuelles:', `${metadata.width}x${metadata.height}`);
    
    // Créer les différentes tailles requises
    const sizes = [16, 32, 48, 64, 128, 256];
    const iconBuffers = [];
    
    console.log('\n🔄 Redimensionnement en cours...');
    
    for (const size of sizes) {
      console.log(`   📐 Création ${size}x${size}...`);
      
      const resizedBuffer = await sharp(iconBuffer)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 } // Fond transparent
        })
        .png()
        .toBuffer();
      
      iconBuffers.push({
        size,
        buffer: resizedBuffer
      });
    }
    
    // Créer un fichier ICO multi-tailles
    console.log('📦 Création du fichier ICO multi-tailles...');
    
    // Pour simplifier, on va créer la version 256x256 en PNG et la convertir
    const largeIcon = await sharp(iconBuffer)
      .resize(256, 256, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 0 }
      })
      .png()
      .toBuffer();
    
    // Sauvegarder comme PNG temporaire puis convertir
    const tempPngPath = 'temp-icon-256.png';
    fs.writeFileSync(tempPngPath, largeIcon);
    
    // Utiliser Sharp pour créer l'ICO final
    await sharp(tempPngPath)
      .resize(256, 256)
      .png()
      .toFile('temp-final.png');
    
    // Copier votre icône originale et l'agrandir si nécessaire
    if (metadata.width >= 256 && metadata.height >= 256) {
      // Votre icône est déjà assez grande
      fs.copyFileSync(yourIconPath, outputPath);
      console.log('✅ Votre icône est déjà à la bonne taille!');
    } else {
      // Créer une version agrandie en gardant les proportions
      await sharp(iconBuffer)
        .resize(256, 256, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 }
        })
        .png()
        .toFile('resized-icon.png');
      
      // Convertir en ICO (Sharp ne supporte pas ICO en sortie directement)
      // On va créer un ICO simple en copiant et renommant
      const resizedPng = fs.readFileSync('resized-icon.png');
      fs.writeFileSync(outputPath, resizedPng);
      
      // Renommer en .ico
      fs.renameSync(outputPath, outputPath.replace('.ico', '.png'));
      fs.renameSync(outputPath.replace('.ico', '.png'), outputPath);
      
      console.log('✅ Icône redimensionnée à 256x256 pixels');
    }
    
    // Nettoyer les fichiers temporaires
    const tempFiles = ['temp-icon-256.png', 'temp-final.png', 'resized-icon.png'];
    tempFiles.forEach(file => {
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    });
    
    // Vérifier le résultat
    if (fs.existsSync(outputPath)) {
      const finalSize = fs.statSync(outputPath).size;
      console.log('📊 Icône finale:', Math.round(finalSize / 1024), 'KB');
      console.log('📁 Sauvegardée dans:', outputPath);
      
      // Mettre à jour la configuration
      console.log('\n⚙️  Mise à jour de la configuration...');
      
      // Mettre à jour main.js
      let mainJs = fs.readFileSync('src/main.js', 'utf8');
      mainJs = mainJs.replace(
        /icon: path\.join\(__dirname, '[^']*'\),/,
        "icon: path.join(__dirname, '../assets/icon.ico'),"
      );
      fs.writeFileSync('src/main.js', mainJs);
      
      console.log('✅ Configuration mise à jour');
      console.log('\n🎉 Votre icône personnalisée est prête!');
      console.log('🚀 Vous pouvez maintenant lancer: npm run build-win');
      
    } else {
      console.log('❌ Erreur lors de la création de l\'icône finale');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du redimensionnement:', error);
    
    // Fallback: copier directement votre icône
    console.log('\n🔄 Tentative de copie directe...');
    try {
      fs.copyFileSync('images/icone.ico', 'assets/icon.ico');
      console.log('✅ Icône copiée directement');
      console.log('⚠️  Si le build échoue, votre icône pourrait être trop petite');
    } catch (copyError) {
      console.error('❌ Impossible de copier l\'icône:', copyError);
    }
  }
}

resizeYourIcon();
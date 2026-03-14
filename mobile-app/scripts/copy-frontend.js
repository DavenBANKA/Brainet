const fs = require('fs');
const path = require('path');

console.log('📂 Copie du build frontend vers mobile-app...\n');

// Fonction pour copier récursivement
function copyRecursive(src, dest) {
  const stats = fs.statSync(src);
  
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    const files = fs.readdirSync(src);
    files.forEach(file => {
      copyRecursive(path.join(src, file), path.join(dest, file));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

// Fonction pour calculer la taille d'un dossier
function getFolderSize(folderPath) {
  let totalSize = 0;
  
  function calculateSize(currentPath) {
    const stats = fs.statSync(currentPath);
    if (stats.isDirectory()) {
      const files = fs.readdirSync(currentPath);
      files.forEach(file => {
        calculateSize(path.join(currentPath, file));
      });
    } else {
      totalSize += stats.size;
    }
  }
  
  try {
    calculateSize(folderPath);
    return totalSize;
  } catch (error) {
    return 0;
  }
}

// Fonction pour formater la taille
function formatSize(bytes) {
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (bytes === 0) return '0 Bytes';
  const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

async function copyFrontend() {
  const frontendBuildPath = path.join(__dirname, '../../frontend/build');
  const mobileBuildPath = path.join(__dirname, '../dist');
  
  try {
    // Vérifier si le build frontend existe
    if (!fs.existsSync(frontendBuildPath)) {
      console.log('❌ Build frontend non trouvé dans:', frontendBuildPath);
      console.log('💡 Exécutez d\'abord: cd frontend && npm run build');
      process.exit(1);
    }
    
    // Supprimer l'ancien build mobile s'il existe
    if (fs.existsSync(mobileBuildPath)) {
      console.log('🗑️  Suppression de l\'ancien build mobile...');
      fs.rmSync(mobileBuildPath, { recursive: true, force: true });
    }
    
    // Copier le build frontend
    console.log('📋 Copie du build frontend...');
    copyRecursive(frontendBuildPath, mobileBuildPath);
    
    // Vérifier la copie
    const frontendSize = getFolderSize(frontendBuildPath);
    const mobileSize = getFolderSize(mobileBuildPath);
    
    console.log('✅ Copie terminée avec succès!');
    console.log(`📊 Taille source: ${formatSize(frontendSize)}`);
    console.log(`📊 Taille copiée: ${formatSize(mobileSize)}`);
    
    // Vérifier les fichiers essentiels
    const essentialFiles = ['index.html', 'static/js', 'static/css'];
    console.log('\n🔍 Vérification des fichiers essentiels:');
    
    essentialFiles.forEach(file => {
      const filePath = path.join(mobileBuildPath, file);
      if (fs.existsSync(filePath)) {
        console.log(`✅ ${file}`);
      } else {
        console.log(`❌ ${file} manquant`);
      }
    });
    
    // Modifier l'index.html pour mobile si nécessaire
    const indexPath = path.join(mobileBuildPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      let indexContent = fs.readFileSync(indexPath, 'utf8');
      
      // Ajouter des meta tags mobiles si pas présents
      if (!indexContent.includes('viewport')) {
        indexContent = indexContent.replace(
          '<head>',
          `<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">`
        );
        
        fs.writeFileSync(indexPath, indexContent);
        console.log('✅ Meta tags mobiles ajoutés à index.html');
      }
    }
    
    console.log('\n🎉 Build frontend prêt pour les applications mobiles!');
    console.log('📱 Vous pouvez maintenant lancer: npm run sync');
    
  } catch (error) {
    console.error('❌ Erreur lors de la copie:', error);
    process.exit(1);
  }
}

copyFrontend();
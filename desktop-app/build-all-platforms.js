const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Construction des installateurs pour toutes les plateformes...\n');

// Vérifier que les dépendances sont installées
if (!fs.existsSync('node_modules')) {
  console.log('📦 Installation des dépendances...');
  execSync('npm install', { stdio: 'inherit' });
}

// Nettoyer le dossier dist
if (fs.existsSync('dist')) {
  console.log('🧹 Nettoyage du dossier dist...');
  fs.rmSync('dist', { recursive: true, force: true });
}

const builds = [
  {
    name: 'Windows',
    command: 'npm run build-win',
    expectedFile: 'dist/Brainet Setup *.exe',
    outputName: 'Brainet-Setup.exe'
  },
  {
    name: 'macOS',
    command: 'npm run build-mac',
    expectedFile: 'dist/Brainet-*.dmg',
    outputName: 'Brainet-Setup.dmg'
  },
  {
    name: 'Linux',
    command: 'npm run build-linux',
    expectedFile: 'dist/Brainet-*.AppImage',
    outputName: 'Brainet-Setup.AppImage'
  }
];

const results = [];

for (const build of builds) {
  try {
    console.log(`\n🔨 Construction ${build.name}...`);
    console.log(`Commande: ${build.command}`);
    
    const startTime = Date.now();
    execSync(build.command, { stdio: 'inherit' });
    const buildTime = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // Vérifier que le fichier a été créé
    const distFiles = fs.readdirSync('dist');
    let builtFile = null;
    
    if (build.name === 'Windows') {
      builtFile = distFiles.find(f => f.includes('Setup') && f.endsWith('.exe'));
    } else if (build.name === 'macOS') {
      builtFile = distFiles.find(f => f.endsWith('.dmg'));
    } else if (build.name === 'Linux') {
      builtFile = distFiles.find(f => f.endsWith('.AppImage'));
    }
    
    if (builtFile) {
      const filePath = path.join('dist', builtFile);
      const fileSize = (fs.statSync(filePath).size / (1024 * 1024)).toFixed(1);
      
      // Copier vers le dossier frontend/public avec le nom standardisé
      const frontendPath = path.join('..', 'frontend', 'public', build.outputName);
      fs.copyFileSync(filePath, frontendPath);
      
      results.push({
        platform: build.name,
        success: true,
        file: builtFile,
        size: `${fileSize} MB`,
        buildTime: `${buildTime}s`,
        outputPath: frontendPath
      });
      
      console.log(`✅ ${build.name} construit avec succès!`);
      console.log(`   Fichier: ${builtFile}`);
      console.log(`   Taille: ${fileSize} MB`);
      console.log(`   Temps: ${buildTime}s`);
      console.log(`   Copié vers: ${frontendPath}`);
    } else {
      throw new Error(`Fichier de sortie non trouvé pour ${build.name}`);
    }
    
  } catch (error) {
    console.error(`❌ Erreur lors de la construction ${build.name}:`);
    console.error(error.message);
    
    results.push({
      platform: build.name,
      success: false,
      error: error.message
    });
  }
}

// Résumé final
console.log('\n' + '='.repeat(60));
console.log('📊 RÉSUMÉ DE LA CONSTRUCTION');
console.log('='.repeat(60));

results.forEach(result => {
  if (result.success) {
    console.log(`✅ ${result.platform.padEnd(10)} | ${result.size.padEnd(8)} | ${result.buildTime.padEnd(6)} | ${result.file}`);
  } else {
    console.log(`❌ ${result.platform.padEnd(10)} | ÉCHEC | ${result.error}`);
  }
});

const successCount = results.filter(r => r.success).length;
console.log(`\n🎯 ${successCount}/${results.length} plateformes construites avec succès`);

if (successCount === results.length) {
  console.log('\n🎉 Tous les installateurs ont été créés avec succès!');
  console.log('📁 Les fichiers sont disponibles dans frontend/public/ pour téléchargement');
} else {
  console.log('\n⚠️  Certaines constructions ont échoué. Vérifiez les erreurs ci-dessus.');
}

console.log('\n📋 Fichiers créés:');
results.filter(r => r.success).forEach(result => {
  console.log(`   - ${result.outputPath}`);
});
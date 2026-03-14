const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 CONSTRUCTION COMPLÈTE DE BRAINET');
console.log('=====================================');
console.log('Construction de tous les installateurs pour toutes les plateformes\n');

const startTime = Date.now();

// Fonction pour exécuter une commande dans un dossier
function runInDirectory(dir, command, description) {
  console.log(`\n📁 ${description}`);
  console.log(`   Dossier: ${dir}`);
  console.log(`   Commande: ${command}`);
  
  try {
    process.chdir(dir);
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ ${description} - Terminé`);
    return true;
  } catch (error) {
    console.error(`❌ ${description} - Erreur:`, error.message);
    return false;
  } finally {
    process.chdir('..');
  }
}

const results = [];

// 1. Build Desktop (Windows, macOS, Linux)
console.log('\n🖥️  CONSTRUCTION DESKTOP');
console.log('========================');

const desktopSuccess = runInDirectory(
  'desktop-app',
  'npm run build-all',
  'Applications Desktop (Windows, macOS, Linux)'
);

results.push({
  category: 'Desktop',
  success: desktopSuccess,
  platforms: ['Windows', 'macOS', 'Linux']
});

// 2. Build Mobile (Android, iOS)
console.log('\n📱 CONSTRUCTION MOBILE');
console.log('======================');

const mobileSuccess = runInDirectory(
  'mobile-app',
  'npm run build-mobile',
  'Applications Mobile (Android, iOS)'
);

results.push({
  category: 'Mobile',
  success: mobileSuccess,
  platforms: ['Android', 'iOS']
});

// 3. Vérifier les fichiers créés
console.log('\n📋 VÉRIFICATION DES FICHIERS');
console.log('=============================');

const expectedFiles = [
  'frontend/public/Brainet-Setup.exe',
  'frontend/public/Brainet-Setup.dmg',
  'frontend/public/Brainet-Setup.AppImage',
  'frontend/public/Brainet.apk',
  'frontend/public/Brainet.ipa'
];

const createdFiles = [];
const missingFiles = [];

expectedFiles.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    const size = (stats.size / (1024 * 1024)).toFixed(1);
    createdFiles.push({
      path: filePath,
      size: `${size} MB`,
      platform: path.basename(filePath)
    });
    console.log(`✅ ${filePath} (${size} MB)`);
  } else {
    missingFiles.push(filePath);
    console.log(`❌ ${filePath} - Manquant`);
  }
});

// 4. Résumé final
const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);

console.log('\n' + '='.repeat(60));
console.log('🎯 RÉSUMÉ FINAL DE LA CONSTRUCTION');
console.log('='.repeat(60));

console.log(`⏱️  Temps total: ${totalTime} minutes`);
console.log(`📦 Fichiers créés: ${createdFiles.length}/${expectedFiles.length}`);

console.log('\n📊 Par catégorie:');
results.forEach(result => {
  const status = result.success ? '✅' : '❌';
  console.log(`${status} ${result.category}: ${result.platforms.join(', ')}`);
});

if (createdFiles.length > 0) {
  console.log('\n📁 Fichiers disponibles pour téléchargement:');
  createdFiles.forEach(file => {
    console.log(`   • ${file.platform} - ${file.size}`);
  });
}

if (missingFiles.length > 0) {
  console.log('\n⚠️  Fichiers manquants:');
  missingFiles.forEach(file => {
    console.log(`   • ${file}`);
  });
}

console.log('\n🌐 Les fichiers sont maintenant disponibles dans le modal de téléchargement!');

if (createdFiles.length === expectedFiles.length) {
  console.log('\n🎉 SUCCÈS COMPLET! Tous les installateurs ont été créés.');
} else {
  console.log('\n⚠️  Construction partielle. Vérifiez les erreurs ci-dessus.');
}

console.log('\n📝 Instructions:');
console.log('   1. Les utilisateurs peuvent maintenant télécharger les vrais installateurs');
console.log('   2. Windows: Double-clic sur .exe');
console.log('   3. macOS: Ouvrir .dmg et glisser vers Applications');
console.log('   4. Linux: Rendre .AppImage exécutable et lancer');
console.log('   5. Android: Installer .apk (autoriser sources inconnues)');
console.log('   6. iOS: Installer .ipa via AltStore ou certificat développeur');

console.log('\n🔗 Modal de téléchargement mis à jour avec les vrais fichiers!');
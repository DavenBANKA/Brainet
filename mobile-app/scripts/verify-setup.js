const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de l\'environnement mobile Brainet...\n');

// Fonction pour vérifier une commande
function checkCommand(command, name) {
  try {
    execSync(command, { stdio: 'ignore' });
    console.log(`✅ ${name} installé`);
    return true;
  } catch (error) {
    console.log(`❌ ${name} non installé`);
    return false;
  }
}

// Fonction pour vérifier un fichier/dossier
function checkPath(filePath, name, required = true) {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    const size = stats.isFile() ? ` (${Math.round(stats.size / 1024)} KB)` : '';
    console.log(`✅ ${name}${size}`);
    return true;
  } else {
    const status = required ? '❌' : '⚠️ ';
    console.log(`${status} ${name} ${required ? 'manquant' : 'pas encore généré'}`);
    return !required;
  }
}

// Fonction pour obtenir la version d'un package
function getVersion(command) {
  try {
    return execSync(command, { encoding: 'utf8' }).trim();
  } catch (error) {
    return 'Non installé';
  }
}

async function verifySetup() {
  let allGood = true;

  // Vérification des prérequis système
  console.log('🔧 PRÉREQUIS SYSTÈME:');
  allGood &= checkCommand('node --version', 'Node.js');
  allGood &= checkCommand('npm --version', 'npm');
  
  console.log(`📦 Node.js: ${getVersion('node --version')}`);
  console.log(`📦 npm: ${getVersion('npm --version')}`);
  
  // Vérification des outils mobiles
  console.log('\n📱 OUTILS MOBILES:');
  const hasAndroidSDK = checkCommand('adb --version', 'Android SDK (ADB)');
  const hasJava = checkCommand('java --version', 'Java JDK');
  const hasXcode = process.platform === 'darwin' ? checkCommand('xcodebuild -version', 'Xcode') : false;
  
  if (process.platform === 'darwin') {
    console.log(`🍎 Xcode: ${getVersion('xcodebuild -version | head -1')}`);
  } else {
    console.log('🍎 Xcode: Disponible uniquement sur macOS');
  }

  // Vérification des fichiers de configuration
  console.log('\n⚙️  CONFIGURATION:');
  allGood &= checkPath('package.json', 'package.json');
  allGood &= checkPath('capacitor.config.ts', 'capacitor.config.ts');
  
  // Vérification des dépendances
  console.log('\n📦 DÉPENDANCES:');
  const hasNodeModules = checkPath('node_modules', 'node_modules', false);
  
  if (hasNodeModules) {
    checkPath('node_modules/@capacitor/core', '@capacitor/core');
    checkPath('node_modules/@capacitor/cli', '@capacitor/cli');
    checkPath('node_modules/sharp', 'sharp (génération d\'images)');
  }

  // Vérification des plateformes
  console.log('\n📱 PLATEFORMES:');
  const hasAndroid = checkPath('android', 'Plateforme Android', false);
  const hasIOS = checkPath('ios', 'Plateforme iOS', false);
  
  // Vérification du build web
  console.log('\n🌐 BUILD WEB:');
  const hasWebBuild = checkPath('dist', 'Build web (dist/)', false);
  if (hasWebBuild) {
    checkPath('dist/index.html', 'index.html');
  }

  // Vérification des ressources
  console.log('\n🎨 RESSOURCES:');
  checkPath('assets', 'Dossier assets', false);
  checkPath('scripts', 'Scripts de build');
  
  // Vérification des icônes générées
  if (hasAndroid) {
    checkPath('android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', 'Icônes Android', false);
  }
  if (hasIOS) {
    checkPath('ios/App/App/Assets.xcassets/AppIcon.appiconset', 'Icônes iOS', false);
  }

  // Recommandations
  console.log('\n💡 RECOMMANDATIONS:');
  
  if (!hasNodeModules) {
    console.log('📦 Exécutez: npm install');
  }
  
  if (!hasWebBuild) {
    console.log('🌐 Exécutez: npm run build:web');
  }
  
  if (!hasAndroid && hasAndroidSDK) {
    console.log('📱 Exécutez: npm run add:android');
  }
  
  if (!hasIOS && process.platform === 'darwin') {
    console.log('🍎 Exécutez: npm run add:ios');
  }

  if (!hasAndroidSDK) {
    console.log('📱 Installez Android Studio et configurez ANDROID_HOME');
  }

  if (!hasJava) {
    console.log('☕ Installez Java JDK 11 ou supérieur');
  }

  // Commandes disponibles
  console.log('\n📋 COMMANDES DISPONIBLES:');
  console.log('• npm run setup           - Configuration initiale complète');
  console.log('• npm run build-complete  - Build complet (APK + IPA)');
  console.log('• npm run create-icons    - Générer les icônes');
  console.log('• npm run create-splash   - Générer les splash screens');
  console.log('• npm run build:android   - Build APK Android');
  console.log('• npm run build:ios       - Build IPA iOS');
  console.log('• npm run run:android     - Test sur Android');
  console.log('• npm run run:ios         - Test sur iOS');

  // Résumé final
  console.log('\n🎯 RÉSUMÉ:');
  if (allGood && hasNodeModules) {
    console.log('✅ Environnement prêt pour le développement mobile!');
    console.log('🚀 Vous pouvez lancer: npm run build-complete');
  } else {
    console.log('⚠️  Configuration incomplète');
    console.log('🔧 Suivez les recommandations ci-dessus');
  }

  // Informations sur les plateformes
  console.log('\n📊 SUPPORT DES PLATEFORMES:');
  console.log(`📱 Android: ${hasAndroidSDK ? 'Prêt' : 'Nécessite Android Studio'}`);
  console.log(`🍎 iOS: ${process.platform === 'darwin' ? (hasXcode ? 'Prêt' : 'Nécessite Xcode') : 'macOS requis'}`);
}

verifySetup().catch(error => {
  console.error('❌ Erreur lors de la vérification:', error);
});
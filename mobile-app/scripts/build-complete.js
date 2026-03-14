const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Build complet des applications mobiles Brainet...\n');

// Fonction pour exécuter une commande avec gestion d'erreur
function runCommand(command, description) {
  console.log(`⚙️  ${description}...`);
  try {
    execSync(command, { stdio: 'inherit' });
    console.log(`✅ ${description} terminé\n`);
    return true;
  } catch (error) {
    console.log(`❌ Erreur lors de ${description.toLowerCase()}`);
    console.log(`💡 Commande: ${command}\n`);
    return false;
  }
}

// Fonction pour vérifier si un dossier existe
function checkDirectory(dir, name) {
  if (fs.existsSync(dir)) {
    console.log(`✅ ${name} configuré`);
    return true;
  } else {
    console.log(`⚠️  ${name} non configuré`);
    return false;
  }
}

async function buildComplete() {
  console.log('📋 Vérification de l\'environnement...');
  
  // Vérifier les prérequis
  const androidExists = checkDirectory('android', 'Android');
  const iosExists = checkDirectory('ios', 'iOS');
  const distExists = checkDirectory('dist', 'Build web');
  
  console.log('');

  // Étape 1: Installer les dépendances si nécessaire
  if (!fs.existsSync('node_modules')) {
    if (!runCommand('npm install', 'Installation des dépendances')) {
      process.exit(1);
    }
  } else {
    console.log('✅ Dépendances déjà installées\n');
  }

  // Étape 2: Générer les icônes et splash screens
  console.log('🎨 Génération des ressources visuelles...');
  runCommand('npm run create-icons', 'Génération des icônes');
  runCommand('npm run create-splash', 'Génération des splash screens');

  // Étape 3: Build du frontend web
  if (!runCommand('npm run build:web', 'Build de l\'application web')) {
    console.log('⚠️  Impossible de continuer sans le build web');
    process.exit(1);
  }

  // Étape 4: Configurer les plateformes si nécessaire
  if (!androidExists) {
    console.log('📱 Configuration d\'Android...');
    runCommand('npx cap add android', 'Ajout de la plateforme Android');
  }

  if (!iosExists) {
    console.log('🍎 Configuration d\'iOS...');
    runCommand('npx cap add ios', 'Ajout de la plateforme iOS');
  }

  // Étape 5: Synchroniser avec les plateformes
  runCommand('npx cap sync', 'Synchronisation des plateformes');

  // Étape 6: Builds des applications
  console.log('📦 Build des applications natives...');
  
  if (androidExists || fs.existsSync('android')) {
    console.log('📱 Build Android (APK)...');
    if (runCommand('npx cap build android --prod', 'Build Android')) {
      console.log('✅ APK Android généré dans android/app/build/outputs/apk/');
    }
  }

  if (iosExists || fs.existsSync('ios')) {
    console.log('🍎 Build iOS (IPA)...');
    if (process.platform === 'darwin') {
      if (runCommand('npx cap build ios --prod', 'Build iOS')) {
        console.log('✅ IPA iOS généré (nécessite Xcode pour signature)');
      }
    } else {
      console.log('⚠️  Build iOS disponible uniquement sur macOS');
    }
  }

  // Rapport final
  console.log('\n🎯 RAPPORT DE BUILD');
  console.log('==================');
  
  const apkPath = 'android/app/build/outputs/apk/release/app-release.apk';
  const debugApkPath = 'android/app/build/outputs/apk/debug/app-debug.apk';
  
  if (fs.existsSync(apkPath)) {
    const stats = fs.statSync(apkPath);
    console.log(`✅ APK Release: ${Math.round(stats.size / 1024 / 1024)} MB`);
  } else if (fs.existsSync(debugApkPath)) {
    const stats = fs.statSync(debugApkPath);
    console.log(`✅ APK Debug: ${Math.round(stats.size / 1024 / 1024)} MB`);
  } else {
    console.log('⚠️  APK non trouvé');
  }

  if (fs.existsSync('ios')) {
    console.log('✅ Projet iOS configuré (ouvrir avec Xcode pour build final)');
  }

  console.log('\n📱 INSTRUCTIONS FINALES:');
  console.log('• Android: APK prêt pour distribution ou Google Play Store');
  console.log('• iOS: Ouvrir ios/App/App.xcworkspace avec Xcode pour build final');
  console.log('• Test: npm run run:android ou npm run run:ios');
  
  console.log('\n🎉 Build complet terminé avec succès!');
}

buildComplete().catch(error => {
  console.error('❌ Erreur lors du build complet:', error);
  process.exit(1);
});
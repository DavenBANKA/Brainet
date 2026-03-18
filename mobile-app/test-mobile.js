const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Test complet de l\'environnement mobile Brainet...\n');

// Fonction pour exécuter une commande de test
function testCommand(command, description, required = true) {
  console.log(`🔍 Test: ${description}...`);
  try {
    const result = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    console.log(`✅ ${description} - OK`);
    return true;
  } catch (error) {
    const status = required ? '❌' : '⚠️ ';
    console.log(`${status} ${description} - ${required ? 'ÉCHEC' : 'OPTIONNEL'}`);
    if (required && error.stdout) {
      console.log(`   Détails: ${error.stdout.trim()}`);
    }
    return !required;
  }
}

// Fonction pour tester l'existence d'un fichier
function testFile(filePath, description, required = true) {
  console.log(`🔍 Test: ${description}...`);
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    const size = stats.isFile() ? ` (${Math.round(stats.size / 1024)} KB)` : '';
    console.log(`✅ ${description} - OK${size}`);
    return true;
  } else {
    const status = required ? '❌' : '⚠️ ';
    console.log(`${status} ${description} - ${required ? 'MANQUANT' : 'OPTIONNEL'}`);
    return !required;
  }
}

async function runTests() {
  let allTests = true;
  let score = 0;
  let totalTests = 0;

  console.log('🔧 TESTS DES PRÉREQUIS SYSTÈME');
  console.log('==============================');
  
  // Tests des outils système
  const systemTests = [
    ['node --version', 'Node.js installé', true],
    ['npm --version', 'npm installé', true],
    ['java --version', 'Java JDK installé', true],
    ['adb --version', 'Android SDK (ADB) installé', true]
  ];

  if (process.platform === 'darwin') {
    systemTests.push(['xcodebuild -version', 'Xcode installé', false]);
  }

  for (const [command, description, required] of systemTests) {
    totalTests++;
    if (testCommand(command, description, required)) {
      score++;
    } else if (required) {
      allTests = false;
    }
  }

  console.log('\n📦 TESTS DE CONFIGURATION');
  console.log('==========================');
  
  // Tests des fichiers de configuration
  const configTests = [
    ['package.json', 'Configuration package.json', true],
    ['capacitor.config.ts', 'Configuration Capacitor', true],
    ['scripts/create-icons.js', 'Script génération icônes', true],
    ['scripts/create-splash.js', 'Script génération splash', true],
    ['scripts/build-complete.js', 'Script build complet', true],
    ['scripts/verify-setup.js', 'Script vérification', true],
    ['android-config/AndroidManifest.xml', 'Template Android Manifest', true],
    ['ios-config/Info.plist', 'Template iOS Info.plist', true]
  ];

  for (const [filePath, description, required] of configTests) {
    totalTests++;
    if (testFile(filePath, description, required)) {
      score++;
    } else if (required) {
      allTests = false;
    }
  }

  console.log('\n🎨 TESTS DES RESSOURCES');
  console.log('=======================');
  
  // Tests des ressources (optionnels car générées à la demande)
  const resourceTests = [
    ['assets', 'Dossier assets', false],
    ['dist', 'Build web', false],
    ['android', 'Plateforme Android', false],
    ['ios', 'Plateforme iOS', false]
  ];

  for (const [filePath, description, required] of resourceTests) {
    totalTests++;
    if (testFile(filePath, description, required)) {
      score++;
    }
  }

  console.log('\n📱 TESTS DES DÉPENDANCES');
  console.log('========================');
  
  // Test des dépendances npm
  if (fs.existsSync('node_modules')) {
    const depTests = [
      ['node_modules/@capacitor/core', '@capacitor/core', true],
      ['node_modules/@capacitor/cli', '@capacitor/cli', true],
      ['node_modules/@capacitor/android', '@capacitor/android', true],
      ['node_modules/@capacitor/ios', '@capacitor/ios', true],
      ['node_modules/sharp', 'sharp (génération images)', true]
    ];

    for (const [filePath, description, required] of depTests) {
      totalTests++;
      if (testFile(filePath, description, required)) {
        score++;
      } else if (required) {
        allTests = false;
      }
    }
  } else {
    console.log('⚠️  node_modules non trouvé - Exécutez: npm install');
    totalTests += 5; // 5 dépendances non testées
  }

  console.log('\n🧪 TESTS FONCTIONNELS');
  console.log('=====================');
  
  // Tests des scripts npm
  const scriptTests = [
    ['npm run verify --silent', 'Script verify', false],
    ['npx cap doctor', 'Capacitor doctor', false]
  ];

  for (const [command, description, required] of scriptTests) {
    totalTests++;
    if (testCommand(command, description, required)) {
      score++;
    }
  }

  // Rapport final
  console.log('\n📊 RAPPORT DE TEST');
  console.log('==================');
  
  const percentage = Math.round((score / totalTests) * 100);
  console.log(`Score: ${score}/${totalTests} (${percentage}%)`);
  
  if (percentage >= 90) {
    console.log('🎉 EXCELLENT - Environnement prêt pour production!');
  } else if (percentage >= 70) {
    console.log('✅ BON - Environnement fonctionnel avec quelques améliorations possibles');
  } else if (percentage >= 50) {
    console.log('⚠️  MOYEN - Configuration incomplète, suivez les recommandations');
  } else {
    console.log('❌ INSUFFISANT - Configuration requise avant utilisation');
  }

  console.log('\n💡 PROCHAINES ÉTAPES:');
  
  if (!fs.existsSync('node_modules')) {
    console.log('1. Installer les dépendances: npm install');
  }
  
  if (!fs.existsSync('dist')) {
    console.log('2. Copier le build frontend: npm run copy-frontend');
  }
  
  if (!fs.existsSync('android') && !fs.existsSync('ios')) {
    console.log('3. Configurer les plateformes: npm run setup');
  }
  
  if (!fs.existsSync('assets')) {
    console.log('4. Générer les ressources: npm run create-icons && npm run create-splash');
  }
  
  console.log('5. Build complet: npm run build-complete');
  
  console.log('\n📱 COMMANDES UTILES:');
  console.log('• npm run verify     - Vérification complète');
  console.log('• npm run setup      - Configuration initiale');
  console.log('• npm run build-complete - Build APK + IPA');
  console.log('• npx cap doctor     - Diagnostics Capacitor');

  return allTests;
}

runTests().catch(error => {
  console.error('❌ Erreur lors des tests:', error);
  process.exit(1);
});
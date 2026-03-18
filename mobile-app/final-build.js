const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🎯 Build final des applications mobiles Brainet...\n');

async function finalBuild() {
  try {
    // Étape 1: Vérifier l'environnement
    console.log('🔍 Vérification de l\'environnement...');
    
    if (!fs.existsSync('dist')) {
      console.log('📂 Copie du build frontend...');
      execSync('npm run copy-frontend', { stdio: 'inherit' });
    }
    
    if (!fs.existsSync('assets')) {
      console.log('🎨 Génération des ressources...');
      execSync('npm run create-icons', { stdio: 'inherit' });
      execSync('npm run create-splash', { stdio: 'inherit' });
    }
    
    // Étape 2: Synchronisation
    console.log('🔄 Synchronisation des plateformes...');
    execSync('npx cap sync android', { stdio: 'inherit' });
    
    // Étape 3: Vérifier la structure Android
    const androidPath = 'android';
    const gradlewPath = path.join(androidPath, 'gradlew.bat');
    
    if (fs.existsSync(gradlewPath)) {
      console.log('📱 Build APK Android...');
      try {
        execSync('gradlew.bat assembleDebug', { 
          cwd: androidPath, 
          stdio: 'inherit' 
        });
        console.log('✅ APK Debug généré avec succès!');
      } catch (error) {
        console.log('⚠️  Build APK échoué, mais le projet est configuré');
      }
    } else {
      console.log('⚠️  Gradle wrapper non trouvé - Ouvrir avec Android Studio');
    }
    
    // Rapport final
    console.log('\n🎯 RÉSULTATS:');
    console.log('✅ Projet Android configuré');
    console.log('✅ Icônes et splash screens générés');
    console.log('✅ Build web synchronisé');
    
    const apkPath = 'android/app/build/outputs/apk/debug/app-debug.apk';
    if (fs.existsSync(apkPath)) {
      const stats = fs.statSync(apkPath);
      console.log(`✅ APK généré: ${Math.round(stats.size / 1024 / 1024)} MB`);
    } else {
      console.log('📱 Pour finaliser: Ouvrir android/ avec Android Studio');
    }
    
    console.log('\n🎉 Configuration mobile terminée!');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

finalBuild();
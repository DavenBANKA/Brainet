#!/usr/bin/env node

/**
 * Script de build pour générer un AAB/APK signé pour le Play Store
 * Usage: node build-release.js [aab|apk]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BUILD_TYPE = process.argv[2] || 'aab'; // aab ou apk
const KEYSTORE_PATH = path.join(__dirname, 'android', 'app', 'keystore', 'brainet-release-key.keystore');
const KEYSTORE_PROPS = path.join(__dirname, 'android', 'app', 'keystore', 'keystore.properties');

console.log('========================================');
console.log('   BUILD RELEASE BRAINET');
console.log('========================================');
console.log(`Type de build: ${BUILD_TYPE.toUpperCase()}`);
console.log('');

// Vérifications préalables
console.log('🔍 Vérification des prérequis...');

if (!fs.existsSync(KEYSTORE_PATH)) {
    console.error('❌ ERREUR: Le keystore n\'existe pas!');
    console.error('   Chemin attendu:', KEYSTORE_PATH);
    console.error('');
    console.error('   Veuillez générer le keystore d\'abord:');
    console.error('   cd android/app/keystore');
    console.error('   ./generate-keystore.bat (Windows) ou ./generate-keystore.sh (Mac/Linux)');
    process.exit(1);
}

if (!fs.existsSync(KEYSTORE_PROPS)) {
    console.error('❌ ERREUR: Le fichier keystore.properties n\'existe pas!');
    console.error('   Chemin attendu:', KEYSTORE_PROPS);
    console.error('');
    console.error('   Veuillez créer ce fichier à partir de keystore.properties.example');
    process.exit(1);
}

console.log('✅ Keystore trouvé');
console.log('✅ Configuration trouvée');
console.log('');

// Étape 1: Build du frontend
console.log('📦 Étape 1/4: Build du frontend React...');
try {
    execSync('npm run build', { 
        cwd: path.join(__dirname, '..', 'frontend'),
        stdio: 'inherit' 
    });
    console.log('✅ Frontend buildé avec succès');
} catch (error) {
    console.error('❌ Erreur lors du build du frontend');
    process.exit(1);
}

// Étape 2: Copie vers mobile-app/dist
console.log('');
console.log('📋 Étape 2/4: Copie des fichiers vers mobile-app...');
const frontendBuild = path.join(__dirname, '..', 'frontend', 'build');
const mobileDist = path.join(__dirname, 'dist');

if (fs.existsSync(mobileDist)) {
    fs.rmSync(mobileDist, { recursive: true, force: true });
}

fs.cpSync(frontendBuild, mobileDist, { recursive: true });
console.log('✅ Fichiers copiés avec succès');

// Étape 3: Sync Capacitor
console.log('');
console.log('🔄 Étape 3/4: Synchronisation Capacitor...');
try {
    execSync('npx cap sync android', { 
        cwd: __dirname,
        stdio: 'inherit' 
    });
    console.log('✅ Capacitor synchronisé');
} catch (error) {
    console.error('❌ Erreur lors de la synchronisation Capacitor');
    process.exit(1);
}

// Étape 4: Build Android signé
console.log('');
console.log(`🏗️  Étape 4/4: Build Android ${BUILD_TYPE.toUpperCase()} signé...`);
console.log('   (Cela peut prendre plusieurs minutes...)');

try {
    const androidDir = path.join(__dirname, 'android');
    
    if (BUILD_TYPE === 'aab') {
        // Build AAB (recommandé pour Play Store)
        execSync('./gradlew bundleRelease', { 
            cwd: androidDir,
            stdio: 'inherit',
            shell: true
        });
        
        const aabPath = path.join(androidDir, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
        const outputPath = path.join(__dirname, 'brainet-release.aab');
        
        if (fs.existsSync(aabPath)) {
            fs.copyFileSync(aabPath, outputPath);
            console.log('');
            console.log('========================================');
            console.log('   ✅ BUILD RÉUSSI!');
            console.log('========================================');
            console.log('');
            console.log('📦 Fichier AAB généré:');
            console.log(`   ${outputPath}`);
            console.log('');
            console.log('📤 Prochaines étapes:');
            console.log('   1. Testez l\'AAB localement avec bundletool');
            console.log('   2. Uploadez sur Google Play Console');
            console.log('   3. Créez une release (interne/alpha/beta/production)');
        }
    } else {
        // Build APK
        execSync('./gradlew assembleRelease', { 
            cwd: androidDir,
            stdio: 'inherit',
            shell: true
        });
        
        const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
        const outputPath = path.join(__dirname, 'brainet-release.apk');
        
        if (fs.existsSync(apkPath)) {
            fs.copyFileSync(apkPath, outputPath);
            console.log('');
            console.log('========================================');
            console.log('   ✅ BUILD RÉUSSI!');
            console.log('========================================');
            console.log('');
            console.log('📦 Fichier APK généré:');
            console.log(`   ${outputPath}`);
            console.log('');
            console.log('⚠️  Note: Google recommande l\'AAB pour le Play Store');
            console.log('   Pour générer un AAB: node build-release.js aab');
        }
    }
} catch (error) {
    console.error('❌ Erreur lors du build Android');
    console.error(error.message);
    process.exit(1);
}

console.log('');
console.log('🎉 Processus terminé avec succès!');

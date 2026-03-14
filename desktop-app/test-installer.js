const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de la configuration d\'installation...\n');

// Lire la configuration
try {
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    const nsis = packageJson.build?.nsis || {};
    
    console.log('📋 CONFIGURATION NSIS:');
    console.log(`✅ Installation en un clic: ${nsis.oneClick ? 'OUI' : 'NON'}`);
    console.log(`✅ Choix du répertoire: ${nsis.allowToChangeInstallationDirectory ? 'OUI' : 'NON'}`);
    console.log(`✅ Raccourci bureau: ${nsis.createDesktopShortcut ? 'OUI' : 'NON'}`);
    console.log(`✅ Menu démarrer: ${nsis.createStartMenuShortcut ? 'OUI' : 'NON'}`);
    console.log(`✅ Lancer après install: ${nsis.runAfterFinish ? 'OUI' : 'NON'}`);
    console.log(`✅ Installation par machine: ${nsis.perMachine ? 'OUI (admin requis)' : 'NON (utilisateur)'}`);
    console.log(`✅ Élévation autorisée: ${nsis.allowElevation ? 'OUI' : 'NON'}`);
    
    console.log('\n🎯 RÉSULTAT:');
    if (nsis.oneClick && !nsis.allowToChangeInstallationDirectory && !nsis.perMachine && !nsis.allowElevation) {
        console.log('✅ Configuration PARFAITE pour installation simple!');
        console.log('🚀 L\'utilisateur aura juste à double-cliquer et l\'app s\'installe automatiquement');
        console.log('📱 Pas de double installation, pas de questions, installation directe');
    } else {
        console.log('⚠️  Configuration peut causer des complications');
    }
    
    // Vérifier si l'installateur existe
    const installerPath = path.join(__dirname, 'dist', 'Brainet Setup 1.0.0.exe');
    if (fs.existsSync(installerPath)) {
        const stats = fs.statSync(installerPath);
        console.log(`\n📦 INSTALLATEUR GÉNÉRÉ:`);
        console.log(`✅ Fichier: Brainet Setup 1.0.0.exe`);
        console.log(`✅ Taille: ${Math.round(stats.size / 1024 / 1024)} MB`);
        console.log(`✅ Prêt pour distribution`);
    } else {
        console.log('\n⚠️  Installateur pas encore généré. Lancez: npm run build-complete');
    }
    
    console.log('\n📖 INSTRUCTIONS UTILISATEUR:');
    console.log('1. Double-cliquer sur "Brainet Setup 1.0.0.exe"');
    console.log('2. L\'installation se fait automatiquement (aucune question)');
    console.log('3. L\'application se lance automatiquement après installation');
    console.log('4. Raccourci créé sur le bureau avec l\'icône Brainet');
    
} catch (error) {
    console.log('❌ Erreur lecture configuration:', error.message);
}
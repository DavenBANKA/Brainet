const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Build complet de Brainet Desktop avec ASAR...\n');

// Étape 1: Créer l'icône si elle n'existe pas
const iconPath = path.join(__dirname, 'assets', 'icon.ico');
if (!fs.existsSync(iconPath)) {
    console.log('🎨 Génération de l\'icône...');
    try {
        execSync('node create-simple-icon.js', { stdio: 'inherit' });
        console.log('✅ Icône générée avec succès\n');
    } catch (error) {
        console.log('⚠️  Erreur lors de la génération de l\'icône, mais on continue...\n');
    }
} else {
    console.log('✅ Icône déjà présente\n');
}

// Étape 2: Lancer l'optimisation ASAR
console.log('📦 Lancement de l\'optimisation ASAR...');
try {
    execSync('node optimize.js', { stdio: 'inherit' });
    console.log('\n🎉 Build complet terminé avec succès!');
    console.log('📁 Vérifiez le dossier "dist/" pour les fichiers générés.');
} catch (error) {
    console.log('\n❌ Erreur lors du build complet');
    process.exit(1);
}
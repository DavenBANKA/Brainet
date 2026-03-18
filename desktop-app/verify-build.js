const fs = require('fs');
const path = require('path');

console.log('🔍 Vérification de la configuration Brainet Desktop...\n');

// Vérifications
const checks = [
    {
        name: 'Icône ICO',
        path: 'assets/icon.ico',
        required: true
    },
    {
        name: 'Fichier principal',
        path: 'src/main.js',
        required: true
    },
    {
        name: 'Preload script',
        path: 'src/preload.js',
        required: true
    },
    {
        name: 'Page hors ligne',
        path: 'src/offline.html',
        required: true
    },
    {
        name: 'Configuration package.json',
        path: 'package.json',
        required: true
    },
    {
        name: 'Script d\'optimisation',
        path: 'optimize.js',
        required: true
    },
    {
        name: 'Générateur d\'icône',
        path: 'create-simple-icon.js',
        required: true
    },
    {
        name: 'Build complet',
        path: 'build-complete.js',
        required: true
    },
    {
        name: 'Installateur Windows',
        path: 'dist/Brainet Setup 1.0.0.exe',
        required: false
    }
];

let allGood = true;

checks.forEach(check => {
    const fullPath = path.join(__dirname, check.path);
    const exists = fs.existsSync(fullPath);
    
    if (exists) {
        const stats = fs.statSync(fullPath);
        const size = stats.isFile() ? `(${Math.round(stats.size / 1024)} KB)` : '(dossier)';
        console.log(`✅ ${check.name}: ${check.path} ${size}`);
    } else {
        const status = check.required ? '❌' : '⚠️ ';
        console.log(`${status} ${check.name}: ${check.path} - ${check.required ? 'MANQUANT' : 'Pas encore généré'}`);
        if (check.required) allGood = false;
    }
});

console.log('\n📋 CONFIGURATION ASAR:');
try {
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    const build = packageJson.build || {};
    
    console.log(`✅ ASAR activé: ${build.asar ? 'OUI' : 'NON'}`);
    console.log(`✅ Compression: ${build.compression || 'normale'}`);
    console.log(`✅ Icône Windows: ${build.win?.icon || 'non définie'}`);
    console.log(`✅ Scripts disponibles: ${Object.keys(packageJson.scripts || {}).length}`);
} catch (error) {
    console.log('❌ Erreur lecture package.json');
    allGood = false;
}

console.log('\n🎯 RÉSUMÉ:');
if (allGood) {
    console.log('✅ Configuration complète et prête!');
    console.log('🚀 Vous pouvez lancer: npm run build-complete');
} else {
    console.log('❌ Configuration incomplète');
    console.log('🔧 Vérifiez les fichiers manquants ci-dessus');
}

console.log('\n📖 COMMANDES DISPONIBLES:');
console.log('• npm run build-complete  - Build complet avec icône + ASAR');
console.log('• npm run create-icon     - Générer une nouvelle icône');
console.log('• node optimize.js        - Optimisation ASAR seule');
console.log('• npm start              - Lancer en mode développement');
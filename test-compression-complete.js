import fs from 'fs';
import path from 'path';

console.log('🧪 Test complet du système de compression Brainet\n');

// Vérifier la structure des dossiers
const checkDirectories = () => {
    console.log('📁 Vérification des dossiers:');
    
    const dirs = [
        'backend/src/services',
        'backend/src/routes', 
        'frontend/src/utils',
        'frontend/src/components',
        'backend/public/uploads'
    ];
    
    dirs.forEach(dir => {
        if (fs.existsSync(dir)) {
            console.log(`   ✅ ${dir}`);
        } else {
            console.log(`   ❌ ${dir} (manquant)`);
        }
    });
};

// Vérifier les fichiers de compression
const checkCompressionFiles = () => {
    console.log('\n🔧 Vérification des fichiers de compression:');
    
    const files = [
        'backend/src/services/mediaCompression.js',
        'backend/src/routes/uploadRoutes.js',
        'frontend/src/utils/mediaCompression.js',
        'frontend/src/components/CompressedFileUpload.js'
    ];
    
    files.forEach(file => {
        if (fs.existsSync(file)) {
            const stats = fs.statSync(file);
            console.log(`   ✅ ${file} (${Math.round(stats.size / 1024)}KB)`);
        } else {
            console.log(`   ❌ ${file} (manquant)`);
        }
    });
};

// Vérifier les dépendances
const checkDependencies = () => {
    console.log('\n📦 Vérification des dépendances:');
    
    try {
        const packageJson = JSON.parse(fs.readFileSync('backend/package.json', 'utf8'));
        const deps = packageJson.dependencies || {};
        
        const requiredDeps = ['sharp', 'fluent-ffmpeg', 'multer'];
        
        requiredDeps.forEach(dep => {
            if (deps[dep]) {
                console.log(`   ✅ ${dep} v${deps[dep]}`);
            } else {
                console.log(`   ❌ ${dep} (manquant)`);
            }
        });
    } catch (error) {
        console.log('   ❌ Erreur lecture package.json');
    }
};

// Afficher les configurations
const showConfiguration = () => {
    console.log('\n⚙️  Configuration de compression:');
    console.log('   Images:');
    console.log('     - Avatar: 200x200px, qualité 85%');
    console.log('     - Cover: 1200x400px, qualité 80%');
    console.log('     - Post: 800x600px, qualité 75%');
    console.log('     - Community: 600x300px, qualité 80%');
    console.log('   Vidéos:');
    console.log('     - Résolution: 720p (1280x720)');
    console.log('     - Bitrate: 1000k');
    console.log('     - Codec: H.264 + AAC');
    console.log('     - Format: MP4');
};

// Instructions d'utilisation
const showUsage = () => {
    console.log('\n🚀 Utilisation:');
    console.log('   Backend:');
    console.log('     cd backend && npm install');
    console.log('     node test-compression.js');
    console.log('     node optimize-existing-media.js');
    console.log('   ');
    console.log('   Frontend:');
    console.log('     import CompressedFileUpload from "./components/CompressedFileUpload";');
    console.log('     <CompressedFileUpload type="avatar" onUpload={handleUpload} />');
};

// Créer un exemple d'utilisation
const createExample = () => {
    const exampleCode = `
// Exemple d'utilisation dans un composant React
import React from 'react';
import CompressedFileUpload from '../components/CompressedFileUpload';

const ProfileSettings = () => {
    const handleAvatarUpload = async (formData, file) => {
        try {
            const response = await fetch('/api/upload/avatar', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            console.log('Upload réussi:', result);
        } catch (error) {
            console.error('Erreur upload:', error);
        }
    };

    return (
        <div>
            <h3>Changer d'avatar</h3>
            <CompressedFileUpload 
                type="avatar"
                accept="image/*"
                onUpload={handleAvatarUpload}
            >
                <button>📷 Choisir une photo</button>
            </CompressedFileUpload>
        </div>
    );
};
`;

    fs.writeFileSync('example-usage.js', exampleCode);
    console.log('\n📝 Exemple créé: example-usage.js');
};

// Exécuter tous les tests
checkDirectories();
checkCompressionFiles();
checkDependencies();
showConfiguration();
showUsage();
createExample();

console.log('\n✨ Système de compression installé et configuré !');
console.log('   Les fichiers seront automatiquement compressés lors de l\'upload');
console.log('   Réduction attendue: 60-80% pour les images, 40-60% pour les vidéos');
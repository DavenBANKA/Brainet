import { mediaCompression } from './src/services/mediaCompression.js';
import fs from 'fs';
import path from 'path';

async function testCompression() {
    console.log('🧪 Test du système de compression\n');
    
    // Créer les dossiers de test
    const testDir = 'test-media';
    const tempDir = 'public/uploads/temp';
    
    if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
    }
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }
    
    console.log('📁 Dossiers de test créés');
    console.log('✅ Service de compression initialisé');
    console.log('\n📊 Configuration de compression:');
    console.log('- Avatar: 200x200px, qualité 85%');
    console.log('- Cover: 1200x400px, qualité 80%');
    console.log('- Post: 800x600px, qualité 75%');
    console.log('- Vidéo: 720p, bitrate 1000k');
    
    console.log('\n🎯 Pour tester la compression:');
    console.log('1. Placez des images/vidéos dans le dossier test-media/');
    console.log('2. Relancez ce script avec des fichiers');
    
    // Tester avec des fichiers existants
    const testFiles = fs.readdirSync(testDir);
    if (testFiles.length === 0) {
        console.log('\n⚠️  Aucun fichier de test trouvé dans test-media/');
        return;
    }
    
    console.log(`\n🔄 Test avec ${testFiles.length} fichier(s):`);
    
    for (const file of testFiles) {
        const filePath = path.join(testDir, file);
        const ext = path.extname(file).toLowerCase();
        
        if (['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.avi', '.mov'].includes(ext)) {
            try {
                console.log(`\n📸 Traitement: ${file}`);
                
                // Copier vers temp pour test
                const tempPath = path.join(tempDir, file);
                fs.copyFileSync(filePath, tempPath);
                
                const result = await mediaCompression.processMedia(tempPath, 'post');
                
                if (result.success) {
                    console.log(`✅ Compression réussie:`);
                    console.log(`   Taille originale: ${Math.round(result.originalSize / 1024)}KB`);
                    console.log(`   Taille compressée: ${Math.round(result.compressedSize / 1024)}KB`);
                    console.log(`   Réduction: ${result.compressionRatio}%`);
                } else {
                    console.log(`❌ Échec: ${result.message}`);
                }
            } catch (error) {
                console.log(`❌ Erreur: ${error.message}`);
            }
        } else {
            console.log(`⏭️  Ignoré: ${file} (type non supporté)`);
        }
    }
}

testCompression().catch(console.error);
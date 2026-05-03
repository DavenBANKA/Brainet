import { videoWatermarkService } from './src/services/videoWatermarkService.js';
import fs from 'fs';
import path from 'path';

/**
 * Script de test pour le watermarking vidéo
 * Usage: node test-watermark.mjs [path/to/video.mp4]
 */

console.log('🎥 Test du Watermarking Vidéo Brainet');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Étape 1: Vérifier FFmpeg
console.log('1️⃣ Vérification de FFmpeg...');
const hasFFmpeg = await videoWatermarkService.checkFFmpeg();

if (hasFFmpeg) {
    console.log('   ✅ FFmpeg est installé et accessible\n');
} else {
    console.log('   ❌ FFmpeg n\'est pas installé');
    console.log('   📝 Installation:');
    console.log('      Ubuntu/Debian: sudo apt install ffmpeg');
    console.log('      macOS: brew install ffmpeg');
    console.log('      Windows: https://ffmpeg.org/download.html\n');
    process.exit(1);
}

// Étape 2: Vérifier le fichier vidéo
const videoPath = process.argv[2];

if (!videoPath) {
    console.log('2️⃣ Aucune vidéo fournie pour le test');
    console.log('   💡 Usage: node test-watermark.mjs path/to/video.mp4\n');
    console.log('   ℹ️  Le watermarking sera testé lors du prochain upload de vidéo\n');
    console.log('✅ Configuration OK - Prêt pour le watermarking automatique!');
    process.exit(0);
}

console.log('2️⃣ Vérification du fichier vidéo...');

if (!fs.existsSync(videoPath)) {
    console.log(`   ❌ Fichier introuvable: ${videoPath}\n`);
    process.exit(1);
}

const stats = fs.statSync(videoPath);
console.log(`   ✅ Fichier trouvé: ${path.basename(videoPath)}`);
console.log(`   📊 Taille: ${(stats.size / 1024 / 1024).toFixed(2)} MB\n`);

// Étape 3: Obtenir les infos de la vidéo
console.log('3️⃣ Analyse de la vidéo...');
const videoInfo = await videoWatermarkService.getVideoInfo(videoPath);

if (videoInfo) {
    const videoStream = videoInfo.streams.find(s => s.codec_type === 'video');
    if (videoStream) {
        console.log(`   📹 Codec: ${videoStream.codec_name}`);
        console.log(`   📐 Résolution: ${videoStream.width}x${videoStream.height}`);
        console.log(`   ⏱️  Durée: ${Math.round(videoInfo.format.duration)}s\n`);
    }
} else {
    console.log('   ⚠️  Impossible d\'obtenir les infos (non bloquant)\n');
}

// Étape 4: Créer une copie pour le test
console.log('4️⃣ Préparation du test...');
const testDir = path.join(path.dirname(videoPath), 'watermark-test');
if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
}

const testVideoPath = path.join(testDir, path.basename(videoPath));
fs.copyFileSync(videoPath, testVideoPath);
console.log(`   ✅ Copie créée: ${testVideoPath}\n`);

// Étape 5: Ajouter le watermark
console.log('5️⃣ Ajout du watermark Brainet...');
console.log('   ⏳ Traitement en cours (cela peut prendre quelques secondes)...\n');

const startTime = Date.now();

try {
    const success = await videoWatermarkService.watermarkVideo(testVideoPath, {
        position: 'bottom-right',
        opacity: 0.85,
        margin: 20,
        scale: 1.0
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    if (success) {
        console.log(`   ✅ Watermark ajouté avec succès en ${duration}s\n`);
        
        // Vérifier le fichier de sortie
        if (fs.existsSync(testVideoPath)) {
            const outputStats = fs.statSync(testVideoPath);
            const sizeDiff = ((outputStats.size - stats.size) / stats.size * 100).toFixed(2);
            
            console.log('6️⃣ Résultats:');
            console.log(`   📊 Taille originale: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
            console.log(`   📊 Taille avec watermark: ${(outputStats.size / 1024 / 1024).toFixed(2)} MB`);
            console.log(`   📈 Différence: ${sizeDiff > 0 ? '+' : ''}${sizeDiff}%`);
            console.log(`   📁 Fichier de sortie: ${testVideoPath}\n`);
            
            console.log('✅ Test terminé avec succès!');
            console.log('💡 Ouvre la vidéo pour vérifier le watermark dans le coin inférieur droit\n');
        }
    } else {
        console.log(`   ❌ Échec de l'ajout du watermark après ${duration}s`);
        console.log('   📝 Vérifiez les logs pour plus de détails\n');
        process.exit(1);
    }
} catch (error) {
    console.log(`   ❌ Erreur: ${error.message}\n`);
    console.error(error);
    process.exit(1);
}

// Étape 7: Instructions
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📋 Prochaines étapes:');
console.log('   1. Ouvre la vidéo de test pour vérifier le watermark');
console.log('   2. Si OK, le watermarking sera automatique sur tous les uploads');
console.log('   3. Redémarre le serveur: pm2 restart brainet-api');
console.log('   4. Upload une vidéo pour tester en production\n');

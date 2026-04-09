import { mediaCompression } from './src/services/mediaCompression.js';
import fs from 'fs';
import path from 'path';

async function optimizeExistingMedia() {
    console.log('🔧 Optimisation des médias existants\n');
    
    const uploadsDir = 'public/uploads';
    const backupDir = 'public/uploads/backup';
    
    // Créer le dossier de sauvegarde
    if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
        console.log('📁 Dossier de sauvegarde créé');
    }
    
    if (!fs.existsSync(uploadsDir)) {
        console.log('❌ Dossier uploads non trouvé');
        return;
    }
    
    const files = fs.readdirSync(uploadsDir).filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.avi', '.mov'].includes(ext) &&
               !file.includes('_compressed') && !file.includes('_thumb');
    });
    
    if (files.length === 0) {
        console.log('ℹ️  Aucun fichier à optimiser trouvé');
        return;
    }
    
    console.log(`🎯 ${files.length} fichier(s) à optimiser:\n`);
    
    let totalOriginalSize = 0;
    let totalCompressedSize = 0;
    let processedCount = 0;
    
    for (const file of files) {
        try {
            const filePath = path.join(uploadsDir, file);
            const backupPath = path.join(backupDir, file);
            
            // Sauvegarder l'original
            fs.copyFileSync(filePath, backupPath);
            
            console.log(`📸 Optimisation: ${file}`);
            
            const originalStats = fs.statSync(filePath);
            console.log(`   Taille originale: ${Math.round(originalStats.size / 1024)}KB`);
            
            // Copier vers temp pour traitement
            const tempPath = path.join(uploadsDir, 'temp', file);
            if (!fs.existsSync(path.dirname(tempPath))) {
                fs.mkdirSync(path.dirname(tempPath), { recursive: true });
            }
            fs.copyFileSync(filePath, tempPath);
            
            // Déterminer le type basé sur le nom du fichier
            let type = 'post';
            if (file.includes('avatar')) type = 'avatar';
            else if (file.includes('cover')) type = 'cover';
            else if (file.includes('community')) type = 'community';
            
            const result = await mediaCompression.processMedia(tempPath, type);
            
            if (result.success) {
                // Trouver le fichier compressé
                const tempDir = path.dirname(tempPath);
                const compressedFiles = fs.readdirSync(tempDir).filter(f => f.includes('_compressed'));
                
                if (compressedFiles.length > 0) {
                    const compressedFile = compressedFiles[0];
                    const compressedPath = path.join(tempDir, compressedFile);
                    
                    // Remplacer l'original par la version compressée
                    fs.renameSync(compressedPath, filePath);
                    
                    totalOriginalSize += result.originalSize;
                    totalCompressedSize += result.compressedSize;
                    processedCount++;
                    
                    console.log(`   ✅ Compressé: ${Math.round(result.compressedSize / 1024)}KB (-${result.compressionRatio}%)`);
                } else {
                    console.log(`   ⚠️  Fichier compressé non trouvé`);
                }
            } else {
                console.log(`   ❌ Échec: ${result.message}`);
            }
            
        } catch (error) {
            console.log(`   ❌ Erreur: ${error.message}`);
        }
        
        console.log('');
    }
    
    // Statistiques finales
    if (processedCount > 0) {
        const totalReduction = ((totalOriginalSize - totalCompressedSize) / totalOriginalSize * 100).toFixed(1);
        console.log('📊 Résultats de l\'optimisation:');
        console.log(`   Fichiers traités: ${processedCount}/${files.length}`);
        console.log(`   Taille originale totale: ${Math.round(totalOriginalSize / 1024 / 1024)}MB`);
        console.log(`   Taille compressée totale: ${Math.round(totalCompressedSize / 1024 / 1024)}MB`);
        console.log(`   Réduction totale: ${totalReduction}%`);
        console.log(`   Espace économisé: ${Math.round((totalOriginalSize - totalCompressedSize) / 1024 / 1024)}MB`);
        console.log('\n💾 Les fichiers originaux sont sauvegardés dans public/uploads/backup/');
    }
}

optimizeExistingMedia().catch(console.error);
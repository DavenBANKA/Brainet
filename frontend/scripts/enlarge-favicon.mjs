import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Agrandit le logo pour qu'il remplisse mieux l'onglet
 * Enlève l'espace transparent et agrandit l'image
 */

console.log('🔍 Agrandissement du Logo pour Favicon');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

const publicDir = join(__dirname, '../public');
const logoPath = join(publicDir, 'logo.png');
const outputPath = join(publicDir, 'favicon-large.png');

async function enlargeFavicon() {
    try {
        console.log('1️⃣ Lecture du logo original...');
        
        const logoBuffer = readFileSync(logoPath);
        const metadata = await sharp(logoBuffer).metadata();
        
        console.log(`   📏 Taille originale: ${metadata.width}x${metadata.height}px\n`);
        
        console.log('2️⃣ Suppression de l\'espace transparent...');
        
        // Trim: enlève l'espace transparent autour
        const trimmed = await sharp(logoBuffer)
            .trim()
            .toBuffer();
        
        const trimmedMeta = await sharp(trimmed).metadata();
        console.log(`   ✅ Après trim: ${trimmedMeta.width}x${trimmedMeta.height}px\n`);
        
        console.log('3️⃣ Agrandissement du logo...');
        
        // Tailles à générer (logo agrandi à 95% de l'espace)
        const sizes = [
            { size: 16, name: 'favicon-16.png' },
            { size: 32, name: 'favicon-32.png' },
            { size: 48, name: 'favicon-48.png' },
            { size: 64, name: 'favicon-64.png' }
        ];
        
        for (const { size, name } of sizes) {
            // Agrandir le logo à 95% de la taille (presque tout l'espace)
            const logoSize = Math.round(size * 0.95);
            
            await sharp(trimmed)
                .resize(logoSize, logoSize, {
                    fit: 'contain',
                    background: { r: 0, g: 0, b: 0, alpha: 0 } // Transparent
                })
                .extend({
                    top: Math.round((size - logoSize) / 2),
                    bottom: Math.round((size - logoSize) / 2),
                    left: Math.round((size - logoSize) / 2),
                    right: Math.round((size - logoSize) / 2),
                    background: { r: 0, g: 0, b: 0, alpha: 0 }
                })
                .png({ quality: 100, compressionLevel: 9 })
                .toFile(join(publicDir, name));
            
            console.log(`   ✅ ${name} - ${size}x${size}px (logo à 95%)`);
        }
        
        // Version principale agrandie
        await sharp(trimmed)
            .resize(512, 512, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png({ quality: 100 })
            .toFile(outputPath);
        
        console.log(`   ✅ favicon-large.png - 512x512px\n`);
        
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ Logo agrandi avec succès!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        console.log('📋 Fichiers créés:');
        console.log('   • favicon-16.png (logo à 95%)');
        console.log('   • favicon-32.png (logo à 95%)');
        console.log('   • favicon-48.png (logo à 95%)');
        console.log('   • favicon-64.png (logo à 95%)');
        console.log('   • favicon-large.png (512x512)\n');
        
        console.log('💡 Le logo remplit maintenant 95% de l\'onglet!\n');
        
    } catch (error) {
        console.error('❌ Erreur:', error);
        console.log('\n💡 Sharp n\'est pas installé. Installez-le avec:');
        console.log('   npm install sharp\n');
        process.exit(1);
    }
}

enlargeFavicon();

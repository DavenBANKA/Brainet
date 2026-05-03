import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Génère un favicon optimisé qui remplit bien l'onglet du navigateur
 * Style Netflix: logo grand et centré avec fond coloré
 */

console.log('🎨 Génération du Favicon Optimisé (Style Netflix)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

const publicDir = join(__dirname, '../public');
const logoPath = join(publicDir, 'logo.png');

// Couleur de fond Brainet (violet)
const backgroundColor = { r: 102, g: 126, b: 234, alpha: 1 }; // #667eea

async function generateFavicon() {
    try {
        console.log('1️⃣ Lecture du logo...');
        
        // Lire le logo original
        const logoBuffer = readFileSync(logoPath);
        const logoMetadata = await sharp(logoBuffer).metadata();
        
        console.log(`   ✅ Logo: ${logoMetadata.width}x${logoMetadata.height}px\n`);
        
        // Tailles à générer
        const sizes = [
            { size: 16, name: 'favicon-16x16.png', desc: 'Petit onglet' },
            { size: 32, name: 'favicon-32x32.png', desc: 'Onglet standard' },
            { size: 48, name: 'favicon-48x48.png', desc: 'Onglet HD' },
            { size: 64, name: 'favicon-64x64.png', desc: 'Onglet Retina' },
            { size: 128, name: 'favicon-128x128.png', desc: 'Haute résolution' },
            { size: 192, name: 'icon-192.png', desc: 'PWA Android' },
            { size: 512, name: 'icon-512.png', desc: 'PWA iOS' }
        ];
        
        console.log('2️⃣ Génération des favicons optimisés...\n');
        
        for (const { size, name, desc } of sizes) {
            // Calculer la taille du logo (80% de la taille totale pour avoir du padding)
            const logoSize = Math.round(size * 0.8);
            const padding = Math.round((size - logoSize) / 2);
            
            // Créer un canvas avec fond coloré
            const canvas = sharp({
                create: {
                    width: size,
                    height: size,
                    channels: 4,
                    background: backgroundColor
                }
            });
            
            // Redimensionner le logo
            const resizedLogo = await sharp(logoBuffer)
                .resize(logoSize, logoSize, {
                    fit: 'contain',
                    background: { r: 0, g: 0, b: 0, alpha: 0 }
                })
                .toBuffer();
            
            // Composer: fond + logo centré
            await canvas
                .composite([{
                    input: resizedLogo,
                    top: padding,
                    left: padding
                }])
                .png({ quality: 100, compressionLevel: 9 })
                .toFile(join(publicDir, name));
            
            console.log(`   ✅ ${name.padEnd(25)} ${size}x${size}px - ${desc}`);
        }
        
        console.log('\n3️⃣ Génération du favicon.ico...');
        
        // Générer le favicon.ico (multi-résolution)
        // Note: sharp ne supporte pas .ico directement, on crée un PNG 32x32
        await sharp(logoBuffer)
            .resize(32, 32, {
                fit: 'contain',
                background: backgroundColor
            })
            .png({ quality: 100 })
            .toFile(join(publicDir, 'favicon.png'));
        
        console.log('   ✅ favicon.png (32x32px)\n');
        
        console.log('4️⃣ Génération de l\'Apple Touch Icon...');
        
        // Apple Touch Icon (180x180 avec coins arrondis)
        const appleTouchSize = 180;
        const appleLogoSize = Math.round(appleTouchSize * 0.75);
        const applePadding = Math.round((appleTouchSize - appleLogoSize) / 2);
        
        const appleCanvas = sharp({
            create: {
                width: appleTouchSize,
                height: appleTouchSize,
                channels: 4,
                background: backgroundColor
            }
        });
        
        const appleResizedLogo = await sharp(logoBuffer)
            .resize(appleLogoSize, appleLogoSize, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .toBuffer();
        
        await appleCanvas
            .composite([{
                input: appleResizedLogo,
                top: applePadding,
                left: applePadding
            }])
            .png({ quality: 100 })
            .toFile(join(publicDir, 'apple-touch-icon.png'));
        
        console.log('   ✅ apple-touch-icon.png (180x180px)\n');
        
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ Favicons générés avec succès!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        console.log('📋 Fichiers créés:');
        console.log('   • favicon-16x16.png');
        console.log('   • favicon-32x32.png');
        console.log('   • favicon-48x48.png');
        console.log('   • favicon-64x64.png');
        console.log('   • favicon-128x128.png');
        console.log('   • icon-192.png');
        console.log('   • icon-512.png');
        console.log('   • favicon.png');
        console.log('   • apple-touch-icon.png\n');
        
        console.log('💡 Prochaine étape:');
        console.log('   Mettez à jour le HTML pour utiliser les nouveaux favicons\n');
        
    } catch (error) {
        console.error('❌ Erreur:', error);
        process.exit(1);
    }
}

generateFavicon();

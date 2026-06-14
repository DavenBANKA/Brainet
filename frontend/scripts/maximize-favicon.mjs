import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = join(__dirname, '../public');
const sourcePath = join(publicDir, 'logo.png');
const targetPath = join(publicDir, 'favicon-full.png');

async function maximizeFavicon() {
    try {
        console.log('🚀 Optimisation du favicon pour occupation maximale...');
        
        // On lit le .ico et on le convertit en PNG en supprimant les marges transparentes
        await sharp(sourcePath)
            .trim() // Enlève les bords transparents pour que le logo touche les bords
            .resize(256, 256, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png()
            .toFile(targetPath);
            
        console.log('✅ favicon-full.png généré avec succès (sans marges)');
    } catch (error) {
        console.error('❌ Erreur:', error);
    }
}

maximizeFavicon();

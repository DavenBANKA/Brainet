/**
 * Service de watermarking vidéo
 * Ajoute le logo et le texte "Brainet" sur les vidéos téléchargées
 */
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

/**
 * Vérifie si FFmpeg est installé
 */
async function checkFFmpeg() {
    try {
        await execAsync('ffmpeg -version');
        return true;
    } catch (error) {
        console.error('FFmpeg non installé ou non accessible');
        return false;
    }
}

/**
 * Crée un overlay de watermark avec logo et texte
 * Position: Coin inférieur droit (comme YouTube)
 */
async function createWatermarkOverlay(outputPath) {
    // Créer un fichier SVG pour le watermark
    const watermarkSvg = `
<svg width="200" height="60" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
            <feOffset dx="1" dy="1" result="offsetblur"/>
            <feComponentTransfer>
                <feFuncA type="linear" slope="0.5"/>
            </feComponentTransfer>
            <feMerge>
                <feMergeNode/>
                <feMergeNode in="SourceGraphic"/>
            </feMerge>
        </filter>
    </defs>
    
    <!-- Background semi-transparent -->
    <rect x="0" y="0" width="200" height="60" rx="8" fill="rgba(0,0,0,0.6)"/>
    
    <!-- Logo Circle -->
    <circle cx="30" cy="30" r="18" fill="#667eea"/>
    <text x="30" y="37" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="white" text-anchor="middle">B</text>
    
    <!-- Text "Brainet" -->
    <text x="60" y="38" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="white" filter="url(#shadow)">Brainet</text>
</svg>`;

    const svgPath = outputPath.replace('.png', '.svg');
    fs.writeFileSync(svgPath, watermarkSvg);
    
    // Convertir SVG en PNG avec ImageMagick ou rsvg-convert
    try {
        // Essayer avec rsvg-convert (plus fiable)
        await execAsync(`rsvg-convert -w 200 -h 60 "${svgPath}" -o "${outputPath}"`);
    } catch (error) {
        console.warn('rsvg-convert non disponible, essai avec ImageMagick...');
        try {
            await execAsync(`convert -background none "${svgPath}" "${outputPath}"`);
        } catch (error2) {
            console.warn('ImageMagick non disponible, création PNG basique...');
            // Fallback: créer un PNG simple avec FFmpeg
            await createSimpleWatermarkPng(outputPath);
        }
    }
    
    // Nettoyer le SVG temporaire
    if (fs.existsSync(svgPath)) {
        fs.unlinkSync(svgPath);
    }
    
    return outputPath;
}

/**
 * Crée un watermark PNG simple avec FFmpeg (fallback)
 */
async function createSimpleWatermarkPng(outputPath) {
    const ffmpegCmd = `ffmpeg -f lavfi -i color=c=black@0.6:s=200x60:d=1 -vf "drawtext=text='Brainet':fontsize=22:fontcolor=white:x=60:y=20:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" -frames:v 1 "${outputPath}" -y`;
    
    try {
        await execAsync(ffmpegCmd);
    } catch (error) {
        console.error('Erreur création watermark PNG:', error);
        throw new Error('Impossible de créer le watermark');
    }
}

/**
 * Ajoute un watermark à une vidéo
 * @param {string} inputPath - Chemin de la vidéo source
 * @param {string} outputPath - Chemin de la vidéo avec watermark
 * @param {object} options - Options de watermarking
 * @returns {Promise<string>} - Chemin de la vidéo watermarkée
 */
export async function addWatermarkToVideo(inputPath, outputPath, options = {}) {
    const {
        position = 'bottom-right', // top-left, top-right, bottom-left, bottom-right, center
        opacity = 0.8,
        margin = 20,
        scale = 1.0
    } = options;

    // Vérifier FFmpeg
    const hasFFmpeg = await checkFFmpeg();
    if (!hasFFmpeg) {
        console.warn('FFmpeg non disponible, vidéo non watermarkée');
        // Copier la vidéo sans watermark
        fs.copyFileSync(inputPath, outputPath);
        return outputPath;
    }

    // Créer le watermark
    const watermarkDir = path.join(path.dirname(inputPath), 'watermarks');
    if (!fs.existsSync(watermarkDir)) {
        fs.mkdirSync(watermarkDir, { recursive: true });
    }
    
    const watermarkPath = path.join(watermarkDir, 'brainet_watermark.png');
    
    // Créer ou réutiliser le watermark
    if (!fs.existsSync(watermarkPath)) {
        await createWatermarkOverlay(watermarkPath);
    }

    // Calculer la position du watermark
    let overlayPosition;
    const scaledWidth = Math.round(200 * scale);
    const scaledHeight = Math.round(60 * scale);
    
    switch (position) {
        case 'top-left':
            overlayPosition = `${margin}:${margin}`;
            break;
        case 'top-right':
            overlayPosition = `W-w-${margin}:${margin}`;
            break;
        case 'bottom-left':
            overlayPosition = `${margin}:H-h-${margin}`;
            break;
        case 'bottom-right':
            overlayPosition = `W-w-${margin}:H-h-${margin}`;
            break;
        case 'center':
            overlayPosition = `(W-w)/2:(H-h)/2`;
            break;
        default:
            overlayPosition = `W-w-${margin}:H-h-${margin}`;
    }

    // Commande FFmpeg pour ajouter le watermark
    const ffmpegCmd = `ffmpeg -i "${inputPath}" -i "${watermarkPath}" -filter_complex "[1:v]scale=${scaledWidth}:${scaledHeight},format=rgba,colorchannelmixer=aa=${opacity}[wm];[0:v][wm]overlay=${overlayPosition}:format=auto" -c:a copy -c:v libx264 -preset fast -crf 23 "${outputPath}" -y`;

    try {
        console.log('[Watermark] Ajout du watermark à la vidéo...');
        const { stdout, stderr } = await execAsync(ffmpegCmd, {
            maxBuffer: 50 * 1024 * 1024 // 50MB buffer
        });
        
        console.log('[Watermark] Watermark ajouté avec succès');
        
        // Vérifier que le fichier de sortie existe
        if (!fs.existsSync(outputPath)) {
            throw new Error('Fichier de sortie non créé');
        }
        
        return outputPath;
    } catch (error) {
        console.error('[Watermark] Erreur FFmpeg:', error.message);
        
        // En cas d'erreur, copier la vidéo originale
        if (!fs.existsSync(outputPath)) {
            console.warn('[Watermark] Fallback: copie de la vidéo sans watermark');
            fs.copyFileSync(inputPath, outputPath);
        }
        
        return outputPath;
    }
}

/**
 * Ajoute un watermark à une vidéo avec gestion des erreurs
 * Version simplifiée pour l'intégration
 */
export async function watermarkVideo(inputPath, options = {}) {
    const outputPath = inputPath.replace(/(\.[^.]+)$/, '_watermarked$1');
    
    try {
        await addWatermarkToVideo(inputPath, outputPath, options);
        
        // Si succès, remplacer l'original par la version watermarkée
        if (fs.existsSync(outputPath)) {
            const stats = fs.statSync(outputPath);
            if (stats.size > 0) {
                // Supprimer l'original
                fs.unlinkSync(inputPath);
                // Renommer la version watermarkée
                fs.renameSync(outputPath, inputPath);
                console.log('[Watermark] Vidéo watermarkée avec succès');
                return true;
            }
        }
        
        return false;
    } catch (error) {
        console.error('[Watermark] Erreur:', error);
        
        // Nettoyer le fichier de sortie si erreur
        if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
        }
        
        return false;
    }
}

/**
 * Obtient les informations d'une vidéo
 */
export async function getVideoInfo(videoPath) {
    try {
        const { stdout } = await execAsync(
            `ffprobe -v quiet -print_format json -show_format -show_streams "${videoPath}"`
        );
        return JSON.parse(stdout);
    } catch (error) {
        console.error('Erreur ffprobe:', error);
        return null;
    }
}

export const videoWatermarkService = {
    addWatermarkToVideo,
    watermarkVideo,
    getVideoInfo,
    checkFFmpeg
};

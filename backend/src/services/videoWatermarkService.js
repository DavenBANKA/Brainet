/**
 * Service de watermarking vidéo
 * Ajoute le logo et le texte "Brainet" sur les vidéos téléchargées
 */
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const execAsync = promisify(exec);

/**
 * Chemin vers le logo officiel pour le watermark
 */
const LOGO_PATH = path.join(__dirname, '../assets/logo_new.png');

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
 * Ajoute un watermark à une vidéo
 * @param {string} inputPath - Chemin de la vidéo source
 * @param {string} outputPath - Chemin de la vidéo avec watermark
 * @param {object} options - Options de watermarking
 * @returns {Promise<string>} - Chemin de la vidéo watermarkée
 */
export async function addWatermarkToVideo(inputPath, outputPath, options = {}) {
    const {
        position = 'bottom-right', // top-left, top-right, bottom-left, bottom-right, center
        opacity = 0.9,
        margin = 25,
        scale = 0.15 // Échelle relative à la largeur de la vidéo (ex: 15% de la largeur)
    } = options;

    // Vérifier FFmpeg
    const hasFFmpeg = await checkFFmpeg();
    if (!hasFFmpeg) {
        console.warn('FFmpeg non disponible, vidéo non watermarkée');
        // Copier la vidéo sans watermark
        fs.copyFileSync(inputPath, outputPath);
        return outputPath;
    }

    // Vérifier si le logo existe
    if (!fs.existsSync(LOGO_PATH)) {
        console.warn('Logo watermark introuvable à:', LOGO_PATH);
        fs.copyFileSync(inputPath, outputPath);
        return outputPath;
    }

    // Calculer la position et l'échelle du watermark avec FFmpeg
    // On utilise [1:v] pour le logo, on le redimensionne proportionnellement à la vidéo
    let overlayPosition;
    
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

    // Commande FFmpeg améliorée :
    // 1. Redimensionne le logo pour qu'il fasse 'scale' de la largeur de la vidéo
    // 2. Applique l'opacité
    // 3. Superpose à la position calculée
    const ffmpegCmd = `ffmpeg -i "${inputPath}" -i "${LOGO_PATH}" -filter_complex "[1:v]scale=W*${scale}:-1,format=rgba,colorchannelmixer=aa=${opacity}[wm];[0:v][wm]overlay=${overlayPosition}:format=auto" -c:a copy -c:v libx264 -preset fast -crf 23 "${outputPath}" -y`;

    try {
        console.log('[Watermark] Ajout du logo "new" à la vidéo...');
        const { stdout, stderr } = await execAsync(ffmpegCmd, {
            maxBuffer: 50 * 1024 * 1024 // 50MB buffer
        });
        
        console.log('[Watermark] Logo ajouté avec succès');
        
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

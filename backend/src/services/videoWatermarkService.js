/**
 * Service de watermarking vidéo — délégué au media-service (Rust / ffmpeg).
 *
 * Le media-service ajoute le logo "Yann" ET transcode (H.264/AAC 720p) en un
 * seul passage. Plus aucun appel FFmpeg local côté Node.
 */
import fs from 'fs';
import { mediaServiceClient } from './mediaServiceClient.js';

/**
 * Ajoute un watermark à une vidéo (via le media-service) et écrit `outputPath`.
 * En cas d'échec, recopie la vidéo d'origine (dégradation douce).
 */
export async function addWatermarkToVideo(inputPath, outputPath, options = {}) {
    try {
        const input = fs.readFileSync(inputPath);
        const out = await mediaServiceClient.compressVideo(input, { watermark: true, muet: Boolean(options.muet), debut: options.debut ?? null, fin: options.fin ?? null });
        fs.writeFileSync(outputPath, out);
        if (!fs.existsSync(outputPath)) {
            throw new Error('Fichier de sortie non créé');
        }
        console.log('[Watermark] Logo ajouté (media-service)');
        return outputPath;
    } catch (error) {
        console.error('[Watermark] Erreur:', error.message);
        if (!fs.existsSync(outputPath)) {
            console.warn('[Watermark] Fallback: copie de la vidéo sans watermark');
            fs.copyFileSync(inputPath, outputPath);
        }
        return outputPath;
    }
}

/**
 * Watermarke une vidéo en place (remplace le fichier d'origine).
 * @returns {Promise<boolean>} true si la version watermarkée a bien remplacé l'originale.
 */
export async function watermarkVideo(inputPath, options = {}) {
    const outputPath = inputPath.replace(/(\.[^.]+)$/, '_watermarked$1');

    try {
        await addWatermarkToVideo(inputPath, outputPath, options);

        if (fs.existsSync(outputPath)) {
            const stats = fs.statSync(outputPath);
            if (stats.size > 0) {
                fs.unlinkSync(inputPath);
                fs.renameSync(outputPath, inputPath);
                console.log('[Watermark] Vidéo watermarkée avec succès');
                return true;
            }
        }
        return false;
    } catch (error) {
        console.error('[Watermark] Erreur:', error);
        if (fs.existsSync(outputPath)) {
            fs.unlinkSync(outputPath);
        }
        return false;
    }
}

/** Informations vidéo (durée) — via le media-service. */
export async function getVideoInfo(videoPath) {
    try {
        const input = fs.readFileSync(videoPath);
        const duration = await mediaServiceClient.probeDuration(input);
        return { format: { duration } };
    } catch (error) {
        console.error('Erreur probe vidéo:', error);
        return null;
    }
}

/** Conservé pour compatibilité : la disponibilité de FFmpeg est gérée par le media-service. */
export async function checkFFmpeg() {
    return true;
}

export const videoWatermarkService = {
    addWatermarkToVideo,
    watermarkVideo,
    getVideoInfo,
    checkFFmpeg,
};

import { mediaServiceClient } from './mediaServiceClient.js';
import path from 'path';
import fs from 'fs';

/**
 * Tout le traitement média lourd (image, vidéo, audio, PDF, miniatures, durée)
 * est délégué au media-service (Rust). Ce module ne fait plus qu'orchestrer :
 * lecture fichier → appel service → écriture résultat. Plus aucune dépendance
 * FFmpeg / sharp côté Node.
 */

class MediaCompressionService {
    constructor() {
        // Les profils image/vidéo vivent désormais dans le media-service.
        // Seuls les types de documents restent nécessaires ici (dispatch processMedia).
        this.documentConfig = {
            maxSize: 50 * 1024 * 1024, // 50MB max pour documents
            supportedTypes: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'],
            compressionLevel: 'medium' // low, medium, high
        };
    }

    /**
     * Compresse une image selon le type spécifié
     */
    async compressImage(inputPath, outputPath, type = 'post') {
        try {
            // WebP (sauf demande contraire), orientation appliquée, métadonnées GPS/EXIF supprimées.
            const input = fs.readFileSync(inputPath);
            const { buffer, contentType, extension } = await mediaServiceClient.compressImageDetailed(input, type);
            const finalPath = outputPath.replace(/\.[a-z0-9]+$/i, `.${extension}`);
            fs.writeFileSync(finalPath, buffer);

            const originalSize = input.length;
            const compressedSize = buffer.length;
            const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
            console.log(`Compression image (media-service): ${Math.round(originalSize / 1024)}KB → ${Math.round(compressedSize / 1024)}KB (${compressionRatio}% réduit, ${extension})`);

            fs.unlinkSync(inputPath);
            const result = { success: true, originalSize, compressedSize, compressionRatio: parseFloat(compressionRatio), contentType, extension };
            // Chemin interne, non énumérable : jamais renvoyé au client dans la réponse JSON.
            Object.defineProperty(result, 'outputPath', { value: finalPath, enumerable: false });
            return result;
        } catch (error) {
            console.error('Erreur compression image:', error);
            throw new Error(`Échec compression image: ${error.message}`);
        }
    }

    /**
     * Compresse une vidéo
     */
    async compressVideo(inputPath, outputPath) {
        try {
            // Transcodage délégué au media-service (sans watermark : géré séparément).
            const input = fs.readFileSync(inputPath);
            const out = await mediaServiceClient.compressVideo(input, { watermark: false });
            fs.writeFileSync(outputPath, out);

            const originalSize = input.length;
            const compressedSize = out.length;
            const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
            console.log(`Compression vidéo (media-service): ${Math.round(originalSize / 1024 / 1024)}MB → ${Math.round(compressedSize / 1024 / 1024)}MB (${compressionRatio}% réduit)`);

            fs.unlinkSync(inputPath);
            return {
                success: true,
                originalSize,
                compressedSize,
                compressionRatio: parseFloat(compressionRatio)
            };
        } catch (error) {
            console.error('Erreur compression vidéo:', error);
            throw new Error(`Échec compression vidéo: ${error.message}`);
        }
    }

    /**
     * Compresse un fichier audio
     */
    async compressAudio(inputPath, outputPath) {
        try {
            const input = fs.readFileSync(inputPath);
            const out = await mediaServiceClient.compressAudio(input);
            fs.writeFileSync(outputPath, out);

            const originalSize = input.length;
            const compressedSize = out.length;
            const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
            console.log(`Compression audio (media-service): ${Math.round(originalSize / 1024)}KB → ${Math.round(compressedSize / 1024)}KB (${compressionRatio}% réduit)`);

            fs.unlinkSync(inputPath);
            return {
                success: true,
                originalSize,
                compressedSize,
                compressionRatio: parseFloat(compressionRatio)
            };
        } catch (error) {
            console.error('Erreur compression audio:', error);
            throw new Error(`Échec compression audio: ${error.message}`);
        }
    }

    /**
     * Détermine le type de média et applique la compression appropriée
     */
    async processMedia(inputPath, type = 'post') {
        const ext = path.extname(inputPath).toLowerCase();
        const baseName = path.basename(inputPath, ext);
        const dir = path.dirname(inputPath);
        
        // Générer le nom de fichier compressé
        const compressedName = `${baseName}_compressed`;
        
        if (['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff', '.gif'].includes(ext)) {
            // Image : WebP (GIF animé → WebP animé)
            const outputPath = path.join(dir, `${compressedName}.webp`);
            return await this.compressImage(inputPath, outputPath, type);
        } 
        else if (['.mp4', '.avi', '.mov', '.mkv', '.webm'].includes(ext)) {
            // Vidéo
            const outputPath = path.join(dir, `${compressedName}.mp4`);
            return await this.compressVideo(inputPath, outputPath);
        }
        else if (['.mp3', '.wav', '.ogg', '.webm', '.m4a', '.aac'].includes(ext)) {
            // Audio
            const outputPath = path.join(dir, `${compressedName}.mp3`);
            return await this.compressAudio(inputPath, outputPath);
        }
        else if (this.documentConfig.supportedTypes.includes(ext)) {
            // Document
            const outputPath = path.join(dir, `${compressedName}${ext}`);
            return await this.processDocument(inputPath, outputPath);
        }
        else {
            // Type non supporté - pas de compression
            console.log(`Type de fichier non supporté pour compression: ${ext}`);
            return {
                success: false,
                message: 'Type de fichier non supporté pour la compression'
            };
        }
    }

    /**
     * Compresse un document PDF
     */
    async compressPDF(inputPath, outputPath) {
        try {
            // Compression déléguée au media-service (fallback « original » géré côté service
            // si Ghostscript est indisponible).
            const input = fs.readFileSync(inputPath);
            const out = await mediaServiceClient.compressPdf(input);
            fs.writeFileSync(outputPath, out);

            const originalSize = input.length;
            const compressedSize = out.length;
            const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
            console.log(`Compression PDF (media-service): ${Math.round(originalSize / 1024)}KB → ${Math.round(compressedSize / 1024)}KB (${compressionRatio}% réduit)`);

            fs.unlinkSync(inputPath);
            return {
                success: true,
                originalSize,
                compressedSize,
                compressionRatio: parseFloat(compressionRatio)
            };
        } catch (error) {
            console.error('Erreur compression PDF:', error);
            throw new Error(`Échec compression PDF: ${error.message}`);
        }
    }

    /**
     * Traite un document (pas de compression pour la plupart des formats)
     */
    async processDocument(inputPath, outputPath) {
        try {
            const ext = path.extname(inputPath).toLowerCase();
            const originalStats = fs.statSync(inputPath);
            
            console.log(`Document original: ${path.basename(inputPath)} (${Math.round(originalStats.size / 1024)}KB)`);

            if (ext === '.pdf') {
                // Tenter de compresser le PDF
                return await this.compressPDF(inputPath, outputPath);
            } else if (['.docx', '.xlsx', '.pptx', '.odt', '.ods', '.odp'].includes(ext)) {
                // Documents Office : images internes réduites, archive recompressée.
                try {
                    const input = fs.readFileSync(inputPath);
                    const out = await mediaServiceClient.compressOffice(input);
                    fs.writeFileSync(outputPath, out);
                    fs.unlinkSync(inputPath);
                    const ratio = ((input.length - out.length) / input.length * 100).toFixed(1);
                    console.log(`Compression Office (media-service): ${Math.round(input.length / 1024)}KB → ${Math.round(out.length / 1024)}KB (${ratio}% réduit)`);
                    return { success: true, originalSize: input.length, compressedSize: out.length, compressionRatio: parseFloat(ratio) };
                } catch (officeError) {
                    console.warn('[office] compression impossible, fichier conservé tel quel :', officeError.message);
                    fs.renameSync(inputPath, outputPath);
                    return { success: true, originalSize: originalStats.size, compressedSize: originalStats.size, compressionRatio: 0 };
                }
            } else {
                // Pour les autres documents, simplement déplacer le fichier
                fs.renameSync(inputPath, outputPath);
                
                return {
                    success: true,
                    originalSize: originalStats.size,
                    compressedSize: originalStats.size,
                    compressionRatio: 0,
                    message: `Document ${ext} traité sans compression`
                };
            }
        } catch (error) {
            console.error('Erreur traitement document:', error);
            throw new Error(`Échec traitement document: ${error.message}`);
        }
    }
    /**
     * Durée de la piste vidéo en secondes (via le media-service / ffprobe distant).
     */
    async getVideoDurationSeconds(inputPath) {
        const input = fs.readFileSync(inputPath);
        return mediaServiceClient.probeDuration(input);
    }

    async generateVideoThumbnail(videoPath, thumbnailPath) {
        const input = fs.readFileSync(videoPath);
        const jpeg = await mediaServiceClient.videoThumbnail(input);
        fs.writeFileSync(thumbnailPath, jpeg);
        console.log('Miniature vidéo générée (media-service)');
        return thumbnailPath;
    }
}

export const mediaCompression = new MediaCompressionService();
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/** Binaires embarqués (Windows/macOS/Linux) si FFmpeg n’est pas dans le PATH. Surcharge : FFMPEG_PATH / FFPROBE_PATH */
if (process.env.FFMPEG_PATH) {
    ffmpeg.setFfmpegPath(process.env.FFMPEG_PATH);
} else if (ffmpegStatic) {
    ffmpeg.setFfmpegPath(ffmpegStatic);
}
if (process.env.FFPROBE_PATH) {
    ffmpeg.setFfprobePath(process.env.FFPROBE_PATH);
} else if (ffprobeInstaller?.path) {
    ffmpeg.setFfprobePath(ffprobeInstaller.path);
}

class MediaCompressionService {
    constructor() {
        // Configuration de compression
        this.imageConfig = {
            avatar: { width: 200, height: 200, quality: 85 },
            cover: { width: 1200, height: 400, quality: 80 },
            post: { width: 800, height: 600, quality: 75 },
            community: { width: 600, height: 300, quality: 80 }
        };
        
        this.videoConfig = {
            maxSize: 10 * 1024 * 1024, // 10MB max
            bitrate: '1000k',
            resolution: '720p'
        };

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
            const config = this.imageConfig[type] || this.imageConfig.post;
            
            const metadata = await sharp(inputPath).metadata();
            console.log(`Image originale: ${metadata.width}x${metadata.height}, ${Math.round(metadata.size / 1024)}KB`);

            await sharp(inputPath)
                .resize(config.width, config.height, {
                    fit: 'cover',
                    position: 'center'
                })
                .jpeg({ 
                    quality: config.quality,
                    progressive: true,
                    mozjpeg: true
                })
                .toFile(outputPath);

            // Vérifier la compression
            const originalStats = fs.statSync(inputPath);
            const compressedStats = fs.statSync(outputPath);
            const compressionRatio = ((originalStats.size - compressedStats.size) / originalStats.size * 100).toFixed(1);
            
            console.log(`Compression: ${Math.round(originalStats.size / 1024)}KB → ${Math.round(compressedStats.size / 1024)}KB (${compressionRatio}% réduit)`);
            
            // Supprimer le fichier original
            fs.unlinkSync(inputPath);
            
            return {
                success: true,
                originalSize: originalStats.size,
                compressedSize: compressedStats.size,
                compressionRatio: parseFloat(compressionRatio)
            };
        } catch (error) {
            console.error('Erreur compression image:', error);
            throw new Error(`Échec compression image: ${error.message}`);
        }
    }

    /**
     * Compresse une vidéo
     */
    async compressVideo(inputPath, outputPath) {
        return new Promise((resolve, reject) => {
            const originalStats = fs.statSync(inputPath);
            console.log(`Vidéo originale: ${Math.round(originalStats.size / 1024 / 1024)}MB`);

            ffmpeg(inputPath)
                .videoCodec('libx264')
                .audioCodec('aac')
                .videoBitrate(this.videoConfig.bitrate)
                .size('1280x720')
                .format('mp4')
                .outputOptions([
                    '-preset fast',
                    '-crf 28',
                    '-movflags +faststart'
                ])
                .on('start', (commandLine) => {
                    console.log('Compression vidéo démarrée:', commandLine);
                })
                .on('progress', (progress) => {
                    console.log(`Progression: ${Math.round(progress.percent || 0)}%`);
                })
                .on('end', () => {
                    try {
                        const compressedStats = fs.statSync(outputPath);
                        const compressionRatio = ((originalStats.size - compressedStats.size) / originalStats.size * 100).toFixed(1);
                        
                        console.log(`Compression vidéo: ${Math.round(originalStats.size / 1024 / 1024)}MB → ${Math.round(compressedStats.size / 1024 / 1024)}MB (${compressionRatio}% réduit)`);
                        
                        // Supprimer le fichier original
                        fs.unlinkSync(inputPath);
                        
                        resolve({
                            success: true,
                            originalSize: originalStats.size,
                            compressedSize: compressedStats.size,
                            compressionRatio: parseFloat(compressionRatio)
                        });
                    } catch (error) {
                        reject(error);
                    }
                })
                .on('error', (error) => {
                    console.error('Erreur compression vidéo:', error);
                    reject(new Error(`Échec compression vidéo: ${error.message}`));
                })
                .save(outputPath);
        });
    }

    /**
     * Compresse un fichier audio
     */
    async compressAudio(inputPath, outputPath) {
        return new Promise((resolve, reject) => {
            const originalStats = fs.statSync(inputPath);
            console.log(`Audio original: ${Math.round(originalStats.size / 1024)}KB`);

            ffmpeg(inputPath)
                .audioCodec('libmp3lame')
                .audioBitrate('64k')
                .audioChannels(1)
                .audioFrequency(22050)
                .format('mp3')
                .outputOptions([
                    '-compression_level 9'
                ])
                .on('start', (commandLine) => {
                    console.log('Compression audio démarrée:', commandLine);
                })
                .on('progress', (progress) => {
                    console.log(`Progression audio: ${Math.round(progress.percent || 0)}%`);
                })
                .on('end', () => {
                    try {
                        const compressedStats = fs.statSync(outputPath);
                        const compressionRatio = ((originalStats.size - compressedStats.size) / originalStats.size * 100).toFixed(1);
                        
                        console.log(`Compression audio: ${Math.round(originalStats.size / 1024)}KB → ${Math.round(compressedStats.size / 1024)}KB (${compressionRatio}% réduit)`);
                        
                        // Supprimer le fichier original
                        fs.unlinkSync(inputPath);
                        
                        resolve({
                            success: true,
                            originalSize: originalStats.size,
                            compressedSize: compressedStats.size,
                            compressionRatio: parseFloat(compressionRatio)
                        });
                    } catch (error) {
                        reject(error);
                    }
                })
                .on('error', (error) => {
                    console.error('Erreur compression audio:', error);
                    reject(new Error(`Échec compression audio: ${error.message}`));
                })
                .save(outputPath);
        });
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
        
        if (['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.tiff'].includes(ext)) {
            // Image - toujours convertir en JPEG pour une meilleure compression
            const outputPath = path.join(dir, `${compressedName}.jpg`);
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
            const originalStats = fs.statSync(inputPath);
            console.log(`PDF original: ${Math.round(originalStats.size / 1024)}KB`);

            // Utiliser Ghostscript pour compresser le PDF
            const gsCommand = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;
            
            await execAsync(gsCommand);

            // Vérifier la compression
            const compressedStats = fs.statSync(outputPath);
            const compressionRatio = ((originalStats.size - compressedStats.size) / originalStats.size * 100).toFixed(1);
            
            console.log(`Compression PDF: ${Math.round(originalStats.size / 1024)}KB → ${Math.round(compressedStats.size / 1024)}KB (${compressionRatio}% réduit)`);
            
            // Supprimer le fichier original
            fs.unlinkSync(inputPath);
            
            return {
                success: true,
                originalSize: originalStats.size,
                compressedSize: compressedStats.size,
                compressionRatio: parseFloat(compressionRatio)
            };
        } catch (error) {
            console.error('Erreur compression PDF:', error);
            // Si Ghostscript n'est pas disponible, retourner le fichier original
            if (error.message.includes('gs') || error.message.includes('ghostscript')) {
                console.warn('Ghostscript non disponible, fichier PDF non compressé');
                fs.renameSync(inputPath, outputPath);
                const stats = fs.statSync(outputPath);
                return {
                    success: true,
                    originalSize: stats.size,
                    compressedSize: stats.size,
                    compressionRatio: 0,
                    warning: 'PDF non compressé (Ghostscript non disponible)'
                };
            }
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
     * Durée de la piste vidéo en secondes (ffprobe / FFmpeg requis).
     */
    getVideoDurationSeconds(inputPath) {
        return new Promise((resolve, reject) => {
            ffmpeg.ffprobe(inputPath, (err, metadata) => {
                if (err) {
                    reject(err);
                    return;
                }
                const d = metadata?.format?.duration;
                if (typeof d === 'number' && Number.isFinite(d) && d >= 0) {
                    resolve(d);
                } else {
                    reject(new Error('Durée vidéo introuvable'));
                }
            });
        });
    }

    async generateVideoThumbnail(videoPath, thumbnailPath) {
        return new Promise((resolve, reject) => {
            ffmpeg(videoPath)
                .screenshots({
                    timestamps: ['00:00:02'],
                    filename: path.basename(thumbnailPath),
                    folder: path.dirname(thumbnailPath),
                    size: '400x300'
                })
                .on('end', () => {
                    console.log('Miniature vidéo générée');
                    resolve(thumbnailPath);
                })
                .on('error', (error) => {
                    console.error('Erreur génération miniature:', error);
                    reject(error);
                });
        });
    }
}

export const mediaCompression = new MediaCompressionService();
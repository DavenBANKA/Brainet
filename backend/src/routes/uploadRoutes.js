import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { supabase } from '../config/supabase.js';
import { mediaCompression } from '../services/mediaCompression.js';
import { cloudflareR2 } from '../services/cloudflareR2Service.js';

const router = express.Router();

// Config Multer pour stockage temporaire avant compression
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = 'public/uploads/temp';
        // Assurer que le dossier existe
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { 
        fileSize: 50 * 1024 * 1024 // 50MB limit (avant compression)
    },
    fileFilter: (req, file, cb) => {
        // Accepter images, vidéos, documents et audio
        const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mkv|webm|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf|mp3|wav|ogg|m4a|aac/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype) || 
                        file.mimetype.includes('document') || 
                        file.mimetype.includes('spreadsheet') || 
                        file.mimetype.includes('presentation') ||
                        file.mimetype.includes('audio') ||
                        file.mimetype === 'text/plain' ||
                        file.mimetype === 'application/pdf';
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Type de fichier non supporté'));
        }
    }
});

// Fonction helper pour traiter et compresser les fichiers
async function processAndCompress(file, type = 'post') {
    try {
        const ext = path.extname(file.originalname).toLowerCase();
        const isDocument = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'].includes(ext);
        
        // Déterminer si c'est audio ou vidéo (priorité au mimetype pour .webm)
        const isAudio = (file.mimetype && file.mimetype.startsWith('audio/')) ||
                        ['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext);
        const isVideo = !isAudio && ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'].includes(ext);
        
        // Pour les vidéos, uploader directement vers Cloudflare R2 (sans compression)
        if (isVideo) {
            console.log(`Upload vidéo vers R2 (sans compression): ${file.originalname}`);
            
            const originalStats = fs.statSync(file.path);
            
            try {
                // Upload direct vers Cloudflare R2
                const fileKey = cloudflareR2.generateFileKey(file.originalname, 'videos');
                const contentType = file.mimetype || 'video/mp4';
                
                const uploadResult = await cloudflareR2.uploadFile(file.path, fileKey, contentType);
                
                // Nettoyer le fichier temporaire
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
                
                return {
                    url: uploadResult.url,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: originalStats.size,
                        compressionRatio: 0,
                        message: 'Vidéo uploadée sans compression (FFmpeg non disponible)'
                    },
                    storage: 'cloudflare-r2',
                    key: uploadResult.key
                };
            } catch (r2Error) {
                console.error('Erreur upload R2 vidéo:', r2Error);
                // Fallback: stockage local
                const finalDir = 'public/uploads';
                if (!fs.existsSync(finalDir)) {
                    fs.mkdirSync(finalDir, { recursive: true });
                }
                
                const timestamp = Date.now();
                const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
                const finalFileName = `${timestamp}_${sanitizedName}`;
                const finalPath = path.join(finalDir, finalFileName);
                
                fs.renameSync(file.path, finalPath);
                
                return {
                    url: `/uploads/${finalFileName}`,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: originalStats.size,
                        compressionRatio: 0,
                        message: 'Vidéo uploadée sans compression'
                    },
                    storage: 'local',
                    warning: 'Vidéo stockée localement (R2 indisponible)'
                };
            }
        }
        
        // Pour les audios, uploader directement vers Cloudflare R2 (sans compression)
        if (isAudio) {
            console.log(`Upload audio vers R2 (sans compression): ${file.originalname}`);
            
            const originalStats = fs.statSync(file.path);
            
            try {
                // Upload direct vers Cloudflare R2
                const fileKey = cloudflareR2.generateFileKey(file.originalname, 'audio');
                let contentType = file.mimetype || 'audio/webm';
                if (path.extname(file.originalname).toLowerCase() === '.webm' && !contentType.startsWith('audio/')) {
                    contentType = 'audio/webm';
                }

                const uploadResult = await cloudflareR2.uploadFile(file.path, fileKey, contentType);
                
                // Nettoyer le fichier temporaire
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
                
                return {
                    url: uploadResult.url,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: originalStats.size,
                        compressionRatio: 0,
                        message: 'Audio uploadé sans compression (FFmpeg non disponible)'
                    },
                    storage: 'cloudflare-r2',
                    key: uploadResult.key
                };
            } catch (r2Error) {
                console.error('Erreur upload R2 audio:', r2Error);
                // Fallback: stockage local
                const finalDir = 'public/uploads';
                if (!fs.existsSync(finalDir)) {
                    fs.mkdirSync(finalDir, { recursive: true });
                }
                
                const timestamp = Date.now();
                const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
                const finalFileName = `${timestamp}_${sanitizedName}`;
                const finalPath = path.join(finalDir, finalFileName);
                
                fs.renameSync(file.path, finalPath);
                
                return {
                    url: `/uploads/${finalFileName}`,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: originalStats.size,
                        compressionRatio: 0,
                        message: 'Audio uploadé sans compression'
                    },
                    storage: 'local',
                    warning: 'Audio stocké localement (R2 indisponible)'
                };
            }
        }
        
        // Compresser le fichier (images et documents)
        const compressionResult = await mediaCompression.processMedia(file.path, type);
        
        if (!compressionResult.success) {
            throw new Error(compressionResult.message || 'Échec de la compression');
        }

        // Déterminer le chemin final
        const tempDir = path.dirname(file.path);
        const compressedFiles = fs.readdirSync(tempDir).filter(f => f.includes('_compressed'));
        
        if (compressedFiles.length === 0) {
            throw new Error('Fichier compressé non trouvé');
        }

        const compressedFile = compressedFiles[0];
        const tempCompressedPath = path.join(tempDir, compressedFile);
        
        // Pour les documents, uploader vers Cloudflare R2
        if (isDocument) {
            try {
                const fileKey = cloudflareR2.generateFileKey(file.originalname, 'documents');
                const contentType = file.mimetype || 'application/octet-stream';
                
                const uploadResult = await cloudflareR2.uploadFile(tempCompressedPath, fileKey, contentType);
                
                // Nettoyer le fichier temporaire
                if (fs.existsSync(tempCompressedPath)) {
                    fs.unlinkSync(tempCompressedPath);
                }
                
                return {
                    url: uploadResult.url,
                    compressionStats: compressionResult,
                    storage: 'cloudflare-r2',
                    key: uploadResult.key
                };
            } catch (r2Error) {
                console.error('Erreur upload R2:', r2Error);
                // Fallback: stockage local
                const finalDir = 'public/uploads';
                if (!fs.existsSync(finalDir)) {
                    fs.mkdirSync(finalDir, { recursive: true });
                }
                
                const finalPath = path.join(finalDir, compressedFile);
                fs.renameSync(tempCompressedPath, finalPath);
                
                return {
                    url: `/uploads/${compressedFile}`,
                    compressionStats: compressionResult,
                    storage: 'local',
                    warning: 'Document stocké localement (R2 indisponible)'
                };
            }
        } else {
            // Pour les images, uploader vers Cloudflare R2
            try {
                const fileKey = cloudflareR2.generateFileKey(file.originalname, 'images');
                const contentType = 'image/jpeg';
                
                const uploadResult = await cloudflareR2.uploadFile(tempCompressedPath, fileKey, contentType);
                
                // Nettoyer le fichier temporaire
                if (fs.existsSync(tempCompressedPath)) {
                    fs.unlinkSync(tempCompressedPath);
                }
                
                return {
                    url: uploadResult.url,
                    compressionStats: compressionResult,
                    storage: 'cloudflare-r2',
                    key: uploadResult.key
                };
            } catch (r2Error) {
                console.error('Erreur upload R2 image:', r2Error);
                // Fallback: stockage local
                const finalDir = 'public/uploads';
                if (!fs.existsSync(finalDir)) {
                    fs.mkdirSync(finalDir, { recursive: true });
                }
                
                const finalPath = path.join(finalDir, compressedFile);
                fs.renameSync(tempCompressedPath, finalPath);
                
                return {
                    url: `/uploads/${compressedFile}`,
                    compressionStats: compressionResult,
                    storage: 'local',
                    warning: 'Image stockée localement (R2 indisponible)'
                };
            }
        }
    } catch (error) {
        // Nettoyer les fichiers temporaires en cas d'erreur
        try {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        } catch (cleanupError) {
            console.error('Erreur nettoyage:', cleanupError);
        }
        throw error;
    }
}

// Route Upload Avatar (Student or Organization)
router.post('/avatar', upload.single('avatar'), async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        console.log(`Traitement avatar pour ${userType} ${userId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'avatar');
        
        const table = userType === 'organization' ? 'organizations' : 'students';

        const { error } = await supabase
            .from(table)
            .update({ avatar_url: result.url })
            .eq('id', userId);

        if (error) {
            console.error('Supabase Update Error:', error);
            throw error;
        }

        res.json({ 
            message: 'Avatar mis à jour et compressé', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Avatar Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload avatar' });
    }
});

// Route Upload Cover (Bannière)
router.post('/cover', upload.single('cover'), async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        console.log(`Traitement cover pour ${userType} ${userId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'cover');
        
        const table = userType === 'organization' ? 'organizations' : 'students';

        const { error } = await supabase
            .from(table)
            .update({ cover_url: result.url })
            .eq('id', userId);

        if (error) throw error;

        res.json({ 
            message: 'Couverture mise à jour et compressée', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Cover Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload cover' });
    }
});

// Route Upload Media (pour les posts - images, vidéos et documents)
router.post('/media', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'Aucun fichier' });

        console.log(`Traitement média: ${file.originalname}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'post');
        
        // Déterminer le type (image/video/document)
        const ext = path.extname(file.originalname).toLowerCase();
        let mediaType = 'document';
        
        if (file.mimetype.startsWith('image/')) {
            mediaType = 'image';
        } else if (file.mimetype.startsWith('video/')) {
            mediaType = 'video';
            
            // Générer une miniature pour les vidéos (seulement si stockage local)
            if (result.storage === 'local') {
                try {
                    const thumbnailName = result.url.replace(/\.[^/.]+$/, '_thumb.jpg');
                    const thumbnailPath = path.join('public', thumbnailName);
                    await mediaCompression.generateVideoThumbnail(
                        path.join('public', result.url), 
                        thumbnailPath
                    );
                    result.thumbnail = thumbnailName;
                } catch (thumbError) {
                    console.warn('Erreur génération miniature:', thumbError);
                }
            }
        }

        res.json({
            url: result.url,
            type: mediaType,
            filename: file.originalname,
            compression: result.compressionStats,
            thumbnail: result.thumbnail || null,
            storage: result.storage,
            warning: result.warning || null
        });
    } catch (error) {
        console.error('Media Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload média' });
    }
});

// Route Upload Audio (vocaux pour messagerie)
router.post('/audio', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'Aucun fichier audio' });

        console.log(`Traitement audio: ${file.originalname} (mimetype: ${file.mimetype})`);

        // MediaRecorder (Chrome/Edge) envoie souvent video/webm pour un vocal — processAndCompress
        // classerait alors comme vidéo et le CDN servirait video/webm, ce que <audio> refuse (no supported sources).
        if (file.mimetype === 'video/webm' || file.mimetype === 'video/webm; codecs=opus') {
            file.mimetype = 'audio/webm';
        } else if (
            (!file.mimetype || file.mimetype === 'application/octet-stream') &&
            file.originalname?.toLowerCase().endsWith('.webm')
        ) {
            file.mimetype = 'audio/webm';
        }

        // Compresser et uploader vers Cloudflare R2
        const result = await processAndCompress(file, 'audio');
        
        res.json({
            url: result.url,
            type: 'audio',
            filename: file.originalname,
            compression: result.compressionStats,
            storage: result.storage,
            warning: result.warning || null
        });
    } catch (error) {
        console.error('Audio Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload audio' });
    }
});

// Route Upload Community Cover (Groupe)
router.post('/community-cover', upload.single('cover'), async (req, res) => {
    try {
        const { groupId } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        console.log(`Traitement cover communauté ${groupId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'community');

        const { error } = await supabase
            .from('organization_groups')
            .update({ cover_url: result.url })
            .eq('id', groupId);

        if (error) throw error;

        res.json({ 
            message: 'Couverture de communauté mise à jour et compressée', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Community Cover Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload cover communauté' });
    }
});

// Route Upload Community Avatar (Groupe)
router.post('/community-avatar', upload.single('avatar'), async (req, res) => {
    try {
        const { groupId } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        console.log(`Traitement avatar communauté ${groupId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'avatar');

        const { error } = await supabase
            .from('organization_groups')
            .update({ avatar_url: result.url })
            .eq('id', groupId);

        if (error) throw error;

        res.json({ 
            message: 'Avatar de communauté mis à jour et compressé', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Community Avatar Upload Error:', error);
        res.status(500).json({ error: error.message || 'Erreur upload avatar communauté' });
    }
});

export default router;

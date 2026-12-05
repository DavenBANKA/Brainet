import express from 'express';
import { preparerApresEnvoi } from '../modules/ntn/medias.js';
import { controlerImage } from '../modules/ntn/moderation.js';
import multer from 'multer';
import { verifyFileOnDisk } from '../platform/fileSniff.js';
import path from 'path';
import fs from 'fs';
import { supabase } from '../config/supabase.js';
import { mediaCompression } from '../services/mediaCompression.js';
import { mediaServiceClient } from '../services/mediaServiceClient.js';
import { cloudflareR2 } from '../services/cloudflareR2Service.js';
import { videoWatermarkService } from '../services/videoWatermarkService.js';
import { protectMutations, assertSelf } from '../platform/identity.js';

const router = express.Router();

// Tous les uploads exigent un token valide (auparavant : ouverts à tous —
// abus de stockage et écrasement d'avatars possibles).
router.use(protectMutations);

/** Vidéos (posts / messagerie) : max 2 Go, max 2 h 30 */
const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;
const MAX_VIDEO_DURATION_SEC = 2.5 * 3600;
const MAX_POST_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;
const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_SMALL_UPLOAD_BYTES = 50 * 1024 * 1024;

/**
 * Autorise le repli sur le disque local quand R2 échoue.
 * Par défaut : autorisé en dev, INTERDIT en production (le disque d'un conteneur
 * est éphémère et n'est pas servi par la passerelle → fichiers perdus/inaccessibles).
 * Surchargé par ALLOW_LOCAL_UPLOAD_FALLBACK=true|false.
 */
const ALLOW_LOCAL_FALLBACK =
    process.env.ALLOW_LOCAL_UPLOAD_FALLBACK !== undefined
        ? ['1', 'true', 'yes'].includes(String(process.env.ALLOW_LOCAL_UPLOAD_FALLBACK).toLowerCase())
        : process.env.NODE_ENV !== 'production';

/** Lève une 502 explicite si le repli local est désactivé (prod). */
function guardLocalFallback(r2Error) {
    if (!ALLOW_LOCAL_FALLBACK) {
        const err = new Error(
            "Stockage média indisponible (Cloudflare R2). Réessayez plus tard."
        );
        err.status = 502;
        err.cause = r2Error;
        throw err;
    }
    console.warn('[upload] R2 indisponible — repli sur le disque local (dev):', r2Error?.message);
}

if (process.env.NODE_ENV === 'production' && !cloudflareR2.isConfigured()) {
    console.error(ALLOW_LOCAL_FALLBACK
        ? '[upload] Cloudflare R2 non configuré : les fichiers sont stockés sur le disque du serveur (public/uploads).'
        : '[upload] ⚠️ Cloudflare R2 non configuré en production — les uploads échoueront (repli local désactivé).');
}

function safeUnlink(filePath) {
    try {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch {
        /* ignore */
    }
}

/**
 * Met à jour avatar / couverture. Le client envoie `user.id` = Firebase uid pour les étudiants,
 * alors que la PK Supabase est souvent `id` (UUID) — il faut filtrer sur `uid`.
 */
async function updateProfileMediaUrl(table, userType, userId, field, url) {
    if (!userId) {
        throw new Error('Identifiant utilisateur manquant');
    }
    if (userType === 'organization') {
        const { data, error } = await supabase
            .from(table)
            .update({ [field]: url })
            .eq('id', userId)
            .select('id');
        if (error) throw error;
        if (!data?.length) throw new Error('Organisation introuvable pour cette mise à jour');
        return;
    }
    let { data, error } = await supabase
        .from(table)
        .update({ [field]: url })
        .eq('uid', userId)
        .select('id');
    if (error) throw error;
    if (data?.length) return;

    const second = await supabase
        .from(table)
        .update({ [field]: url })
        .eq('id', userId)
        .select('id');
    if (second.error) throw second.error;
    if (!second.data?.length) {
        throw new Error('Profil étudiant introuvable (uid ou id)');
    }
}

/**
 * Vérifie taille (et durée vidéo via ffprobe) avant traitement.
 */
async function enforceUploadLimits(file, type = 'post') {
    const ext = path.extname(file.originalname).toLowerCase();
    const isDocument = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'].includes(ext);
    const isAudio =
        (file.mimetype && file.mimetype.startsWith('audio/')) ||
        ['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext);
    const isVideo =
        !isAudio && ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'].includes(ext);
    const isImage = file.mimetype && file.mimetype.startsWith('image/');

    const size = typeof file.size === 'number' ? file.size : fs.statSync(file.path).size;

    if (isVideo) {
        if (size > MAX_VIDEO_BYTES) {
            safeUnlink(file.path);
            throw new Error('Vidéo trop volumineuse (maximum 2 Go).');
        }
        try {
            const seconds = await mediaCompression.getVideoDurationSeconds(file.path);
            if (seconds > MAX_VIDEO_DURATION_SEC) {
                safeUnlink(file.path);
                throw new Error('Vidéo trop longue (maximum 2 h 30).');
            }
        } catch (e) {
            if (e.message && (e.message.includes('maximum') || e.message.includes('trop longue'))) {
                throw e;
            }
            console.error('ffprobe durée vidéo:', e);
            safeUnlink(file.path);
            throw new Error(
                'Impossible de vérifier la durée de la vidéo. Vérifiez le fichier ou que FFmpeg est installé sur le serveur.'
            );
        }
    }

    if (isAudio && size > MAX_AUDIO_BYTES) {
        safeUnlink(file.path);
        throw new Error('Audio trop volumineux (maximum 50 Mo).');
    }

    if (type === 'post') {
        if (isImage && !isVideo && size > MAX_POST_IMAGE_BYTES) {
            safeUnlink(file.path);
            throw new Error('Image trop volumineuse (maximum 20 Mo).');
        }
        if (isDocument && size > MAX_DOCUMENT_BYTES) {
            safeUnlink(file.path);
            throw new Error('Document trop volumineux (maximum 50 Mo).');
        }
    }
}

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

const fileFilter = (req, file, cb) => {
        // Accepter images, vidéos, documents et audio
        const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|avi|mov|mkv|webm|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf|mp3|wav|ogg|m4a|aac/;
        // Extension exacte (« photo.mp4html » ou « x.php.jpg.exe » refusés).
        const extname = /^\.(jpe?g|png|gif|webp|mp4|m4v|avi|mov|mkv|webm|pdf|docx?|xlsx?|pptx?|txt|rtf|mp3|wav|ogg|oga|opus|m4a|aac)$/.test(path.extname(file.originalname).toLowerCase());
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
};

/**
 * Après l'enregistrement par multer : contrôle du vrai contenu (signature) et
 * remplacement du type annoncé par le type détecté. Fichier supprimé si refusé.
 */
function withContentCheck(instance) {
    return {
        single(field) {
            const run = instance.single(field);
            return (req, res, next) => run(req, res, async (err) => {
                if (err) return next(err);
                const file = req.file;
                if (!file?.path) return next();
                try {
                    const check = await verifyFileOnDisk(file.path, file.originalname);
                    if (!check.ok) {
                        fs.promises.unlink(file.path).catch(() => {});
                        return res.status(415).json({ error: 'Le contenu du fichier ne correspond pas à son type.', code: 'FILE_TYPE_MISMATCH' });
                    }
                    // Type audio/vidéo ambigu (webm) : on garde l'indication du client si cohérente.
                    if (!(check.detected.kind === 'media' && /^(audio|video)\/webm/.test(file.mimetype || ''))) {
                        if (check.detected.kind !== 'office') file.mimetype = check.detected.mime;
                    }
                    return next();
                } catch (e) {
                    return next(e);
                }
            });
        },
    };
}

/** Avatar, couvertures, audio : max 50 Mo */
const uploadSmall = withContentCheck(multer({
    storage,
    limits: { fileSize: MAX_SMALL_UPLOAD_BYTES },
    fileFilter
}));

/** Posts / médias : vidéos jusqu’à 2 Go (contrôles supplémentaires dans enforceUploadLimits) */
const uploadMedia = withContentCheck(multer({
    storage,
    limits: { fileSize: MAX_VIDEO_BYTES },
    fileFilter
}));

// Fonction helper pour traiter et compresser les fichiers
async function processAndCompress(file, type = 'post', retouche = {}) {
    try {
        await enforceUploadLimits(file, type);

        const ext = path.extname(file.originalname).toLowerCase();
        const isDocument = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'].includes(ext);
        
        // Déterminer si c'est audio ou vidéo (priorité au mimetype pour .webm)
        const isAudio = (file.mimetype && file.mimetype.startsWith('audio/')) ||
                        ['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext);
        const isVideo = !isAudio && ['.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv'].includes(ext);
        
        // Pour les vidéos, uploader directement vers Cloudflare R2 (sans compression)
        if (isVideo) {
            console.log(`Upload vidéo vers R2 (avec watermark): ${file.originalname}`);
            
            const originalStats = fs.statSync(file.path);
            
            // ÉTAPE 1: Ajouter le watermark Yann
            let videoToUpload = file.path;
            let watermarkAdded = false;
            
            try {
                console.log('[Watermark] Ajout du watermark Yann...');
                watermarkAdded = await videoWatermarkService.watermarkVideo(file.path, {
                    ...retouche,
                    position: 'bottom-right',
                    opacity: 0.85,
                    margin: 20,
                    scale: 1.0
                });
                
                if (watermarkAdded) {
                    console.log('[Watermark] ✅ Watermark ajouté avec succès');
                    videoToUpload = file.path; // Le fichier a été remplacé par la version watermarkée
                } else {
                    console.warn('[Watermark] ⚠️ Watermark non ajouté, upload de la vidéo originale');
                }
            } catch (watermarkError) {
                console.error('[Watermark] Erreur watermarking:', watermarkError);
                console.warn('[Watermark] Upload de la vidéo sans watermark');
            }
            
            // Taille réelle après transcodage (720p H.264) + watermark.
            const processedSize = fs.existsSync(videoToUpload) ? fs.statSync(videoToUpload).size : originalStats.size;

            // ÉTAPE 2: Upload vers Cloudflare R2
            try {
                // Upload direct vers Cloudflare R2
                // Transcodée = MP4 H.264, quel que soit le format envoyé (.mov, octet-stream…) :
                // un mauvais Content-Type empêche la lecture dans certains navigateurs.
                const nomStocke = watermarkAdded ? file.originalname.replace(/\.[^.]+$/, '') + '.mp4' : file.originalname;
                const fileKey = cloudflareR2.generateFileKey(nomStocke, 'videos');
                const contentType = watermarkAdded || !/^video\//.test(file.mimetype || '') ? 'video/mp4' : file.mimetype;
                
                const uploadResult = await cloudflareR2.uploadFile(videoToUpload, fileKey, contentType);
                // NTN : rendu léger 360p préparé en arrière-plan pour les données mobiles.
                preparerApresEnvoi(uploadResult.url);
                
                // Nettoyer le fichier temporaire
                if (fs.existsSync(videoToUpload)) {
                    fs.unlinkSync(videoToUpload);
                }
                
                return {
                    url: uploadResult.url,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: processedSize,
                        compressionRatio: Math.round((1 - processedSize / originalStats.size) * 1000) / 10,
                        message: watermarkAdded 
                            ? 'Vidéo uploadée avec watermark Yann' 
                            : 'Vidéo uploadée sans watermark (FFmpeg non disponible)',
                        watermarked: watermarkAdded
                    },
                    storage: 'cloudflare-r2',
                    key: uploadResult.key,
                    watermarked: watermarkAdded
                };
            } catch (r2Error) {
                guardLocalFallback(r2Error);
                // Fallback: stockage local
                const finalDir = 'public/uploads';
                if (!fs.existsSync(finalDir)) {
                    fs.mkdirSync(finalDir, { recursive: true });
                }
                
                const timestamp = Date.now();
                const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
                const finalFileName = `${timestamp}_${sanitizedName}`;
                const finalPath = path.join(finalDir, finalFileName);
                
                fs.renameSync(videoToUpload, finalPath);
                
                return {
                    url: `/uploads/${finalFileName}`,
                    compressionStats: {
                        success: true,
                        originalSize: originalStats.size,
                        compressedSize: processedSize,
                        compressionRatio: Math.round((1 - processedSize / originalStats.size) * 1000) / 10,
                        message: watermarkAdded 
                            ? 'Vidéo stockée localement avec watermark' 
                            : 'Vidéo stockée localement sans watermark',
                        watermarked: watermarkAdded
                    },
                    storage: 'local',
                    warning: 'Vidéo stockée localement (R2 indisponible)',
                    watermarked: watermarkAdded
                };
            }
        }
        
        // Pour les audios, uploader directement vers Cloudflare R2 (sans compression)
        if (isAudio) {
            console.log(`Upload audio vers R2: ${file.originalname}`);
            
            const originalStats = fs.statSync(file.path);
            
            try {
                // Upload direct vers Cloudflare R2
                let fileKey = cloudflareR2.generateFileKey(file.originalname, 'audio');
                let contentType = file.mimetype || 'audio/webm';
                if (path.extname(file.originalname).toLowerCase() === '.webm' && !contentType.startsWith('audio/')) {
                    contentType = 'audio/webm';
                }

                // Compression (MP3 mono 64 kbit/s, idéal pour la voix) quand elle fait gagner de la place.
                try {
                    const input = fs.readFileSync(file.path);
                    const mp3 = await mediaServiceClient.compressAudio(input);
                    if (mp3.length > 0 && mp3.length < input.length) {
                        fs.writeFileSync(file.path, mp3);
                        contentType = 'audio/mpeg';
                        fileKey = fileKey.replace(/\.[a-z0-9]+$/i, '') + '.mp3';
                        console.log(`Compression audio: ${Math.round(input.length / 1024)}KB → ${Math.round(mp3.length / 1024)}KB`);
                    }
                } catch (audioError) {
                    console.warn('[audio] compression impossible, envoi de l’original :', audioError.message);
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
                guardLocalFallback(r2Error);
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

        const compressedFile = compressionResult.outputPath ? path.basename(compressionResult.outputPath) : compressedFiles[0];
        const tempCompressedPath = compressionResult.outputPath || path.join(tempDir, compressedFile);
        
        // Pour les documents, uploader vers Cloudflare R2
        if (isDocument) {
            try {
                const fileKey = cloudflareR2.generateFileKey(file.originalname, 'documents');
                const contentType = file.mimetype || 'application/octet-stream';
                
                const uploadResult = await cloudflareR2.uploadFile(tempCompressedPath, fileKey, contentType, { downloadName: file.originalname });
                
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
                guardLocalFallback(r2Error);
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
                const contentType = compressionResult.contentType || 'image/webp';
                
                // NTN : une image proche d'une empreinte interdite (pHash) est refusée avant stockage.
                const octetsImage = fs.readFileSync(tempCompressedPath);
                const phash = await controlerImage(octetsImage);
                const uploadResult = await cloudflareR2.uploadFile(tempCompressedPath, fileKey, contentType);
                // NTN : BlurHash et empreinte enregistrés (sans retarder la réponse).
                preparerApresEnvoi(uploadResult.url, octetsImage, phash);
                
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
                if (r2Error?.status === 422) throw r2Error; // image interdite : jamais de repli local
                guardLocalFallback(r2Error);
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
router.post('/avatar', uploadSmall.single('avatar'), async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        await assertSelf(req, userId);
        console.log(`Traitement avatar pour ${userType} ${userId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'avatar');
        
        const table = userType === 'organization' ? 'organizations' : 'students';

        await updateProfileMediaUrl(table, userType, userId, 'avatar_url', result.url);

        res.json({ 
            message: 'Avatar mis à jour et compressé', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Avatar Upload Error:', error);
        res.status(error.status || 500).json({ error: error.message || 'Erreur upload avatar' });
    }
});

// Route Upload Cover (Bannière)
router.post('/cover', uploadSmall.single('cover'), async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadé' });
        }

        await assertSelf(req, userId);
        console.log(`Traitement cover pour ${userType} ${userId}`);
        
        // Compresser le fichier
        const result = await processAndCompress(file, 'cover');
        
        const table = userType === 'organization' ? 'organizations' : 'students';

        await updateProfileMediaUrl(table, userType, userId, 'cover_url', result.url);

        res.json({ 
            message: 'Couverture mise à jour et compressée', 
            url: result.url,
            compression: result.compressionStats
        });
    } catch (error) {
        console.error('Cover Upload Error:', error);
        res.status(error.status || 500).json({ error: error.message || 'Erreur upload cover' });
    }
});

// Route Upload Media (pour les posts - images, vidéos et documents)
router.post('/media', uploadMedia.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'Aucun fichier' });

        console.log(`Traitement média: ${file.originalname}`);
        
        // Retouches vidéo choisies à la publication : son coupé, découpage début / fin (secondes).
        const champ = (k) => req.body?.[k] ?? req.query?.[k];
        const nombre = (v) => (v === undefined || v === '' ? null : Number(v));
        const retouche = { muet: ['1', 'true', true].includes(champ('muet')), debut: nombre(champ('debut')), fin: nombre(champ('fin')) };
        // Compresser le fichier
        const result = await processAndCompress(file, 'post', retouche);
        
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
        res.status(error.status || 500).json({ error: error.message || 'Erreur upload média' });
    }
});

// Route Upload Audio (vocaux pour messagerie)
router.post('/audio', uploadSmall.single('file'), async (req, res) => {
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
router.post('/community-cover', uploadSmall.single('cover'), async (req, res) => {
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
router.post('/community-avatar', uploadSmall.single('avatar'), async (req, res) => {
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

/** Téléversement depuis la console d'administration (images et vidéos des campagnes et annonces). */
export const adminMediaUpload = [uploadMedia.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'Aucun fichier' });
        if (!/^(image|video)\//.test(file.mimetype)) { safeUnlink(file.path); return res.status(400).json({ error: 'Image ou vidéo uniquement.' }); }
        const result = await processAndCompress(file, 'post');
        res.json({ url: result.url, type: file.mimetype.startsWith('video/') ? 'video' : 'image', filename: file.originalname });
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message || 'Erreur upload média' });
    }
}];

export default router;

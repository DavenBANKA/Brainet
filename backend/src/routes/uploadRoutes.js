import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../public/uploads');

// Config Multer pour stockage local temporaire (ou permanent si on sert les static files)
// Dans une vraie prod, on enverrait directement sur S3/Supabase Storage.
// Ici pour le "local feel", on va stocker dans un dossier 'public/uploads'.

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = uploadsDir;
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
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

// Route Upload Avatar (Student or Organization)
router.post('/avatar', upload.single('avatar'), async (req, res) => {
    try {
        const { userId, userType } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Aucun fichier uploadÉ©' });
        }

        // URL accessible (supposons que le serveur sert 'public/uploads' sur /uploads)
        // Note: Il faudra configurer express.static pour que É§a marche.
        const avatarUrl = `/uploads/${file.filename}`;

        const table = userType === 'organization' ? 'organizations' : 'students';

        if (isPostgresConfigured() && pgPool) {
            try {
                const pgResult = await pgPool.query(
                    `UPDATE ${table} SET avatar_url = $1 WHERE id = $2 RETURNING id`,
                    [avatarUrl, userId]
                );

                if (pgResult.rows.length > 0) {
                    return res.json({ message: 'Avatar mis à jour', url: avatarUrl, provider: 'postgres' });
                }
            } catch (pgError) {
                console.warn('PostgreSQL avatar upload failed, fallback Supabase:', pgError.message);
            }
        }

        const { data: updatedRows, error } = await supabase
            .from(table)
            .update({ avatar_url: avatarUrl })
            .eq('id', userId)
            .select('id')
            .limit(1);

        if (error) {
            console.error('Supabase Update Error:', error);
            throw error;
        }

        if (!updatedRows || updatedRows.length === 0) {
            try {
                fs.unlinkSync(file.path);
            } catch (_) {
                // ignore cleanup errors
            }
            return res.status(404).json({ error: `Utilisateur introuvable pour l'upload avatar (${table}:${userId})` });
        }

        res.json({ message: 'Avatar mis à jour', url: avatarUrl });
    } catch (error) {
        console.error('Avatar Upload Main Error:', error);
        res.status(500).json({ error: error.message || 'Error uploading' });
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

        const coverUrl = `/uploads/${file.filename}`;
        const table = userType === 'organization' ? 'organizations' : 'students';

        if (isPostgresConfigured() && pgPool) {
            try {
                const pgResult = await pgPool.query(
                    `UPDATE ${table} SET cover_url = $1 WHERE id = $2 RETURNING id`,
                    [coverUrl, userId]
                );

                if (pgResult.rows.length > 0) {
                    return res.json({ message: 'Couverture mise à jour', url: coverUrl, provider: 'postgres' });
                }
            } catch (pgError) {
                console.warn('PostgreSQL cover upload failed, fallback Supabase:', pgError.message);
            }
        }

        const { error } = await supabase
            .from(table)
            .update({ cover_url: coverUrl })
            .eq('id', userId);

        if (error) throw error;

        res.json({ message: 'Couverture mise à jour', url: coverUrl });
    } catch (error) {
        console.error('Cover Upload Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Route Upload Media (pour les posts)
router.post('/media', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'No file' });

        const mediaUrl = `/uploads/${file.filename}`;
        // DÉ©terminer le type (image/video/pdf)
        let mediaType = 'image';
        if (file.mimetype.includes('pdf')) mediaType = 'document';
        if (file.mimetype.includes('video')) mediaType = 'video';

        res.json({
            url: mediaUrl,
            type: mediaType,
            filename: file.originalname
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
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

        const coverUrl = `/uploads/${file.filename}`;

        if (isPostgresConfigured() && pgPool) {
            try {
                const pgResult = await pgPool.query(
                    'UPDATE organization_groups SET cover_url = $1 WHERE id = $2 RETURNING id',
                    [coverUrl, groupId]
                );

                if (pgResult.rows.length > 0) {
                    return res.json({ message: 'Couverture de communauté mise à jour', url: coverUrl, provider: 'postgres' });
                }
            } catch (pgError) {
                console.warn('PostgreSQL community cover upload failed, fallback Supabase:', pgError.message);
            }
        }

        const { error } = await supabase
            .from('organization_groups')
            .update({ cover_url: coverUrl })
            .eq('id', groupId);

        if (error) throw error;

        res.json({ message: 'Couverture de communauté mise à jour', url: coverUrl });
    } catch (error) {
        console.error('Community Cover Upload Error:', error);
        res.status(500).json({ error: error.message });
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

        const avatarUrl = `/uploads/${file.filename}`;

        if (isPostgresConfigured() && pgPool) {
            try {
                const pgResult = await pgPool.query(
                    'UPDATE organization_groups SET avatar_url = $1 WHERE id = $2 RETURNING id',
                    [avatarUrl, groupId]
                );

                if (pgResult.rows.length > 0) {
                    return res.json({ message: 'Avatar de communauté mis à jour', url: avatarUrl, provider: 'postgres' });
                }
            } catch (pgError) {
                console.warn('PostgreSQL community avatar upload failed, fallback Supabase:', pgError.message);
            }
        }

        const { error } = await supabase
            .from('organization_groups')
            .update({ avatar_url: avatarUrl })
            .eq('id', groupId);

        if (error) throw error;

        res.json({ message: 'Avatar de communauté mis à jour', url: avatarUrl });
    } catch (error) {
        console.error('Community Avatar Upload Error:', error);
        res.status(500).json({ error: error.message });
    }
});

router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'Fichier trop volumineux (max 25MB).' });
    }
    if (err) {
        return res.status(500).json({ error: err.message || 'Erreur upload.' });
    }
    return next();
});

export default router;

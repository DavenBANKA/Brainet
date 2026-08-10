import express from 'express';
import { isPostgresConfigured, pgPool } from '../../config/postgres.js';

const router = express.Router();

// GET /api/system/updates - Public endpoint for system announcements
router.get('/updates', async (req, res) => {
    try {
        if (!isPostgresConfigured() || !pgPool) {
            return res.status(503).json({ error: 'PostgreSQL non configure' });
        }

        const { rows } = await pgPool.query(
            'SELECT announcement_message, maintenance_mode FROM system_settings LIMIT 1'
        );
        const data = rows[0] || null;

        if (!data) {
            return res.json({ announcement_message: '', maintenance_mode: false });
        }

        res.json(data);
    } catch (error) {
        console.error('Error fetching system updates:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;

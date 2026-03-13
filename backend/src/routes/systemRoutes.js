import express from 'express';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

// GET /api/system/updates - Public endpoint for system announcements
router.get('/updates', async (req, res) => {
    try {
        let data;
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    'SELECT announcement_message, maintenance_mode FROM system_settings LIMIT 1'
                );
                data = rows[0] || null;
            } catch (pgError) {
                console.warn('PG error fetching system updates:', pgError.message);
                const result = await supabase.from('system_settings').select('announcement_message, maintenance_mode').single();
                if (result.error && result.error.code !== 'PGRST116') throw result.error;
                data = result.data || null;
            }
        } else {
            const result = await supabase.from('system_settings').select('announcement_message, maintenance_mode').single();
            if (result.error && result.error.code !== 'PGRST116') throw result.error;
            data = result.data || null;
        }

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

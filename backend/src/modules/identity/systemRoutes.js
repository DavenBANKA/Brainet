import express from 'express';
import { supabase } from '../../config/supabase.js';

const router = express.Router();

// GET /api/system/updates - Public endpoint for system announcements
router.get('/updates', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('system_settings')
            .select('announcement_message, maintenance_mode')
            .single();

        if (error && error.code !== 'PGRST116') {
            throw error;
        }

        // Return empty announcement if no settings exist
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

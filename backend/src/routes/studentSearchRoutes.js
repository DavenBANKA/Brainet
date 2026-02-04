import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Search students by name, email, or username
router.get('/search', async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length === 0) {
            return res.json([]);
        }

        const searchTerm = q.trim().toLowerCase();

        const { data, error } = await supabase
            .from('students')
            .select('id, first_name, last_name, email, avatar_url')
            .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
            .limit(10);

        if (error) throw error;

        res.json(data || []);
    } catch (error) {
        console.error('Error searching students:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;

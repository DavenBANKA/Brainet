import express from 'express';
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

const router = express.Router();

// Search students by name, email, or username
router.get('/search', async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length === 0) {
            return res.json([]);
        }

        const searchTerm = q.trim().toLowerCase();

        if (isPostgresConfigured() && pgPool) {
            try {
                const ilikeValue = `%${searchTerm}%`;
                const result = await pgPool.query(
                    `
                    SELECT id, first_name, last_name, email, avatar_url
                    FROM students
                    WHERE LOWER(COALESCE(first_name, '')) LIKE LOWER($1)
                       OR LOWER(COALESCE(last_name, '')) LIKE LOWER($1)
                       OR LOWER(COALESCE(email, '')) LIKE LOWER($1)
                    LIMIT 10
                    `,
                    [ilikeValue]
                );

                return res.json(result.rows || []);
            } catch (pgError) {
                console.warn('PostgreSQL student search failed, fallback Supabase:', pgError.message);
            }
        }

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

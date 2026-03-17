
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const feedbackService = {
    /**
     * Récupère tous les feedbacks publics
     */
    async getAllPublicFeedbacks() {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT f.*, CASE WHEN s.id IS NOT NULL THEN json_build_object(
                        'first_name', s.first_name,
                        'last_name', s.last_name,
                        'avatar_url', s.avatar_url
                    ) END AS student
                     FROM feedbacks f
                     LEFT JOIN students s ON s.id = f.user_id
                     WHERE f.is_public = true
                     ORDER BY f.created_at DESC`
                );
                return rows;
            } catch (pgError) {
                console.warn('PG getAllPublicFeedbacks failed:', pgError.message);
            }
        }

        const { data, error } = await supabase
            .from('feedbacks')
            .select('*')
            .eq('is_public', true)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Manually fetch student data for each feedback
        const enriched = await Promise.all((data || []).map(async (feedback) => {
            if (feedback.user_id) {
                const { data: student } = await supabase
                    .from('students')
                    .select('first_name, last_name, avatar_url')
                    .eq('id', feedback.user_id)
                    .maybeSingle();

                return {
                    ...feedback,
                    student: student || null
                };
            }
            return feedback;
        }));

        return enriched;
    },

    /**
     * Crée un nouveau feedback
     */
    async createFeedback(userId, { content, rating, is_public = true }) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `INSERT INTO feedbacks (user_id, content, rating, is_public)
                     VALUES ($1, $2, $3, $4)
                     RETURNING *`,
                    [userId, content, rating, is_public]
                );
                return rows[0];
            } catch (pgError) {
                console.warn('PG createFeedback failed:', pgError.message);
            }
        }

        const { data, error } = await supabase
            .from('feedbacks')
            .insert([
                { user_id: userId, content, rating, is_public }
            ])
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Récupère les feedbacks d'un utilisateur spécifique
     */
    async getUserFeedbacks(userId) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC`,
                    [userId]
                );
                return rows;
            } catch (pgError) {
                console.warn('PG getUserFeedbacks failed:', pgError.message);
            }
        }

        const { data, error } = await supabase
            .from('feedbacks')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
    }
};


import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const feedbackService = {
    /**
     * Récupère tous les feedbacks publics
     */
    async getAllPublicFeedbacks() {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL not configured');
        }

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
    },

    /**
     * Crée un nouveau feedback
     */
    async createFeedback(userId, { content, rating, is_public = true }) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL not configured');
        }

        const { rows } = await pgPool.query(
            `INSERT INTO feedbacks (user_id, content, rating, is_public)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [userId, content, rating, is_public]
        );
        return rows[0];
    },

    /**
     * Récupère les feedbacks d'un utilisateur spécifique
     */
    async getUserFeedbacks(userId) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL not configured');
        }

        const { rows } = await pgPool.query(
            `SELECT * FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        return rows;
    }
};

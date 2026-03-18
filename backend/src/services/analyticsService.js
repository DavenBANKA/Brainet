
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const analyticsService = {
    // Récupérer la prédiction pour une inscription
    async getEnrollmentPrediction(enrollmentId) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

        const { rows } = await pgPool.query(
            `SELECT * FROM enrollment_predictions WHERE enrollment_id = $1 LIMIT 1`, [enrollmentId]
        );
        return rows[0] || null;
    },

    // Créer ou mettre à jour une prédiction (pour l'IA)
    async upsertPrediction(enrollmentId, predictionData) {
        if (!isPostgresConfigured() || !pgPool) {
            throw new Error('PostgreSQL non configure');
        }

        const { rows } = await pgPool.query(
            `INSERT INTO enrollment_predictions (enrollment_id, predicted_score, completion_probability, risk_level, recommended_actions, last_updated)
             VALUES ($1, $2, $3, $4, $5, NOW())
             ON CONFLICT (enrollment_id) DO UPDATE SET
               predicted_score = EXCLUDED.predicted_score,
               completion_probability = EXCLUDED.completion_probability,
               risk_level = EXCLUDED.risk_level,
               recommended_actions = EXCLUDED.recommended_actions,
               last_updated = NOW()
             RETURNING *`,
            [enrollmentId, predictionData.predicted_score, predictionData.completion_probability,
             predictionData.risk_level, JSON.stringify(predictionData.recommended_actions)]
        );
        return rows[0];
    }
};

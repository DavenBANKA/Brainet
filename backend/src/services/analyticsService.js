
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const analyticsService = {
    // Récupérer la prédiction pour une inscription
    async getEnrollmentPrediction(enrollmentId) {
        if (isPostgresConfigured() && pgPool) {
            try {
                const { rows } = await pgPool.query(
                    `SELECT * FROM enrollment_predictions WHERE enrollment_id = $1 LIMIT 1`, [enrollmentId]
                );
                return rows[0] || null;
            } catch (pgError) { console.warn('PG getEnrollmentPrediction failed:', pgError.message); }
        }
        const { data: prediction, error } = await supabase.from('enrollment_predictions')
            .select('*').eq('enrollment_id', enrollmentId).maybeSingle();
        if (error) throw error;
        return prediction || null;
    },

    // Créer ou mettre à jour une prédiction (pour l'IA)
    async upsertPrediction(enrollmentId, predictionData) {
        if (isPostgresConfigured() && pgPool) {
            try {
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
            } catch (pgError) { console.warn('PG upsertPrediction failed:', pgError.message); }
        }
        const { data, error } = await supabase.from('enrollment_predictions').upsert({
            enrollment_id: enrollmentId,
            predicted_score: predictionData.predicted_score,
            completion_probability: predictionData.completion_probability,
            risk_level: predictionData.risk_level,
            recommended_actions: predictionData.recommended_actions,
            last_updated: new Date().toISOString()
        }).select().single();
        if (error) throw error;
        return data;
    }
};

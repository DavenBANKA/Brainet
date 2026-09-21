
import { supabase } from '../config/supabase.js';

export const analyticsService = {
    // Récupérer la prédiction pour une inscription
    async getEnrollmentPrediction(enrollmentId) {
        const { data: prediction, error } = await supabase
            .from('enrollment_predictions')
            .select('*')
            .eq('enrollment_id', enrollmentId)
            .maybeSingle();

        if (error) throw error;

        // Si aucune prédiction n'existe, on renvoie une structure par défaut
        // ou null pour signifier qu'il faut en générer une.
        if (!prediction) {
            // On peut essayer de récupérer les infos de base pour simuler une prédiction
            // ou renvoyer null pour laisser le frontend gérer.
            // Ici, on renvoie null pour provoquer une génération si nécessaire ou afficher "Pas de données"
            return null;
        }

        return prediction;
    },

    // Créer ou mettre à jour une prédiction (pour l'IA)
    async upsertPrediction(enrollmentId, predictionData) {
        const { data, error } = await supabase
            .from('enrollment_predictions')
            .upsert({
                enrollment_id: enrollmentId,
                predicted_score: predictionData.predicted_score,
                completion_probability: predictionData.completion_probability,
                risk_level: predictionData.risk_level,
                recommended_actions: predictionData.recommended_actions,
                last_updated: new Date().toISOString()
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    }
};

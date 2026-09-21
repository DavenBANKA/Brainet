
import { supabase } from '../config/supabase.js';

export const feedbackService = {
    /**
     * Récupère tous les feedbacks publics
     */
    async getAllPublicFeedbacks() {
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
        const { data, error } = await supabase
            .from('feedbacks')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
    }
};


import { supabase } from '../config/supabase.js';

export const learningMemoryService = {
    // SM-2 Simplified Algorithm Constants
    MIN_EASE: 1.3,
    INITIAL_EASE: 2.5,

    // Track a result for a specific question/concept
    async trackResult(studentId, enrollmentId, question, isCorrect) {
        try {
            // 1. Fetch existing memory node
            const { data: memory, error: fetchError } = await supabase
                .from('student_learning_memory')
                .select('*')
                .eq('student_id', studentId)
                .eq('enrollment_id', enrollmentId)
                .contains('question_data', { id: question.id })
                .maybeSingle();

            if (fetchError) throw fetchError;

            let success_count = memory ? memory.success_count : 0;
            let ease_factor = memory ? memory.ease_factor : this.INITIAL_EASE;
            let interval = memory ? memory.interval_days : 0;

            if (isCorrect) {
                // Success: Increase interval and ease
                success_count += 1;
                if (success_count === 1) {
                    interval = 1;
                } else if (success_count === 2) {
                    interval = 6;
                } else {
                    interval = Math.round(interval * ease_factor);
                }
                ease_factor += 0.1;
            } else {
                // Failure: Reset interval and decrease ease
                success_count = 0;
                interval = 1;
                ease_factor = Math.max(this.MIN_EASE, ease_factor - 0.2);
            }

            const nextReviewDate = new Date();
            nextReviewDate.setDate(nextReviewDate.getDate() + interval);

            if (memory) {
                await supabase
                    .from('student_learning_memory')
                    .update({
                        success_count,
                        ease_factor,
                        interval_days: interval,
                        next_review_date: nextReviewDate.toISOString().split('T')[0],
                        last_reviewed_at: new Date()
                    })
                    .eq('id', memory.id);
            } else {
                await supabase
                    .from('student_learning_memory')
                    .insert({
                        student_id: studentId,
                        enrollment_id: enrollmentId,
                        question_data: question,
                        success_count,
                        ease_factor,
                        interval_days: interval,
                        next_review_date: nextReviewDate.toISOString().split('T')[0]
                    });
            }
        } catch (e) {
            console.error("Spaced Repetition trackResult error:", e.message);
        }
    },

    // Get items that need review today
    async getItemsToReview(studentId) {
        try {
            const today = new Date().toISOString().split('T')[0];
            const { data, error } = await supabase
                .from('student_learning_memory')
                .select('*')
                .eq('student_id', studentId)
                .lte('next_review_date', today)
                .order('interval_days', { ascending: true })
                .limit(5);

            if (error) throw error;
            return data || [];
        } catch (e) {
            console.error("Spaced Repetition getItemsToReview error:", e.message);
            return [];
        }
    }
};

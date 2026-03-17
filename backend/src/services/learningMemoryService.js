
import { supabase } from '../config/supabase.js';
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const learningMemoryService = {
    // SM-2 Simplified Algorithm Constants
    MIN_EASE: 1.3,
    INITIAL_EASE: 2.5,

    // Track a result for a specific question/concept
    async trackResult(studentId, enrollmentId, question, isCorrect) {
        try {
            // 1. Fetch existing memory node
            let memory = null;
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT *
                         FROM student_learning_memory
                         WHERE student_id = $1
                           AND enrollment_id = $2
                           AND question_data->>'id' = $3
                         LIMIT 1`,
                        [studentId, enrollmentId, String(question.id)]
                    );
                    memory = rows[0] || null;
                } catch (pgError) {
                    console.warn('PG trackResult fetch failed:', pgError.message);
                }
            }
            if (memory === null) {
                const { data, error: fetchError } = await supabase
                    .from('student_learning_memory')
                    .select('*')
                    .eq('student_id', studentId)
                    .eq('enrollment_id', enrollmentId)
                    .contains('question_data', { id: question.id })
                    .maybeSingle();

                if (fetchError) throw fetchError;
                memory = data;
            }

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
                if (isPostgresConfigured() && pgPool) {
                    try {
                        await pgPool.query(
                            `UPDATE student_learning_memory
                             SET success_count = $1,
                                 ease_factor = $2,
                                 interval_days = $3,
                                 next_review_date = $4,
                                 last_reviewed_at = NOW()
                             WHERE id = $5`,
                            [success_count, ease_factor, interval, nextReviewDate.toISOString().split('T')[0], memory.id]
                        );
                        return;
                    } catch (pgError) {
                        console.warn('PG trackResult update failed:', pgError.message);
                    }
                }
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
                if (isPostgresConfigured() && pgPool) {
                    try {
                        await pgPool.query(
                            `INSERT INTO student_learning_memory
                             (student_id, enrollment_id, question_data, success_count, ease_factor, interval_days, next_review_date)
                             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                            [
                                studentId,
                                enrollmentId,
                                JSON.stringify(question),
                                success_count,
                                ease_factor,
                                interval,
                                nextReviewDate.toISOString().split('T')[0]
                            ]
                        );
                        return;
                    } catch (pgError) {
                        console.warn('PG trackResult insert failed:', pgError.message);
                    }
                }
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
            if (isPostgresConfigured() && pgPool) {
                try {
                    const { rows } = await pgPool.query(
                        `SELECT *
                         FROM student_learning_memory
                         WHERE student_id = $1
                           AND next_review_date <= $2
                         ORDER BY interval_days ASC
                         LIMIT 5`,
                        [studentId, today]
                    );
                    return rows;
                } catch (pgError) {
                    console.warn('PG getItemsToReview failed:', pgError.message);
                }
            }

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

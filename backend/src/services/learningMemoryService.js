
import { isPostgresConfigured, pgPool } from '../config/postgres.js';

export const learningMemoryService = {
    // SM-2 Simplified Algorithm Constants
    MIN_EASE: 1.3,
    INITIAL_EASE: 2.5,

    // Track a result for a specific question/concept
    async trackResult(studentId, enrollmentId, question, isCorrect) {
        try {
            if (!isPostgresConfigured() || !pgPool) {
                throw new Error('PostgreSQL not configured');
            }

            // 1. Fetch existing memory node
            const { rows } = await pgPool.query(
                `SELECT *
                 FROM student_learning_memory
                 WHERE student_id = $1
                   AND enrollment_id = $2
                   AND question_data->>'id' = $3
                 LIMIT 1`,
                [studentId, enrollmentId, String(question.id)]
            );
            const memory = rows[0] || null;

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
            const nextReviewDateStr = nextReviewDate.toISOString().split('T')[0];

            if (memory) {
                await pgPool.query(
                    `UPDATE student_learning_memory
                     SET success_count = $1,
                         ease_factor = $2,
                         interval_days = $3,
                         next_review_date = $4,
                         last_reviewed_at = NOW()
                     WHERE id = $5`,
                    [success_count, ease_factor, interval, nextReviewDateStr, memory.id]
                );
            } else {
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
                        nextReviewDateStr
                    ]
                );
            }
        } catch (e) {
            console.error("Spaced Repetition trackResult error:", e.message);
        }
    },

    // Get items that need review today
    async getItemsToReview(studentId) {
        try {
            if (!isPostgresConfigured() || !pgPool) {
                throw new Error('PostgreSQL not configured');
            }

            const today = new Date().toISOString().split('T')[0];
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
        } catch (e) {
            console.error("Spaced Repetition getItemsToReview error:", e.message);
            return [];
        }
    }
};

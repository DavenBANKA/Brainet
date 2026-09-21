
-- Fix type mismatch between enrollment_id (BIGINT) and enrollments.id (UUID)
-- 1. Drop the view that depends on the table
DROP VIEW IF EXISTS user_expertise_stats;

-- 2. Alter the table to use UUID for enrollment_id
ALTER TABLE student_learning_memory 
ALTER COLUMN enrollment_id TYPE UUID USING enrollment_id::text::uuid;

-- 3. Recreate the view with correct types
CREATE OR REPLACE VIEW user_expertise_stats AS
SELECT 
    slm.student_id,
    cm.subject,
    SUM(slm.success_count) as total_success,
    AVG(slm.ease_factor) as avg_ease,
    COUNT(*) as concepts_tracked
FROM student_learning_memory slm
JOIN enrollments e ON slm.enrollment_id = e.id
JOIN course_metadata cm ON e.course_id = cm.course_id
GROUP BY slm.student_id, cm.subject;

-- 4. Recreate the RPC with correct types if needed (though it used UUID learner_uuid already)
-- No changes needed to get_smart_matches as it uses UUID for student_id comparison

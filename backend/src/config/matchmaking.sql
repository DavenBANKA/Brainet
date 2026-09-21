
-- 1. Create a View for User Expertise by Subject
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

-- 2. Matchmaking RPC: Find Mentors for a Learner
-- A mentor is someone with high success in a subject the learner is struggling with or just starting
CREATE OR REPLACE FUNCTION get_smart_matches(learner_uuid UUID, limit_val INTEGER DEFAULT 3)
RETURNS TABLE (
    mentor_id UUID,
    subject TEXT,
    match_reason TEXT,
    common_interest_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    -- Find subjects where the learner has low expertise or is currently enrolled
    WITH learner_needs AS (
        SELECT e.student_id, cm.subject
        FROM enrollments e
        JOIN course_metadata cm ON e.course_id = cm.course_id
        WHERE e.student_id = learner_uuid
    )
    SELECT 
        ues.student_id as mentor_id,
        ues.subject,
        'Expert en ' || ues.subject as match_reason,
        (ues.total_success * ues.avg_ease) as common_interest_score
    FROM user_expertise_stats ues
    JOIN learner_needs ln ON ues.subject = ln.subject
    WHERE ues.student_id != learner_uuid
      AND ues.total_success > 5 -- Threshold for expertise
    ORDER BY ues.total_success DESC
    LIMIT limit_val;
END;
$$ LANGUAGE plpgsql;

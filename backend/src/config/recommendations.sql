
-- 1. Table to track user interests based on browsing/enrollments
CREATE TABLE IF NOT EXISTS user_interests (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    user_id UUID NOT NULL,
    subject TEXT NOT NULL,
    weight INTEGER DEFAULT 1, -- Incremented on each interaction
    last_interaction TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, subject)
);

-- 2. Function to log interest (Upsert)
CREATE OR REPLACE FUNCTION log_user_interest(uid UUID, subj TEXT)
RETURNS VOID AS $$
BEGIN
    INSERT INTO user_interests (user_id, subject, weight)
    VALUES (uid, subj, 1)
    ON CONFLICT (user_id, subject)
    DO UPDATE SET 
        weight = user_interests.weight + 1,
        last_interaction = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

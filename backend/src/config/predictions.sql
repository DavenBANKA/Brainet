
-- Course Analytics & Predictions Table
CREATE TABLE IF NOT EXISTS enrollment_predictions (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    enrollment_id UUID NOT NULL UNIQUE,
    projected_finish_date DATE,
    projected_final_grade FLOAT,
    completion_velocity FLOAT, -- Modules per day
    last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- RPC to update predictions for an enrollment
CREATE OR REPLACE FUNCTION update_enrollment_predictions(eid UUID)
RETURNS void AS $$
DECLARE
    avg_grade FLOAT;
    days_since_start INTEGER;
    current_progress_day INTEGER;
    total_course_days INTEGER;
    velocity FLOAT;
    remaining_days INTEGER;
    est_finish_date DATE;
BEGIN
    -- 1. Gather stats
    SELECT AVG(grade) INTO avg_grade FROM evaluation_submissions WHERE enrollment_id = eid;
    SELECT current_day, duration_days, EXTRACT(DAY FROM (now() - created_at)) 
    INTO current_progress_day, total_course_days, days_since_start
    FROM enrollments e 
    JOIN courses c ON e.course_id = c.id
    WHERE e.id = eid;

    -- 2. Calculate Velocity (avoid division by zero)
    IF days_since_start <= 0 THEN days_since_start := 1; END IF;
    velocity := current_progress_day::FLOAT / days_since_start::FLOAT;

    -- 3. Estimate Remaining Time
    IF velocity <= 0 THEN velocity := 0.5; END IF; -- Default min velocity
    remaining_days := CEIL((total_course_days - current_progress_day) / velocity);
    est_finish_date := CURRENT_DATE + remaining_days;

    -- 4. Upsert Prediction
    INSERT INTO enrollment_predictions (enrollment_id, projected_finish_date, projected_final_grade, completion_velocity, last_updated_at)
    VALUES (eid, est_finish_date, COALESCE(avg_grade, 0), velocity, now())
    ON CONFLICT (enrollment_id) DO UPDATE SET
        projected_finish_date = EXCLUDED.projected_finish_date,
        projected_final_grade = EXCLUDED.projected_final_grade,
        completion_velocity = EXCLUDED.completion_velocity,
        last_updated_at = now();
END;
$$ LANGUAGE plpgsql;


-- Table for Spaced Repetition Learning Memory
CREATE TABLE IF NOT EXISTS student_learning_memory (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    student_id UUID NOT NULL,
    enrollment_id UUID,
    question_data JSONB NOT NULL, -- Stores the actual question object
    success_count INTEGER DEFAULT 0,
    ease_factor FLOAT DEFAULT 2.5,
    interval_days INTEGER DEFAULT 0,
    next_review_date DATE DEFAULT CURRENT_DATE,
    last_reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, enrollment_id, question_data)
);

-- Index for quick lookup of items to review today
CREATE INDEX IF NOT EXISTS idx_learning_memory_review_date ON student_learning_memory (student_id, next_review_date);

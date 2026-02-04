-- Add columns to student_notifications for richer notifications
ALTER TABLE student_notifications 
ADD COLUMN IF NOT EXISTS actor_id UUID REFERENCES students(id),
ADD COLUMN IF NOT EXISTS resource_id UUID, -- ID of post, comment, etc.
ADD COLUMN IF NOT EXISTS resource_type TEXT, -- 'post', 'comment', 'group', 'user'
ADD COLUMN IF NOT EXISTS action_type TEXT; -- 'like', 'repost', 'comment', 'create_post', 'follow'

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_student_notifications_recipient ON student_notifications(student_id);
CREATE INDEX IF NOT EXISTS idx_student_notifications_unread ON student_notifications(student_id) WHERE read = false;

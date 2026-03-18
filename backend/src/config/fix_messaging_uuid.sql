-- Fix for Messaging System: Convert UUID columns to VARCHAR(255) to support Firebase UIDs
-- Run this SQL using your PostgreSQL client

START TRANSACTION;

-- 1. Update columns in conversation_participants
ALTER TABLE conversation_participants ALTER COLUMN user_id TYPE VARCHAR(255);

-- 2. Update columns in direct_messages
ALTER TABLE direct_messages ALTER COLUMN sender_id TYPE VARCHAR(255);

-- 3. Update the RPC function
DROP FUNCTION IF EXISTS get_conversation_between_users(UUID, UUID);

CREATE OR REPLACE FUNCTION get_conversation_between_users(user1 VARCHAR, user2 VARCHAR)
RETURNS TABLE (conversation_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT p1.conversation_id
    FROM conversation_participants p1
    JOIN conversation_participants p2 ON p1.conversation_id = p2.conversation_id
    WHERE p1.user_id = user1
      AND p2.user_id = user2
      AND (SELECT count(*) FROM conversation_participants WHERE conversation_id = p1.conversation_id) = 2;
END;
$$ LANGUAGE plpgsql;

COMMIT;

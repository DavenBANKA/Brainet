-- SQL Script to cleanup duplicate conversations in Brainet (Final Version - Stable)
-- This version uses a temporary table to avoid CTE scope issues in multiple DELETE statements.

BEGIN;

-- 1. Identify IDs of duplicate conversations to remove, keeping the most recent one
CREATE TEMP TABLE conversations_to_delete_temp AS
WITH ParticipantSets AS (
    SELECT 
        conversation_id, 
        array_agg(user_id ORDER BY user_id) as user_ids
    FROM conversation_participants
    GROUP BY conversation_id
),
DuplicateGroups AS (
    SELECT 
        user_ids
    FROM ParticipantSets
    GROUP BY user_ids
    HAVING count(*) > 1
),
RankedConversations AS (
    SELECT 
        c.id as conv_id,
        ROW_NUMBER() OVER (PARTITION BY ps.user_ids ORDER BY c.last_message_at DESC) as rank
    FROM conversations c
    JOIN ParticipantSets ps ON c.id = ps.conversation_id
    JOIN DuplicateGroups dg ON ps.user_ids = dg.user_ids
)
SELECT conv_id FROM RankedConversations WHERE rank > 1;

-- 2. Execute deletion sequence using the temporary table
DELETE FROM direct_messages WHERE conversation_id IN (SELECT conv_id FROM conversations_to_delete_temp);
DELETE FROM conversation_participants WHERE conversation_id IN (SELECT conv_id FROM conversations_to_delete_temp);
DELETE FROM student_notifications WHERE (resource_id::text) IN (SELECT conv_id::text FROM conversations_to_delete_temp) AND resource_type = 'conversation';
DELETE FROM conversations WHERE id IN (SELECT conv_id FROM conversations_to_delete_temp);

-- 3. Cleanup
DROP TABLE conversations_to_delete_temp;

COMMIT;

-- Verify results
SELECT COUNT(*) as remaining_conversations FROM conversations;

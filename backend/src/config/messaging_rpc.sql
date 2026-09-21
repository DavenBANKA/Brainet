-- RPC to find a conversation between two users
CREATE OR REPLACE FUNCTION get_conversation_between_users(user1 UUID, user2 UUID)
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

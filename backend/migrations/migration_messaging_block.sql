-- Migration : ajout des colonnes blocked_by_me et deleted_for_me
-- dans conversation_participants pour gérer le blocage et la suppression côté utilisateur

ALTER TABLE conversation_participants
  ADD COLUMN IF NOT EXISTS blocked_by_me BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS deleted_for_me BOOLEAN DEFAULT FALSE;

-- Index pour filtrer rapidement les conversations non supprimées
CREATE INDEX IF NOT EXISTS idx_conv_participants_deleted
  ON conversation_participants(user_id, deleted_for_me);

CREATE INDEX IF NOT EXISTS idx_conv_participants_blocked
  ON conversation_participants(user_id, blocked_by_me);

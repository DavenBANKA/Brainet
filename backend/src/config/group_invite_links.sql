-- Lien d’invitation par token (partage messagerie) — un enregistrement par groupe privé.
-- Obsolète : la fonctionnalité a été retirée. Pour nettoyer la base : backend/src/config/drop_private_groups_feature.sql
CREATE TABLE IF NOT EXISTS group_invite_links (
  group_id UUID NOT NULL PRIMARY KEY REFERENCES organization_groups(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_group_invite_links_token ON group_invite_links(token);

COMMENT ON TABLE group_invite_links IS 'Jeton unique pour /join-group/:token (groupe privé)';

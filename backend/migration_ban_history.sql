CREATE TABLE IF NOT EXISTS ban_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  target_id UUID NOT NULL,
  target_type TEXT NOT NULL, -- 'student' or 'organization'
  action TEXT NOT NULL, -- 'ban', 'unban', 'suspend', 'reactivate'
  reason TEXT,
  admin_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour la performance
CREATE INDEX IF NOT EXISTS idx_ban_history_target ON ban_history(target_id);

COMMENT ON TABLE ban_history IS 'Historique des sanctions et modérations appliquées';

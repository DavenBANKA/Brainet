-- Migration pour le systÉ¨me de Favoris (Bookmarks)

CREATE TABLE IF NOT EXISTS user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL, -- 'student' ou 'organization'
  item_id UUID NOT NULL,
  item_type TEXT NOT NULL, -- 'course', 'module', 'post'
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, item_id, item_type)
);

-- Index pour la recherche rapide
CREATE INDEX IF NOT EXISTS idx_user_favorites_user ON user_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_user_favorites_item ON user_favorites(item_id);

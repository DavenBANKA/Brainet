-- Ajouter les colonnes filename et extra à social_posts si elles n'existent pas
ALTER TABLE social_posts
    ADD COLUMN IF NOT EXISTS filename TEXT,
    ADD COLUMN IF NOT EXISTS extra    TEXT;
